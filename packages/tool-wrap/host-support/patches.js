// Audited local adaptation, deliberately independent of the plugin's open host range.
export const HOST_VERSION = '0.2.2-rc.1';
const bookkeepingPredicate = `function isPromptCompositionBookkeeping(event) {
  return event?.type === "user/message" && event.data.content.length === 0 && (event.data.source.kind === "prompt-composition-cleared" || event.data.source.kind === "prompt-composition-state" || event.data.source.kind !== "user" && event.data.source.compositionAuthority === true);
}
`;
export const PATCHES = [
  {
    name: '@deepseek-ai/dsh-system-prompt',
    sha256: '18b692b03bbb717589085f63b126cbcf22963763c5a0565bb3a7a5d254e8e4a7',
    edits: [
      ['function resolveContext(entry, context) {', 'function resolveContext(entry, context, composition) {'],
      ['\t\tname: entry.name,\n\t\ttext:', '\t\tname: entry.name,\n\t\tcompositionSource: composition?.registrationMetadata(entry, "context", context.scope),\n\t\ttext:'],
      ['resolveContext(provider, context)', 'resolveContext(provider, context, this.ctx.get("toolWrapPromptComposition"))', 2],
      ['resolveContext(entry, context)', 'resolveContext(entry, context, this.ctx.get("toolWrapPromptComposition"))'],
      ['\t\t\t\tname: section.name,\n\t\t\t\ttext:', '\t\t\t\tname: section.name,\n\t\t\t\tcompositionSource: this.ctx.get("toolWrapPromptComposition")?.registrationMetadata(section, "section", scope),\n\t\t\t\ttext:'],
      ['\tsection(section) {', '\t// Local tool-wrap admission adapter v1; not an upstream public API.\n\tget promptCompositionVersion() { return globalThis[Symbol.for("dsh.tool-wrap.admission.v1")] === true && globalThis[Symbol.for("dsh.tool-wrap.instructions.v1")] === true && globalThis[Symbol.for("dsh.tool-wrap.session.v1")] === true ? 1 : 0; }\n\tasync admitContributions(input) {\n\t\tif (this.promptCompositionVersion !== 1) return undefined;\n\t\treturn this.ctx.get("toolWrapPromptComposition")?.admit(input);\n\t}\n\tsection(section) {'],
    ],
  },
  {
    name: '@deepseek-ai/dsh-agent-loop',
    sha256: 'a6fa8e0c7c90191caf5f4a3bb5c624a86e9845cf3c79d020b71420d0e20ae4c1',
    edits: [
      ['import ', 'import { commitPromptComposition, restorePromptComposition, hasPromptComposition, validatePromptComposition, canAppendPromptCompositionSystem } from "./tool-wrap-admission.js";\nglobalThis[Symbol.for("dsh.tool-wrap.admission.v1")] = true;\nimport ', 1, true],
      ['\t\t\tconst sections = renderContextSections(this.loopCtx.systemPrompt.refreshContext(assembly, {\n\t\t\t\t...assembleContextFor(this, signal),\n\t\t\t\tmodelSelection: decision.selection\n\t\t\t}));', '\t\t\tconst admissionAssembly = this.loopCtx.systemPrompt.refreshContext(assembly, {\n\t\t\t\t...assembleContextFor(this, signal),\n\t\t\t\tmodelSelection: decision.selection\n\t\t\t});\n\t\t\tconst sections = renderContextSections(admissionAssembly);\n\t\t\tconst composition = await this.loopCtx.systemPrompt.admitContributions({\n\t\t\t\tagent: this, assembly: admissionAssembly, messages: decision.messages,\n\t\t\t\ttoolSet: decision.toolSet, modelSelection: decision.selection, signal\n\t\t\t});'],
      ['\n\t\t\tconst context = this.runtimeContext.project(joinContextSections(sections), sections);', '\n\t\t\tif (composition !== undefined) validatePromptComposition(composition);\n\t\t\tconst context = this.runtimeContext.project(joinContextSections(sections), sections);'],
      ['this.systemPrompt.project(renderedPrompt, {', 'this.systemPrompt.project(composition?.systemText ?? renderedPrompt, {'],
      ['inHistory: preparedCall?.systemPromptUpdate === "in-history",', 'inHistory: preparedCall?.systemPromptUpdate === "in-history" && (composition === undefined ? !hasPromptComposition(this.session) : canAppendPromptCompositionSystem(this.session, composition)),'],
      ['\t\t\tlet contextAdmitted = false;\n\t\t\tif (firstAttempt)', '\t\t\tif (composition !== undefined) commitPromptComposition(this.session, composition, decision.messages, firstAttempt);\n\t\t\telse {\n\t\t\t\trestorePromptComposition(this.session);\n\t\t\tlet contextAdmitted = false;\n\t\t\tif (firstAttempt)'],
      ['\t\t\tfirstAttempt = false;\n\t\t\tconst request =', '\t\t\t}\n\t\t\tfirstAttempt = false;\n\t\t\tconst request ='],
    ],
  },
  {
    name: '@deepseek-ai/dsh-agent-instructions',
    sha256: 'afbd526d1e3126a368774f24105140adc3ef532ca4aa93cfa0fb1318d5b9b75d',
    edits: [
      ['import ', 'globalThis[Symbol.for("dsh.tool-wrap.instructions.v1")] = true;\nimport ', 1, true],
      ['renderInstructionChains(items.map((item) => item.file), maxBytes, {', 'renderInstructionChains(items.map((item) => ({ ...item.file, compositionAction: item.change.action })), maxBytes, {'],
      ['absolutePath: `removed:${scope}`,', 'absolutePath: scopeInstructionFile(scope, projectRoot, resolved).absolutePath,'],
      ['function renderAgentInstructionSet(files, options) {', `function compositionBlocks(rendered, style, maxBytes) {
  const blocks = rendered.sections.map((file, index) => ({
    key: file.absolutePath,
    path: file.displayPath,
    action: file.compositionAction ?? "set",
    scope: isUserGlobalInstruction(file) ? "global" : "project",
    text: rendered.sections.length === 1 ? rendered.text : buildInstructionText([file], maxBytes, index === 0 ? rendered.omitted : [], rendered.truncated.filter(item => item.displayPath === file.displayPath), { ...style, intro: index === 0 ? rendered.intro ?? "" : "" })
  }));
  if (!blocks.length && rendered.text) blocks.push({ key: "budget:" + instructionContentSha1(JSON.stringify(rendered.omitted.map(file => file.absolutePath))), path: "@instruction-budget", action: "set", scope: "project", text: rendered.text });
  return blocks;
}
function renderAgentInstructionSet(files, options) {`],
      ['const { text, omitted, truncated, represented } = renderInstructionChains(files, options.maxBytes, style);', 'const details = renderInstructionChains(files, options.maxBytes, style);\n\tconst { text, omitted, truncated, represented } = details;'],
      ['\t\t\ttext,\n\t\t\tomitted,\n\t\t\ttruncated\n\t\t},\n\t\tincluded: represented', '\t\t\ttext,\n\t\t\tomitted,\n\t\t\ttruncated,\n\t\t\tcompositionSections: compositionBlocks(details, style, options.maxBytes)\n\t\t},\n\t\tincluded: represented'],
      ['\t\ttext: rendered.text,\n\t\tchanges: items.filter', '\t\ttext: rendered.text,\n\t\tcompositionSections: compositionBlocks(rendered, { intro: "", section(file) { const item = byAbsolutePath.get(file.absolutePath); return changedSectionText({ ...item, file }); } }, maxBytes),\n\t\tchanges: items.filter'],
      ['function agentInstructionsHook(text, changes) {', 'function agentInstructionsHook(text, changes, compositionSections = []) {'],
      ['\t\t\tform: "instructions",\n\t\t\tchanges\n', '\t\t\tform: "instructions",\n\t\t\tcompositionSections,\n\t\t\tchanges\n'],
      ['agentInstructionsHook(rendered.text, rendered.changes)', 'agentInstructionsHook(rendered.text, rendered.changes, rendered.compositionSections)'],
      ['\t\tconst content = [];\n\t\tconst changes = [];', '\t\tconst content = [];\n\t\tconst changes = [];\n\t\tconst compositionSections = [];'],
      ['const keepVisibleBaseline = visibleBaseline?.baselineIdentity === identity;', 'const keepVisibleBaseline = visibleBaseline?.baselineIdentity === identity && (!ctx.get("toolWrapPromptComposition")?.enabled || Array.isArray(visibleBaseline.compositionSections));'],
      ['\t\t\t\tcontent.push(...baselineContent);', '\t\t\t\tcontent.push(...baselineContent);\n\t\t\t\tcompositionSections.push(...instructions.rendered.compositionSections);'],
      ['\t\t\tcontent.push(...update.context.content);', '\t\t\tcontent.push(...update.context.content);\n\t\t\tcompositionSections.push(...(update.context.source.compositionSections ?? []));'],
      ['\t\t\t\t...desiredBaseline ? { baselineIdentity: identity } : {},\n\t\t\t\tchanges', '\t\t\t\t...desiredBaseline ? { baselineIdentity: identity } : {},\n\t\t\t\tcompositionSections,\n\t\t\t\tchanges'],
    ],
  },
  {
    name: '@deepseek-ai/dsh-session',
    sha256: '6fad466aa1f7aa64bfa038681ead5721f66c88e9891e25d357d2b8edbccd5494',
    edits: [
      ['import ', 'globalThis[Symbol.for("dsh.tool-wrap.session.v1")] = true;\nimport ', 1, true],
      ['function deriveEventMessage(event, projectedMessages) {', bookkeepingPredicate + 'function deriveEventMessage(event, projectedMessages) {'],
      ['case "user/message": return event.data;', 'case "user/message": return isPromptCompositionBookkeeping(event) ? null : event.data;'],
      // Only one-to-one, already-invisible bookkeeping replacements retain the native content generation.
      ['\t\t...range\n\t};', '\t\t...range,\n\t\tcompositionBookkeepingOnly: range.shadowedSeqs.length === 1 && [event, events[range.shadowedSeqs[0] - baseSeq]].every(item => isPromptCompositionBookkeeping(item) && deriveEventMessage(item, state.projectedMessages) === null)\n\t};'],
      ['\t\tstate.replaceGeneration += 1;\n\t\tstate.contentGeneration += 1;', '\t\tstate.replaceGeneration += 1;\n\t\tif (!plan.compositionBookkeepingOnly) state.contentGeneration += 1;'],
      // The plugin-record commit uses a class-private brand, so a Session from this adapted copy can
      // only be reached through its own class; the package export belongs to the original copy.
      ['\tstatic {\n\t\tcommitPluginRecord = (session, type, data) => session.#appendRecord(type, data);\n\t}', '\t/** Local tool-wrap adapter: commit an ignorable plugin record on this Session class. */\n\ttoolWrapRecordPluginEvent(type, data) { return this.#appendRecord(type, data); }\n\tstatic {\n\t\tcommitPluginRecord = (session, type, data) => session.#appendRecord(type, data);\n\t}', 1],
    ],
  },
  {
    name: '@deepseek-ai/dsh-session', file: 'lib/types/surface.js',
    sha256: 'ebe8920a22fca8d987cbacab94c9db92f71df44863f58370a1be559155be734e',
    edits: [
      ['export function deriveEventMessage(event, projectedMessages) {', bookkeepingPredicate + 'export function deriveEventMessage(event, projectedMessages) {'],
      ["case 'user/message': {\n            return event.data;", "case 'user/message': {\n            if (isPromptCompositionBookkeeping(event)) return null;\n            return event.data;"],
      ['        ...range,\n    };', '        ...range,\n        compositionBookkeepingOnly: range.shadowedSeqs.length === 1 && [event, events[range.shadowedSeqs[0] - baseSeq]].every(item => isPromptCompositionBookkeeping(item) && deriveEventMessage(item, state.projectedMessages) === null),\n    };'],
      ['        state.replaceGeneration += 1;\n        state.contentGeneration += 1;', '        state.replaceGeneration += 1;\n        if (!plan.compositionBookkeepingOnly) state.contentGeneration += 1;'],
    ],
  },
];

