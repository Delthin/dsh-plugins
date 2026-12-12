function fpPercent(value) {
  if (!Number.isFinite(value)) return '—';
  if (value > 0 && value < 0.0001) return '<0.01%';
  if (value > 0.9999 && value < 1) return '>99.99%';
  return value.toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 2 });
}

function fpRecordLabel(entry) {
  return `${entry.hostProvider} / ${entry.model} · ${formatDateTime(entry.createdAt)}`;
}

function FingerprintSamples({ entry, t }) {
  const [samples, setSamples] = useState(null);
  const [error, setError] = useState(false);
  const load = async () => {
    setError(false);
    try { setSamples(await api({ action: 'fingerprintSamples', id: entry.id })); }
    catch { setError(true); }
  };
  return h('details', { className: 'pg-fp-samples', onToggle: e => { if (e.currentTarget.open && !samples) load(); } },
    h('summary', null, t('fpSamples')),
    error ? h('button', { className: 'pg-text-link', type: 'button', onClick: load }, t('retry'))
      : !samples ? t('loading') : samples.map((sample, i) => h('details', { key: i },
        h('summary', null, `${t('fpSampleLabel')} ${i + 1} · ${sample.count ?? '—'} / ${sample.expected}`,
          sample.outputTokens != null && ` · ${sample.outputTokens} tokens`,
          sample.accepted === false && ` · ${t('fpIgnored')}`),
        h('p', { dir: 'auto' }, sample.prompt),
        sample.numbers && h('p', { className: 'pg-mono' }, sample.numbers.join(', ')),
      )),
  );
}

function FingerprintResult({ entry, label, t }) {
  const [first] = entry.candidates;
  const reason = { partial: 'fpPartial', unscorable: 'fpUnscorable', not_model: 'fpNotModel' }[entry.decision];
  return h('section', { className: 'pg-fp-result' },
    h('h3', null, label && `${label} · `, fpRecordLabel(entry)),
    entry.error && h('p', { role: 'alert', className: 'pg-tone-error' }, t(entry.error)),
    !entry.error && entry.status !== 'finished' && h('p', null, t(entry.status)),
    reason && h('p', { className: 'pg-tone-warn' }, t(reason)),
    first && h(React.Fragment, null,
      h('div', { className: 'pg-fp-lead' },
        h('div', null, h('span', null, t('fpBest')), h('strong', null, first.model)),
        h('div', null, h('span', null, t('fpConfidence')), h('strong', null, first.probability == null ? t('fpNoConfidence') : fpPercent(first.probability))),
      ),
      h('p', null, entry.declaredRank ? `${t('fpRank')} ${entry.declaredRank} / ${entry.bankSize}` : t('fpAbsent'),
        ` · ${t('fpUsed')} ${entry.used} / 3`),
      h('ol', { className: 'pg-fp-ranking', 'aria-label': t('fpTop') },
        entry.candidates.map((candidate, index) => h('li', { key: candidate.model },
          h('span', { className: 'pg-muted' }, index + 1),
          h('span', { className: candidate.model === entry.model ? 'pg-tone-brand' : '' }, candidate.model),
          candidate.probability != null && h(React.Fragment, null,
            h('span', { className: 'pg-fp-bar', 'aria-hidden': true }, h('span', { style: { width: `${candidate.probability * 100}%` } })),
            h('span', null, fpPercent(candidate.probability)),
          ),
        )),
      ),
    ),
    h('div', { className: 'pg-fp-meta pg-muted' },
      entry.bankBuiltAt && h('span', { title: entry.bankBuiltAt }, `${t('fpBank')} · Dubias ${formatDateTime(entry.bankBuiltAt)}`),
      h('span', null, `${t('elapsed')} ${formatDurationMs(runElapsedMs(entry))}`),
    ),
    entry.samples.length > 0 && h(FingerprintSamples, { key: entry.id, entry, t }),
  );
}

