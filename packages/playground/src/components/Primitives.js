// Shared accessible UI primitives for DSH Playground

let dialogCounter = 0;

export function BoundedDialog({ open, onClose, title, subtitle, width = 560, children, footer }) {
  const ref = useRef(null);
  const returnFocus = useRef(null);
  const titleIdRef = useRef(null);
  if (!titleIdRef.current) titleIdRef.current = `pg-dlg-title-${++dialogCounter}`;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    returnFocus.current = document.activeElement;
    if (!dialog.open) {
      try { dialog.showModal(); } catch { dialog.setAttribute('open', ''); }
    }
    return () => {
      if (dialog.open) dialog.close();
      const target = returnFocus.current;
      returnFocus.current = null;
      if (target && typeof target.focus === 'function' && target.isConnected) {
        target.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return h('dialog', {
    ref,
    className: 'pg-dialog',
    'aria-labelledby': titleIdRef.current,
    style: { maxWidth: `${width}px` },
    onCancel: (e) => { e.preventDefault(); onClose(); },
    onClick: (e) => { if (e.target === ref.current) onClose(); },
  },
    h('div', { className: 'pg-dialog-shell' },
      h('header', { className: 'pg-dialog-head' },
        h('div', { className: 'pg-dialog-titles' },
          h('h2', { id: titleIdRef.current }, title),
          subtitle && h('p', { className: 'pg-muted' }, subtitle),
        ),
        h('button', {
          type: 'button',
          className: 'pg-icon-btn',
          onClick: onClose,
          'aria-label': 'Close',
        }, h(Icons.close, { size: 16 })),
      ),
      h('div', { className: 'pg-dialog-body' }, children),
      footer && h('footer', { className: 'pg-dialog-foot' }, footer),
    ),
  );
}

export function StatusPill({ status, phase, t }) {
  const active = isActiveStatus(status);
  const displayKey = active && phase ? phase : status;
  const tone = status === 'passed' ? 'success'
    : (status === 'failed' || status === 'error') ? 'error'
    : (status === 'timed_out' || status === 'interrupted' || status === 'stopping') ? 'warn'
    : active ? 'brand'
    : 'neutral';
  return h('span', { className: `pg-pill pg-pill-${tone}` },
    h('span', { className: active ? 'pg-dot pg-dot-pulse' : 'pg-dot', 'aria-hidden': true }),
    h('span', null, t(displayKey) || displayKey),
  );
}

export function RunnerTag({ agent, model, t, compact = false }) {
  const label = compact ? (t(`${agent}Short`) || agent) : (t(agent) || agent);
  return h('span', { className: `pg-runner pg-runner-${agent}` },
    h(RunnerIcon, { agent, size: 13 }),
    h('span', { className: 'pg-runner-name' }, label),
    agent === 'dsh' && model && h('span', { className: 'pg-runner-model', title: model }, model),
  );
}

export function RewardMeter({ reward, rule, status }) {
  const threshold = rule?.threshold ?? 1;
  const hasReward = typeof reward === 'number' && Number.isFinite(reward);
  const ratio = hasReward && threshold > 0 ? Math.max(0, Math.min(1, reward / threshold)) : (hasReward && reward >= threshold ? 1 : 0);
  const tone = !hasReward ? 'neutral' : (status === 'passed' || reward >= threshold ? 'success' : 'error');
  return h('div', { className: 'pg-reward' },
    h('span', { className: `pg-reward-num pg-tone-${tone}` }, hasReward ? String(reward) : '—'),
    hasReward && h('span', { className: 'pg-reward-bar', 'aria-hidden': true },
      h('span', { className: `pg-reward-fill pg-fill-${tone}`, style: { width: `${Math.max(ratio * 100, reward > 0 ? 12 : 0)}%` } }),
    ),
    rule && h('span', { className: 'pg-reward-thresh' }, `≥${threshold}`),
  );
}

export function CopyButton({ text, t, className = '' }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);
  const handleCopy = async (e) => {
    e.stopPropagation();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard unavailable */ }
  };
  return h('button', {
    type: 'button',
    className: `pg-btn pg-btn-ghost pg-btn-xs ${className}`,
    onClick: handleCopy,
    title: t('copy'),
  },
    h(copied ? Icons.check : Icons.copy, { size: 13 }),
    h('span', null, copied ? t('copied') : t('copy')),
  );
}