// rc3 retains the audited admission/session boundaries and takes context sections directly.
const rc3Hashes = [
  '619c2f5d6291377e85eb2a682476ab5fa96a2c5e03230fbf0ed6c4d06fa704ac',
  'f09f60814d4e96a880f41b9fc3832f33c56a28f954f48810d8439ce83ad6ffa8',
  'afbd526d1e3126a368774f24105140adc3ef532ca4aa93cfa0fb1318d5b9b75d',
  'd9911b5e1585bcb142d03ce46eb2990b3fc7c254de5a76d3ffb124bd2469216c',
  '1751d34a34f53106dcc8d5d8e816d04878bc4cc9365722c6c50c2be67571c352',
];
export const PATCHES_BY_VERSION = {
  [HOST_VERSION]: PATCHES,
  '0.2.2-rc.3': PATCHES.map((patch, index) => ({
    ...patch, sha256: rc3Hashes[index],
    edits: patch.edits.map(edit => edit.map(value => typeof value === 'string'
      ? value.replaceAll('this.runtimeContext.project(joinContextSections(sections), sections)', 'this.runtimeContext.project(sections)')
        .replaceAll('events[range.shadowedSeqs[0] - baseSeq]', 'read(range.shadowedSeqs[0])') : value)),
  })),
};
// rc.5 publishes byte-identical builds for these five audited rc.3 files.
PATCHES_BY_VERSION['0.2.2-rc.5'] = PATCHES_BY_VERSION['0.2.2-rc.3'];

