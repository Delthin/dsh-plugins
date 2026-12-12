// Experiments & Runs table + LangSmith-style Trace Waterfall & Inspector

export function RunsView({
  state,
  runId,
  detail,
  evidence,
  evidenceFile,
  evidenceError,
  compareIds,
  busy,
  nowMs,
  t,
  onSelectRun,
  onClearRun,
  onRefresh,
  onStopRun,
  onRerun,
  onExperiment,
  onRegrade,
  onToggleCompare,
  onOpenCompare,
  onLoadEvidence,
  onDownload,
  onOpenRunDialog,
}) {
  const [search, setSearch] = useState('');
  const [filterTask, setFilterTask] = useState('all');
  const [filterRunner, setFilterRunner] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const filteredRuns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (state.runs || []).filter(run => {
      if (filterTask !== 'all' && run.taskId !== filterTask) return false;
      if (filterRunner !== 'all' && run.agent !== filterRunner) return false;
      if (filterStatus !== 'all') {
        if (filterStatus === 'active' && !isActiveStatus(run.status)) return false;
        if (filterStatus !== 'active' && run.status !== filterStatus) return false;
      }
      if (q) {
        const hay = `${run.title} ${run.versionLabel} ${run.agent} ${run.settings?.model || ''} ${run.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.runs, search, filterTask, filterRunner, filterStatus]);

  const hasFilters = search.trim() || filterTask !== 'all' || filterRunner !== 'all' || filterStatus !== 'all';
  const clearFilters = () => { setSearch(''); setFilterTask('all'); setFilterRunner('all'); setFilterStatus('all'); };

  // When a run is selected, render full-width LangSmith Trace Inspector with prev/next stepping
  if (runId) {
    const listForStep = filteredRuns.length ? filteredRuns : state.runs;
    const idx = listForStep.findIndex(r => r.id === runId);
    const prevRun = idx > 0 ? listForStep[idx - 1] : null;
    const nextRun = idx >= 0 && idx < listForStep.length - 1 ? listForStep[idx + 1] : null;
    return h(RunInspector, {
      runId,
      detail,
      summaryRun: state.runs.find(r => r.id === runId),
      evidence,
      evidenceFile,
      evidenceError,
      inCompare: compareIds.includes(runId),
      canAddCompare: compareIds.length < 4,
      prevRun,
      nextRun,
      busy,
      nowMs,
      t,
      onBack: onClearRun,
      onSelectRun,
      onStopRun,
      onRerun,
      onExperiment,
      onRegrade,
      onToggleCompare,
      onLoadEvidence,
      onDownload,
      onRefresh,
    });
  }

  return h('div', { className: 'pg-runs-page' },
    // Filter & Actions Toolbar
    h('div', { className: 'pg-toolbar pg-toolbar-wrap' },
      h('div', { className: 'pg-filter-group' },
        h('div', { className: 'pg-search-box' },
          h(Icons.search, { size: 14 }),
          h('input', {
            type: 'search',
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: t('searchPlaceholder'),
            'aria-label': t('searchPlaceholder'),
          }),
        ),
        h('select', { className: 'pg-filter-select', value: filterTask, onChange: (e) => setFilterTask(e.target.value), 'aria-label': t('task') },
          h('option', { value: 'all' }, t('allTasks')),
          state.tasks.map(item => h('option', { key: item.id, value: item.id }, item.title)),
        ),
        h('select', { className: 'pg-filter-select', value: filterRunner, onChange: (e) => setFilterRunner(e.target.value), 'aria-label': t('runner') },
          h('option', { value: 'all' }, t('allRunners')),
          ['dsh', 'oracle', 'nop', 'regrade'].map(r => h('option', { key: r, value: r }, t(r))),
        ),
        h('select', { className: 'pg-filter-select', value: filterStatus, onChange: (e) => setFilterStatus(e.target.value), 'aria-label': t('status') },
          h('option', { value: 'all' }, t('allStatuses')),
          ['passed', 'failed', 'active', 'error', 'timed_out', 'cancelled', 'interrupted'].map(st =>
            h('option', { key: st, value: st }, st === 'active' ? t('running') : t(st)),
          ),
        ),
        hasFilters && h('button', { type: 'button', className: 'pg-btn pg-btn-ghost pg-btn-xs', onClick: clearFilters }, t('clearFilters')),
      ),
      h('div', { className: 'pg-btn-group' },
        compareIds.length >= 2 && h('button', {
          type: 'button',
          className: 'pg-btn pg-btn-secondary',
          onClick: onOpenCompare,
        }, h(Icons.compare, { size: 14 }), h('span', null, `${t('compareSelected')} (${compareIds.length})`)),
        h('button', {
          type: 'button',
          className: 'pg-btn pg-btn-ghost',
          'aria-label': t('refresh'),
          title: t('refresh'),
          onClick: onRefresh,
          disabled: busy,
        }, h(Icons.refresh, { size: 14 }), h('span', { className: 'pg-hide-sm' }, t('refresh'))),
      ),
    ),

    // Runs Data Grid
    !state.runs.length
      ? h('div', { className: 'pg-empty-card' },
          h('p', null, t('emptyHistory')),
          h('button', {
            type: 'button',
            className: 'pg-btn pg-btn-primary',
            onClick: () => onOpenRunDialog({}),
            disabled: busy,
          }, h(Icons.play, { size: 13 }), h('span', null, t('launchRun'))),
        )
      : !filteredRuns.length
        ? h('div', { className: 'pg-empty-card' },
            h('p', null, t('emptyFiltered')),
            h('button', { type: 'button', className: 'pg-btn pg-btn-secondary', onClick: clearFilters }, t('clearFilters')),
          )
        : h('div', { className: 'pg-table-wrap pg-table-card' },
            h('table', { className: 'pg-table pg-runs-table' },
              h('thead', null, h('tr', null,
                h('th', { className: 'pg-col-check', 'aria-label': t('compare') }),
                h('th', null, t('task')),
                h('th', { className: 'pg-col-ver' }, t('version')),
                h('th', { className: 'pg-col-runner' }, t('runner')),
                h('th', null, t('status')),
                h('th', null, t('reward')),
                h('th', { className: 'pg-col-latency' }, t('latency')),
                h('th', { className: 'pg-col-tokens' }, t('tokens')),
                h('th', { className: 'pg-col-started' }, t('started')),
                h('th', { className: 'pg-col-act' }),
              )),
              h('tbody', null, filteredRuns.map(run => {
                const checked = compareIds.includes(run.id);
                const active = isActiveStatus(run.status);
                const elapsed = runElapsedMs(run, nowMs);
                return h('tr', {
                  key: run.id,
                  className: `pg-tr-clickable ${active ? 'is-running' : ''}`,
                  onClick: () => onSelectRun(run.id),
                },
                  h('td', { className: 'pg-col-check', onClick: (e) => e.stopPropagation() },
                    h('input', {
                      type: 'checkbox',
                      checked,
                      disabled: !checked && compareIds.length >= 4,
                      'aria-label': `${t('selectForCompare')} ${run.title} ${shortId(run.id)}`,
                      onChange: () => onToggleCompare(run.id),
                    }),
                  ),
                  h('td', { className: 'pg-col-task' },
                    h('div', { className: 'pg-run-title-cell' },
                      h('button', {
                        type: 'button',
                        className: 'pg-row-link pg-run-name',
                        onClick: (e) => { e.stopPropagation(); onSelectRun(run.id); },
                      }, run.title),
                      h('div', { className: 'pg-run-sub' },
                        h('span', { className: 'pg-mono' }, `#${shortId(run.id)}`),
                        run.rerunOf && h('span', { className: 'pg-rerun-badge', title: `${t('rerunOf')} #${shortId(run.rerunOf)}` },
                          h(Icons.rerun, { size: 11 }),
                          `#${shortId(run.rerunOf)}`,
                        ),
                      ),
                    ),
                  ),
                  h('td', { className: 'pg-col-ver' }, h('span', { className: 'pg-mono-tag' }, run.versionLabel)),
                  h('td', { className: 'pg-col-runner' }, h(RunnerTag, { agent: run.agent, model: run.settings?.model, t, compact: true })),
                  h('td', null, h(StatusPill, { status: run.status, phase: run.phase, t })),
                  h('td', null, h(RewardMeter, { reward: run.reward, rule: run.rule, status: run.status })),
                  h('td', { className: 'pg-col-latency pg-mono' }, formatDurationMs(elapsed)),
                  h('td', { className: 'pg-col-tokens pg-mono pg-muted' },
                    run.agent === 'dsh' ? formatTokensPair(run.usage) : '—',
                  ),
                  h('td', { className: 'pg-col-started pg-muted', title: formatDateTime(run.createdAt) }, formatDateTime(run.createdAt)),
                  h('td', { className: 'pg-col-act', onClick: (e) => e.stopPropagation() },
                    active
                      ? h('button', {
                          type: 'button',
                          className: 'pg-icon-btn pg-icon-btn-danger',
                          title: t(run.experimentId ? 'pauseExperiment' : 'stop'),
                          'aria-label': t(run.experimentId ? 'pauseExperiment' : 'stop'),
                          disabled: busy || run.status === 'stopping',
                          onClick: () => onStopRun(run.id),
                        }, h(Icons.stop, { size: 13 }))
                      : !run.regradeOf && h('button', {
                          type: 'button',
                          className: 'pg-icon-btn',
                          title: t('rerun'),
                          'aria-label': t('rerun'),
                          disabled: busy,
                          onClick: () => onRerun(run),
                        }, h(Icons.rerun, { size: 13 })),
                  ),
                );
              })),
            ),
          ),
  );
}

