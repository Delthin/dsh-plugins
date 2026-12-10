import { z } from 'zod';
import { diffLines } from 'diff';
import { baseCard, id, list, splitTextLines, text } from './shared.js';
import { bullet, indentLines } from './submission-common.js';

export function diffRows(before, after) {
  let left = 1, right = 1;
  const rows = [];
  for (const part of diffLines(before, after)) {
    for (const line of splitTextLines(part.value)) rows.push({ kind: part.added ? 'added' : part.removed ? 'removed' : 'same', before: part.added ? null : left++, after: part.removed ? null : right++, text: line });
  }
  return rows;
}

// An anchor is current only when its quote still matches the line; stale side/line/quote are historical, not the current row.
export function annotationPlaced(card, annotation) {
  const text = annotation.side === 'before' ? card.beforeText : card.afterText;
  return annotation.stale !== true && splitTextLines(text)[annotation.line - 1] === annotation.quote;
}

const lineText = z.string().max(60000).refine(value => value.split('\n').length <= 1000, 'At most 1000 lines');
const annotation = z.strictObject({
  id, side: z.enum(['before', 'after']), line: z.number().int().min(1).max(1000),
  quote: z.string().max(60000), text, resolved: z.boolean(), replies: z.array(text).max(20), stale: z.boolean().optional(),
});

export const definition = {
  schema: z.strictObject({
    ...baseCard, kind: z.literal('Diff'),
    beforeText: lineText, afterText: lineText,
    path: z.string().min(1).max(1000).optional(),
  }),
  purpose: '前后文本、行号与批注',
  example: {
    title: '配置改动',
    beforeText: 'const timeout = 1000;\n',
    afterText: 'const timeout = 5000;\n',
    submitLabel: '提交批注',
  },
  rules: [
    'beforeText 与 afterText 必填，各最多 1000 行、60000 字符；path 可选，为不带行号后缀的工作区相对或绝对路径。',
    '批注锚点按 side/line/quote 精确匹配；原文改动后批注保留为 stale 仍可提交，只有用户显式重新定位才恢复锚定。',
  ],
  inputShape: {
    annotations: list(annotation, 100).optional(),
  },
  draft: { keyed: ['annotations'] },
  // Keep every annotation; an anchor is current only on exact side/line/quote agreement.
  // Stale entries stay submittable as unplaced opinions and are reattached only by explicit user action.
  merge(card, input) {
    const staleAnnotations = [];
    const lines = { before: splitTextLines(card.beforeText), after: splitTextLines(card.afterText) };
    const annotations = (input.annotations ?? []).map(annotation => {
      const placed = lines[annotation.side][annotation.line - 1] === annotation.quote;
      if (placed) {
        if (!annotation.stale) return annotation;
        const { stale, ...rest } = annotation;
        return rest;
      }
      staleAnnotations.push(`${annotation.side}:${annotation.line}`);
      return annotation.stale ? annotation : { ...annotation, stale: true };
    });
    return { input: { ...input, annotations }, staleAnnotations };
  },
  describe(card, input, ctx) {
    const { zh, message, fields } = ctx;
    const lines = card.path ? [bullet((zh ? '文件：' : 'File: ') + card.path)] : [];
    const annotations = input.annotations ?? [];
    if (!annotations.length) return message(zh ? '这次没留批注，请继续。' : 'I didn’t leave any comments this time. Please go ahead.', lines);
    const activeAnnotations = [], unplacedAnnotations = [];
    for (const annotation of annotations) {
      (annotationPlaced(card, annotation) ? activeAnnotations : unplacedAnnotations).push(annotation);
    }
    function annotationLines({ side, line, quote, text, resolved, replies }) {
      const anchor = zh ? `${side === 'before' ? '原' : '新'}第 ${line} 行` : `${side === 'before' ? 'Old' : 'New'} line ${line}`;
      return [
        bullet(anchor + (resolved ? (zh ? ' [已处理]' : ' [resolved]') : '')),
        '  > ' + indentLines(quote, '  > '),
        '',
        '  ' + indentLines(text),
        ...replies.map(reply => '  - ' + indentLines((zh ? '回复：' : 'Reply: ') + reply, '    ')),
      ];
    }
    if (activeAnnotations.length) lines.push('', zh ? '当前批注：' : 'Current comments:', ...activeAnnotations.flatMap(annotationLines));
    if (unplacedAnnotations.length) lines.push('', zh
      ? '以下批注对应的原文有改动，原行号和引用仅供参考：'
      : 'Comments where the original line changed (old line numbers and quotes are for reference only):',
    ...unplacedAnnotations.flatMap(annotationLines));
    if (fields.length) lines.push('');
    return message(zh ? '这是我的审阅意见：' : 'here are my review comments:', lines,
      zh ? '请根据这些批注继续处理。' : 'Please follow up on these comments.');
  },
};