// Alpha admits named system sections natively; keep its append/replay protocol.
const alphaSystemMethods = `
  resetCompositionSystem(session, { turn, step }) {
    for (const { seq, isEmpty } of [...session.surface.systemNodes]) {
      if (isEmpty) continue;
      session.append("system/message", { turn, step, message: createMessage({ role: "system", content: [], source: { kind: "system-prompt", sections: [], reset: true } }) }, { surfaceOp: { op: "replace", startSeq: seq, endSeq: seq }, sourceEventSeqs: [seq] });
    }
  }
  compositionSystemUpdates(session, plan, retry, reset, position) {
    if (reset) this.resetCompositionSystem(session, position);
    const contributions = plan.systemContributions ?? [{ id: "system", text: plan.systemText }];
    const sections = contributions.map((item, order) => ({ kind: "active", name: "tool-wrap:" + item.id, order, text: item.text.trim(), complete: false }));
    const names = new Set(sections.map(section => section.name));
    for (const previous of this.admission.stateOf(session).sections) {
      if (!names.has(previous.name)) sections.push({ kind: "retired", name: previous.name, order: previous.order, notice: "The earlier instructions from " + previous.name + " no longer apply.", complete: false });
    }
    return this.systemUpdates(session, sections, retry);
  }
`;
const alphaHashes = [
  'fe3d5d8823621f47278a6e6a8e03154da6c25a83a9fff271f614baed9594cfd2',
  '48cb4bafc5aaf92af3a37d82e652b8d5dd2310561ea25689538543bd72403f50',
  'afbd526d1e3126a368774f24105140adc3ef532ca4aa93cfa0fb1318d5b9b75d',
  'c9f68cb03d76f25193ac5ebf0a2ba58eb9b790285fbcdfcc235d8052dec767fa',
  '038c79abe41fc8e3ee65a3506864b5172f071cef581cbd9b3522b10e96259eec',
];
PATCHES_BY_VERSION['0.2.3-alpha.2'] = PATCHES_BY_VERSION['0.2.2-rc.3'].map((patch, index) => ({
  ...patch, sha256: alphaHashes[index],
  edits: index === 0 ? patch.edits.map((edit, position) => position === 4
    ? ['\t\t\tconst assembled = {\n\t\t\t\tname: section.name,', '\t\t\tconst assembled = {\n\t\t\t\tname: section.name,\n\t\t\t\tcompositionSource: this.ctx.get("toolWrapPromptComposition")?.registrationMetadata(section, "section", scope),']
    : position === 5 ? [edit[0], alphaSystemMethods + edit[1]] : edit)
    : index === 1 ? patch.edits.filter((_edit, position) => position !== 3 && position !== 4 && position !== 5).concat([
      ['\t\t\tlet contextAdmitted = false;\n\t\t\tfor (const { message, intent } of assembly.systemUpdates(!firstAttempt))', '\t\t\tif (composition !== undefined) {\n\t\t\t\tfor (const { message, intent } of this.loopCtx.systemPrompt.compositionSystemUpdates(this.session, composition, !firstAttempt, !canAppendPromptCompositionSystem(this.session, composition), { turn, step })) this.session.append("system/message", { turn, step, message }, intent);\n\t\t\t\tcommitPromptComposition(this.session, composition, decision.messages, firstAttempt);\n\t\t\t} else {\n\t\t\t\tconst hadComposition = hasPromptComposition(this.session);\n\t\t\t\trestorePromptComposition(this.session);\n\t\t\t\tif (hadComposition) this.loopCtx.systemPrompt.resetCompositionSystem(this.session, { turn, step });\n\t\t\tlet contextAdmitted = false;\n\t\t\tfor (const { message, intent } of assembly.systemUpdates(!firstAttempt))'],
    ]) : patch.edits,
}));

