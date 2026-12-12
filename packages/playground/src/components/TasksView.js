// Datasets & Tasks workspace: task library rail, versioned spec, file explorer & immutable version editor

export function TasksView({
  state,
  task,
  version,
  taskId,
  versionId,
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
  onSelectTask,
  onSelectVersion,
  onSelectFile,
  onChangeFileText,
  onChangeLabel,
  onChangeVersionNote,
  onChangeRuleKey,
  onChangeThreshold,
  onDiscardEdits,
  onSaveVersion,
  onOpenImport,
  onOpenRunDialog,
  onInspectRun,
}) {
  const [subTab, setSubTab] = useState('overview');
  const [editMode, setEditMode] = useState(false);

  const dirtyFiles = Object.keys(edits);
  const thresholdStr = String(threshold ?? '').trim();
  const thresholdNum = thresholdStr === '' ? NaN : Number(thresholdStr);
  const isThresholdValid = Number.isFinite(thresholdNum);
  const isRuleDirty = Boolean(version && (ruleKey.trim() !== version.rule.key || !isThresholdValid || thresholdNum !== version.rule.threshold));
  const isDirty = dirtyFiles.length > 0 || isRuleDirty;
  const spec = useMemo(() => parseTaskToml(taskTomlText), [taskTomlText]);
  const fileGroups = useMemo(() => groupFilesByFolder(version?.files || []), [version]);

  useEffect(() => {
    setEditMode(false);
  }, [taskId, versionId]);

  const latestCalibration = (item, verId) => {
    const targetVer = verId || item.versions.at(-1)?.id;
    const nopRun = state.runs.find(r => r.taskId === item.id && r.versionId === targetVer && r.agent === 'nop');
    const oracleRun = state.runs.find(r => r.taskId === item.id && r.versionId === targetVer && r.agent === 'oracle');
    return { nopRun, oracleRun };
  };

  const taskRuns = useMemo(
    () => (task ? state.runs.filter(r => r.taskId === task.id) : []),
    [state.runs, task],
  );
  const [onlyCurrentVersion, setOnlyCurrentVersion] = useState(false);
  const filteredTaskRuns = useMemo(
    () => (onlyCurrentVersion && version ? taskRuns.filter(r => r.versionId === version.id) : taskRuns),
    [taskRuns, onlyCurrentVersion, version],
  );

  const selectedCal = task && version ? latestCalibration(task, version.id) : { nopRun: null, oracleRun: null };

  const enterEditMode = () => {
    setSubTab('files');
    setEditMode(true);
  };

  const cancelEditMode = () => {
    if (isDirty && !window.confirm(t('discard'))) return;
    onDiscardEdits();
    setEditMode(false);
  };

  const handleSave = async () => {
    const ok = await onSaveVersion();
    if (ok) setEditMode(false);
  };

  return h('div', { className: 'pg-split-layout' },
    // Left Task Library Rail
    h('aside', { className: 'pg-rail', 'aria-label': t('tasks') },
      h('div', { className: 'pg-rail-head' },
        h('span', { className: 'pg-rail-title' }, `${t('tasks')} (${state.tasks.length})`),
        h('button', {
          type: 'button',
          className: 'pg-btn pg-btn-ghost pg-btn-xs',
          onClick: onOpenImport,
          disabled: busy,
        }, h(Icons.upload, { size: 13 }), h('span', null, t('importTask'))),
      ),
      h('div', { className: 'pg-rail-list' },
        taskGroups(state.tasks).map(([group, items]) => h('section', { key: group },
          h('h3', { className: 'pg-task-group' }, t(group)),
          items.map(item => {
            const latestVer = item.versions.at(-1);
            const { nopRun, oracleRun } = latestCalibration(item, latestVer?.id);
            const selected = item.id === taskId;
            return h('button', {
              key: item.id,
              type: 'button',
              className: `pg-rail-item ${selected ? 'is-active' : ''}`,
              'aria-pressed': selected,
              onClick: () => onSelectTask(item),
            },
              h('div', { className: 'pg-rail-item-top' },
                h('strong', { className: 'pg-rail-item-title' }, item.title),
                h('span', { className: 'pg-mono-tag' }, latestVer?.label || 'v1'),
              ),
              (nopRun || oracleRun || item.versions.length > 1) && h('div', { className: 'pg-rail-item-meta' },
                h('span', null, `${item.versions.length} ${t('versions')}`),
                h('span', { className: 'pg-cal-dots' },
                  h('span', { className: `pg-cal-chip ${nopRun ? (nopRun.reward === 0 ? 'is-ok' : 'is-warn') : ''}` },
                    `nop ${nopRun ? (nopRun.reward ?? t(nopRun.status)) : '—'}`,
                  ),
                  h('span', { className: `pg-cal-chip ${oracleRun ? (oracleRun.status === 'passed' ? 'is-ok' : 'is-err') : ''}` },
                    `oracle ${oracleRun ? (oracleRun.reward ?? t(oracleRun.status)) : '—'}`,
                  ),
                ),
              ),
            );
          }),
        )),
      ),
    ),

    // Main Task Workspace
    task && version ? h('div', { className: 'pg-workspace' },
      // Task Header Bar
      h('div', { className: 'pg-ws-header' },
        h('div', { className: 'pg-ws-title-group' },
          h('h2', { className: 'pg-ws-title' }, task.title),
          h('div', { className: 'pg-ws-meta-row' },
            h('label', { className: 'pg-inline-select' },
              h(Icons.gitBranch, { size: 13 }),
              h('select', {
                'aria-label': t('version'),
                value: versionId,
                onChange: (e) => onSelectVersion(e.target.value),
              },
                task.versions.map((v, idx) => h('option', { key: v.id, value: v.id },
                  `${v.label}${idx === task.versions.length - 1 ? ` (${t('latest')})` : ''}`,
                )),
              ),
            ),
            h('span', { className: 'pg-meta-sep', 'aria-hidden': true }, '·'),
            h('span', { className: 'pg-rule-inline' },
              h('span', { className: 'pg-muted' }, `${t('currentRule')}:`),
              h('code', { className: 'pg-inline-code' }, `${version.rule.key} ≥ ${version.rule.threshold}`),
            ),
            version.createdAt && h('span', { className: 'pg-meta-sep pg-hide-sm', 'aria-hidden': true }, '·'),
            version.createdAt && h('span', { className: 'pg-muted pg-hide-sm' }, formatDateTime(version.createdAt)),
          ),
          version.note && h('p', { className: 'pg-version-note' }, version.note),
        ),
        h('div', { className: 'pg-ws-actions' },
          !editMode && version.files.includes('solution/pelican.svg') && h('button', {
            type: 'button', className: 'pg-btn pg-btn-secondary',
            onClick: () => { setSubTab('files'); onSelectFile('solution/pelican.svg'); },
          }, t('referenceSvg')),
          !editMode && h('button', {
            type: 'button',
            className: 'pg-btn pg-btn-secondary',
            onClick: enterEditMode,
            disabled: busy,
          }, h(Icons.edit, { size: 14 }), h('span', null, t('editVersion'))),
          h('button', {
            type: 'button',
            className: 'pg-btn pg-btn-primary',
            onClick: () => onOpenRunDialog({ taskId: task.id, versionId: version.id, rerunOf: null }),
            disabled: busy || working || isDirty,
            title: isDirty ? t('unsaved') : working ? t('oneRun') : undefined,
          }, h(Icons.play, { size: 13 }), h('span', null, t('launchRun'))),
        ),
      ),

      isDirty && h('div', { className: 'pg-banner pg-banner-warn' },
        h(Icons.alert, { size: 15 }),
        h('span', null, `${t('editingBadge')}${dirtyFiles.length ? ` (${dirtyFiles.length} ${t('modifiedCount')})` : ''}: ${t('unsaved')}`),
      ),

      // Task Sub-tabs
      h('div', { className: 'pg-subtabs', role: 'tablist' },
        [
          { key: 'overview', label: t('overview'), icon: Icons.file },
          { key: 'files', label: `${t('files')} (${version.files.length})`, icon: Icons.folder },
          { key: 'runs', label: `${t('taskRuns')} (${taskRuns.length})`, icon: Icons.runs },
        ].map(item => h('button', {
          key: item.key,
          type: 'button',
          role: 'tab',
          'aria-selected': subTab === item.key,
          className: `pg-subtab ${subTab === item.key ? 'is-active' : ''}`,
          onClick: () => setSubTab(item.key),
        }, h(item.icon, { size: 14 }), h('span', null, item.label))),
      ),

      // Sub-tab 1: Overview & Specification
      subTab === 'overview' && h('div', { className: 'pg-overview-grid' },
        h('article', { className: 'pg-instruction-pane' },
          h('div', { className: 'pg-pane-head' },
            h('h3', null, t('instruction')),
            h('span', { className: 'pg-mono-tag' }, 'instruction.md'),
          ),
          h('div', { className: 'pg-markdown' },
            instruction ? renderMarkdownBlocks(instruction) : h('p', { className: 'pg-muted' }, t('loading')),
          ),
        ),
        h('aside', { className: 'pg-spec-rail' },
          // Calibration Card (real workbench runs on selected version)
          h('section', { className: 'pg-spec-block' },
            h('h3', { className: 'pg-spec-title' }, `${t('version')} · ${version.label}`),
            h('div', { className: 'pg-cal-grid' },
              ['nop', 'oracle'].map(runner => {
                const run = runner === 'nop' ? selectedCal.nopRun : selectedCal.oracleRun;
                return h('div', { key: runner, className: 'pg-cal-row' },
                  h('div', { className: 'pg-cal-left' },
                    h(RunnerTag, { agent: runner, t, compact: true }),
                    run
                      ? h('button', { type: 'button', className: 'pg-text-link pg-mono', onClick: () => onInspectRun(run.id) }, `#${shortId(run.id)}`)
                      : h('span', { className: 'pg-muted' }, t('unmeasured')),
                  ),
                  run
                    ? h(RewardMeter, { reward: run.reward, rule: run.rule, status: run.status })
                    : h('button', {
                        type: 'button',
                        className: 'pg-btn pg-btn-ghost pg-btn-xs',
                        disabled: busy || working,
                        onClick: () => onOpenRunDialog({ taskId: task.id, versionId: version.id, agent: runner, rerunOf: null }),
                      }, h(Icons.play, { size: 11 }), h('span', null, t('start'))),
                );
              }),
            ),
            task.calibration && h('details', { className: 'pg-note-details' },
              h('summary', null, t('calibrationTitle')),
              h('p', { className: 'pg-muted' }, t('calibration')),
            ),
          ),

          // Task Specification parsed from task.toml
          h('section', { className: 'pg-spec-block' },
            h('h3', { className: 'pg-spec-title' }, t('taskSpec')),
            h('dl', { className: 'pg-kv-list' },
              h('div', null, h('dt', null, t('currentRule')), h('dd', { className: 'pg-mono' }, `${version.rule.key} ≥ ${version.rule.threshold}`)),
              spec?.agent?.timeout_sec && h('div', null, h('dt', null, t('timeoutSpec')), h('dd', { className: 'pg-mono' }, `${spec.agent.timeout_sec}s / verifier ${spec.verifier?.timeout_sec || '—'}s`)),
              (spec?.environment?.cpus || spec?.environment?.memory_mb) && h('div', null,
                h('dt', null, t('resourceSpec')),
                h('dd', { className: 'pg-mono' }, [spec.environment.cpus && `${spec.environment.cpus} CPU`, spec.environment.memory_mb && `${spec.environment.memory_mb} MB`].filter(Boolean).join(' · ')),
              ),
              spec?.artifacts?.length > 0 && h('div', null,
                h('dt', null, t('artifactsSpec')),
                h('dd', { className: 'pg-mono' }, spec.artifacts.join(', ')),
              ),
              h('div', null, h('dt', null, t('sourcePath')), h('dd', { className: 'pg-mono pg-break' }, task.source || '—')),
            ),
          ),
        ),
      ),

      // Sub-tab 2: Files & Immutable Version Editor
      subTab === 'files' && h('div', { className: 'pg-files-workspace' },
        h('div', { className: 'pg-files-split' },
          // File Tree
          h('nav', { className: 'pg-file-tree', 'aria-label': t('file') },
            fileGroups.map(([folder, paths]) => h('div', { key: folder, className: 'pg-tree-group' },
              folder !== '.' && h('div', { className: 'pg-tree-folder' }, h(Icons.folder, { size: 13 }), h('span', null, `${folder}/`)),
              paths.map(path => {
                const name = folder === '.' ? path : path.slice(folder.length + 1);
                const modified = Object.hasOwn(edits, path);
                return h('button', {
                  key: path,
                  type: 'button',
                  className: `pg-tree-file ${file === path ? 'is-active' : ''}`,
                  onClick: () => onSelectFile(path),
                },
                  h(Icons.file, { size: 13 }),
                  h('span', { className: 'pg-tree-name' }, name),
                  modified && h('span', { className: 'pg-dirty-dot', title: t('editingBadge') }),
                );
              }),
            )),
          ),

          // Code Viewer / Editor
          h('div', { className: 'pg-file-editor-pane' },
            h('div', { className: 'pg-pane-head' },
              h('div', { className: 'pg-pane-title-row' },
                h('span', { className: 'pg-mono' }, file),
                Object.hasOwn(edits, file) && h('span', { className: 'pg-pill pg-pill-warn' }, t('editingBadge')),
              ),
              h('div', { className: 'pg-pane-tools' },
                h(CopyButton, { text: fileText, t }),
                !editMode
                  ? h('button', { type: 'button', className: 'pg-btn pg-btn-secondary pg-btn-xs', onClick: () => setEditMode(true) }, h(Icons.edit, { size: 13 }), h('span', null, t('editVersion')))
                  : h('button', { type: 'button', className: 'pg-btn pg-btn-ghost pg-btn-xs', onClick: cancelEditMode }, h('span', null, t('discardShort'))),
              ),
            ),
            !editMode && /\.svg$/i.test(file) && fileText && h(SvgPreview, { text: fileText, label: file, t }),
            editMode
              ? h('textarea', {
                  className: 'pg-code-textarea',
                  'aria-label': t('fileContent'),
                  spellCheck: false,
                  value: fileText,
                  onChange: (e) => onChangeFileText(e.target.value),
                  onKeyDown: (e) => { if (e.key === 'Escape') cancelEditMode(); },
                })
              : h(CodeViewer, { text: fileText, maxHeight: 480, t }),

            editMode && h('div', { className: 'pg-version-bar' },
              h('div', { className: 'pg-version-bar-grid' },
                h('label', { className: 'pg-field' },
                  h('span', null, t('versionLabel')),
                  h('input', { value: label, onChange: (e) => onChangeLabel(e.target.value), placeholder: `v${task.versions.length + 1}` }),
                ),
                h('label', { className: 'pg-field' },
                  h('span', null, t('rewardKey')),
                  h('input', { value: ruleKey, onChange: (e) => onChangeRuleKey(e.target.value) }),
                ),
                h('label', { className: 'pg-field' },
                  h('span', null, t('threshold')),
                  h('input', { type: 'number', step: 'any', required: true, value: threshold, onChange: (e) => onChangeThreshold(e.target.value) }),
                ),
                h('label', { className: 'pg-field pg-field-wide' },
                  h('span', null, t('versionNote')),
                  h('input', { value: versionNote, onChange: (e) => onChangeVersionNote(e.target.value), placeholder: t('versionNotePlaceholder') }),
                ),
              ),
              h('div', { className: 'pg-version-bar-foot' },
                h('span', { className: 'pg-muted' }, t('immutable')),
                h('div', { className: 'pg-btn-group' },
                  h('button', { type: 'button', className: 'pg-btn pg-btn-ghost', onClick: cancelEditMode, disabled: busy }, t('cancelAction')),
                  h('button', {
                    type: 'button',
                    className: 'pg-btn pg-btn-primary',
                    onClick: handleSave,
                    disabled: busy || !label.trim() || !ruleKey.trim() || !isThresholdValid,
                  }, t('saveVersion')),
                ),
              ),
            ),
          ),
        ),
      ),

      // Sub-tab 3: Runs for this task
      subTab === 'runs' && h('div', { className: 'pg-task-runs-pane' },
        h('div', { className: 'pg-toolbar' },
          h('label', { className: 'pg-check-inline' },
            h('input', { type: 'checkbox', checked: onlyCurrentVersion, onChange: (e) => setOnlyCurrentVersion(e.target.checked) }),
            h('span', null, `${t('version')}: ${version.label}`),
          ),
          h('span', { className: 'pg-muted' }, `${filteredTaskRuns.length} ${t('runCount')}`),
        ),
        !filteredTaskRuns.length
          ? h('p', { className: 'pg-empty-block' }, t('noRunsForTask'))
          : h('div', { className: 'pg-table-wrap' },
              h('table', { className: 'pg-table' },
                h('thead', null, h('tr', null,
                  h('th', null, 'Run'),
                  h('th', null, t('version')),
                  h('th', null, t('runner')),
                  h('th', null, t('status')),
                  h('th', null, t('reward')),
                  h('th', null, t('latency')),
                  h('th', null, t('started')),
                )),
                h('tbody', null, filteredTaskRuns.map(run => h('tr', {
                  key: run.id,
                  className: 'pg-tr-clickable',
                  onClick: () => onInspectRun(run.id),
                },
                  h('td', { className: 'pg-mono' },
                    h('button', {
                      type: 'button',
                      className: 'pg-text-link pg-mono',
                      onClick: (e) => { e.stopPropagation(); onInspectRun(run.id); },
                    }, `#${shortId(run.id)}`),
                  ),
                  h('td', null, h('span', { className: 'pg-mono-tag' }, run.versionLabel)),
                  h('td', null, h(RunnerTag, { agent: run.agent, model: run.settings?.model, t, compact: true })),
                  h('td', null, h(StatusPill, { status: run.status, phase: run.phase, t })),
                  h('td', null, h(RewardMeter, { reward: run.reward, rule: run.rule, status: run.status })),
                  h('td', { className: 'pg-mono' }, formatDurationMs(runElapsedMs(run))),
                  h('td', { className: 'pg-muted', title: formatDateTime(run.createdAt) }, formatDateTime(run.createdAt)),
                ))),
              ),
            ),
      ),
    ) : h('div', { className: 'pg-workspace pg-empty-block' }, t('loading')),
  );
}
