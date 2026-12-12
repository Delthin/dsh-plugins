// Main DSH Playground Evaluation Studio entrypoint
// Assembled by scripts/build.mjs into client.js

function Page() {
  useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot());
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [busy, setBusy] = useState(false);

  const [tab, setTab] = useState('tasks');
  const [taskId, setTaskId] = useState('');
  const [versionId, setVersionId] = useState('');

  // Task file & immutable version editor state
  const [instruction, setInstruction] = useState('');
  const [taskTomlText, setTaskTomlText] = useState('');
  const [file, setFile] = useState('instruction.md');
  const [fileText, setFileText] = useState('');
  const [original, setOriginal] = useState('');
  const [edits, setEdits] = useState({});
  const [label, setLabel] = useState('');
  const [versionNote, setVersionNote] = useState('');
  const [ruleKey, setRuleKey] = useState('reward');
  const [threshold, setThreshold] = useState(1);

  // Run inspector & compare state
  const [runId, setRunId] = useState('');
  const [detail, setDetail] = useState(null);
  const [evidence, setEvidence] = useState(null);
  const [evidenceFile, setEvidenceFile] = useState('');
  const [evidenceError, setEvidenceError] = useState('');
  const [compareIds, setCompareIds] = useState([]);
  const [experimentSelection, setExperimentSelection] = useState(null);
  const [regrade, setRegrade] = useState(null);
  const [pair, setPair] = useState(null);
  const openExperiment = selection => { setExperimentSelection(selection); setTab('experiments'); };

  // Runtime settings & probes
  const [deps, setDeps] = useState(null);
  const [settings, setSettings] = useState(null);

  // Modals
  const [importOpen, setImportOpen] = useState(false);
  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [launchTarget, setLaunchTarget] = useState({ taskId: '', versionId: '', agent: 'oracle', rerunOf: null });

  // Request-ownership & latest-selection refs to prevent stale async responses overwriting newer views
  const taskIdRef = useRef(taskId);
  taskIdRef.current = taskId;
  const versionIdRef = useRef(versionId);
  versionIdRef.current = versionId;
  const runIdRef = useRef(runId);
  runIdRef.current = runId;
  const evidenceFileRef = useRef(evidenceFile);
  evidenceFileRef.current = evidenceFile;
  const detailGenRef = useRef(0);
  const evidenceGenRef = useRef(0);
  const detailStatusRef = useRef('');
  const initializedRef = useRef(false);
  const latestRevRef = useRef(-1);

  // Live clock ticking only when a trial is active
  const [nowMs, setNowMs] = useState(() => Date.now());
  const activeRun = state?.runs.find(r => isActiveStatus(r.status)) || null;
  const activeFingerprint = state?.fingerprints.find(item => isActiveStatus(item.status));
  const working = Boolean(activeRun || activeFingerprint || state?.experiments.some(e => e.status === 'running'));

  useEffect(() => {
    if (!working) return;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [working]);

  const task = state?.tasks.find(x => x.id === taskId) || state?.tasks[0] || null;
  const version = task?.versions.find(v => v.id === versionId) || task?.versions.at(-1) || null;

  const isRuleDirty = Boolean(version && (
    ruleKey.trim() !== version.rule.key
    || String(threshold ?? '').trim() === ''
    || Number(threshold) !== version.rule.threshold
  ));
  const hasUnsavedEdits = Object.keys(edits).length > 0 || isRuleDirty;

  // Hydrate initial task selection & runtime settings on the first successful snapshot; reject stale lower revisions
  const applySnapshot = useCallback((s) => {
    if (typeof s?.revision === 'number' && s.revision < latestRevRef.current) return;
    if (typeof s?.revision === 'number' && s.revision > latestRevRef.current) latestRevRef.current = s.revision;
    setState(s);
    if (!initializedRef.current) {
      initializedRef.current = true;
      setSettings(s.settings);
      if (s.tasks.length) {
        const first = taskGroups(s.tasks)[0][1][0];
        setTaskId(prev => prev || first.id);
        setVersionId(prev => prev || first.versions.at(-1)?.id || '');
      }
    }
  }, []);

  const fetchDetailOwned = useCallback(async (targetRunId, signal) => {
    if (!targetRunId || runIdRef.current !== targetRunId) return null;
    const gen = ++detailGenRef.current;
    const result = await api({ action: 'detail', runId: targetRunId }, signal);
    if (gen !== detailGenRef.current || runIdRef.current !== targetRunId) return null;
    setDetail(result);
    return result;
  }, []);

  const fetchEvidenceOwned = useCallback(async (targetRunId, targetFile, signal) => {
    if (!targetRunId || !targetFile || runIdRef.current !== targetRunId || evidenceFileRef.current !== targetFile) return null;
    const gen = ++evidenceGenRef.current;
    try {
      const result = await api({ action: 'evidence', runId: targetRunId, file: targetFile }, signal);
      if (gen !== evidenceGenRef.current || runIdRef.current !== targetRunId || evidenceFileRef.current !== targetFile) return null;
      setEvidenceError('');
      setEvidence(result);
      return result;
    } catch (e) {
      if (e.name !== 'AbortError' && gen === evidenceGenRef.current && runIdRef.current === targetRunId && evidenceFileRef.current === targetFile) {
        setEvidenceError(e.message || t('evidenceLoadError'));
      }
      throw e;
    }
  }, []);

  const request = async (fn, { inDialog = false } = {}) => {
    setBusy(true);
    if (inDialog) setDialogError('');
    else { setError(''); setNotice(''); }
    try {
      return await fn();
    } catch (e) {
      if (e.name !== 'AbortError') {
        if (inDialog) setDialogError(e.message);
        else setError(e.message);
      }
      return false;
    } finally {
      setBusy(false);
    }
  };

  // Initial load
  useEffect(() => {
    const abort = new AbortController();
    api({ action: 'state' }, abort.signal)
      .then(applySnapshot)
      .catch(e => { if (e.name !== 'AbortError') setError(e.message); });
    return () => abort.abort();
  }, [applySnapshot]);

  // Periodic background sync (faster when a run is active; fetches final evidence snapshot once on completion)
  useEffect(() => {
    const abort = new AbortController();
    let timer;
    const intervalMs = working ? 2000 : 6000;
    const poll = async () => {
      try {
        const nextState = await api({ action: 'state' }, abort.signal);
        applySnapshot(nextState, { fromPoll: true });
        const currentRunId = runIdRef.current;
        if (currentRunId) {
          const prevStatus = detailStatusRef.current;
          const current = await fetchDetailOwned(currentRunId, abort.signal);
          if (current && runIdRef.current === currentRunId) {
            const wasActive = isActiveStatus(prevStatus);
            const isNowActive = isActiveStatus(current.status);
            const currentEvFile = evidenceFileRef.current;
            if (currentEvFile && (isNowActive || (wasActive && !isNowActive))) {
              const ev = await fetchEvidenceOwned(currentRunId, currentEvFile, abort.signal);
              if (ev || isNowActive) detailStatusRef.current = current.status;
            } else {
              detailStatusRef.current = current.status;
            }
          }
        }
      } catch (e) {
        if (e.name !== 'AbortError') setError(e.message);
      }
      if (!abort.signal.aborted) timer = setTimeout(poll, intervalMs);
    };
    timer = setTimeout(poll, intervalMs);
    return () => { abort.abort(); clearTimeout(timer); };
  }, [working, applySnapshot, fetchDetailOwned, fetchEvidenceOwned]);

  // Load instruction.md & task.toml when task or version changes
  useEffect(() => {
    setEdits({});
    setLabel('');
    setVersionNote('');
    setFile('instruction.md');
    if (version) {
      setRuleKey(version.rule.key);
      setThreshold(version.rule.threshold);
    }
    setInstruction('');
    setTaskTomlText('');
    if (!taskId || !versionId) return;
    const abort = new AbortController();
    api({ action: 'taskFile', taskId, versionId, file: 'instruction.md' }, abort.signal)
      .then(val => setInstruction(val.text))
      .catch(e => { if (e.name !== 'AbortError') setError(e.message); });
    api({ action: 'taskFile', taskId, versionId, file: 'task.toml' }, abort.signal)
      .then(val => setTaskTomlText(val.text))
      .catch(() => { /* optional metadata file */ });
    return () => abort.abort();
  }, [taskId, versionId]);

  // Load currently selected task file for Files & Versions tab
  const editsRef = useRef(edits);
  editsRef.current = edits;
  useEffect(() => {
    if (!taskId || !versionId || !file) return;
    const abort = new AbortController();
    setFileText('');
    setOriginal('');
    api({ action: 'taskFile', taskId, versionId, file }, abort.signal)
      .then(val => {
        setOriginal(val.text);
        setFileText(Object.hasOwn(editsRef.current, file) ? editsRef.current[file] : val.text);
      })
      .catch(e => { if (e.name !== 'AbortError') setError(e.message); });
    return () => abort.abort();
  }, [taskId, versionId, file]);

  // Load selected run detail with strict generation ownership
  useEffect(() => {
    detailGenRef.current++;
    evidenceGenRef.current++;
    detailStatusRef.current = '';
    setEvidenceError('');
    if (!runId) { setDetail(null); setEvidence(null); setEvidenceFile(''); return; }
    const abort = new AbortController();
    setDetail(null);
    setEvidence(null);
    setEvidenceFile('');
    fetchDetailOwned(runId, abort.signal)
      .then(res => { if (res) detailStatusRef.current = res.status; })
      .catch(e => { if (e.name !== 'AbortError') setError(e.message); });
    return () => abort.abort();
  }, [runId, fetchDetailOwned]);

  const handleSelectTask = (item) => {
    if (hasUnsavedEdits && !window.confirm(t('discard'))) return;
    setTaskId(item.id);
    setVersionId(item.versions.at(-1)?.id || '');
    setTab('tasks');
  };

  const handleSelectVersion = (nextVerId) => {
    if (hasUnsavedEdits && !window.confirm(t('discard'))) return;
    setVersionId(nextVerId);
  };

  const handleChangeFileText = (value) => {
    setFileText(value);
    setEdits(old => {
      const next = { ...old };
      if (value === original) delete next[file];
      else next[file] = value;
      return next;
    });
  };

  const handleDiscardEdits = () => {
    setEdits({});
    setFileText(original);
    setLabel('');
    setVersionNote('');
    if (version) {
      setRuleKey(version.rule.key);
      setThreshold(version.rule.threshold);
    }
  };

  const handleSaveVersion = () => request(async () => {
    const thresholdStr = String(threshold ?? '').trim();
    const thresholdNum = thresholdStr === '' ? NaN : Number(thresholdStr);
    if (!Number.isFinite(thresholdNum) || !ruleKey.trim()) throw new Error(t('threshold'));
    const targetTaskId = taskId;
    const targetVersionId = versionId;
    const s = await api({
      action: 'version',
      taskId: targetTaskId,
      versionId: targetVersionId,
      label,
      note: versionNote.trim() || undefined,
      edits,
      rule: { key: ruleKey.trim(), threshold: thresholdNum },
      expectedRevision: state.revision,
    });
    applySnapshot(s);
    if (taskIdRef.current === targetTaskId && versionIdRef.current === targetVersionId) {
      const updatedTask = s.tasks.find(x => x.id === targetTaskId);
      if (updatedTask) setVersionId(updatedTask.versions.at(-1).id);
    }
    setNotice(t('versionSaved'));
    return true;
  });

  const openRunDialog = (opts = {}) => {
    setDialogError('');
    setLaunchTarget({
      taskId: opts.taskId || task?.id || state?.tasks[0]?.id || '',
      versionId: opts.versionId || version?.id || state?.tasks[0]?.versions.at(-1)?.id || '',
      agent: opts.agent || 'oracle',
      rerunOf: opts.rerunOf || null,
    });
    setRunDialogOpen(true);
  };

  const handleConfirmStart = (payload) => request(async () => {
    const s = await api({
      action: 'start',
      taskId: payload.taskId,
      versionId: payload.versionId,
      agent: payload.agent,
      confirm: payload.confirm,
      budgetConfirmed: payload.budgetConfirmed,
      expectedRevision: state.revision,
      rerunOf: payload.rerunOf,
    });
    applySnapshot(s);
    setRunDialogOpen(false);
    setRunId(s.runs[0].id);
    setTab('runs');
    return true;
  }, { inDialog: true });

  const handleStopRun = (targetRunId) => request(async () => {
    const s = await api({ action: 'stop', runId: targetRunId });
    applySnapshot(s);
    if (runIdRef.current === targetRunId) {
      const prevStatus = detailStatusRef.current;
      const d = await fetchDetailOwned(targetRunId);
      if (d && runIdRef.current === targetRunId) {
        const currentEvFile = evidenceFileRef.current;
        if (currentEvFile && isActiveStatus(prevStatus) && !isActiveStatus(d.status)) {
          const ev = await fetchEvidenceOwned(targetRunId, currentEvFile);
          if (ev) detailStatusRef.current = d.status;
        } else if (isActiveStatus(d.status) || !currentEvFile) {
          detailStatusRef.current = d.status;
        }
      }
    }
    return true;
  });

  const handleRerun = (run) => {
    openRunDialog({
      taskId: run.taskId,
      versionId: run.versionId,
      agent: run.agent,
      rerunOf: run.id,
    });
  };

  const handleInspectRun = (targetRunId) => {
    setRunId(targetRunId);
    setTab('runs');
  };

  const handleLoadEvidence = (targetFile) => {
    setEvidenceFile(targetFile);
    evidenceFileRef.current = targetFile;
    setEvidence(null);
    setEvidenceError('');
    evidenceGenRef.current++;
    const currentRunId = runIdRef.current;
    if (!targetFile || !currentRunId) return;
    fetchEvidenceOwned(currentRunId, targetFile).catch(() => { /* shown via evidenceError */ });
  };

  const handleDownload = (targetRunId, targetFile) => request(async () => {
    const response = await fetch('/api/playground-88e8a75e', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'download', runId: targetRunId, ...(targetFile ? { file: targetFile } : {}) }) });
    if (!response.ok) { const result = await response.json(); throw new Error(result.error || `HTTP ${response.status}`); }
    const url = URL.createObjectURL(await response.blob());
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = targetFile ? targetFile.split('/').pop() : `playground-${targetRunId}.zip`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  const handleToggleCompare = (id) => {
    setCompareIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 4 ? [...prev, id] : prev));
  };

  const handleImportTask = ({ title, path }) => request(async () => {
    const s = await api({ action: 'import', path, title });
    applySnapshot(s);
    const added = s.tasks.at(-1);
    if (added) {
      setTaskId(added.id);
      setVersionId(added.versions.at(-1)?.id || '');
      setTab('tasks');
    }
    return true;
  }, { inDialog: true });

  const handleRefresh = () => request(async () => {
    const targetRunId = runIdRef.current;
    const targetEvFile = evidenceFileRef.current;
    const s = await api({ action: 'state' });
    applySnapshot(s);
    if (targetRunId && runIdRef.current === targetRunId) {
      const d = await fetchDetailOwned(targetRunId);
      if (d && runIdRef.current === targetRunId) {
        if (targetEvFile && evidenceFileRef.current === targetEvFile) {
          const ev = await fetchEvidenceOwned(targetRunId, targetEvFile);
          if (ev || isActiveStatus(d.status)) detailStatusRef.current = d.status;
        } else {
          detailStatusRef.current = d.status;
        }
      }
    }
    return true;
  });

  const handleProbe = () => request(async () => {
    setDeps(await api({ action: 'probe' }));
    return true;
  });

  const handleSaveSettings = () => request(async () => {
    const s = await api({
      action: 'configure',
      ...settings,
      timeout: Number(settings.timeout),
      budget: Number(settings.budget),
      contextWindow: Number(settings.contextWindow ?? 32768),
      maxTokens: Number(settings.maxTokens ?? 8192),
    });
    applySnapshot(s);
    setSettings(s.settings);
    setDeps(null);
    setNotice(t('settingsSaved'));
    return true;
  });

  if (!state) {
    return h('section', { className: 'pg pg-loading-shell', 'aria-label': t('title') },
      h('style', null, css),
      h('div', { className: 'pg-loading-card' },
        h(BrandIcon, { size: 24 }),
        h('h1', null, t('title')),
        error ? h('p', { role: 'alert', className: 'pg-tone-error' }, error) : h('p', { role: 'status', className: 'pg-muted' }, t('loading')),
        h('button', { type: 'button', className: 'pg-btn pg-btn-secondary', onClick: handleRefresh, disabled: busy }, t('retry')),
      ),
    );
  }

  // Honest top-level metrics derived strictly from persisted workbench records
  const modelRuns = state.runs.filter(x => x.agent === 'dsh');
  const measuredModel = modelRuns.filter(x => ['passed', 'failed'].includes(x.status));
  const passRateStr = measuredModel.length
    ? `${Math.round((measuredModel.filter(x => x.status === 'passed').length / measuredModel.length) * 100)}% (${measuredModel.length})`
    : t('unmeasured');
  // Calibrated requires negative control (nop) to actually fail and positive control (oracle) to pass on latest version
  const calibratedTasks = state.tasks.filter(item => {
    const lv = item.versions.at(-1)?.id;
    const hasNopFail = state.runs.some(r => r.taskId === item.id && r.versionId === lv && r.agent === 'nop' && r.status === 'failed');
    const hasOraclePass = state.runs.some(r => r.taskId === item.id && r.versionId === lv && r.agent === 'oracle' && r.status === 'passed');
    return hasNopFail && hasOraclePass;
  }).length;

  const navItems = [
    { key: 'tasks', label: t('tasks'), icon: Icons.tasks, count: state.tasks.length },
    { key: 'experiments', label: t('experiments'), icon: Icons.gitBranch },
    { key: 'runs', label: t('runs'), icon: Icons.runs, count: state.runs.length },
    { key: 'compare', label: t('compare'), icon: Icons.compare, count: compareIds.length || null },
    { key: 'fingerprints', label: t('fingerprints'), icon: Icons.fingerprint },
    { key: 'environment', label: t('environment'), icon: Icons.runtime, count: null },
  ];

  return h('section', { className: 'pg', 'aria-label': t('title') },
    h('style', null, css),

    // Single-line Authoritative Studio Header
    h('header', { className: 'pg-topbar' },
      h('div', { className: 'pg-brand' },
        h('span', { className: 'pg-brand-mark' }, h(BrandIcon, { size: 18 })),
        h('h1', { className: 'pg-brand-title' }, t('title')),
      ),
      h('nav', { className: 'pg-nav', 'aria-label': t('navigation') },
        navItems.map(item => h('button', {
          key: item.key,
          type: 'button',
          className: `pg-nav-item ${tab === item.key ? 'is-active' : ''}`,
          'aria-current': tab === item.key ? 'page' : undefined,
          onClick: () => {
            if (item.key === 'runs' && tab === 'runs' && runId) setRunId('');
            if (item.key === 'compare') setPair(null);
            setTab(item.key);
          },
        },
          h(item.icon, { size: 15 }),
          h('span', null, item.label),
          item.count != null && h('span', { className: 'pg-nav-count pg-mono' }, item.count),
        )),
      ),
      h('div', { className: 'pg-topbar-actions' },
        activeRun && h('button', {
          type: 'button',
          className: 'pg-live-pill',
          onClick: () => handleInspectRun(activeRun.id),
          title: `${t('activeRunBanner')}: ${t(activeRun.phase || activeRun.status)}`,
        },
          h('span', { className: 'pg-dot pg-dot-pulse', 'aria-hidden': true }),
          h('span', { className: 'pg-live-text' }, `${t('activeRunBanner')}: ${t(activeRun.phase || activeRun.status)}`),
        ),
        activeFingerprint && tab !== 'fingerprints' && h('button', {
          type: 'button', className: 'pg-live-pill', onClick: () => setTab('fingerprints'),
        }, t('fpRunning')),
        tab !== 'fingerprints' && h('button', {
          type: 'button',
          className: 'pg-btn pg-btn-primary pg-btn-sm',
          disabled: busy || working || hasUnsavedEdits,
          onClick: () => openRunDialog({}),
          title: working ? t('oneRun') : undefined,
        }, h(Icons.play, { size: 12 }), h('span', null, t('launchRun'))),
        h('button', {
          type: 'button',
          className: 'pg-btn pg-btn-ghost pg-btn-sm',
          onClick: () => ctx.layout.selectPanel(null),
        }, h('span', null, t('back'))),
      ),
    ),

    // Compact Inline Metrics Strip
    tab !== 'fingerprints' && h('div', { className: 'pg-kpi-strip' },
      h('div', { className: 'pg-kpi' }, h('span', { className: 'pg-kpi-label' }, t('taskCount')), h('strong', { className: 'pg-mono' }, state.tasks.length)),
      h('div', { className: 'pg-kpi' }, h('span', { className: 'pg-kpi-label' }, t('calibrated')), h('strong', { className: 'pg-mono' }, `${calibratedTasks} / ${state.tasks.length}`)),
      h('div', { className: 'pg-kpi' }, h('span', { className: 'pg-kpi-label' }, t('runCount')), h('strong', { className: 'pg-mono' }, state.runs.length)),
      h('div', { className: 'pg-kpi' }, h('span', { className: 'pg-kpi-label' }, t('modelTrials')), h('strong', { className: 'pg-mono' }, modelRuns.length)),
      h('div', { className: 'pg-kpi' }, h('span', { className: 'pg-kpi-label' }, t('passRate')), h('strong', { className: 'pg-mono' }, passRateStr)),
    ),

    // Transient Alerts
    error && h('div', { role: 'alert', className: 'pg-toast pg-banner pg-banner-err' },
      h(Icons.xCircle, { size: 15 }),
      h('span', null, error),
      h('button', { type: 'button', className: 'pg-icon-btn', onClick: () => setError(''), 'aria-label': t('close') }, h(Icons.close, { size: 13 })),
    ),
    notice && h('div', { role: 'status', className: 'pg-toast pg-banner pg-banner-ok' },
      h(Icons.checkCircle, { size: 15 }),
      h('span', null, notice),
      h('button', { type: 'button', className: 'pg-icon-btn', onClick: () => setNotice(''), 'aria-label': t('close') }, h(Icons.close, { size: 13 })),
    ),

    // Active Workspace Content
    h('main', { className: 'pg-body' },
      tab === 'tasks' && h(TasksView, {
        state,
        task,
        version,
        taskId: task?.id || '',
        versionId: version?.id || '',
        instruction,
        taskTomlText,
        file,
        fileText,
        original,
        edits,
        label,
        versionNote,
        ruleKey,
        threshold,
        busy,
        working,
        t,
        onSelectTask: handleSelectTask,
        onSelectVersion: handleSelectVersion,
        onSelectFile: setFile,
        onChangeFileText: handleChangeFileText,
        onChangeLabel: setLabel,
        onChangeVersionNote: setVersionNote,
        onChangeRuleKey: setRuleKey,
        onChangeThreshold: setThreshold,
        onDiscardEdits: handleDiscardEdits,
        onSaveVersion: handleSaveVersion,
        onOpenImport: () => { setDialogError(''); setImportOpen(true); },
        onOpenRunDialog: openRunDialog,
        onInspectRun: handleInspectRun,
      }),

      tab === 'experiments' && h(ExperimentsView, {
        state, task, version, t, busy: busy || hasUnsavedEdits, working, request, applySnapshot,
        selection: experimentSelection, onSelect: setExperimentSelection, onInspect: handleInspectRun,
        onCompare: ids => { setPair(ids); setCompareIds(ids); setTab('compare'); },
      }),

      tab === 'runs' && h(RunsView, {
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
        onSelectRun: setRunId,
        onClearRun: () => setRunId(''),
        onRefresh: handleRefresh,
        onStopRun: handleStopRun,
        onRerun: handleRerun,
        onExperiment: openExperiment,
        onRegrade: source => { setDialogError(''); setRegrade(source); },
        onToggleCompare: handleToggleCompare,
        onOpenCompare: () => { setPair(null); setTab('compare'); },
        onLoadEvidence: handleLoadEvidence,
        onDownload: handleDownload,
        onOpenRunDialog: openRunDialog,
      }),

      tab === 'compare' && h(CompareView, {
        focusedPair: pair && pair === compareIds,
        onBackToExperiment: () => setTab('experiments'),
        state,
        compareIds,
        api,
        t,
        onSetCompareIds: setCompareIds,
        onToggleCompare: handleToggleCompare,
        onInspectRun: handleInspectRun,
      }),

      tab === 'fingerprints' && h(FingerprintView, {
        state, active: activeFingerprint, t, busy, working, request, applySnapshot, nowMs,
      }),

      tab === 'environment' && h(RuntimeView, {
        deps,
        settings,
        busy,
        t,
        onProbe: handleProbe,
        onChangeSettings: setSettings,
        onSaveSettings: handleSaveSettings,
      }),
    ),

    // Accessible Native Modals
    h(RunLauncherDialog, {
      open: runDialogOpen,
      state,
      launchTarget,
      busy,
      working,
      hasUnsavedEdits,
      dialogError,
      t,
      onClose: () => { setRunDialogOpen(false); setDialogError(''); },
      onUpdateTarget: setLaunchTarget,
      onConfirmStart: handleConfirmStart,
    }),

    regrade && h(RegradeDialog, {
      state, source: regrade, busy: busy || working || hasUnsavedEdits, t, error: dialogError,
      onClose: () => setRegrade(null),
      onSubmit: input => request(async () => {
        const next = await api(input);
        applySnapshot(next); setRegrade(null); handleInspectRun(next.runs[0].id);
      }, { inDialog: true }),
    }),

    h(ImportTaskDialog, {
      open: importOpen,
      busy,
      dialogError,
      t,
      onClose: () => { setImportOpen(false); setDialogError(''); },
      onImport: handleImportTask,
    }),
  );
}
