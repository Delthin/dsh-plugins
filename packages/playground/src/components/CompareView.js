// LangSmith-style Experiment Comparison View: Task x Runner matrix + Side-by-side comparison + Line diff

export function CompareView({
  focusedPair,
  onBackToExperiment,
  state,
  compareIds,
  api,
  t,
  onSetCompareIds,
  onToggleCompare,
  onInspectRun,
}) {
  const [detailsMap, setDetailsMap] = useState({});
  const [detailErrors, setDetailErrors] = useState({});
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [diffTarget, setDiffTarget] = useState('__console__');
  const pickedPair = useRef(false);
  const [diffState, setDiffState] = useState({ status: 'idle', a: '', b: '', tailCapped: false });

  const selectedRuns = useMemo(
    () => compareIds.map(id => state.runs.find(r => r.id === id)).filter(Boolean),
    [compareIds, state.runs],
  );

  const hasActiveCompared = selectedRuns.some(r => isActiveStatus(r.status));
  const selectedSignature = selectedRuns
    .map(r => `${r.id}:${r.status}:${r.phase || ''}:${r.finishedAt || ''}`)
    .join('|');

  const inFlightRef = useRef(new Set());
  const mountedRef = useRef(true);
  useEffect(() => () => { mountedRef.current = false; }, []);

  useEffect(() => {
    const toFetch = selectedRuns.filter(run => {
      if (inFlightRef.current.has(run.id)) return false;
      const cached = detailsMap[run.id];
      if (!cached) return true;
      if (isActiveStatus(run.status) || isActiveStatus(cached.status)) return true;
      if (cached.status !== run.status || cached.finishedAt !== run.finishedAt) return true;
      return false;
    }).map(r => r.id);

    if (!toFetch.length) return;
    for (const id of toFetch) inFlightRef.current.add(id);
    setLoadingDetails(true);
    Promise.all(toFetch.map(id => api({ action: 'detail', runId: id }).then(d => [id, d, null]).catch(err => [id, null, err.message || 'error'])))
      .then(entries => {
        for (const id of toFetch) inFlightRef.current.delete(id);
        if (!mountedRef.current) return;
        setDetailsMap(prev => {
          const next = { ...prev };
          for (const [id, d] of entries) { if (d) next[id] = d; }
          return next;
        });
        setDetailErrors(prev => {
          const next = { ...prev };
          for (const [id, d, err] of entries) {
            if (d) delete next[id];
            else if (err) next[id] = err;
          }
          return next;
        });
      })
      .finally(() => { if (mountedRef.current && inFlightRef.current.size === 0) setLoadingDetails(false); });
  }, [selectedSignature, hasActiveCompared ? state : null]);

  const enriched = useMemo(
    () => selectedRuns.map(r => {
      const cached = detailsMap[r.id];
      if (!cached) return r;
      return { ...cached, ...r, verification: cached.verification, log: cached.log, evidence: cached.evidence, resultSummary: cached.resultSummary };
    }),
    [selectedRuns, detailsMap],
  );

  // Detect task/version/rule mismatches across compared runs
  const hasMismatch = useMemo(() => {
    if (enriched.length < 2) return false;
    const base = enriched[0];
    return enriched.some(r =>
      r.taskId !== base.taskId
      || r.versionId !== base.versionId
      || r.rule?.key !== base.rule?.key
      || r.rule?.threshold !== base.rule?.threshold,
    );
  }, [enriched]);

  // Shared diffable file targets between Run A and Run B (matched by suffix after trial dir)
  const sharedDiffOptions = useMemo(() => {
    const options = [{ key: '__console__', label: t('console') }];
    if (enriched.length < 2) return options;
    const normSuffix = (p) => {
      const m = p.match(/^job\/[^/]+\/(.+)$/);
      return m ? m[1] : p;
    };
    const evA = new Map((enriched[0].evidence || []).map(p => [normSuffix(p), p]));
    const evB = new Map((enriched[1].evidence || []).map(p => [normSuffix(p), p]));
    for (const [suffix, pathA] of evA.entries()) {
      if (evB.has(suffix) && /\.(json|jsonl|txt|log|md|py|sh|csv|html|svg)$/i.test(suffix)) {
        options.push({ key: suffix, label: suffix, pathA, pathB: evB.get(suffix) });
      }
    }
    return options;
  }, [enriched, t]);

  useEffect(() => {
    if (!enriched[0]?.evidence || !enriched[1]?.evidence) return;
    const pair = `${enriched[0].id}:${enriched[1].id}`;
    if (pickedPair.current === pair) return;
    pickedPair.current = pair;
    const artifacts = sharedDiffOptions.filter(o => o.key.startsWith('artifacts/') && o.key !== 'artifacts/manifest.json');
    const image = artifacts.find(o => /\.svg$/i.test(o.key));
    if (image) setDiffTarget(image.key);
    else if (focusedPair) {
      const file = artifacts.find(o => /\/(cleaned\.csv|answer\.json|preview\/zh\.txt)$/.test(o.key))
        ?? artifacts.find(o => o.key.includes('/out/')) ?? artifacts[0];
      if (file) setDiffTarget(file.key);
    }
  }, [focusedPair, sharedDiffOptions]);

  useEffect(() => {
    if (enriched.length < 2) {
      setDiffState({ status: 'idle', a: '', b: '', tailCapped: false });
      return;
    }
    if (diffTarget === '__console__') {
      const idA = enriched[0].id;
      const idB = enriched[1].id;
      if (detailErrors[idA] || detailErrors[idB]) {
        setDiffState({ status: 'error', a: '', b: '', tailCapped: false });
        return;
      }
      const dA = detailsMap[idA];
      const dB = detailsMap[idB];
      if (!dA || !dB) {
        setDiffState({ status: 'loading', a: '', b: '', tailCapped: false });
        return;
      }
      const logA = dA.log || '';
      const logB = dB.log || '';
      const tailCapped = Boolean(dA.logTruncated || dB.logTruncated || logA.length >= 200000 || logB.length >= 200000);
      setDiffState({ status: 'ready', a: logA, b: logB, tailCapped });
      return;
    }
    const opt = sharedDiffOptions.find(o => o.key === diffTarget);
    if (!opt || !opt.pathA || !opt.pathB) {
      setDiffTarget('__console__');
      return;
    }
    let cancelled = false;
    setDiffState({ status: 'loading', a: '', b: '', tailCapped: false });
    Promise.all([
      api({ action: 'evidence', runId: enriched[0].id, file: opt.pathA }),
      api({ action: 'evidence', runId: enriched[1].id, file: opt.pathB }),
    ]).then(([resA, resB]) => {
      if (cancelled) return;
      if (resA?.unavailable || resB?.unavailable) {
        setDiffState({ status: 'unavailable', a: '', b: '', tailCapped: false });
      } else {
        setDiffState({ status: 'ready', a: resA?.text ?? '', b: resB?.text ?? '', tailCapped: false });
      }
    }).catch(() => {
      if (!cancelled) setDiffState({ status: 'error', a: '', b: '', tailCapped: false });
    });
    return () => { cancelled = true; };
  }, [diffTarget, enriched[0]?.id, enriched[1]?.id, detailsMap[enriched[0]?.id], detailsMap[enriched[1]?.id], detailErrors[enriched[0]?.id], detailErrors[enriched[1]?.id]]);

  const diffResult = useMemo(
    () => (enriched.length >= 2 && diffState.status === 'ready' ? computeLineDiff(diffState.a, diffState.b, 350) : null),
    [enriched.length, diffState],
  );

  const stageBreakdown = (run) => {
    const keys = [
      { key: 'environment', tone: 'neutral', label: t('stageEnv') },
      { key: 'setup', tone: 'muted', label: t('stageSetup') },
      { key: 'agent', tone: 'brand', label: t('stageAgent') },
      { key: 'verifier', tone: 'success', label: t('stageVerifier') },
    ];
    const parts = keys.map(k => {
      const r = parseTimingRange(run.timings?.[k.key]);
      return { ...k, ms: r?.durationMs ?? 0 };
    }).filter(p => p.ms > 0);
    const sum = parts.reduce((acc, p) => acc + p.ms, 0);
    return { parts, sum };
  };

  const presetCompareRow = row => {
    const picks = row.cells.map(cell => cell.latestId).filter(Boolean);
    onSetCompareIds((picks.length >= 2 ? picks : row.runIds).slice(0, 4));
  };

  const availableToAdd = useMemo(
    () => state.runs.filter(r => !compareIds.includes(r.id)),
    [state.runs, compareIds],
  );

  const baseline = enriched[0] || null;
  const baselineElapsed = baseline ? runElapsedMs(baseline) : null;

  return h('div', { className: 'pg-compare-page' },
    focusedPair && h('button', { type: 'button', className: 'pg-btn pg-btn-ghost', onClick: onBackToExperiment }, h(Icons.back, { size: 14 }), t('backExperiment')),
    !focusedPair && h('section', { className: 'pg-section-block' },
      h('div', { className: 'pg-section-head' },
        h('h2', null, t('compareMatrix')),
        h('span', { className: 'pg-muted' }, `${state.tasks.length} ${t('taskCount')} · ${state.runs.length} ${t('runCount')}`),
      ),
      h('p', { className: 'pg-muted pg-xs' }, t('matrixHelp')),
      h('div', { className: 'pg-table-wrap pg-table-card' },
        h('table', { className: 'pg-table pg-matrix-table' },
          h('thead', null, h('tr', null,
            h('th', null, t('task')), h('th', null, t('version')),
            state.matrix.columns.map(column => h('th', { key: column.key, className: column.agent === 'dsh' ? 'pg-matrix-model' : undefined },
              h('strong', null, column.label),
              column.agent === 'dsh' && h(React.Fragment, null,
                h('div', { className: 'pg-muted pg-xs' }, column.provider, ' · ', t(column.settings.transport === 'native-llm' ? 'hostRoute' : 'directRoute')),
                h('details', null, h('summary', null, t('modelConfig')),
                  h('dl', { className: 'pg-kv-list' },
                    ['timeout', 'contextWindow', 'maxTokens', 'baseURL'].map(key => h('div', { key }, h('dt', null, t(key)), h('dd', { className: 'pg-mono pg-break' }, column.settings[key] || '—'))),
                    h('div', null, h('dt', null, 'DSH / Harbor'), h('dd', null, `${column.dshVersion || t('unknown')} / ${column.harborVersion || t('unknown')}`)),
                  ),
                ),
              ),
            )),
            h('th', { className: 'pg-col-act' }),
          )),
          h('tbody', null, state.matrix.rows.map(row => h('tr', { key: row.key },
            h('td', null, h('strong', null, row.title), h('div', { className: 'pg-mono pg-muted pg-xs' }, `${row.rule.key} ≥ ${row.rule.threshold}`)),
            h('td', null, h('span', { className: 'pg-mono-tag' }, row.versionLabel)),
            row.cells.map(cell => h('td', { key: cell.key }, cell.total ? h('button', {
              type: 'button', className: 'pg-matrix-cell-btn', onClick: () => onInspectRun(cell.latestId),
            },
              cell.valid ? h(React.Fragment, null, h('strong', null, `${cell.passed}/${cell.valid} ${t('passed')}`), h('span', { className: 'pg-matrix-meta' }, `${t('meanReward')} ${Number(cell.meanReward.toFixed(4))}`)) : h(StatusPill, { status: cell.latestStatus, t }),
              cell.total > cell.valid && h('span', { className: 'pg-muted pg-xs' }, `${cell.total - cell.valid} ${t('unscoredRuns')}`),
            ) : h('span', { className: 'pg-muted' }, '—'))),
            h('td', null, h('button', { type: 'button', className: 'pg-btn pg-btn-secondary pg-btn-xs', disabled: row.runIds.length < 2, onClick: () => presetCompareRow(row) }, h(Icons.compare, { size: 13 }), t('comparePreset'))),
          ))),
        ),
      ),
    ),

    // Section 2: Side-by-Side Comparison Grid
    h('section', { className: 'pg-section-block' },
      h('div', { className: 'pg-section-head pg-section-head-wrap' },
        h('div', null,
          h('h2', null, t('compareSideBySide')),
          h('p', { className: 'pg-muted pg-xs' }, t('compareHint')),
        ),
        h('div', { className: 'pg-btn-group' },
          compareIds.length < 4 && availableToAdd.length > 0 && h('select', {
            className: 'pg-filter-select',
            value: '',
            'aria-label': t('compareAddRun'),
            onChange: (e) => { if (e.target.value) onToggleCompare(e.target.value); },
          },
            h('option', { value: '' }, `+ ${t('compareAddRun')}`),
            availableToAdd.map(r => h('option', { key: r.id, value: r.id },
              `${r.title} · ${r.versionLabel} · ${r.agent === 'dsh' ? r.settings?.model || r.agent : r.agent} · #${shortId(r.id)} (${t(r.status)})`,
            )),
          ),
          compareIds.length > 0 && h('button', {
            type: 'button',
            className: 'pg-btn pg-btn-ghost pg-btn-sm',
            onClick: () => onSetCompareIds([]),
          }, t('compareClear')),
        ),
      ),

      hasMismatch && h('div', { className: 'pg-banner pg-banner-warn' },
        h(Icons.alert, { size: 15 }),
        h('span', null, t('compareVersionWarn')),
      ),

      enriched.length < 2
        ? h('div', { className: 'pg-empty-card' }, h('p', null, t('compareHint')))
        : h(React.Fragment, null,
            h('div', { className: 'pg-table-wrap pg-table-card' },
              h('table', { className: 'pg-table pg-compare-table' },
                h('thead', null, h('tr', null,
                  h('th', { className: 'pg-cmp-dim' }, t('metric')),
                  enriched.map((run, idx) => h('th', { key: run.id, className: 'pg-cmp-col' },
                    h('div', { className: 'pg-cmp-col-head' },
                      h('div', { className: 'pg-cmp-col-top' },
                        h('span', { className: 'pg-mono pg-muted' }, idx === 0 ? `${t('compareBaseline')} · #${shortId(run.id)}` : `#${shortId(run.id)}`),
                        h('button', {
                          type: 'button',
                          className: 'pg-icon-btn',
                          onClick: () => onToggleCompare(run.id),
                          'aria-label': t('removeFromCompare'),
                        }, h(Icons.close, { size: 12 })),
                      ),
                      h('button', { type: 'button', className: 'pg-text-link pg-cmp-title', onClick: () => onInspectRun(run.id) }, run.title),
                      h('div', { className: 'pg-cmp-sub' },
                        h('span', { className: 'pg-mono-tag' }, run.versionLabel),
                        h(RunnerTag, { agent: run.agent, model: run.settings?.model, t, compact: true }),
                      ),
                    ),
                  )),
                )),
                h('tbody', null,
                  // Outcome & Status
                  h('tr', null,
                    h('th', { scope: 'row', className: 'pg-cmp-dim' }, t('status')),
                    enriched.map(run => h('td', { key: run.id }, h(StatusPill, { status: run.status, phase: run.phase, t }))),
                  ),
                  // Reward + Delta
                  h('tr', null,
                    h('th', { scope: 'row', className: 'pg-cmp-dim' }, t('reward')),
                    enriched.map((run, idx) => {
                      const delta = idx > 0 && typeof run.reward === 'number' && typeof baseline?.reward === 'number'
                        ? Number((run.reward - baseline.reward).toFixed(4))
                        : null;
                      return h('td', { key: run.id },
                        h('div', { className: 'pg-cmp-val-row' },
                          h(RewardMeter, { reward: run.reward, rule: run.rule, status: run.status }),
                          delta !== null && delta !== 0 && h('span', { className: `pg-delta ${delta > 0 ? 'pg-tone-success' : 'pg-tone-error'}` },
                            delta > 0 ? `+${delta}` : String(delta),
                          ),
                        ),
                      );
                    }),
                  ),
                  // Pass rule
                  h('tr', null,
                    h('th', { scope: 'row', className: 'pg-cmp-dim' }, t('currentRule')),
                    enriched.map(run => h('td', { key: run.id, className: 'pg-mono' }, `${run.rule.key} ≥ ${run.rule.threshold}`)),
                  ),
                  // Execution & Verifier Mode
                  h('tr', null,
                    h('th', { scope: 'row', className: 'pg-cmp-dim' }, t('execution')),
                    enriched.map(run => h('td', { key: run.id },
                      h('div', null, t(run.executionStatus || run.status)),
                      run.verifierMode && h('div', { className: 'pg-mono pg-muted pg-xs' }, String(run.verifierMode)),
                    )),
                  ),
                  // Duration & Stage Breakdown bar
                  h('tr', null,
                    h('th', { scope: 'row', className: 'pg-cmp-dim' }, t('latency')),
                    enriched.map((run, idx) => {
                      const ms = runElapsedMs(run);
                      const dMs = idx > 0 && ms != null && baselineElapsed != null ? ms - baselineElapsed : null;
                      const bd = stageBreakdown(run);
                      return h('td', { key: run.id },
                        h('div', { className: 'pg-cmp-val-row' },
                          h('span', { className: 'pg-mono' }, formatDurationMs(ms)),
                          dMs != null && Math.abs(dMs) >= 500 && h('span', { className: 'pg-mono pg-muted pg-xs' },
                            `${dMs > 0 ? '+' : '-'}${formatDurationMs(Math.abs(dMs))}`,
                          ),
                        ),
                        bd.sum > 0 && h('div', { className: 'pg-stage-stack', title: bd.parts.map(p => `${p.label}: ${formatDurationMs(p.ms)}`).join(' · ') },
                          bd.parts.map(p => h('span', {
                            key: p.key,
                            className: `pg-fill-${p.tone}`,
                            style: { width: `${Math.max(4, (p.ms / bd.sum) * 100)}%` },
                          })),
                        ),
                      );
                    }),
                  ),
                  // Tokens & Cost
                  h('tr', null,
                    h('th', { scope: 'row', className: 'pg-cmp-dim' }, `${t('tokens')} / ${t('cost')}`),
                    enriched.map(run => h('td', { key: run.id, className: 'pg-mono' },
                      run.agent === 'dsh'
                        ? h('div', null,
                            h('div', null, formatTokensPair(run.usage)),
                            h('div', { className: 'pg-muted pg-xs' }, formatCost(run.usage?.costUsd, t('unknown'))),
                          )
                        : '—',
                    )),
                  ),
                  // Model / Provider
                  h('tr', null,
                    h('th', { scope: 'row', className: 'pg-cmp-dim' }, t('provider')),
                    enriched.map(run => h('td', { key: run.id, className: 'pg-mono pg-xs' },
                      run.agent === 'dsh'
                        ? `${run.settings?.hostProvider || run.settings?.provider || 'deepseek-official'} · ${run.settings?.model || '—'}`
                        : '—',
                    )),
                  ),
                  // Verifier Checks & Reason
                  h('tr', null,
                    h('th', { scope: 'row', className: 'pg-cmp-dim' }, t('verifierChecks')),
                    enriched.map(run => h('td', { key: run.id },
                      loadingDetails && !detailsMap[run.id]
                        ? h('span', { className: 'pg-muted' }, t('loading'))
                        : h('div', { className: 'pg-cmp-checks' },
                            run.verification?.reason && h('p', { className: 'pg-tone-error pg-xs pg-break' }, run.verification.reason),
                            run.error && h('p', { className: 'pg-tone-error pg-xs pg-break' }, run.error),
                            run.verification?.checks?.length > 0
                              ? h('ul', { className: 'pg-mini-checks' },
                                  run.verification.checks.map((c, i) => h('li', { key: i, className: 'pg-mono pg-xs' },
                                    h(Icons.check, { size: 11, className: 'pg-tone-success' }),
                                    h('span', null, c),
                                  )),
                                )
                              : (!run.verification?.reason && !run.error && h('span', { className: 'pg-muted pg-xs' }, '—')),
                          ),
                    )),
                  ),
                ),
              ),
            ),

            // Section 3: Line-by-line Output Diff (Run A vs Run B)
            h('div', { className: 'pg-diff-panel' },
              h('div', { className: 'pg-pane-head' },
                h('div', { className: 'pg-pane-title-row' },
                  h('strong', null, t('compareDiff')),
                  h('span', { className: 'pg-mono pg-muted pg-xs' }, `#${shortId(enriched[0].id)} → #${shortId(enriched[1].id)}`),
                ),
                h('select', {
                  className: 'pg-filter-select',
                  value: diffTarget,
                  'aria-label': t('compareDiffSelect'),
                  onChange: (e) => setDiffTarget(e.target.value),
                }, sharedDiffOptions.map(opt => h('option', { key: opt.key, value: opt.key }, opt.label))),
              ),
              diffState.status === 'ready' && /\.svg$/i.test(diffTarget) && h(React.Fragment, null,
                h('div', { className: 'pg-svg-pair' }, [diffState.a, diffState.b].map((text, i) => {
                  const run = enriched[i];
                  const label = `${run.agent === 'dsh' ? modelLabel(run.settings) : run.agent} · #${shortId(run.id)}`;
                  return h('figure', { key: run.id }, h('figcaption', null, label), h(SvgPreview, { text, label, t }));
                })),
                diffTarget.endsWith('/pelican.svg') && h('p', { className: 'pg-visual-review' }, t('visualReview')),
              ),
              diffState.status === 'loading'
                ? h('div', { className: 'pg-empty-block' }, t('loading'))
                : diffState.status === 'unavailable'
                  ? h('div', { className: 'pg-banner pg-banner-warn' }, h(Icons.alert, { size: 15 }), h('span', null, t('compareDiffUnavailable')))
                  : diffState.status === 'error'
                    ? h('div', { className: 'pg-banner pg-banner-err' }, h(Icons.xCircle, { size: 15 }), h('span', null, t('compareDiffError')))
                    : diffResult && diffResult.exactEqual && !diffResult.truncated
                      ? h('div', { className: 'pg-empty-block' }, diffState.tailCapped ? t('compareDiffTailEmpty') : t('compareDiffEmpty'))
                      : diffResult && h(React.Fragment, null,
                          (diffResult.truncated || diffState.tailCapped) && h('div', { className: 'pg-banner pg-banner-warn' },
                            h(Icons.alert, { size: 15 }),
                            h('span', null, diffResult.truncated
                              ? (diffResult.rows.every(r => r.type === 'same') && !diffResult.exactEqual
                                  ? t('compareDiffTruncated')
                                  : `${t('showingLines')} 1–350${diffState.tailCapped ? ` · ${t('compareDiffTailNote')}` : ''}`)
                              : t('compareDiffTailNote')),
                          ),
                          h('div', { className: 'pg-diff-view', tabIndex: 0 },
                            diffResult.rows.map((row, idx) => h('div', { key: idx, className: `pg-diff-row pg-diff-${row.type}` },
                              h('span', { className: 'pg-diff-ln' }, row.lineA ?? ''),
                              h('span', { className: 'pg-diff-ln' }, row.lineB ?? ''),
                              h('span', { className: 'pg-diff-sign' }, row.type === 'add' ? '+' : row.type === 'del' ? '-' : ' '),
                              h('span', { className: 'pg-diff-txt' }, row.text || ' '),
                            )),
                          ),
                        ),
            ),
          ),
    ),
  );
}
