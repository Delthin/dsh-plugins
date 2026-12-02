// Runtime & Provider Configuration workspace

export function RuntimeView({
  deps,
  settings,
  busy,
  t,
  onProbe,
  onChangeSettings,
  onSaveSettings,
}) {
  const [probing, setProbing] = useState(false);

  const handleProbe = async () => {
    setProbing(true);
    try { await onProbe(); } finally { setProbing(false); }
  };

  const provider = settings?.provider || 'deepseek-official';

  return h('div', { className: 'pg-runtime-grid' },
    // Left Column: Host Dependencies & Readiness
    h('section', { className: 'pg-panel-box pg-runtime-probe' },
      h('div', { className: 'pg-pane-head' },
        h('div', null,
          h('h2', { className: 'pg-box-title' }, t('probeSection')),
          h('p', { className: 'pg-muted pg-xs' }, t('environmentHelp')),
        ),
        h('button', {
          type: 'button',
          className: 'pg-btn pg-btn-secondary pg-btn-sm',
          onClick: handleProbe,
          disabled: busy || probing,
        }, h(Icons.refresh, { size: 13 }), h('span', null, probing ? t('probing') : t('probe'))),
      ),

      !deps
        ? h('div', { className: 'pg-empty-block' }, t('environmentNotProbed'))
        : h('div', { className: 'pg-probe-list' },
            ['harbor', 'docker'].map(key => h('div', { key, className: 'pg-probe-row' },
              h('div', { className: 'pg-probe-top' },
                h('strong', null, key === 'harbor' ? 'Harbor CLI' : 'Docker Engine'),
                h('span', { className: `pg-pill ${deps[key].ok ? 'pg-pill-success' : 'pg-pill-error'}` },
                  h('span', { className: 'pg-dot', 'aria-hidden': true }),
                  t(deps[key].ok ? 'available' : 'unavailable'),
                ),
              ),
              deps[key].detail && h('pre', { className: 'pg-probe-detail' }, deps[key].detail),
            )),
            h('div', { className: 'pg-probe-row' },
              h('div', { className: 'pg-probe-top' },
                h('strong', null, t('credential')),
                h('span', { className: `pg-pill ${deps.credential ? 'pg-pill-success' : 'pg-pill-warn'}` },
                  h('span', { className: 'pg-dot', 'aria-hidden': true }),
                  t(deps.credential ? 'available' : 'unavailable'),
                ),
              ),
              h('p', { className: 'pg-muted pg-xs' }, t(deps.credential ? 'credentialReady' : 'credentialMissing')),
            ),
            h('div', { className: 'pg-probe-row' },
              h('div', { className: 'pg-probe-top' },
                h('strong', null, 'DSH Adapter'),
                h('span', { className: 'pg-mono-tag' }, `${deps.dsh.version} · ${deps.dsh.provider}`),
              ),
              h('p', { className: 'pg-muted pg-xs' }, t('adapterPending')),
            ),
          ),
    ),

    // Right Column: Execution Engine, Route & Guardrail Settings
    settings && h('form', {
      className: 'pg-panel-box pg-runtime-form',
      onSubmit: (e) => { e.preventDefault(); onSaveSettings(); },
    },
      h('h2', { className: 'pg-box-title' }, t('routeSection')),

      h('fieldset', { className: 'pg-fieldset' },
        h('legend', null, t('engineSection')),
        h('label', { className: 'pg-field' },
          h('span', null, t('harborPath')),
          h('input', {
            className: 'pg-mono',
            value: settings.harbor,
            onChange: (e) => onChangeSettings({ ...settings, harbor: e.target.value }),
            required: true,
          }),
        ),
      ),

      h('fieldset', { className: 'pg-fieldset' },
        h('legend', null, t('provider')),
        h('div', { className: 'pg-segmented', role: 'radiogroup', 'aria-label': t('provider') },
          [
            { value: 'deepseek-official', label: 'DeepSeek API' },
            { value: 'openai-compatible', label: 'OpenAI-compatible API' },
          ].map(opt => h('button', {
            key: opt.value,
            type: 'button',
            role: 'radio',
            'aria-checked': provider === opt.value,
            className: `pg-seg-btn ${provider === opt.value ? 'is-active' : ''}`,
            onClick: () => onChangeSettings({ ...settings, provider: opt.value }),
          }, opt.label)),
        ),

        h('label', { className: 'pg-field' },
          h('span', null, t('model')),
          h('input', {
            className: 'pg-mono',
            value: settings.model,
            onChange: (e) => onChangeSettings({ ...settings, model: e.target.value }),
            required: true,
          }),
        ),

        provider === 'openai-compatible' && h(React.Fragment, null,
          h('label', { className: 'pg-field' },
            h('span', null, t('baseURL')),
            h('input', {
              type: 'url',
              className: 'pg-mono',
              required: true,
              value: settings.baseURL || '',
              onChange: (e) => onChangeSettings({ ...settings, baseURL: e.target.value }),
              placeholder: 'https://api.example.com/v1',
            }),
          ),
          h('div', { className: 'pg-field-grid-2' },
            h('label', { className: 'pg-field' },
              h('span', null, t('contextWindow')),
              h('input', {
                type: 'number',
                min: 4096,
                max: 2000000,
                required: true,
                value: settings.contextWindow ?? 32768,
                onChange: (e) => onChangeSettings({ ...settings, contextWindow: e.target.value }),
              }),
            ),
            h('label', { className: 'pg-field' },
              h('span', null, t('maxTokens')),
              h('input', {
                type: 'number',
                min: 256,
                required: true,
                value: settings.maxTokens ?? 8192,
                onChange: (e) => onChangeSettings({ ...settings, maxTokens: e.target.value }),
              }),
            ),
          ),
        ),
      ),

      h('fieldset', { className: 'pg-fieldset' },
        h('legend', null, t('guardrailSection')),
        h('div', { className: 'pg-field-grid-2' },
          h('label', { className: 'pg-field' },
            h('span', null, t('timeout')),
            h('input', {
              type: 'number',
              min: 30,
              max: 900,
              required: true,
              value: settings.timeout,
              onChange: (e) => onChangeSettings({ ...settings, timeout: e.target.value }),
            }),
          ),
          h('label', { className: 'pg-field' },
            h('span', null, t('budget')),
            h('input', {
              type: 'number',
              min: 0.01,
              max: 1000,
              step: 0.01,
              required: true,
              value: settings.budget,
              onChange: (e) => onChangeSettings({ ...settings, budget: e.target.value }),
            }),
          ),
        ),
        h('p', { className: 'pg-muted pg-xs' }, t('credentialHelp')),
        h('div', { className: 'pg-banner pg-banner-warn' },
          h(Icons.alert, { size: 15 }),
          h('span', null, t('budgetScope')),
        ),
      ),

      h('div', { className: 'pg-form-actions' },
        h('button', { type: 'submit', className: 'pg-btn pg-btn-primary', disabled: busy }, t('saveSettings')),
      ),
    ),
  );
}
