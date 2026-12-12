function sampleStats(samples) {
  const completed = samples.filter(r => r && !isActiveStatus(r.status));
  const scored = completed.filter(hasGrade);
  const durations = completed.map(r => runElapsedMs(r)).filter(Number.isFinite);
  const cost = completed.length && completed.every(r => Number.isFinite(r.usage?.costUsd))
    ? completed.reduce((sum, r) => sum + r.usage.costUsd, 0) : null;
  return {
    passed: scored.filter(r => r.status === 'passed').length, valid: scored.length,
    unscored: completed.length - scored.length, cost,
    duration: durations.length ? durations.reduce((a, b) => a + b) / durations.length : null,
  };
}

function hasGrade(run) {
  return run && ['passed', 'failed'].includes(run.status) && Number.isFinite(run.reward);
}

// Pair the same trial number, never two independently filtered lists of valid scores.
export function experimentRows(experiment, runs) {
  const byId = new Map(runs.map(run => [run.id, run]));
  return experiment.tasks.map(task => {
    const cells = experiment.models.map((settings, index) => {
      const samples = experiment.slots.filter(s => s.taskId === task.taskId && s.modelIndex === index)
        .map(slot => byId.get(slot.runId));
      return { settings, samples, ...sampleStats(samples) };
    });
    let priority = 4;
    for (const cell of cells.slice(1)) {
      cell.pairs = cell.samples.map((run, i) => {
        const base = cells[0].samples[i];
        let change = 'missingPair';
        if (!run || !base || isActiveStatus(run.status) || isActiveStatus(base.status)) change = 'waitingPair';
        else if (hasGrade(base) && hasGrade(run)) {
          const comparable = base.dshVersion === run.dshVersion && base.harborVersion === run.harborVersion
            && [base, run].every(r => r.versionId === task.versionId && r.taskId === task.taskId
            && r.rule.key === task.rule.key && r.rule.threshold === task.rule.threshold);
          change = !comparable ? 'incomparable' : base.status === run.status ? 'tie' : run.status === 'passed' ? 'improved' : 'regressed';
        }
        priority = Math.min(priority, ['regressed', 'incomparable', 'missingPair', 'improved', 'tie', 'waitingPair'].indexOf(change));
        return { base, run, change };
      });
    }
    return { task, cells, priority };
  }).sort((a, b) => a.priority - b.priority);
}

function modelLabel(settings) {
  return `${settings.hostProvider || settings.provider} / ${settings.model}`;
}

function ExperimentModel({ choice, base, index, change, remove, locked, t }) {
  const native = choice.provider === 'host';
  const { providers, models, routeAvailable, modelAvailable, loading, directory, retry } = useModelDirectory(native && !locked, choice);
  const label = index === 0 ? t('baseModel') : `${t('candidate')} ${index}`;
  const retryNeeded = native && !loading && (!providers.length || directory?.error || (routeAvailable && !models.length));
  return h('div', { className: 'pg-ex-model' },
    h('div', { className: 'pg-ex-line' }, h('strong', null, label),
      index > 0 && h('button', { type: 'button', className: 'pg-icon-btn', onClick: remove, title: t('removeModel'), 'aria-label': `${t('removeModel')} ${index}` }, h(Icons.close, { size: 14 }))),
    locked ? h('span', { className: 'pg-break' }, modelLabel(choice)) : h('div', { className: 'pg-field-grid-2' },
      base.provider !== 'host' && h('label', { className: 'pg-field' }, h('span', null, t('provider')),
        h('select', { required: true, 'aria-label': `${label} · ${t('provider')}`, value: native ? 'host' : choice.provider,
          onChange: e => change({ provider: e.target.value, model: '', hostProvider: '' }) },
          h('option', { value: 'host' }, t('hostRoute')),
          h('option', { value: base.provider }, base.provider)),
      ),
      native && h('label', { className: 'pg-field' }, h('span', null, t('hostProvider')),
        h('select', { value: routeAvailable ? choice.hostProvider : '', required: true, 'aria-label': `${label} · ${t('hostProvider')}`,
          onChange: e => change({ ...choice, hostProvider: e.target.value, model: '' }) },
          h('option', { value: '', disabled: true }, t(!directory ? 'catalogLoading' : 'chooseProvider')),
          providers.map(p => h('option', { key: p.id, value: p.id }, p.id))),
      ),
      h('label', { className: native && base.provider !== 'host' ? 'pg-field pg-ex-wide' : 'pg-field' }, h('span', null, t('model')),
        native ? h('select', { required: true, 'aria-label': `${label} · ${t('model')}`, value: modelAvailable ? choice.model : '',
          onChange: e => change({ ...choice, model: e.target.value }) },
          h('option', { value: '', disabled: true }, t(loading ? 'catalogLoading' : 'chooseModel')),
          models.map(m => h('option', { key: m.id, value: m.id }, m.id)))
          : h('input', { required: true, value: choice.model, 'aria-label': `${label} · ${t('model')}`, onChange: e => change({ ...choice, model: e.target.value }) }),
      ),
      retryNeeded && h('div', { role: 'alert', className: 'pg-ex-wide pg-ex-line' }, t(directory?.error ? 'catalogError' : !providers.length ? 'noProviders' : 'noModels'),
        h('button', { type: 'button', className: 'pg-btn pg-btn-secondary pg-btn-sm', onClick: retry }, t('retry'))),
    ),
  );
}