export function SvgPreview({ text, label, t }) {
  const [failedText, setFailedText] = useState(null);
  if (text === failedText) return h('p', { className: 'pg-tone-error' }, t('svgError'));
  // Load untrusted artwork as an image, never as markup in the host document.
  return h('img', { className: 'pg-svg-preview', alt: label,
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text.toWellFormed())}`,
    onError: () => setFailedText(text),
  });
}

const CODE_CHUNK_SIZE = 1200;

export function CodeViewer({ text, wrap = false, filter = '', follow = false, maxHeight = 460, emptyText = '', t }) {
  const raw = text || '';
  const view = useRef(null);
  const atBottom = useRef(true);
  useEffect(() => {
    if (follow && atBottom.current && view.current) view.current.scrollTop = view.current.scrollHeight;
  }, [raw, follow]);
  const [limit, setLimit] = useState(CODE_CHUNK_SIZE);
  useEffect(() => { setLimit(CODE_CHUNK_SIZE); }, [raw, filter]);

  const allLines = useMemo(() => (raw ? raw.split(/\r?\n/) : []), [raw]);
  const query = filter.trim().toLowerCase();
  const matched = useMemo(() => {
    if (!query) return allLines.map((line, i) => ({ num: i + 1, text: line }));
    const out = [];
    for (let i = 0; i < allLines.length; i++) {
      if (allLines[i].toLowerCase().includes(query)) out.push({ num: i + 1, text: allLines[i] });
    }
    return out;
  }, [allLines, query]);

  if (!raw) {
    return h('div', { className: 'pg-code-empty' }, emptyText || '—');
  }

  const visible = follow ? matched.slice(-limit) : matched.slice(0, limit);
  const remaining = matched.length - visible.length;

  return h('div', {
    ref: view,
    onScroll: follow ? ({ currentTarget: el }) => { atBottom.current = el.scrollHeight - el.clientHeight - el.scrollTop < 8; } : undefined,
    className: `pg-code-view ${wrap ? 'pg-code-wrap' : ''}`,
    style: maxHeight ? { maxHeight: `${maxHeight}px` } : undefined,
    tabIndex: 0,
  },
    visible.map(row => h('div', { key: row.num, className: 'pg-code-line' },
      h('span', { className: 'pg-code-ln', 'aria-hidden': true }, row.num),
      h('span', { className: 'pg-code-txt' }, row.text || ' '),
    )),
    remaining > 0 && h('div', { className: 'pg-code-more' },
      h('span', { className: 'pg-muted pg-xs' }, `${t ? t('showingLines') : 'Showing'} ${follow ? remaining + 1 : 1}–${follow ? matched.length : visible.length} / ${matched.length}`),
      h('button', {
        type: 'button',
        className: 'pg-btn pg-btn-secondary pg-btn-xs',
        onClick: () => setLimit(prev => prev + CODE_CHUNK_SIZE),
      }, `${t ? t('showMoreLines') : 'Load more'} (+${Math.min(remaining, CODE_CHUNK_SIZE)})`),
    ),
  );
}

export function JsonPayload({ data, t }) {
  const formatted = useMemo(() => {
    if (data == null) return '';
    if (typeof data === 'string') return data;
    try { return JSON.stringify(data, null, 2); } catch { return String(data); }
  }, [data]);
  return h('div', { className: 'pg-json-box' },
    h('div', { className: 'pg-json-head' },
      h('span', { className: 'pg-sublabel' }, t('rawPayload')),
      h(CopyButton, { text: formatted, t }),
    ),
    h(CodeViewer, { text: formatted, wrap: true, maxHeight: 360, t }),
  );
}