// Preserve native browser Peer lifetimes while distinguishing API credentials for local review controls.
PATCHES_BY_VERSION['0.2.3-alpha.2'].push(
{
  "name": "@deepseek-ai/dsh-host-authentication-token",
  "sha256": "0944cd24dc6dc3d0b20ef2ca840a788de498eede4aa49154adc3dda9a02d9a6a",
  "edits": [
    [
      "\tconst auth = await BrowserAuth.create(ctx[Context.root], ctx.credentials, config.cookieMaxAgeDays);",
      "\tconst auth = await BrowserAuth.create(ctx[Context.root], ctx.credentials, config.cookieMaxAgeDays);\n\tctx.provide(\"browserAuthentication\", { authenticatedUrl: auth.authenticatedUrl.bind(auth), isAuthenticated: auth.isAuthenticated.bind(auth), authorizeIndex: auth.authorizeIndex.bind(auth) });"
    ],
    [
      "\tconst peer = ctx.connection.createPeer({ principal: { kind: \"owner\" } });",
      "\tconst peer = ctx.connection.createPeer({ principal: { kind: \"owner\" } });\n\tObject.defineProperty(peer, Symbol.for(\"dsh.native-browser-owner.v1\"), { value: true });"
    ]
  ]
},
{
  "name": "@deepseek-ai/dsh-client-remote-connection",
  "sha256": "9f45a5aa26f0ea6a2ca1d12909cd02a3eb69b87fe085641170d1161bed620162",
  "edits": [
    [
      "\t\t\tconst peer = ctx.connection.createPeer({ principal: { kind: \"owner\" } });",
      "\t\t\tconst peer = ctx.connection.createPeer({ principal: { kind: \"owner\" } });\n\t\t\tObject.defineProperty(peer, Symbol.for(\"dsh.native-browser-owner.v1\"), { value: true });"
    ]
  ]
}
);