export function pickSuite(items, versions, source) {
  const selected = Object.fromEntries(items.map(item => [item.id, versions[item.id] || item.versions.at(-1).id]));
  if (source) selected[source.taskId] = source.versionId;
  return selected;
}

function ExperimentDraft({ state, task, version, source, busy, onPreview, onCancel, t }) {
  const base = source?.settings || state.settings;
  const [created] = useState(() => formatDateTime(new Date()));
  const [title, setTitle] = useState(null);
  const [versions, setVersions] = useState({ [source?.taskId || task.id]: source?.versionId || version.id });
  const [repeats, setRepeats] = useState(1);
  const [models, setModels] = useState([{ provider: base.provider || 'deepseek-official', hostProvider: base.hostProvider, model: base.model }]);
  const groups = taskGroups(state.tasks);
  const [firstGroup, setFirstGroup] = useState(() => groups.find(([, items]) => items.some(item => versions[item.id]))[0]);
  const ordered = groups.toSorted(([a], [b]) => Number(b === firstGroup) - Number(a === firstGroup)).flatMap(([, items]) => items);
  const tasks = ordered.filter(item => versions[item.id]).map(({ id }) => ({ taskId: id, versionId: versions[id] }));
  const preset = groups.find(([key, items]) => key !== 'importedTasks' && items.length === tasks.length && items.every(item => versions[item.id]));
  const name = title ?? (tasks.length === 1 ? state.tasks.find(item => item.id === tasks[0].taskId).title : `${t(preset?.[0] ?? 'experiments')} · ${created}`).slice(0, 100);
  const total = tasks.length * models.length * Number(repeats);
  const setVersion = (id, value) => setVersions(prev => ({ ...prev, [id]: value }));
  return h('form', { className: 'pg-ex-draft', onSubmit: e => {
    e.preventDefault(); onPreview({ title: name, tasks, models, repeats: Number(repeats), sourceId: source?.id });
  } },
    h('div', { className: 'pg-ex-left' },
      h('label', { className: 'pg-field' }, h('span', null, t('experimentName')),
        h('input', { required: true, value: name, maxLength: 100, onChange: e => setTitle(e.target.value) })),
      h('div', { className: 'pg-ex-line pg-ex-title' }, h('h3', null, t('tasks')),
        h('button', { type: 'button', className: 'pg-text-link', onClick: () => setVersions(pickSuite(state.tasks, versions, source)) }, t('pickAll'))),
      h('div', { className: 'pg-btn-group pg-suite-picker', role: 'group', 'aria-label': t('pickSuite') },
        groups.map(([group, items]) => group !== 'importedTasks' && h('button', {
          type: 'button', key: group, className: 'pg-btn pg-btn-secondary pg-btn-sm',
          'aria-pressed': preset?.[0] === group,
          onClick: () => { setFirstGroup(group); setVersions(pickSuite(items, versions, source)); },
        }, `${t(group)} · ${items.length}`)),
      ),
      ordered.map(item => {
        const selected = item.versions.find(v => v.id === versions[item.id]);
        const locked = item.id === source?.taskId;
        return h('div', { className: 'pg-ex-task', key: item.id },
          h('label', { className: 'pg-check-inline' },
            h('input', { type: 'checkbox', disabled: locked, checked: Boolean(selected), onChange: e => setVersion(item.id, e.target.checked ? item.versions.at(-1).id : '') }),
            h('span', null, item.title)),
          selected && h('div', { className: 'pg-field' },
            h('select', { 'aria-label': `${item.title} · ${t('version')}`, disabled: locked, value: selected.id, onChange: e => setVersion(item.id, e.target.value) },
              item.versions.map(v => h('option', { key: v.id, value: v.id }, `${v.label} · ${v.rule.key} ≥ ${v.rule.threshold}`)))),
        );
      }),
    ),
    h('div', { className: 'pg-ex-models' },
      h('div', { className: 'pg-ex-line' }, h('h3', null, t('modelSetup')),
        h('button', { className: 'pg-btn pg-btn-secondary pg-btn-sm', type: 'button',
          onClick: () => setModels([...models, { provider: base.provider || 'deepseek-official', hostProvider: base.hostProvider, model: '' }]) },
          h(Icons.plus, { size: 13 }), t('addModel'))),
      models.map((choice, index) => h(ExperimentModel, { key: index, choice, base, index, t, locked: Boolean(source && !index),
        change: next => setModels(models.map((m, i) => i === index ? next : m)),
        remove: () => setModels(models.filter((_, i) => i !== index)),
      })),
      h('p', { className: 'pg-muted' }, `${t('timeout')}: ${base.timeout} · ${t('maxTokens')}: ${base.maxTokens ?? 8192}`),
      h('div', { className: 'pg-ex-line' },
        h('label', { className: 'pg-field' }, h('span', null, t('repeats')),
          h('input', { type: 'number', step: 1, min: 1, max: 100, required: true, value: repeats, onChange: e => setRepeats(e.target.value) })),
        h('div', { className: 'pg-ex-count', 'aria-live': 'polite' },
          h('strong', null, `${tasks.length} × ${models.length} × ${repeats || 0} = ${total} ${t('trialsUnit')}`),
          h('div', { className: 'pg-muted' }, total > 100 ? t('maxTrials') : `${t('totalBudget')} $${(total * base.budget).toFixed(2)}`))),
      h('div', { className: 'pg-form-actions pg-btn-group' },
        onCancel && h('button', { type: 'button', className: 'pg-btn pg-btn-secondary', onClick: onCancel }, t('cancelAction')),
        h('button', { className: 'pg-btn pg-btn-primary', type: 'submit', disabled: busy || !name.trim() || !total || total > 100 }, t('reviewExperiment'))),
    ),
  );
}

