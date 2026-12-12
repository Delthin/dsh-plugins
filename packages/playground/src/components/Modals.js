// Bounded accessible dialogs for launching trials and importing Harbor tasks

export function RunLauncherDialog({
  open,
  state,
  launchTarget,
  busy,
  working,
  hasUnsavedEdits,
  dialogError,
  t,
  onClose,
  onUpdateTarget,
  onConfirmStart,
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [budgetConfirmed, setBudgetConfirmed] = useState(false);

  const task = state?.tasks.find(x => x.id === launchTarget.taskId) || state?.tasks[0];
  const version = task?.versions.find(v => v.id === launchTarget.versionId) || task?.versions.at(-1);
  const rerunSource = launchTarget.rerunOf ? state?.runs.find(r => r.id === launchTarget.rerunOf) : null;
  const effective = rerunSource?.settings || state?.settings;
  const route = effective?.provider === 'host' ? effective.hostProvider : effective?.provider || 'deepseek-official';
  const agent = launchTarget.agent || 'oracle';

  useEffect(() => {
    setConfirmed(false);
    setBudgetConfirmed(false);
  }, [open, launchTarget.taskId, launchTarget.versionId, launchTarget.agent, launchTarget.rerunOf, state?.revision]);

  if (!open || !state || !task || !version) return null;

  const canSubmit = !busy && !working && !hasUnsavedEdits && confirmed && (agent !== 'dsh' || budgetConfirmed);

  const runners = [
    { key: 'oracle', title: t('oracle'), desc: t('oracleDesc') },
    { key: 'nop', title: t('nop'), desc: t('nopDesc') },
    { key: 'dsh', title: t('dsh'), desc: t('dshDesc') },
  ];

  return h(BoundedDialog, {
    open,
    onClose,
    title: rerunSource ? t('rerun') : t('newRun'),
    subtitle: `${task.title} · ${version.label} · ${version.rule.key} ≥ ${version.rule.threshold}`,
    width: 600,
    footer: h('div', { className: 'pg-btn-group pg-dialog-foot-row' },
      rerunSource && h('button', {
        type: 'button',
        className: 'pg-btn pg-btn-ghost',
        onClick: () => onUpdateTarget({ ...launchTarget, rerunOf: null }),
      }, t('clearRerun')),
      h('div', { className: 'pg-spacer' }),
      h('button', { type: 'button', className: 'pg-btn pg-btn-ghost', onClick: onClose }, t('cancelAction')),
      h('button', {
        type: 'button',
        className: 'pg-btn pg-btn-primary',
        disabled: !canSubmit,
        onClick: () => onConfirmStart({
          taskId: task.id,
          versionId: version.id,
          agent,
          confirm: confirmed,
          budgetConfirmed,
          rerunOf: launchTarget.rerunOf || null,
        }),
      }, h(Icons.play, { size: 13 }), h('span', null, t('start'))),
    ),
  },
    dialogError && h('div', { role: 'alert', className: 'pg-banner pg-banner-err' },
      h(Icons.xCircle, { size: 15 }),
      h('span', null, dialogError),
    ),
    rerunSource && h('div', { className: 'pg-banner pg-banner-info' },
      h(Icons.rerun, { size: 15 }),
      h('span', null, `${t('rerunSnapshot')} (#${shortId(rerunSource.id)})`),
    ),

    // Task & Version selectors (locked when rerunning exact snapshot)
    h('div', { className: 'pg-field-grid-2' },
      h('label', { className: 'pg-field' },
        h('span', null, t('task')),
        h('select', {
          value: task.id,
          disabled: Boolean(rerunSource),
          onChange: (e) => {
            const nextTask = state.tasks.find(x => x.id === e.target.value);
            onUpdateTarget({ ...launchTarget, taskId: nextTask.id, versionId: nextTask.versions.at(-1).id });
          },
        }, state.tasks.map(item => h('option', { key: item.id, value: item.id }, item.title))),
      ),
      h('label', { className: 'pg-field' },
        h('span', null, t('version')),
        h('select', {
          value: version.id,
          disabled: Boolean(rerunSource),
          onChange: (e) => onUpdateTarget({ ...launchTarget, versionId: e.target.value }),
        }, task.versions.map(v => h('option', { key: v.id, value: v.id }, `${v.label} (${v.rule.key} ≥ ${v.rule.threshold})`))),
      ),
    ),

    // Runner selection cards
    h('div', { className: 'pg-field' },
      h('span', null, t('runner')),
      h('div', { className: 'pg-runner-cards', role: 'radiogroup', 'aria-label': t('runner') },
        runners.map(item => h('button', {
          key: item.key,
          type: 'button',
          role: 'radio',
          disabled: Boolean(rerunSource),
          'aria-checked': agent === item.key,
          className: `pg-runner-card ${agent === item.key ? 'is-selected' : ''}`,
          onClick: () => onUpdateTarget({ ...launchTarget, agent: item.key }),
        },
          h('div', { className: 'pg-runner-card-head' },
            h(RunnerIcon, { agent: item.key, size: 15 }),
            h('strong', null, item.title),
          ),
          h('p', { className: 'pg-muted pg-xs' }, item.desc),
        )),
      ),
    ),

    // Scope and DSH guardrails
    h('p', { className: 'pg-muted pg-xs' }, agent === 'dsh' ? t('dshScope') : t('calibrationRun')),

    agent === 'dsh' && effective && h('div', { className: 'pg-dsh-confirm-box' },
      h('dl', { className: 'pg-kv-inline' },
        h('div', null, h('dt', null, t('provider')), h('dd', { className: 'pg-mono' }, `${route}${effective.baseURL ? ` (${effective.baseURL})` : ''}`)),
        h('div', null, h('dt', null, t('model')), h('dd', { className: 'pg-mono' }, effective.model)),
        effective.provider === 'host' && h('div', null, h('dt', null, t('maxTokens')), h('dd', { className: 'pg-mono' }, effective.maxTokens)),
        h('div', null, h('dt', null, t('timeout')), h('dd', { className: 'pg-mono' }, `${effective.timeout}s`)),
        h('div', null, h('dt', null, t('budget')), h('dd', { className: 'pg-mono' }, `$${effective.budget}`)),
      ),
      h('div', { className: 'pg-banner pg-banner-warn' },
        h(Icons.alert, { size: 15 }),
        h('span', null, t('budgetScope')),
      ),
      h('label', { className: 'pg-check-box' },
        h('input', { type: 'checkbox', checked: budgetConfirmed, onChange: (e) => setBudgetConfirmed(e.target.checked) }),
        h('span', null, t('budgetConfirm')),
      ),
    ),

    h('label', { className: 'pg-check-box' },
      h('input', { type: 'checkbox', checked: confirmed, onChange: (e) => setConfirmed(e.target.checked) }),
      h('span', null, `${t('confirmRun')} ${task.title} / ${version.label} / ${t(agent)}`),
    ),

    hasUnsavedEdits && h('div', { className: 'pg-banner pg-banner-warn' }, h(Icons.alert, { size: 15 }), h('span', null, t('unsaved'))),
    working && h('div', { className: 'pg-banner pg-banner-warn' }, h(Icons.clock, { size: 15 }), h('span', null, t('oneRun'))),
  );
}

export function ImportTaskDialog({ open, busy, dialogError, t, onClose, onImport }) {
  const [title, setTitle] = useState('');
  const [path, setPath] = useState('');

  useEffect(() => {
    if (!open) { setTitle(''); setPath(''); }
  }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !path.trim()) return;
    const ok = await onImport({ title: title.trim(), path: path.trim() });
    if (ok) onClose();
  };

  return h(BoundedDialog, {
    open,
    onClose,
    title: t('importTask'),
    width: 520,
    footer: h('div', { className: 'pg-btn-group pg-dialog-foot-row' },
      h('div', { className: 'pg-spacer' }),
      h('button', { type: 'button', className: 'pg-btn pg-btn-ghost', onClick: onClose }, t('cancelAction')),
      h('button', {
        type: 'button',
        className: 'pg-btn pg-btn-primary',
        disabled: busy || !title.trim() || !path.trim(),
        onClick: submit,
      }, h(Icons.upload, { size: 13 }), h('span', null, t('importTask'))),
    ),
  },
    dialogError && h('div', { role: 'alert', className: 'pg-banner pg-banner-err' },
      h(Icons.xCircle, { size: 15 }),
      h('span', null, dialogError),
    ),
    h('form', { onSubmit: submit, className: 'pg-import-form' },
      h('label', { className: 'pg-field' },
        h('span', null, t('taskName')),
        h('input', {
          required: true,
          value: title,
          onChange: (e) => setTitle(e.target.value),
          placeholder: 'e.g. Fix cache invalidation pipeline',
        }),
      ),
      h('label', { className: 'pg-field' },
        h('span', null, t('taskPath')),
        h('input', {
          required: true,
          className: 'pg-mono',
          value: path,
          onChange: (e) => setPath(e.target.value),
          placeholder: '/absolute/path/to/harbor-task',
        }),
      ),
      h('div', { className: 'pg-banner pg-banner-warn' },
        h(Icons.alert, { size: 15 }),
        h('span', null, t('importTrust')),
      ),
    ),
  );
}