// Authenticate through the provider Context, not a settings consumer's injection scope.
PATCHES_BY_VERSION['0.2.3-alpha.2'].push({
  "name": "@deepseek-ai/dsh-client-connection",
  "sha256": "b7d24b75a0d619b230d98fe27d5d01a2a7bfb6f58578ac184dded8dcc3afaf79",
  "edits": [
    [
      "return this.authentication.authenticate(request);",
      "return this.owner[\"connection.authentication\"].authenticate(request);"
    ]
  ]
});

export function patchSource(source, patch) {
  let output = source;
  for (const [before, after, expected = 1, firstOnly = false] of patch.edits) {
    const count = output.split(before).length - 1;
    if (firstOnly ? !output.startsWith(before) : count !== expected) throw new Error(`${patch.name}: unsupported patch anchor (${count}, expected ${expected})`);
    output = firstOnly ? output.replace(before, after) : output.split(before).join(after);
  }
  return output;
}

// Alpha.4 separates session storage and captures registry ToolSteps at admission.
const alpha4Hashes = [
  "946b9d981c1bc761ed5db7fab488eadadd5c54fdeb5f48639dfbb766942807b0",
  "5c1ba7c50977f2fa1a3e0ff0774472d3d0433386f28e14c75d1e61a7a2d69d91",
  "91cd26ebc1838af295b20ed1fb239f93cc84c8525ac8f7a7312d5aee4c668689",
  "95d663ca6f33bbb0240f9e08c455a6ac72ab1df96e2e9e8fd0a889d8e743f0de",
  "0957ca1333ab1d14107e4831ce6695d83798367e275dc3f2c16a2b4469ed0855"
];
const alpha4 = PATCHES_BY_VERSION['0.2.3-alpha.2'].slice(0, 3).map((patch, index) => ({
  ...patch, sha256: alpha4Hashes[index],
  edits: patch.edits.map(edit => edit.map(value => typeof value === 'string'
    ? value.replaceAll('toolSet: decision.toolSet', 'toolStep: decision.toolStep')
      .replace('globalThis[Symbol.for("dsh.tool-wrap.session.v1")] === true ?', 'globalThis[Symbol.for("dsh.tool-wrap.session.v1")] === true && globalThis[Symbol.for("dsh.tool-wrap.session-store.v1")] === true ?') : value)),
}));
// Preview also projects contexts in alpha.4; validation belongs only to request admission.
alpha4[1].edits[2] = ["\t\t\tconst startsRequestSeries = firstAttempt && decision.startsRequestSeries === true;", "\t\t\tif (composition !== undefined) validatePromptComposition(composition);\n\t\t\tconst startsRequestSeries = firstAttempt && decision.startsRequestSeries === true;"];
const alphaSession = PATCHES_BY_VERSION['0.2.3-alpha.2'][3];
alpha4.push({ ...alphaSession, sha256: alpha4Hashes[3], edits: alphaSession.edits.slice(0, 3) });
alpha4.push({ name: '@deepseek-ai/dsh-session-store', sha256: alpha4Hashes[4], edits: [
  ['import ', 'globalThis[Symbol.for("dsh.tool-wrap.session-store.v1")] = true;\n' + bookkeepingPredicate + 'import ', 1, true],
  ...alphaSession.edits.slice(3),
] });
PATCHES_BY_VERSION['0.2.3-alpha.4'] = alpha4;