function ExperimentReview({ plan, t, busy, onClose, onConfirm, error }) {
  const [confirmed, setConfirmed] = useState(false);
  const resume = Boolean(plan.id);
  const count = resume ? plan.slots.filter(s => !s.runId).length : plan.tasks.length * plan.models.length * plan.repeats;
  const { timeout, budget, maxTokens } = plan.models[0];
  return h(BoundedDialog, { open: true, width: 650, title: resume ? t('resumeExperiment') : t('reviewExperiment'), subtitle: plan.title, onClose,
    footer: h('div', { className: 'pg-btn-group' },
      h('button', { type: 'button', className: 'pg-btn pg-btn-secondary', onClick: onClose }, t('cancelAction')),
      h('button', { type: 'button', className: 'pg-btn pg-btn-primary', disabled: busy || !confirmed, onClick: onConfirm }, `${resume ? t('resumeExperiment') : t('runExperiment')} · ${count}`)),
  },
    h('div', { className: 'pg-ex-line' }, h('strong', null, `${resume ? '' : `${plan.tasks.length} × ${plan.models.length} × ${plan.repeats} = `}${count} ${t('trialsUnit')} · ${t('totalBudget')} $${(budget * count).toFixed(2)}`),
      h('span', null, `${t('eachTrial')} ${timeout}s · $${budget} · ${maxTokens} tokens/${t('requestUnit')}`)),
    h('ul', { className: 'pg-ex-review' }, plan.models.map((m, i) => h('li', { key: i },
      h('strong', null, `${i ? t('candidate') + ' ' + i : t('baseModel')} · ${modelLabel(m)}`),
      h('div', { className: 'pg-muted' }, `${t('contextWindow')}: ${formatNumber(m.contextWindow)}${m.baseURL ? ' · ' + m.baseURL : ''}`)))),
    h('ul', { className: 'pg-ex-review' }, plan.tasks.map(entry => h('li', { key: entry.taskId },
      `${entry.title} · ${entry.label} · ${entry.rule.key} ≥ ${entry.rule.threshold}`,
      resume && h('div', { className: 'pg-muted' }, plan.slots.filter(s => s.taskId === entry.taskId && !s.runId)
        .map(s => `${modelLabel(plan.models[s.modelIndex])} #${s.attempt}`).join(' · ') || t('noRemaining'))))),
    h('div', { className: 'pg-banner pg-banner-warn' }, t('experimentBudget')),
    h('label', { className: 'pg-check-box' }, h('input', { type: 'checkbox', checked: confirmed, onChange: e => setConfirmed(e.target.checked) }), t('confirmExperiment')),
    error && h('div', { role: 'alert', className: 'pg-banner pg-banner-err' }, error),
  );
}

