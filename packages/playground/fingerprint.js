import { generateChallenges, loadDetector, parseNumbers } from './vendor/lmfpd-sdk/index.js';

// Send one SDK challenge per conversation and score only the completed text blocks.
export async function collectFingerprint(llm, record, detector, signal) {
  record.bankBuiltAt = detector.builtAt;
  record.status = 'running';
  record.samples = generateChallenges().map(({ prompt, expected_count }) => ({ prompt, expected: expected_count }));
  for (const [index, sample] of record.samples.entries()) {
    signal.throwIfAborted();
    const blocks = [];
    let finish;
    const stream = llm.stream({
      provider: record.hostProvider, model: record.model, maxTokens: record.maxTokens, signal,
      sessionId: `playground-fingerprint-${record.id}-${index}`,
      messages: [{ role: 'user', content: [{ type: 'text', text: sample.prompt }] }],
    });
    for await (const chunk of stream) {
      signal.throwIfAborted();
      if (chunk.type === 'block-end' && chunk.block.type === 'text') blocks[chunk.index] = chunk.block.text;
      if (chunk.type === 'usage') sample.outputTokens = chunk.usage.outputTokens;
      if (chunk.type === 'finish') finish = chunk.reason.kind;
    }
    signal.throwIfAborted();
    if (finish !== 'stop') {
      record.error = finish === 'max-tokens' ? 'fpOutputLimit' : 'fpStreamError';
      return;
    }
    sample.numbers = parseNumbers(blocks.join('')).slice(0, sample.expected);
    sample.count = sample.numbers.length;
  }

  const analysis = detector.analyze(record.samples.map(sample => ({
    text: sample.numbers.join(', '), expected_count: sample.expected,
  })));
  record.decision = analysis.decision;
  record.used = analysis.used_outputs;
  for (const [index, check] of analysis.diagnostics.entries()) record.samples[index].accepted = check.accepted;
  record.bankSize = analysis.results.length;
  const declared = analysis.results.findIndex(row => row.model === record.model);
  record.declaredRank = declared < 0 ? null : declared + 1;
  record.candidates = analysis.results.slice(0, 5).map(({ model, probability }) => ({ model, probability }));
}

export async function fingerprintRound(llm, record, cache, controller) {
  const timeout = AbortSignal.timeout(Math.round(record.timeout * 1000));
  const signal = AbortSignal.any([controller.signal, timeout]);
  // Dubias cache refreshes have no cancellation API. A stopped check must never start sampling.
  const cancelled = new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
  try {
    const detector = await Promise.race([loadDetector({ cache }), cancelled]);
    await collectFingerprint(llm, record, detector, signal);
    record.status = record.error ? 'error' : 'finished';
  } catch {
    if (signal.aborted) {
      record.status = controller.signal.aborted ? controller.signal.reason : 'timed_out';
    } else {
      record.error = !record.bankBuiltAt ? 'fpDataError' : record.samples.every(sample => sample.numbers) ? 'fpScoreError' : 'fpStreamError';
      record.status = 'error';
    }
  }
  record.finishedAt = new Date().toISOString();
}