// 0.3 renders instruction changes with a host-aware style shared by the whole batch.
const alpha030Hashes = [
  '8b77eb8261320dcdc956b2e0be7164892bd37a2ea9707df1bb3e731fdb01c16f',
  '07e844c0740a06bda2e6d5decab2fa65326d8b4e4bfd14ebe5f4dfa7300018e6',
  'c625ce069a08949d4e9e14f47587815a27416df91c2ac8c4cf05a365fb67a89d',
  'ccaca187d20608386bd1d1d0e6b6dbff0b34d78350d99f53abd126e551cc43f1',
  '38f111e172b6cd403808462ee049be051b4a830f91070207002e509200f64451',
];
const instructions030 = [...alpha4[2].edits];
instructions030[1] = [
  'renderInstructionChains(items.map((item) => item.file), maxBytes, style);',
  'renderInstructionChains(items.map((item) => ({ ...item.file, compositionAction: item.change.action })), maxBytes, style);',
];
instructions030[3] = [instructions030[3][0], instructions030[3][1]
  .replace('compositionBlocks(rendered, style, maxBytes)', 'compositionBlocks(rendered, style, maxBytes, hosts)')
  .replace('key: file.absolutePath,', 'key: instructionFileKey(file.absolutePath, hosts && hosts.project !== hosts.userGlobal && !isUserGlobalDirectory(scopeForDisplayPath(file.displayPath)) ? hosts.project : undefined),')];
instructions030[5] = [instructions030[5][0], instructions030[5][1].replace('compositionBlocks(details, style, options.maxBytes)', 'compositionBlocks(details, style, options.maxBytes, options.hosts)')];
instructions030[6] = [instructions030[6][0], '\t\ttext: rendered.text,\n\t\tcompositionSections: compositionBlocks(rendered, style, maxBytes, hosts),\n\t\tchanges: items.filter'];
PATCHES_BY_VERSION['0.3.0-alpha.1'] = alpha4.map((patch, index) => ({
  ...patch, sha256: alpha030Hashes[index], edits: index === 2 ? instructions030 : patch.edits,
}));
// RC1 ships byte-identical versions of all five audited files.
PATCHES_BY_VERSION['0.3.0-rc.1'] = PATCHES_BY_VERSION['0.3.0-alpha.1'];

// RC2 only changes agent-loop startup config; the composition edits are unchanged.
PATCHES_BY_VERSION['0.3.0-rc.2'] = PATCHES_BY_VERSION['0.3.0-rc.1'].map(patch =>
  patch.name === '@deepseek-ai/dsh-agent-loop'
    ? { ...patch, sha256: '0fd3fdba8bc06c1b88e364495b93ee19809f6ea55eb9d00ab52268b2dc3c14d0' }
    : patch);