function ExperimentReport({ experiment, state, t, busy, onPause, onResume, onInspect, onCompare }) {
  const rows = experimentRows(experiment, state.runs);
  const active = experiment.status === 'running';
  const pending = experiment.slots.filter(s => !s.runId).length;
  const finished = state.runs.filter(r => r.experimentId === experiment.id && !isActiveStatus(r.status)).length;
  const changes = rows.flatMap(row => row.cells.slice(1).flatMap(cell => cell.pairs.map(p => p.change)));
  const totals = ['regressed', 'missingPair', 'incomparable', 'improved', 'tie'].map(key => [key, changes.filter(change => change === key).length]);
  const settings = experiment.models[0];
  return h('div', { className: 'pg-ex-report' },
    h('div', { className: 'pg-ex-line' },
      h('div', null, h('h2', null, experiment.title),
        h('span', { className: 'pg-muted' }, `${formatDateTime(experiment.createdAt)} · ${t(experiment.status)} · ${finished}/${experiment.slots.length} ${t('trialsUnit')} · ${t('repeats')}: ${experiment.repeats}`),
        experiment.sourceId && h('button', { type: 'button', className: 'pg-text-link', onClick: () => onInspect(experiment.sourceId) }, `${t('sourceRun')} #${shortId(experiment.sourceId)}`)),
      active ? h('button', { type: 'button', className: 'pg-btn pg-btn-danger', disabled: busy, onClick: onPause }, h(Icons.stop, { size: 14 }), t('pauseExperiment'))
        : pending > 0 && h('button', { type: 'button', className: 'pg-btn pg-btn-primary', disabled: busy, onClick: onResume }, `${t('resumeExperiment')} · ${pending}`)),
    experiment.error && h('div', { role: 'alert', className: 'pg-banner pg-banner-err' }, experiment.error),
    h('div', { className: 'pg-ex-totals' },
      totals.map(([key, n]) => n > 0 && h('strong', { key, className: `pg-ex-${key}` }, `${t(key)} ${n}`)),
      h('span', { className: 'pg-muted' }, `${t('eachTrial')} ${settings.timeout}s · ${settings.maxTokens} tokens/${t('requestUnit')} · $${settings.budget}`)),
    h('div', { className: 'pg-ex-summary' }, experiment.models.map((m, index) => {
      const cells = rows.map(row => row.cells[index]);
      const stats = sampleStats(cells.flatMap(cell => cell.samples));
      const complete = cells.filter(cell => cell.valid === experiment.repeats);
      const allPassed = complete.filter(cell => cell.passed === experiment.repeats).length;
      return h('div', { key: index, className: 'pg-ex-overall' },
        h('strong', { className: 'pg-break' }, modelLabel(m)),
        h('span', null, stats.valid ? `${t('passed')} ${stats.passed}/${stats.valid} · ${Math.round(stats.passed / stats.valid * 100)}%` : t('unmeasured')),
        experiment.repeats > 1 && h('span', { title: t('stableHint') }, `${t('stableTasks')} ${complete.length ? `${allPassed}/${complete.length}` : '—'}`),
        h('span', null, `${t('avgTime')} ${formatDurationMs(stats.duration)}`),
        h('span', null, `${t('totalCost')} ${formatCost(stats.cost, t('unknown'))}`),
      );
    })),
    rows.map(({ task, cells }) => h('section', { key: task.taskId, className: 'pg-ex-section' },
      h('div', { className: 'pg-ex-line' }, h('h3', null, task.title), h('span', { className: 'pg-muted' }, `${task.label} · ${task.rule.key} ≥ ${task.rule.threshold}`)),
      cells.map((cell, index) => h('div', { key: index, className: 'pg-ex-cell' },
        h('div', { className: 'pg-break' }, h('strong', null, `${index ? t('candidate') + ' ' + index : t('baseModel')} · ${cell.settings.model}`),
          h('div', { className: 'pg-muted' }, `${cell.settings.hostProvider || cell.settings.provider} · ${t('contextShort')} ${formatNumber(cell.settings.contextWindow)}`)),
        h('div', null, h('strong', null, cell.valid ? `${t('passed')} ${cell.passed}/${cell.valid}` : t('unmeasured')),
          h('div', { className: 'pg-muted' }, `${t('planned')} ${cell.samples.length} · ${t('unscored')} ${cell.unscored}`)),
        h('div', null, `${t('avgTime')} ${formatDurationMs(cell.duration)}`,
          h('div', { className: 'pg-muted' }, `${t('totalCost')} ${formatCost(cell.cost, t('unknown'))}`)),
        h('div', { className: 'pg-ex-samples' }, cell.samples.map((run, i) => {
          const p = cell.pairs?.[i];
          return h('div', { key: i, className: 'pg-ex-sample' },
            run ? h('button', { type: 'button', className: 'pg-text-link', title: run.error || run.id, onClick: () => onInspect(run.id) },
              `#${i + 1} ${t(run.status)}${Number.isFinite(run.reward) ? ' · ' + run.reward : ''}`)
              : h('span', { className: 'pg-muted' }, `#${i + 1} ${t('notStarted')}`),
            p && (p.base && run && !isActiveStatus(run.status) && !isActiveStatus(p.base.status)
              ? h('button', { type: 'button', className: `pg-btn pg-btn-ghost pg-btn-xs pg-ex-${p.change}`, title: t('comparePair'),
                  'aria-label': `${t('comparePair')} ${task.title} ${cell.settings.model} #${i + 1} · ${t(p.change)}`, onClick: () => onCompare([p.base.id, run.id]) },
                  t(p.change), h(Icons.compare, { size: 12 }))
              : h('span', { className: 'pg-muted' }, t(p.change)))
          );
        })),
      )),
    )),
  );
}