export function FingerprintView({ state, active, t, busy, working, request, applySnapshot, nowMs }) {
  const { settings, fingerprints } = state;
  const [choice, setChoice] = useState(() => active || (settings.provider === 'host' ? settings : { hostProvider: '', model: '' }));
  const catalog = useModelDirectory(true, choice);
  const [review, setReview] = useState(null);
  const [selected, setSelected] = useState(null);
  const [against, setAgainst] = useState(null);
  const [sameModel, setSameModel] = useState(false);
  const entry = fingerprints.find(item => item.id === selected) ?? fingerprints[0];
  const others = fingerprints.filter(item => item.id !== entry.id && item.candidates.length);
  const reference = others.find(item => item.id === against);
  const start = () => {
    setReview(null);
    request(async () => {
      const next = await api({ action: 'startFingerprint', hostProvider: choice.hostProvider, model: choice.model,
        expectedRevision: review.revision, budgetConfirmed: true, confirm: true });
      setSelected(null); setAgainst(null); applySnapshot(next);
    });
  };
  const stop = () => request(async () => applySnapshot(await api({ action: 'stopFingerprint', id: active.id })));

  return h('div', { className: 'pg-fingerprint' },
    h('h2', null, t('fingerprints')),
    h('p', null, t('fpIntro')),
    active ? h('div', { className: 'pg-fp-form', role: 'status' },
      h('div', null, h('strong', null, `${active.hostProvider} / ${active.model}`),
        h('p', null, active.status === 'starting' ? t('fpLoading') : `${t('fpReceived')} ${active.samples.filter(s => s.count != null).length} / 3`,
          ` · ${formatDurationMs(runElapsedMs(active, nowMs))}`)),
      h('button', { type: 'button', className: 'pg-btn pg-btn-danger', disabled: busy, onClick: stop }, h(Icons.stop, { size: 13 }), t('fpStop')),
    ) : h('form', { className: 'pg-fp-form', onSubmit: e => { e.preventDefault(); setReview(state); } },
      h(HostModelFields, { settings: choice, onChangeSettings: setChoice, catalog, t }),
      h('button', { type: 'submit', className: 'pg-btn pg-btn-primary', disabled: busy || working || !catalog.modelAvailable, title: working ? t('oneRun') : undefined },
        h(Icons.fingerprint, { size: 16 }), t('fpLaunch')),
    ),
    entry && !isActiveStatus(entry.status) && h(React.Fragment, null,
      entry.candidates.length > 0 && others.length > 0 && h('label', { className: 'pg-field pg-fp-compare' },
        h('span', null, t('fpAgainst')),
        h('select', { value: reference?.id ?? '', onChange: e => setAgainst(e.target.value) },
          h('option', { value: '' }, t('fpSingle')),
          others.map(row => h('option', { key: row.id, value: row.id }, fpRecordLabel(row))),
        ),
      ),
      h('div', { className: 'pg-fp-results' },
        h(FingerprintResult, { entry, label: reference && t('fpThis'), t }),
        reference && h(FingerprintResult, { entry: reference, label: t('fpReference'), t }),
      ),
      reference && reference.bankBuiltAt !== entry.bankBuiltAt && h('p', { className: 'pg-tone-warn' }, t('fpChangedBank')),
    ),
    (!entry || entry.candidates.length > 0) && h('p', { className: 'pg-muted' }, t('fpScope')),
    fingerprints.length > 0 && h('section', { className: 'pg-fp-history' },
      h('div', { className: 'pg-ex-line' }, h('h3', null, t('fpHistory')),
        fingerprints.length > 1 && h('label', { className: 'pg-check-inline' },
          h('input', { type: 'checkbox', checked: sameModel, onChange: e => setSameModel(e.target.checked) }), t('fpThisModel'))),
      fingerprints.filter(row => !sameModel || row.model === entry.model).map(row => h('button', {
        type: 'button', key: row.id, 'aria-pressed': entry.id === row.id,
        onClick: () => { setSelected(row.id); setAgainst(null); },
      },
        h('time', { dateTime: row.createdAt }, formatDateTime(row.createdAt)),
        h('span', null, `${row.hostProvider} / ${row.model}`),
        h('span', null, row.candidates[0]?.model ?? t(row.status === 'finished' ? 'fpNotRanked' : row.status)),
        h('span', null, fpPercent(row.candidates[0]?.probability)),
      )),
    ),
    review && h(BoundedDialog, {
      open: true, title: t('fpLaunch'), subtitle: `${choice.hostProvider} / ${choice.model}`, onClose: () => setReview(null),
      footer: h('div', { className: 'pg-btn-group' },
        h('button', { type: 'button', className: 'pg-btn pg-btn-secondary', onClick: () => setReview(null) }, t('cancelAction')),
        h('button', { type: 'button', className: 'pg-btn pg-btn-primary', disabled: busy || working || review.revision !== state.revision, onClick: start }, t('fpConfirm'))),
    },
      h('p', null, t('fpConsent')),
      h('strong', null, `${t('fpBudget')} $${review.settings.budget} · ${review.settings.timeout}s · ${review.settings.maxTokens} tokens/${t('requestUnit')}`),
      h('p', { className: 'pg-muted' }, t('budgetScope')),
      review.revision !== state.revision && h('p', { role: 'alert' }, t('reviewChanged')),
    ),
  );
}