// Full LangSmith-style Trace Waterfall & Inspector View
function RunInspector({
  runId,
  detail,
  summaryRun,
  evidence,
  evidenceFile,
  evidenceError,
  inCompare,
  canAddCompare,
  prevRun,
  nextRun,
  busy,
  nowMs,
  t,
  onBack,
  onSelectRun,
  onStopRun,
  onRerun,
  onExperiment,
  onRegrade,
  onToggleCompare,
  onLoadEvidence,
  onDownload,
  onRefresh,
}) {
  const [chosenTab, setInspectorTab] = useState(null);
  const [selectedNodeId, setSelectedNodeId] = useState('');
  const [logStream, setLogStream] = useState('__console__');
  const [logFilter, setLogFilter] = useState('');
  const [logWrap, setLogWrap] = useState(true);
  const [prettyMode, setPrettyMode] = useState(true);

  const run = detail || summaryRun;
  const active = run && isActiveStatus(run.status);
  const preparing = active && run.agent === 'dsh' && ['queued', 'preparing'].includes(run.phase);
  const inspectorTab = chosenTab ?? (preparing ? 'logs' : run?.regradeOf ? 'verifier' : 'trace');

  useEffect(() => {
    setSelectedNodeId('');
    setLogStream('__console__');
    setLogFilter('');
  }, [runId]);

  const waterfall = useMemo(() => buildWaterfallSpans(detail, t, nowMs), [detail, t, nowMs]);
  const traceSteps = detail?.trace?.steps || [];
  const checks = detail?.verification?.checks || [];

  // Default select the most informative node once detail loads
  useEffect(() => {
    if (!detail || selectedNodeId) return;
    if (traceSteps.length > 0) setSelectedNodeId('step:0');
    else if (waterfall.spans.length > 0) setSelectedNodeId(waterfall.spans[0].id);
    else if (checks.length > 0) setSelectedNodeId('check:0');
  }, [detail, selectedNodeId, traceSteps.length, waterfall.spans.length, checks.length]);

  const evidenceMeta = useMemo(() => {
    if (detail?.evidenceMeta?.length) return detail.evidenceMeta;
    return (detail?.evidence || []).map(path => ({
      path,
      bytes: null,
      category: /^job\/[^/]+\/artifacts\//.test(path) || path.startsWith('artifacts/') ? 'artifacts'
        : /^job\/[^/]+\/verifier\//.test(path) || path.startsWith('verifier/') ? 'verifier'
        : /^job\/[^/]+\/agent\//.test(path) || path.startsWith('agent/') ? 'agent'
        : path.startsWith('job/') || path === 'events.jsonl' || path === 'console.log' ? 'job'
        : 'other',
    }));
  }, [detail]);

  const logFiles = useMemo(
    () => evidenceMeta.filter(f => /\.(log|txt)$/i.test(f.path) && !f.path.endsWith('reward.txt')),
    [evidenceMeta],
  );

  const groupedEvidence = useMemo(() => {
    const order = ['verifier', 'agent', 'artifacts', 'job', 'other'];
    const map = new Map(order.map(k => [k, []]));
    for (const item of evidenceMeta) {
      const bucket = map.has(item.category) ? item.category : 'other';
      map.get(bucket).push(item);
    }
    return [...map.entries()].filter(([, list]) => list.length > 0);
  }, [evidenceMeta]);

  const drawing = evidenceMeta.find(item => item.category === 'artifacts' && /\.svg$/i.test(item.path));
  const openEvidencePath = (path) => {
    setInspectorTab('evidence');
    onLoadEvidence(path);
  };

  const handleSelectLogStream = (streamKey) => {
    setLogStream(streamKey);
    if (streamKey !== '__console__') {
      onLoadEvidence(streamKey);
    }
  };

  // Resolve currently selected waterfall/trace/check node
  const selectedNode = useMemo(() => {
    if (!detail || !selectedNodeId) return null;
    if (selectedNodeId.startsWith('step:')) {
      const idx = Number(selectedNodeId.slice(5));
      const step = traceSteps[idx];
      if (!step) return null;
      return {
        kind: 'step',
        title: `#${step.index + 1} · ${step.title}`,
        subtitle: `${detail.trace?.file || 'dsh.jsonl'}:${step.line}`,
        timestamp: step.timestamp,
        usage: step.usage,
        summary: step.summary,
        toolName: step.toolName,
        rawFile: detail.trace?.file,
        payload: step.raw,
      };
    }
    if (selectedNodeId.startsWith('check:')) {
      const idx = Number(selectedNodeId.slice(6));
      const checkName = checks[idx];
      if (!checkName) return null;
      return {
        kind: 'check',
        title: checkName,
        subtitle: detail.verification?.file || 'verifier/details.json',
        rawFile: detail.verification?.file,
        payload: { check: checkName, status: 'recorded', verifierFile: detail.verification?.file },
      };
    }
    const span = waterfall.spans.find(s => s.id === selectedNodeId);
    if (!span) return null;
    return {
      kind: 'stage',
      title: span.label,
      subtitle: span.stageKey,
      startMs: span.startMs,
      endMs: span.endMs,
      durationMs: span.durationMs,
      rawFile: detail.resultSummary?.file || null,
      payload: span.stageKey === 'verifier'
        ? { ...span.payload, mode: detail.verifierMode ?? null, verification: detail.verification, rewards: detail.resultSummary?.rewards ?? null }
        : span.stageKey === 'agent'
          ? { ...span.payload, agent: detail.agent, usage: detail.usage, metadata: detail.resultSummary?.agentMetadata ?? null }
          : span.payload,
    };
  }, [detail, selectedNodeId, traceSteps, checks, waterfall.spans]);

  const activeLogText = logStream === '__console__'
    ? (detail?.log || '')
    : (evidenceFile === logStream ? (evidence?.text || '') : '');

  const logMatchCount = useMemo(() => {
    if (!logFilter.trim() || !activeLogText) return null;
    const q = logFilter.trim().toLowerCase();
    return activeLogText.split(/\r?\n/).filter(l => l.toLowerCase().includes(q)).length;
  }, [logFilter, activeLogText]);

  const formattedEvidenceText = useMemo(() => {
    if (!evidence || evidence.unavailable) return '';
    if (!prettyMode) return evidence.text || '';
    if (evidence.file?.endsWith('.json')) {
      try { return JSON.stringify(JSON.parse(evidence.text), null, 2); } catch { return evidence.text; }
    }
    return evidence.text || '';
  }, [evidence, prettyMode]);

  const categoryLabel = (cat) => {
    if (cat === 'verifier') return t('categoryVerifier');
    if (cat === 'agent') return t('categoryAgent');
    if (cat === 'artifacts') return t('categoryArtifacts');
    if (cat === 'job') return t('categoryJob');
    return t('categoryOther');
  };

  if (!run) {
    return h('div', { className: 'pg-empty-card' },
      h('p', null, t('loading')),
      h('button', { type: 'button', className: 'pg-btn pg-btn-secondary', onClick: onBack }, t('backToList')),
    );
  }

  return h('div', { className: 'pg-inspector-shell' },
    // Breadcrumb & Primary Run Controls
    h('header', { className: 'pg-insp-header' },
      h('div', { className: 'pg-insp-left' },
        h('button', { type: 'button', className: 'pg-btn pg-btn-ghost pg-btn-sm', onClick: onBack },
          h(Icons.back, { size: 14 }),
          h('span', null, t('backToList')),
        ),
        h('div', { className: 'pg-stepper' },
          h('button', { type: 'button', className: 'pg-icon-btn', disabled: !prevRun, onClick: () => prevRun && onSelectRun(prevRun.id), 'aria-label': t('prevRun'), title: t('prevRun') }, h(Icons.back, { size: 13 })),
          h('button', { type: 'button', className: 'pg-icon-btn', disabled: !nextRun, onClick: () => nextRun && onSelectRun(nextRun.id), 'aria-label': t('nextRun'), title: t('nextRun') }, h(Icons.chevronRight, { size: 13 })),
        ),
        h('div', { className: 'pg-insp-title-block' },
          h('div', { className: 'pg-insp-title-line' },
            h('h2', null, run.title),
            h('span', { className: 'pg-mono-tag' }, run.versionLabel),
            h('span', { className: 'pg-mono pg-muted' }, `#${shortId(run.id)}`),
            h(CopyButton, { text: run.id, t }),
          ),
          run.experimentId && h('button', { type: 'button', className: 'pg-text-link', onClick: () => onExperiment({ id: run.experimentId }) },
            `${t('experiments')} · ${run.modelIndex ? t('candidate') + ' ' + run.modelIndex : t('compareBaseline')} · #${run.attempt}`),
          run.regradeOf && h('div', { className: 'pg-insp-lineage' },
            h('button', { type: 'button', className: 'pg-text-link', onClick: () => onSelectRun(run.regradeOf) }, `${t('sourceRun')} #${shortId(run.regradeOf)} · ${run.sourceVersion}`),
            h('span', null, `${t(run.regradeMode === 'threshold' ? 'thresholdOnly' : 'runVerifier')} · ${run.sourceRule.key} ≥ ${run.sourceRule.threshold} → ${run.rule.key} ≥ ${run.rule.threshold}`)),
          run.rerunOf && h('div', { className: 'pg-insp-lineage' },
            h(Icons.rerun, { size: 12 }),
            h('span', null, `${t('rerunOf')}:`),
            h('button', { type: 'button', className: 'pg-text-link pg-mono', onClick: () => onSelectRun(run.rerunOf) }, `#${shortId(run.rerunOf)}`),
          ),
        ),
      ),
      h('div', { className: 'pg-btn-group' },
        drawing && h('button', { type: 'button', className: 'pg-btn pg-btn-secondary pg-btn-sm', onClick: () => openEvidencePath(drawing.path) }, t('viewSvg')),
        !active && run.agent === 'dsh' && h('button', { type: 'button', className: 'pg-btn pg-btn-secondary pg-btn-sm', disabled: busy, onClick: () => onExperiment({ draft: true, sourceId: run.id }) }, t('copyExperiment')),
        !run.regradeOf && ['passed', 'failed'].includes(run.status) && h('button', { type: 'button', className: 'pg-btn pg-btn-secondary pg-btn-sm', disabled: busy, onClick: () => onRegrade(run) }, t('regrade')),
        h('button', { type: 'button', className: 'pg-btn pg-btn-secondary pg-btn-sm', disabled: busy || active, onClick: () => onDownload(run.id) }, t('exportRun')),
        h('button', {
          type: 'button',
          className: `pg-btn pg-btn-sm ${inCompare ? 'pg-btn-secondary' : 'pg-btn-ghost'}`,
          disabled: !inCompare && !canAddCompare,
          onClick: () => onToggleCompare(run.id),
        }, h(Icons.compare, { size: 13 }), h('span', null, inCompare ? t('removeFromCompare') : t('selectForCompare'))),
        h('button', { type: 'button', className: 'pg-icon-btn', onClick: onRefresh, disabled: busy, title: t('refresh'), 'aria-label': t('refresh') }, h(Icons.refresh, { size: 14 })),
        active
          ? h('button', {
              type: 'button',
              className: 'pg-btn pg-btn-danger pg-btn-sm',
              disabled: busy || run.status === 'stopping',
              onClick: () => onStopRun(run.id),
            }, h(Icons.stop, { size: 13 }), h('span', null, t(run.experimentId ? 'pauseExperiment' : 'stop')))
          : !run.regradeOf && h('button', {
              type: 'button',
              className: 'pg-btn pg-btn-primary pg-btn-sm',
              disabled: busy,
              onClick: () => onRerun(run),
            }, h(Icons.rerun, { size: 13 }), h('span', null, t('rerun'))),
      ),
    ),

    // Telemetry Strip
    h('dl', { className: 'pg-telemetry-strip' },
      h('div', null, h('dt', null, t('status')), h('dd', null, h(StatusPill, { status: run.status, phase: run.phase, t }))),
      h('div', null, h('dt', null, t('execution')), h('dd', null, t(run.executionStatus || run.status) || (run.executionStatus || run.status))),
      h('div', null, h('dt', null, t('reward')), h('dd', null, h(RewardMeter, { reward: run.reward, rule: run.rule, status: run.status }))),
      h('div', null, h('dt', null, t('elapsed')), h('dd', { className: 'pg-mono' }, formatDurationMs(runElapsedMs(run, nowMs)))),
      h('div', null, h('dt', null, t('runner')), h('dd', null, h(RunnerTag, { agent: run.agent, model: run.settings?.model, t, compact: true }))),
      h('div', null, h('dt', null, t('tokens')), h('dd', { className: 'pg-mono' }, run.agent === 'dsh' ? formatTokensPair(run.usage) : '—')),
      h('div', null, h('dt', null, t('cost')), h('dd', { className: 'pg-mono' }, run.agent === 'dsh' ? formatCost(run.usage?.costUsd, t('unknown')) : '—')),
    ),

    // Immediate Verdict / Error Callout when present
    (run.error || detail?.verification?.reason || detail?.resultSummary?.exception?.message) && h('div', { className: 'pg-verdict-banner' },
      h(Icons.alert, { size: 15 }),
      h('div', { className: 'pg-verdict-lines' },
        run.error && h('div', null, h('strong', null, `${t('error')}: `), run.error),
        detail?.verification?.reason && h('div', null, h('strong', null, `${t('verifierReason')}: `), detail.verification.reason),
        detail?.resultSummary?.exception?.message && detail.resultSummary.exception.message !== run.error && h('div', { className: 'pg-muted' },
          `${detail.resultSummary.exception.type || 'Exception'}: ${detail.resultSummary.exception.message}`,
        ),
      ),
    ),

    // Inspector Sub-tabs
    h('div', { className: 'pg-subtabs', role: 'tablist' },
      [
        { key: 'trace', label: t('traceTab'), icon: Icons.layers },
        { key: 'verifier', label: `${t('verifierTab')}${checks.length ? ` (${checks.length})` : ''}`, icon: Icons.shield },
        { key: 'logs', label: t('logsTab'), icon: Icons.terminal },
        { key: 'evidence', label: `${t('evidenceTab')} (${evidenceMeta.length})`, icon: Icons.folder },
      ].map(item => h('button', {
        key: item.key,
        type: 'button',
        role: 'tab',
        'aria-selected': inspectorTab === item.key,
        className: `pg-subtab ${inspectorTab === item.key ? 'is-active' : ''}`,
        onClick: () => setInspectorTab(item.key),
      }, h(item.icon, { size: 14 }), h('span', null, item.label))),
    ),

    !detail && h('div', { className: 'pg-empty-block' }, t('loading')),

    // TAB 1: LangSmith-style Trace Waterfall + Side Inspector
    detail && inspectorTab === 'trace' && h('div', { className: 'pg-trace-split' },
      // Left Waterfall Tree
      h('div', { className: 'pg-waterfall-pane' },
        h('div', { className: 'pg-pane-head' },
          h('span', { className: 'pg-sublabel' }, t('traceTree')),
          h('span', { className: 'pg-mono pg-muted' }, formatDurationMs(waterfall.totalMs)),
        ),
        h('div', { className: 'pg-wf-list' },
          waterfall.spans.map(span => h(React.Fragment, { key: span.id },
            h('button', {
              type: 'button',
              className: `pg-wf-row ${selectedNodeId === span.id ? 'is-active' : ''}`,
              onClick: () => setSelectedNodeId(span.id),
            },
              h('div', { className: 'pg-wf-label-row' },
                h('span', { className: `pg-wf-dot pg-fill-${span.tone}` }),
                h('span', { className: 'pg-wf-name' }, span.label),
                h('span', { className: 'pg-wf-dur pg-mono' }, span.durationMs != null ? formatDurationMs(span.durationMs) : formatTimeOnly(span.startMs)),
              ),
              h('div', { className: 'pg-wf-track', 'aria-hidden': true },
                h('span', {
                  className: `pg-wf-bar pg-fill-${span.tone}`,
                  style: { left: `${span.offsetPct}%`, width: `${span.widthPct}%` },
                }),
              ),
            ),

            // Render DSH trajectory steps nested under Agent Execution
            span.stageKey === 'agent' && traceSteps.length > 0 && h('div', { className: 'pg-wf-children' },
              traceSteps.map((step, i) => {
                const nid = `step:${i}`;
                return h('button', {
                  key: nid,
                  type: 'button',
                  className: `pg-wf-step ${selectedNodeId === nid ? 'is-active' : ''}`,
                  onClick: () => setSelectedNodeId(nid),
                },
                  h('span', { className: 'pg-step-idx pg-mono' }, `${i + 1}`),
                  h('div', { className: 'pg-step-body' },
                    h('div', { className: 'pg-step-top' },
                      h('span', { className: 'pg-step-title' }, step.title),
                      step.usage && h('span', { className: 'pg-step-tok pg-mono' }, formatTokensPair(step.usage)),
                    ),
                    step.summary && h('div', { className: 'pg-step-preview' }, step.summary),
                  ),
                );
              }),
              detail.trace?.truncated && h('div', { className: 'pg-wf-note' },
                detail.trace.truncatedByBytes ? t('traceByteCapped') : t('traceTruncated'),
                !detail.trace.truncatedByBytes && detail.trace?.file && h('button', { type: 'button', className: 'pg-text-link', onClick: () => openEvidencePath(detail.trace.file) }, t('openRawFile')),
              ),
            ),

            // Render recorded Verifier checks under Verifier stage
            span.stageKey === 'verifier' && checks.length > 0 && h('div', { className: 'pg-wf-children' },
              checks.map((chk, i) => {
                const nid = `check:${i}`;
                return h('button', {
                  key: nid,
                  type: 'button',
                  className: `pg-wf-check ${selectedNodeId === nid ? 'is-active' : ''}`,
                  onClick: () => setSelectedNodeId(nid),
                },
                  h(Icons.checkCircle, { size: 13, className: 'pg-tone-success' }),
                  h('span', { className: 'pg-mono' }, chk),
                );
              }),
            ),
          )),

          // If trace steps exist without a matching agent span, render them directly
          traceSteps.length > 0 && !waterfall.spans.some(s => s.stageKey === 'agent') && h('div', { className: 'pg-wf-section' },
            h('div', { className: 'pg-sublabel pg-wf-sec-head' }, `${t('traceSteps')} (${traceSteps.length})`),
            traceSteps.map((step, i) => {
              const nid = `step:${i}`;
              return h('button', {
                key: nid,
                type: 'button',
                className: `pg-wf-step ${selectedNodeId === nid ? 'is-active' : ''}`,
                onClick: () => setSelectedNodeId(nid),
              },
                h('span', { className: 'pg-step-idx pg-mono' }, `${i + 1}`),
                h('div', { className: 'pg-step-body' },
                  h('span', { className: 'pg-step-title' }, step.title),
                  step.summary && h('div', { className: 'pg-step-preview' }, step.summary),
                ),
              );
            }),
          ),

          detail.trace && !traceSteps.length && detail.trace.truncatedByBytes && h('p', { className: 'pg-wf-note' }, t('traceByteCapped')),
          !detail.trace && h('p', { className: 'pg-wf-note' }, t('noTraceSteps')),
        ),
      ),

      // Right Structured Node Inspector
      h('div', { className: 'pg-node-inspector' },
        selectedNode ? h(React.Fragment, null,
          h('div', { className: 'pg-pane-head' },
            h('div', { className: 'pg-pane-title-row' },
              h('strong', null, selectedNode.title),
              selectedNode.subtitle && h('span', { className: 'pg-mono-tag' }, selectedNode.subtitle),
            ),
            selectedNode.rawFile && h('button', {
              type: 'button',
              className: 'pg-btn pg-btn-ghost pg-btn-xs',
              onClick: () => openEvidencePath(selectedNode.rawFile),
            }, h(Icons.external, { size: 12 }), h('span', null, t('openRawFile'))),
          ),
          h('dl', { className: 'pg-node-meta' },
            selectedNode.timestamp && h('div', null, h('dt', null, t('started')), h('dd', { className: 'pg-mono' }, formatDateTime(selectedNode.timestamp))),
            selectedNode.startMs && h('div', null, h('dt', null, t('started')), h('dd', { className: 'pg-mono' }, formatDateTime(selectedNode.startMs))),
            selectedNode.durationMs != null && h('div', null, h('dt', null, t('latency')), h('dd', { className: 'pg-mono' }, formatDurationMs(selectedNode.durationMs))),
            selectedNode.toolName && h('div', null, h('dt', null, 'Tool'), h('dd', { className: 'pg-mono' }, selectedNode.toolName)),
            selectedNode.usage && h('div', null, h('dt', null, t('tokens')), h('dd', { className: 'pg-mono' }, formatTokensPair(selectedNode.usage))),
            selectedNode.usage?.cacheTokens != null && h('div', null, h('dt', null, t('cacheTokens')), h('dd', { className: 'pg-mono' }, formatNumber(selectedNode.usage.cacheTokens))),
          ),
          selectedNode.summary && h('div', { className: 'pg-node-summary' }, selectedNode.summary),
          h(JsonPayload, { data: selectedNode.payload, t }),
        ) : h('div', { className: 'pg-empty-block' }, t('selectNodeHint')),
      ),
    ),

    // TAB 2: Verifier & Grading
    detail && inspectorTab === 'verifier' && run.regradeMode === 'threshold' && h('div', { className: 'pg-banner pg-banner-info' },
      `${t('thresholdOnly')} · ${run.rule.key} = ${run.reward} · ${t('threshold')} ${run.sourceRule.threshold} → ${run.rule.threshold} · ${t(run.status)}`),
    detail && inspectorTab === 'verifier' && run.regradeMode !== 'threshold' && h('div', { className: 'pg-verifier-grid' },
      h('section', { className: 'pg-panel-box' },
        h('h3', { className: 'pg-spec-title' }, t('verifierTab')),
        h('dl', { className: 'pg-kv-list' },
          h('div', null, h('dt', null, t('currentRule')), h('dd', { className: 'pg-mono' }, `${detail.rule.key} ≥ ${detail.rule.threshold}`)),
          h('div', null, h('dt', null, t('status')), h('dd', null, h(StatusPill, { status: detail.status, phase: detail.phase, t }))),
          h('div', null, h('dt', null, t('execution')), h('dd', null, t(detail.executionStatus || detail.status))),
          h('div', null, h('dt', null, t('verifierMode')), h('dd', { className: 'pg-mono' }, detail.verifierMode ? String(detail.verifierMode) : t('unknown'))),
          h('div', null, h('dt', null, t('harborVersion')), h('dd', { className: 'pg-mono' }, detail.harborVersion || t('unknown'))),
        ),
        detail.resultSummary?.rewards && Object.keys(detail.resultSummary.rewards).length > 0 && h('div', { className: 'pg-sub-section' },
          h('h4', { className: 'pg-sublabel' }, t('allRewards')),
          h('dl', { className: 'pg-kv-list' },
            Object.entries(detail.resultSummary.rewards).map(([k, v]) =>
              h('div', { key: k }, h('dt', { className: 'pg-mono' }, k), h('dd', { className: 'pg-mono' }, String(v))),
            ),
          ),
        ),
        detail.resultSummary?.agentMetadata && Object.keys(detail.resultSummary.agentMetadata).length > 0 && h('div', { className: 'pg-sub-section' },
          h('h4', { className: 'pg-sublabel' }, t('agentMeta')),
          h('dl', { className: 'pg-kv-list' },
            Object.entries(detail.resultSummary.agentMetadata).map(([k, v]) =>
              h('div', { key: k }, h('dt', { className: 'pg-mono' }, k), h('dd', { className: 'pg-mono pg-break' }, v == null ? '—' : String(v))),
            ),
          ),
        ),
      ),

      h('section', { className: 'pg-panel-box' },
        h('div', { className: 'pg-pane-head' },
          h('h3', { className: 'pg-spec-title' }, `${t('verifierChecks')} (${checks.length})`),
          detail.verification?.file && h('button', {
            type: 'button',
            className: 'pg-btn pg-btn-ghost pg-btn-xs',
            onClick: () => openEvidencePath(detail.verification.file),
          }, h(Icons.external, { size: 12 }), h('span', null, detail.verification.file.split('/').pop())),
        ),
        detail.verification?.reason && h('div', { className: 'pg-banner pg-banner-err' },
          h(Icons.xCircle, { size: 15 }),
          h('span', null, detail.verification.reason),
        ),
        checks.length > 0
          ? h('ul', { className: 'pg-checks-list' },
              checks.map((chk, i) => h('li', { key: i },
                h(Icons.checkCircle, { size: 14, className: 'pg-tone-success' }),
                h('span', { className: 'pg-mono' }, chk),
              )),
            )
          : h('p', { className: 'pg-muted' }, t('noChecksRecorded')),

        evidenceMeta.filter(f => f.category === 'verifier').length > 0 && h('div', { className: 'pg-sub-section' },
          h('h4', { className: 'pg-sublabel' }, t('categoryVerifier')),
          h('div', { className: 'pg-file-links' },
            evidenceMeta.filter(f => f.category === 'verifier').map(f => h('button', {
              key: f.path,
              type: 'button',
              className: 'pg-btn pg-btn-ghost pg-btn-xs',
              onClick: () => openEvidencePath(f.path),
            }, h(Icons.file, { size: 12 }), h('span', { className: 'pg-mono' }, f.path.split('/').slice(-2).join('/')))),
          ),
        ),
      ),
    ),

    // TAB 3: Multi-stream Console & Logs
    detail && inspectorTab === 'logs' && h('div', { className: 'pg-logs-pane' },
      h('div', { className: 'pg-toolbar pg-toolbar-wrap' },
        h('div', { className: 'pg-stream-tabs' },
          h('button', {
            type: 'button',
            className: `pg-chip-tab ${logStream === '__console__' ? 'is-active' : ''}`,
            onClick: () => handleSelectLogStream('__console__'),
          }, t('console')),
          logFiles.map(f => h('button', {
            key: f.path,
            type: 'button',
            className: `pg-chip-tab pg-mono ${logStream === f.path ? 'is-active' : ''}`,
            onClick: () => handleSelectLogStream(f.path),
            title: f.path,
          }, f.path.split('/').slice(-2).join('/'))),
        ),
        h('div', { className: 'pg-log-tools' },
          h('div', { className: 'pg-search-box pg-search-sm' },
            h(Icons.search, { size: 13 }),
            h('input', {
              type: 'search',
              value: logFilter,
              onChange: (e) => setLogFilter(e.target.value),
              placeholder: t('searchLog'),
              'aria-label': t('searchLog'),
            }),
          ),
          logMatchCount != null && h('span', { className: 'pg-muted pg-mono' }, `${logMatchCount} ${t('linesMatched')}`),
          h('label', { className: 'pg-check-inline' },
            h('input', { type: 'checkbox', checked: logWrap, onChange: (e) => setLogWrap(e.target.checked) }),
            h('span', null, t('wrapLines')),
          ),
          h(CopyButton, { text: activeLogText, t }),
        ),
      ),
      logStream !== '__console__' && evidenceFile === logStream && evidenceError
        ? h('div', { className: 'pg-banner pg-banner-err' }, h(Icons.xCircle, { size: 15 }), h('span', null, evidenceError))
        : h(CodeViewer, {
            key: logStream,
            text: activeLogText,
            follow: active && !logFilter.trim() && (logStream === '__console__' || logStream.endsWith('/agent/setup.log')),
            wrap: logWrap,
            filter: logFilter,
            maxHeight: 540,
            emptyText: logStream === '__console__' ? t('waitingLogs') : t('loading'),
            t,
          }),
    ),

    // TAB 4: Evidence & Artifacts File Tree + Viewer
    detail && inspectorTab === 'evidence' && h('div', { className: 'pg-files-split pg-evidence-split' },
      h('nav', { className: 'pg-file-tree', 'aria-label': t('evidence') },
        h('p', { className: 'pg-tree-help' }, t('evidenceHelp')),
        groupedEvidence.map(([cat, list]) => h('div', { key: cat, className: 'pg-tree-group' },
          h('div', { className: 'pg-tree-folder' }, h(Icons.folder, { size: 13 }), h('span', null, categoryLabel(cat))),
          list.map(item => h('button', {
            key: item.path,
            type: 'button',
            className: `pg-tree-file ${evidenceFile === item.path ? 'is-active' : ''}`,
            onClick: () => onLoadEvidence(item.path),
            title: item.path,
          },
            h(Icons.file, { size: 13 }),
            h('span', { className: 'pg-tree-name' }, item.path.split('/').pop()),
            item.bytes != null && h('span', { className: 'pg-tree-size pg-mono' }, formatBytes(item.bytes)),
          )),
        )),
      ),
      h('div', { className: 'pg-file-editor-pane' },
        evidenceFile ? h(React.Fragment, null,
          h('div', { className: 'pg-pane-head' },
            h('div', { className: 'pg-pane-title-row' },
              h('span', { className: 'pg-mono pg-break' }, evidenceFile),
              evidence?.bytes != null && h('span', { className: 'pg-mono-tag' }, formatBytes(evidence.bytes)),
            ),
            h('div', { className: 'pg-pane-tools' },
              h('button', { type: 'button', className: 'pg-btn pg-btn-secondary pg-btn-xs', disabled: busy || active, onClick: () => onDownload(run.id, evidenceFile) }, t('downloadFile')),
              evidenceFile.endsWith('.json') && h('button', {
                type: 'button',
                className: 'pg-btn pg-btn-ghost pg-btn-xs',
                onClick: () => setPrettyMode(v => !v),
              }, prettyMode ? t('rawText') : t('prettyJson')),
              evidence && !evidence.unavailable && h(CopyButton, { text: formattedEvidenceText, t }),
            ),
          ),
          /\.svg$/i.test(evidenceFile) && formattedEvidenceText && h(SvgPreview, { text: formattedEvidenceText, label: evidenceFile, t }),
          evidenceError
            ? h('div', { className: 'pg-banner pg-banner-err' }, h(Icons.xCircle, { size: 15 }), h('span', null, evidenceError))
            : !evidence
              ? h('div', { className: 'pg-empty-block' }, t('loading'))
              : evidence.unavailable
                ? h('div', { className: 'pg-banner pg-banner-warn' }, h(Icons.alert, { size: 15 }), h('span', null, t('fileUnavailable')))
                : h(CodeViewer, { text: formattedEvidenceText, wrap: true, maxHeight: 520, t }),
        ) : h('div', { className: 'pg-empty-block' }, t('chooseFile')),
      ),
    ),
  );
}