export function ExperimentsView({ state, selection, onSelect, task, version, t, busy, working, request, applySnapshot, onInspect, onCompare }) {
  const [review, setReview] = useState(null);
  const [error, setError] = useState('');
  const experiments = state.experiments || [];
  const source = state.runs.find(r => r.id === selection?.sourceId);
  const current = selection?.draft ? null : experiments.find(e => e.id === selection?.id) || experiments[0];
  const showReview = plan => { setError(''); setReview({ plan, revision: state.revision }); };
  const preview = input => request(async () => showReview(await api({ action: 'previewExperiment', ...input, expectedRevision: state.revision })));
  const submit = () => request(async () => {
    const { plan, revision } = review;
    try {
      const next = await api({ action: 'startExperiment', ...(plan.id ? { experimentId: plan.id } : { plan }), expectedRevision: revision, confirm: true, budgetConfirmed: true });
      setReview(null); applySnapshot(next); onSelect({ id: plan.id || next.experiments[0].id });
    } catch (e) { setError(e.message); }
  });
  return h('div', { className: 'pg-experiments' },
    h('header', { className: 'pg-ex-line pg-ex-head' },
      current ? h('div', { className: 'pg-field' }, h('select', { value: current.id, 'aria-label': t('experiments'), onChange: e => onSelect({ id: e.target.value }) },
        experiments.map(experiment => h('option', { key: experiment.id, value: experiment.id }, `${experiment.title} · #${shortId(experiment.id)} · ${t(experiment.status)}`))))
        : h('h2', null, source ? `${t('copyExperiment')} · #${shortId(source.id)}` : t('newExperiment')),
      current && h('button', { className: 'pg-btn pg-btn-primary', type: 'button', disabled: busy || working, onClick: () => onSelect({ draft: true }) }, h(Icons.plus, { size: 15 }), t('newExperiment'))),
    current ? h(ExperimentReport, { experiment: current, state, busy: busy || (working && current.status !== 'running'), t, onInspect, onCompare,
      onResume: () => showReview(current), onPause: () => request(async () => applySnapshot(await api({ action: 'pauseExperiment', experimentId: current.id }))) })
      : h(ExperimentDraft, { key: source?.id ?? 'new', state, task, version, source, t, busy: busy || working, onPreview: preview,
          onCancel: source || experiments.length ? () => onSelect(null) : null }),
    review && h(ExperimentReview, { plan: review.plan, t, busy: busy || working || state.revision !== review.revision, error: state.revision !== review.revision ? t('reviewChanged') : error, onClose: () => setReview(null), onConfirm: submit }),
  );
}