export function RegradeDialog({ state, source, busy, t, error, onClose, onSubmit }) {
  const [mode, setMode] = useState('verifier');
  const [threshold, setThreshold] = useState(String(source.rule.threshold));
  const [versionId, setVersionId] = useState(source.versionId);
  const [confirmed, setConfirmed] = useState(false);
  const task = state.tasks.find(item => item.id === source.taskId);
  const target = task.versions.find(v => v.id === versionId);
  const useReward = mode === 'threshold';
  const valid = !useReward || (threshold !== '' && Number.isFinite(Number(threshold)) && Number(threshold) !== source.rule.threshold);
  const rule = useReward ? { key: source.rule.key, threshold: Number(threshold) } : target.rule;
  useEffect(() => setConfirmed(false), [mode, versionId, threshold, state.revision]);
  return h(BoundedDialog, { open: true, onClose, title: t('regrade'), subtitle: `${source.title} · ${source.versionLabel} · #${shortId(source.id)}`,
    footer: h('div', { className: 'pg-btn-group' },
      h('button', { type: 'button', className: 'pg-btn pg-btn-secondary', onClick: onClose }, t('cancelAction')),
      h('button', { type: 'button', className: 'pg-btn pg-btn-primary', disabled: busy || !valid || !confirmed, onClick: () => onSubmit({
        action: 'regrade', mode, runId: source.id, versionId: useReward ? source.versionId : versionId, threshold: rule.threshold, confirm: true, expectedRevision: state.revision,
      }) }, t('regrade'))),
  },
    h('div', { className: 'pg-segmented' }, ['verifier', 'threshold'].map(v => h('button', { key: v, type: 'button', 'aria-pressed': mode === v,
      className: `pg-seg-btn ${mode === v ? 'is-active' : ''}`, onClick: () => setMode(v) }, t(v === 'threshold' ? 'thresholdOnly' : 'runVerifier')))),
    h('div', null, `${t('sourceRun')}: ${source.rule.key} = ${source.reward} · ${t('threshold')} ${source.rule.threshold} · ${t(source.status)}`),
    useReward ? h('label', { className: 'pg-field' }, h('span', null, t('newThreshold')),
      h('input', { type: 'number', step: 'any', value: threshold, onChange: e => setThreshold(e.target.value) }))
      : h('label', { className: 'pg-field' }, h('span', null, t('verifierVersion')),
        h('select', { value: versionId, onChange: e => setVersionId(e.target.value) }, task.versions.map(v => h('option', { key: v.id, value: v.id }, `${v.label} · ${v.rule.key} ≥ ${v.rule.threshold}`)))),
    h('div', { className: 'pg-muted' }, useReward ? (valid ? `${rule.key} ≥ ${rule.threshold} · ${t(source.reward >= rule.threshold ? 'passed' : 'failed')}` : t('changeThreshold')) : t('regradeHelp')),
    h('label', { className: 'pg-check-box' }, h('input', { type: 'checkbox', checked: confirmed, onChange: e => setConfirmed(e.target.checked) }), t('confirmRegrade')),
    error && h('div', { role: 'alert', className: 'pg-banner pg-banner-err' }, error),
  );
}
