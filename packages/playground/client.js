window.__ModuleLoader__.load({
  id: '@delthin/dsh-playground',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useMemo, useCallback, useSyncExternalStore } = React;
    const ID = '@delthin/dsh-playground:playground';
    const NS = 'playground-88e8a75e';
    const dictionaries = {"zh":{"title":"DSH Playground","shortTitle":"评测工作台","intro":"核对模型指纹，或用同一组任务对比模型的交付结果。","back":"返回对话","navigation":"评测工作台导航","loading":"正在读取评测工作台…","retry":"重试","tasks":"任务集","runs":"运行与追踪","compare":"对比矩阵","fingerprints":"模型指纹","fpIntro":"用三道不同措辞的数字题，核对这条路由的回答最像哪个模型。","fpLaunch":"检测指纹","fpConfirm":"确认预算并检测","fpConsent":"本轮通过所选路由依次发送 3 次独立请求，按渠道计费。首次使用会下载 Dubias 参考库，回答在本机比对。","fpRunning":"正在检测指纹","fpStop":"停止检测","fpLoading":"正在加载参考库…","fpReceived":"已收到回答","fpBudget":"本轮授权预算","fpSamples":"数字样本","fpUsed":"有效样本","fpSampleLabel":"样本","fpIgnored":"未纳入排名","fpHistory":"检测历史","fpAgainst":"对照记录","fpSingle":"不对照","fpBest":"最接近的模型","fpConfidence":"库内置信度","fpNoConfidence":"未提供置信度","fpTop":"候选排名","fpRank":"所选 ID 排名","fpBank":"参考库","fpScope":"置信度只比较参考库中的候选。未收录的模型也可能接近某个候选，单次排名不能证明渠道换了模型。","fpAbsent":"参考库没有同名 ID","fpChangedBank":"两次使用的参考库版本不同，排名变化也可能来自样本库更新。","fpUnscorable":"三条回答都没有足够的有效整数，无法排名。","fpNotModel":"数字变化与参考样本差异太大，无法排名。","fpPartial":"只有部分样本有效，仅展示候选顺序。","fpStreamError":"模型未正常完成回答。请检查路由可用性和额度。","fpOutputLimit":"回答达到输出上限，请在运行环境调高上限后重新检测。","fpDataError":"无法加载 Dubias 参考库。请检查宿主机网络后重试。","fpScoreError":"Dubias 未能完成评分，请检查参考库和 SDK 版本。","fpSaveError":"未能保存指纹结果，请检查数据目录和可用空间。","fpNotRanked":"无排名","fpThisModel":"只看同名模型","fpReference":"对照","fpThis":"当前","environment":"运行环境","taskCount":"任务集","runCount":"总运行","modelTrials":"模型试跑","passRate":"模型通过率","calibrated":"已校准任务","unmeasured":"尚未测量","versions":"个版本","version":"任务版本","versionHistory":"版本记录","latest":"最新","importTask":"导入任务","taskName":"任务名称","taskPath":"宿主 Harbor 任务目录","importTrust":"只导入你信任的题目。后续运行会执行其中的 Dockerfile 和验证器；题目不得含凭证。","discard":"尚有未保存的题目修改。放弃这些修改并切换？","discardShort":"放弃修改","cancelAction":"取消","close":"关闭","calibration":"初始 v1 的作者侧独立 Docker 校准：nop 奖励 0，oracle 奖励 1。工作台校准请查看运行记录。","calibrationTitle":"作者侧初始校准（仅 v1 参考）","currentRule":"通过规则","editVersion":"新建不可变版本","editingBadge":"编辑草稿中","modifiedCount":"处修改","file":"任务文件","files":"文件与版本","overview":"题面与规格","taskRuns":"运行记录","fileContent":"任务文件内容","versionLabel":"新版本名称","versionNote":"版本说明（可选）","versionNotePlaceholder":"例如：补充原始资料契约校验","rewardKey":"奖励字段","threshold":"通过阈值","saveVersion":"保存为不可变版本","versionSaved":"新版本已保存，历史运行继续关联原版本与原规则。","immutable":"保存会生成完整的新版本快照；既有版本与历史成绩不会被追溯改写。","newRun":"发起评测","launchRun":"发起评测","runner":"运行器","oracle":"参考解校准 (oracle)","oracleShort":"oracle","nop":"不修改基线 (nop)","nopShort":"nop","dsh":"DSH 模型试跑","dshShort":"dsh","oracleDesc":"执行任务自带参考解并跑独立验证器，验证题目上限可达。","nopDesc":"不改动容器直接跑独立验证器，验证基线默认不通过。","dshDesc":"在隔离容器内运行被测 DSH 与选定模型，记录完整轨迹与判分。","dshScope":"DSH 在任务容器内使用独立 DSH_HOME，不读取宿主个人记忆或当前对话。","calibrationRun":"校准运行不调用模型，不产生模型费用。Harbor 创建独立 Docker 容器并执行隔离验证器。","model":"模型 ID","timeout":"执行时限（秒）","budget":"确认预算（USD）","budgetScope":"工作台按时限停止执行，金额仅记录授权预算。请在模型提供方设置扣费上限。","budgetConfirm":"我已核对模型、时限与预算，并已在提供方设置可接受的硬额度。","confirmRun":"我明确确认执行：","start":"开始运行","oneRun":"当前已有运行中的任务，需等待完成或停止后再发起新运行。","unsaved":"当前有未保存的版本修改，请先保存为新版本或放弃修改。","history":"评测运行","refresh":"刷新","emptyHistory":"还没有工作台运行记录。可点击右上角「发起评测」或从任务集启动一次校准。","emptyFiltered":"当前筛选条件下没有匹配的运行记录。","clearFilters":"重置筛选","allTasks":"全部任务","allRunners":"全部运行器","allStatuses":"全部状态","searchPlaceholder":"搜索任务、版本、模型或 Run ID…","task":"任务","status":"状态","reward":"奖励","latency":"耗时","started":"开始时间","starting":"准备中","running":"运行中","stopping":"停止中","passed":"通过","failed":"未通过","error":"执行错误","interrupted":"已中断","stop":"停止运行","rerun":"按原配置重跑","rerunOf":"重跑自","rerunSnapshot":"已锁定原运行的任务版本、运行器、模型配置、时限、预算与通过规则，将创建独立新记录。","clearRerun":"退出重跑锁定","console":"运行日志","waitingLogs":"尚未收到进程日志。","evidence":"证据与产物","evidenceHelp":"展示本次 Harbor 运行实际保留的文件。dsh.jsonl 为 DSH 事件轨迹，verifier 为验证器依据，artifacts 为容器产物。","evidenceFile":"证据文件","chooseFile":"选择文件查看","probe":"检查依赖","probing":"检查中…","environmentHelp":"检查 Harbor、Docker 和已保存的模型配置。","environmentNotProbed":"点击「检查依赖」查看当前状态。","available":"可用","unavailable":"不可用","savedRoute":"已保存的宿主模型","listed":"目录可选","credential":"模型凭证","credentialNative":"模型调用由宿主原生模型服务处理，上游凭证保留在宿主。","credentialReady":"宿主已配置凭证（界面不读取具体值）","credentialMissing":"所选路由的模型凭证尚未就绪","hostRoute":"复用 DSH 模型路由","hostProvider":"宿主路由","catalogLoading":"正在读取目录…","chooseProvider":"选择宿主路由","chooseModel":"选择模型","catalogError":"模型目录读取失败，请重试。","noProviders":"请先在 DSH 中启用模型路由。","noModels":"所选路由暂未提供模型。","credentialHelp":"独立 API 使用宿主环境变量 DSH_PLAYGROUND_API_KEY，请勿在表单或任务文件中填写密钥。","adapterPending":"执行器使用 Docker 构建缓存，安装进度见运行日志。","harborPath":"Harbor 可执行路径","saveSettings":"保存配置","settingsSaved":"运行配置已保存；每次发起运行仍需单独确认。","instruction":"任务题面","taskSpec":"环境与规格","execution":"执行状态","completed":"执行完成","elapsed":"总耗时","tokens":"Token (输入 / 输出)","cacheTokens":"缓存读取","cost":"费用 (USD)","unknown":"未知","progress":"阶段瀑布图","queued":"已排队","preparing":"准备环境","executing":"执行中","executed":"执行结束","grading":"自动判分","finished":"已结束","cancelled":"已取消","timed_out":"已超时","environment-start":"准备环境","agent-start":"启动执行器","agent-end":"执行器结束","verification-start":"启动验证器","end":"运行结束","cancel":"请求取消","provider":"模型路由","baseURL":"API 基础地址 (HTTPS)","contextWindow":"上下文窗口 (token)","maxTokens":"单次最大输出 (token)","traceTab":"轨迹与瀑布图","verifierTab":"验证与判分","logsTab":"日志流","evidenceTab":"证据与产物","traceTree":"执行瀑布图与步骤","inspector":"节点详情","selectNodeHint":"在左侧选择任意生命周期阶段、DSH 步骤或校验项查看结构化载荷。","stageEnv":"环境构建 (Environment)","stageSetup":"执行器准备 (Agent Setup)","stageAgent":"执行阶段 (Agent Execution)","stageVerifier":"独立判分 (Verifier)","traceSteps":"DSH 轨迹步骤","noTraceSteps":"本次运行暂无可显示的 DSH 事件。","traceTruncated":"轨迹预览已按行数上限截断，完整内容可在「证据与产物」中查看原文件。","traceByteCapped":"轨迹文件超过 2 MiB 在线预览上限，已截断前部内容。","compareDiffTruncated":"前 350 行一致，但文件超过预览上限且后续内容存在差异。","compareDiffUnavailable":"其中一份文件为二进制或超过在线预览上限（2 MiB），无法进行文本对比。","compareDiffError":"读取对比文件失败，请重试。","showMoreLines":"继续加载更多行","showingLines":"当前显示行","prevRun":"上一条运行","nextRun":"下一条运行","verifierChecks":"已记录校验项","noChecksRecorded":"未记录单项校验列表（当前失败或该验证器未输出单项检查结果）。","verifierReason":"验证器判定说明","verifierMode":"验证器隔离模式","allRewards":"全部奖励输出","agentMeta":"运行元数据","rawPayload":"结构化载荷","copy":"复制","copied":"已复制","searchLog":"过滤日志行…","wrapLines":"自动换行","prettyJson":"格式化视图","rawText":"原始文本","fileUnavailable":"该文件为二进制或超过在线预览大小限制（2 MiB）。","compareSelected":"对比所选","compareHint":"选择 2 至 4 次运行进行指标、耗时、校验与输出并排对比。","compareMatrix":"任务版本 × 模型比较","compareSideBySide":"并排对比","waitingPair":"等待配对","baseModel":"基准模型","stableTasks":"每次都通过","stableHint":"全部轮次都通过的题数 / 全部轮次均有有效成绩的题数","experiments":"对照实验","newExperiment":"新建对照实验","experimentName":"实验名称","copyExperiment":"复制为对照","sourceRun":"来源运行","pickAll":"全选任务","dailySuite":"DSH 日常","popularSuite":"热门挑战","starterSuite":"工程与数据","importedTasks":"本地导入","pickSuite":"选择预设题组","viewSvg":"查看画作","referenceSvg":"查看参考图","svgError":"无法显示 SVG，请检查下方源码。","visualReview":"请对照长喙与喉囊、骑姿和双脚与踏板的接触。自动判分只检查 SVG 结构。","modelSetup":"模型与路由","repeats":"每组重复次数","addModel":"添加模型","removeModel":"移除模型","candidate":"候选","trialsUnit":"次评测","eachTrial":"每次","requestUnit":"请求","totalBudget":"授权合计","maxTrials":"每轮最多 100 次评测","reviewExperiment":"核对计划","runExperiment":"开始实验","experimentBudget":"一次评测可能多次请求模型。预算只记录授权金额，扣费上限请在提供方设置。","confirmExperiment":"我确认按以上配置和预算依次执行所列评测。","pauseExperiment":"停止本轮实验","resumeExperiment":"继续未开始的评测","noRemaining":"本题已无待运行项","paused":"已暂停","reviewChanged":"配置或历史已更新，请关闭并重新核对计划。","regressed":"退步","improved":"进步","tie":"持平","missingPair":"缺测","incomparable":"条件不同","planned":"计划","unscored":"未计分","avgTime":"平均耗时","totalCost":"总费用","contextShort":"上下文","notStarted":"未开始","comparePair":"对比同轮产物","backExperiment":"返回实验","regrade":"重新判分","regradeShort":"重判","thresholdOnly":"只改阈值","newThreshold":"新通过阈值","changeThreshold":"请填写与原规则不同的阈值。","runVerifier":"重跑验证器","verifierVersion":"判分使用的任务版本","regradeHelp":"只运行独立验证器，复用原产物。新版本只能修改 tests/ 下的文件和判分规则。","confirmRegrade":"我确认另存判分结果，保留原成绩。本次不运行模型。","compareBaseline":"基准列","comparePreset":"对比本版本","compareAddRun":"添加运行到对比","compareClear":"清空对比","compareVersionWarn":"所选运行包含不同的任务版本或通过规则，指标对比仅供参考。","compareDiff":"产物与日志对比 (A vs B)","compareDiffEmpty":"两份文件内容一致。","compareDiffTailEmpty":"两份运行保留的末尾日志（最多 200,000 字符）一致，较早输出已被截断。","compareDiffTailNote":"控制台日志仅保留末尾 200,000 字符，当前仅对比保留区间。","evidenceLoadError":"读取证据文件失败，请重试。","compareDiffSelect":"选择要对比的证据或日志","metric":"维度","activeRunBanner":"运行中","viewLiveRun":"查看实时追踪","backToList":"返回运行列表","noRunsForTask":"该任务尚无工作台运行记录。","categoryAgent":"执行器 (agent)","categoryVerifier":"验证器 (verifier)","categoryArtifacts":"产物 (artifacts)","categoryJob":"作业记录 (job)","categoryOther":"其他文件","routeSection":"模型路由与参数","engineSection":"执行引擎","guardrailSection":"执行限制与预算","probeSection":"运行依赖","harborVersion":"Harbor 版本","sourcePath":"任务来源","artifactsSpec":"声明产物","timeoutSpec":"任务默认时限","resourceSpec":"容器资源","openRawFile":"在证据页打开原文件","stepCount":"步","linesMatched":"行匹配","selectForCompare":"加入对比","removeFromCompare":"移出对比","expandDetail":"查看详情","collapseDetail":"收起详情","exportRun":"导出运行","downloadFile":"下载文件","matrixHelp":"各列按记录的模型与配置分组，各行区分任务版本和判分规则。通过率只统计有效成绩；点击单元格查看最近一次运行。","directRoute":"独立连接","modelConfig":"查看配置","meanReward":"平均奖励","unscoredRuns":"次未取得有效成绩"},"en":{"title":"DSH Playground","shortTitle":"Evaluation workbench","intro":"Check fingerprints or compare what different models deliver on the same tasks.","back":"Back to conversation","navigation":"Evaluation navigation","loading":"Loading evaluation workbench…","retry":"Retry","tasks":"Datasets & Tasks","runs":"Runs & Traces","compare":"Compare","fingerprints":"Fingerprints","fpIntro":"Use three independent number prompts to check which model this route resembles.","fpLaunch":"Check fingerprint","fpConfirm":"Confirm budget and start","fpConsent":"This round makes three separate requests, billed by the selected provider. The Dubias reference bank downloads on first use. Replies are scored locally.","fpRunning":"Checking fingerprint","fpStop":"Stop check","fpLoading":"Loading the reference bank…","fpReceived":"Replies received","fpBudget":"Budget for this round","fpSamples":"Number samples","fpUsed":"Usable samples","fpSampleLabel":"Sample","fpIgnored":"Excluded from ranking","fpHistory":"Check history","fpAgainst":"Compare with","fpSingle":"No comparison","fpBest":"Closest model","fpConfidence":"Bank confidence","fpNoConfidence":"Confidence unavailable","fpTop":"Top matches","fpRank":"Requested ID rank","fpBank":"Bank","fpScope":"Confidence compares only models in the bank. An unlisted model can resemble a listed one. A single ranking cannot establish a model switch.","fpAbsent":"No matching ID in the bank","fpChangedBank":"The reference banks differ. Changes to the bank can affect rankings.","fpUnscorable":"No reply contained enough usable integers for ranking.","fpNotModel":"The number sequences differ too much from model samples to rank.","fpPartial":"Only some samples were usable. Only the ranking is available.","fpStreamError":"The model did not finish normally. Check the route and quota.","fpOutputLimit":"The reply reached the output limit. Raise it under Runtime and run a new check.","fpDataError":"Could not load the Dubias bank. Check the host network and try again.","fpScoreError":"Dubias could not score the replies. Check the bank and SDK version.","fpSaveError":"Could not save the result. Check the data directory and free space.","fpNotRanked":"Not ranked","fpThisModel":"Same model ID only","fpReference":"Reference","fpThis":"Selected","environment":"Runtime","taskCount":"Tasks","runCount":"Total runs","modelTrials":"Model trials","passRate":"Model pass rate","calibrated":"Calibrated","unmeasured":"Not measured","versions":"versions","version":"Task version","versionHistory":"Version history","latest":"Latest","importTask":"Import task","taskName":"Task name","taskPath":"Host Harbor task directory","importTrust":"Import trusted tasks only. Future trials execute their Dockerfile and verifier. Task packages must contain no credentials.","discard":"Discard unsaved task changes and switch?","discardShort":"Discard changes","cancelAction":"Cancel","close":"Close","calibration":"Initial v1 author-side Docker calibration: nop reward 0, oracle reward 1. Workbench calibrations appear in run history.","calibrationTitle":"Author calibration (v1 reference)","currentRule":"Pass rule","editVersion":"New immutable version","editingBadge":"Draft edits","modifiedCount":"modified","file":"Task file","files":"Files & Versions","overview":"Overview & Spec","taskRuns":"Runs","fileContent":"Task file content","versionLabel":"New version label","versionNote":"Version note (optional)","versionNotePlaceholder":"e.g. Enforce original source contract in verifier","rewardKey":"Reward key","threshold":"Pass threshold","saveVersion":"Save immutable version","versionSaved":"Version saved. Earlier runs retain their original version and pass rule.","immutable":"Saving creates a complete immutable snapshot. Existing versions and results remain unchanged.","newRun":"Run trial","launchRun":"Run trial","runner":"Runner","oracle":"Reference calibration (oracle)","oracleShort":"oracle","nop":"Unchanged baseline (nop)","nopShort":"nop","dsh":"DSH model trial","dshShort":"dsh","oracleDesc":"Executes the reference solution and independent verifier to confirm solvability.","nopDesc":"Runs the independent verifier on the unmodified container to confirm baseline fails.","dshDesc":"Runs DSH with the configured model inside the isolated container and captures trace evidence.","dshScope":"DSH runs with a fresh DSH_HOME inside the task container, without host personal memory or the current conversation.","calibrationRun":"Calibration makes no model calls and incurs no model cost. Harbor builds an isolated Docker container and runs the independent verifier.","model":"Model ID","timeout":"Timeout (seconds)","budget":"Acknowledged budget (USD)","budgetScope":"The workbench enforces the timeout and records the authorized budget. Set a hard spending limit with your provider.","budgetConfirm":"I checked the model, timeout and budget above and set an acceptable provider-side hard limit.","confirmRun":"I explicitly confirm running:","start":"Start trial","oneRun":"Another run is active. Wait for it to finish or stop it before starting another.","unsaved":"Save or discard task edits before running the selected version.","history":"Evaluation runs","refresh":"Refresh","emptyHistory":"No workbench runs yet. Use Run trial or launch a calibration from Datasets & Tasks.","emptyFiltered":"No runs match the current filters.","clearFilters":"Reset filters","allTasks":"All tasks","allRunners":"All runners","allStatuses":"All statuses","searchPlaceholder":"Filter by task, version, model or run ID…","task":"Task","status":"Status","reward":"Reward","latency":"Duration","started":"Started","starting":"Preparing","running":"Running","stopping":"Stopping","passed":"Passed","failed":"Failed","error":"Execution error","interrupted":"Interrupted","stop":"Stop run","rerun":"Rerun exact config","rerunOf":"Rerun of","rerunSnapshot":"Locked to the original task version, runner, model route, timeout, budget and pass rule. Creates an independent record.","clearRerun":"Exit rerun lock","console":"Process log","waitingLogs":"No process output received yet.","evidence":"Evidence & artifacts","evidenceHelp":"Files captured directly from this Harbor trial. dsh.jsonl holds the DSH trajectory, verifier holds grading evidence, and artifacts holds deliverables.","evidenceFile":"Evidence file","chooseFile":"Choose a file","probe":"Check dependencies","probing":"Checking…","environmentHelp":"Check Harbor, Docker and the saved model configuration.","environmentNotProbed":"Select Check dependencies to see current status.","available":"Available","unavailable":"Unavailable","savedRoute":"Saved host model","listed":"In catalog","credential":"Model credential","credentialNative":"The host native model service handles requests; upstream credentials remain on the host.","credentialReady":"Configured on host (value never exposed)","credentialMissing":"The selected route credential is not ready","hostRoute":"Reuse a DSH model route","hostProvider":"Host provider","catalogLoading":"Loading catalog…","chooseProvider":"Select a provider","chooseModel":"Select a model","catalogError":"Could not load the model catalog. Try again.","noProviders":"Enable a model provider in DSH first.","noModels":"This provider lists no models.","credentialHelp":"For independent APIs, set DSH_PLAYGROUND_API_KEY on the host. Never put keys in forms or task files.","adapterPending":"The runner uses the Docker build cache. Follow setup in the run log.","harborPath":"Harbor executable path","saveSettings":"Save settings","settingsSaved":"Configuration saved. Every run still requires explicit confirmation.","instruction":"Task instruction","taskSpec":"Specification","execution":"Execution","completed":"Completed","elapsed":"Duration","tokens":"Tokens (in / out)","cacheTokens":"Cache read","cost":"Cost (USD)","unknown":"Unknown","progress":"Stage waterfall","queued":"Queued","preparing":"Preparing environment","executing":"Executing","executed":"Execution ended","grading":"Grading","finished":"Finished","cancelled":"Cancelled","timed_out":"Timed out","environment-start":"Preparing environment","agent-start":"Agent started","agent-end":"Agent ended","verification-start":"Verifier started","end":"Trial ended","cancel":"Cancellation requested","provider":"Provider route","baseURL":"API base URL (HTTPS)","contextWindow":"Context window (tokens)","maxTokens":"Max output per request (tokens)","traceTab":"Trace & Waterfall","verifierTab":"Verifier & Grading","logsTab":"Logs","evidenceTab":"Evidence & Artifacts","traceTree":"Execution waterfall & steps","inspector":"Inspector","selectNodeHint":"Select a lifecycle stage, DSH trace step or verifier check to inspect its structured payload.","stageEnv":"Environment setup","stageSetup":"Agent setup","stageAgent":"Agent execution","stageVerifier":"Verifier grading","traceSteps":"DSH trace steps","noTraceSteps":"No DSH events are available for this run yet.","traceTruncated":"Trace preview truncated at the line limit. Open the raw file under Evidence & Artifacts for full output.","traceByteCapped":"Trace file exceeds the 2 MiB online preview limit; showing the leading portion only.","compareDiffTruncated":"First 350 lines match, but the files differ beyond the preview range.","compareDiffUnavailable":"One or both files are binary or exceed the 2 MiB online preview limit and cannot be diffed.","compareDiffError":"Failed to load one or both files for diffing.","showMoreLines":"Load more lines","showingLines":"Showing lines","prevRun":"Previous run","nextRun":"Next run","verifierChecks":"Recorded checks","noChecksRecorded":"No individual check list was recorded (failed run or verifier emitted summary only).","verifierReason":"Verifier reason","verifierMode":"Verifier isolation","allRewards":"All reward keys","agentMeta":"Run metadata","rawPayload":"Structured payload","copy":"Copy","copied":"Copied","searchLog":"Filter log lines…","wrapLines":"Wrap lines","prettyJson":"Formatted","rawText":"Raw text","fileUnavailable":"Binary file or exceeds online preview limit (2 MiB).","compareSelected":"Compare selected","compareHint":"Select 2 to 4 runs to compare rewards, stage latency, verifier checks and outputs side by side.","compareMatrix":"Task versions × models","compareSideBySide":"Side-by-side comparison","waitingPair":"Pending pair","baseModel":"Baseline model","stableTasks":"Passed every time","stableHint":"Tasks that passed every trial / tasks scored in every trial","experiments":"Experiments","newExperiment":"New experiment","experimentName":"Experiment name","copyExperiment":"Compare a copy","sourceRun":"Source run","pickAll":"Select all tasks","dailySuite":"Everyday DSH","popularSuite":"Popular challenges","starterSuite":"Code & data","importedTasks":"Imported tasks","pickSuite":"Select a task set","viewSvg":"View SVG","referenceSvg":"View reference drawing","svgError":"Could not render the SVG. Check the source below.","visualReview":"Compare the bill and pouch, riding posture and feet on the pedals. The score covers SVG structure only.","modelSetup":"Models and routes","repeats":"Trials per combination","addModel":"Add model","removeModel":"Remove model","candidate":"Candidate","trialsUnit":"trials","eachTrial":"Per trial","requestUnit":"request","totalBudget":"Total authorization","maxTrials":"Up to 100 trials per experiment","reviewExperiment":"Review plan","runExperiment":"Start experiment","experimentBudget":"A trial can make multiple model requests. This budget records your authorization. Set a spending cap at the provider.","confirmExperiment":"I authorize the listed trials and budget. Run them one at a time.","pauseExperiment":"Stop experiment","resumeExperiment":"Resume pending trials","noRemaining":"No pending trials","paused":"Paused","reviewChanged":"Settings or history changed. Close and review the plan again.","regressed":"Regression","improved":"Improvement","tie":"Unchanged","missingPair":"Incomplete","incomparable":"Incomparable","planned":"Planned","unscored":"Unscored","avgTime":"Mean time","totalCost":"Total cost","contextShort":"Context","notStarted":"Pending","comparePair":"Compare paired outputs","backExperiment":"Back to experiment","regrade":"Regrade","regradeShort":"Regrade","thresholdOnly":"Threshold only","newThreshold":"New pass threshold","changeThreshold":"Enter a different threshold.","runVerifier":"Rerun verifier","verifierVersion":"Task version for grading","regradeHelp":"Reuse the recorded artifacts with a separate verifier. Only tests/ and the pass rule may change.","confirmRegrade":"Save a new grade and keep the original. No model will run.","compareBaseline":"Baseline","comparePreset":"Compare this version","compareAddRun":"Add run to compare","compareClear":"Clear selection","compareVersionWarn":"Selected runs span different task versions or pass rules. Compare scores with caution.","compareDiff":"Output diff (A vs B)","compareDiffEmpty":"Both files have identical content.","compareDiffTailEmpty":"Retained console tails (last 200,000 chars) match; earlier output was truncated.","compareDiffTailNote":"Console logs retain only the last 200,000 characters; diff reflects the retained tail.","evidenceLoadError":"Failed to load evidence file.","compareDiffSelect":"Select log or evidence file to diff","metric":"Dimension","activeRunBanner":"Active run","viewLiveRun":"Inspect live trace","backToList":"Back to runs","noRunsForTask":"No workbench runs recorded for this task yet.","categoryAgent":"Agent","categoryVerifier":"Verifier","categoryArtifacts":"Artifacts","categoryJob":"Job","categoryOther":"Other","routeSection":"Model route & parameters","engineSection":"Execution engine","guardrailSection":"Execution limits & budget","probeSection":"Runtime dependencies","harborVersion":"Harbor version","sourcePath":"Source","artifactsSpec":"Declared artifacts","timeoutSpec":"Default timeouts","resourceSpec":"Container limits","openRawFile":"Open raw file in Evidence","stepCount":"steps","linesMatched":"lines matched","selectForCompare":"Add to compare","removeFromCompare":"Remove from compare","expandDetail":"Show details","collapseDetail":"Hide details","exportRun":"Export run","downloadFile":"Download file","matrixHelp":"Columns group recorded model configurations; rows separate task versions and grading rules. Pass counts use valid results only. Click a cell to inspect its latest run.","directRoute":"Direct connection","modelConfig":"Configuration","meanReward":"Mean reward","unscoredRuns":"runs without valid scores"}};
    const css = "/* DSH Playground — Evaluation Studio Stylesheet (100% DSH host theme tokens) */\n\n.pg {\n  container-type: inline-size;\n  --pg-bg: var(--dsw-alias-bg-base);\n  --pg-surface: var(--dsw-alias-bg-layer-1);\n  --pg-surface-2: var(--dsw-alias-bg-layer-2, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 75%, var(--dsw-alias-border-l1)));\n  --pg-line: var(--dsw-alias-border-l1);\n  --pg-line-strong: var(--dsw-alias-border-l2);\n  --pg-ink: var(--dsw-alias-label-primary);\n  --pg-muted: var(--dsw-alias-label-secondary);\n  --pg-brand: var(--dsw-alias-brand-primary);\n  --pg-ok: var(--dsw-alias-state-success-primary);\n  --pg-err: var(--dsw-alias-state-error-primary);\n  --pg-warn: var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-warning-primary));\n  --pg-brand-soft: color-mix(in srgb, var(--pg-brand) 10%, transparent);\n  --pg-brand-ring: color-mix(in srgb, var(--pg-brand) 28%, transparent);\n  --pg-ok-soft: color-mix(in srgb, var(--pg-ok) 11%, transparent);\n  --pg-ok-ring: color-mix(in srgb, var(--pg-ok) 28%, transparent);\n  --pg-err-soft: color-mix(in srgb, var(--pg-err) 10%, transparent);\n  --pg-err-ring: color-mix(in srgb, var(--pg-err) 28%, transparent);\n  --pg-warn-soft: color-mix(in srgb, var(--pg-warn) 12%, transparent);\n  --pg-warn-ring: color-mix(in srgb, var(--pg-warn) 30%, transparent);\n  --pg-mono-font: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  --pg-radius-sm: 6px;\n  --pg-radius-md: 8px;\n  --pg-radius-lg: 10px;\n  --pg-ease: cubic-bezier(0.22, 1, 0.36, 1);\n\n  height: 100%;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  background: var(--pg-bg);\n  color: var(--pg-ink);\n  font-family: var(--dsw-font-family, inherit);\n  font-size: 13.5px;\n  line-height: 1.5;\n  font-variant-numeric: tabular-nums;\n}\n\n.pg *, .pg *::before, .pg *::after { box-sizing: border-box; }\n:where(.pg button, .pg input, .pg select, .pg textarea) { font: inherit; color: inherit; }\n.pg :focus-visible { outline: 2px solid var(--pg-brand); outline-offset: 2px; }\n\n.pg-ico { flex: none; display: inline-block; vertical-align: middle; }\n.pg-mono { font-family: var(--pg-mono-font); font-size: 12.5px; }\n.pg-muted { color: var(--pg-muted); }\n.pg-xs { font-size: 12px; }\n.pg-break { overflow-wrap: anywhere; word-break: break-word; }\n.pg-spacer { flex: 1; }\n.pg-tone-success { color: var(--pg-ok); }\n.pg-tone-error { color: var(--pg-err); }\n.pg-tone-warn { color: var(--pg-warn); }\n.pg-tone-brand { color: var(--pg-brand); }\n.pg-tone-neutral { color: var(--pg-muted); }\n\n/* Studio Topbar */\n.pg-topbar {\n  flex: none;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  min-height: 52px;\n  padding: 0 20px;\n  border-bottom: 1px solid var(--pg-line);\n  background: var(--pg-bg);\n}\n\n.pg-brand {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  flex: none;\n}\n\n.pg-brand-mark {\n  width: 28px;\n  height: 28px;\n  border-radius: 7px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  background: var(--pg-brand-soft);\n  color: var(--pg-brand);\n}\n\n.pg-brand-title {\n  margin: 0;\n  font-size: 15px;\n  font-weight: 650;\n  letter-spacing: -0.02em;\n  white-space: nowrap;\n}\n\n.pg-nav {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  min-width: 0;\n  overflow-x: auto;\n  scrollbar-width: none;\n}\n.pg-nav::-webkit-scrollbar { display: none; }\n\n.pg-nav-item {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  height: 52px;\n  padding: 0 12px;\n  border: 0;\n  background: transparent;\n  color: var(--pg-muted);\n  font-size: 13.5px;\n  font-weight: 500;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: color 150ms var(--pg-ease);\n}\n\n.pg-nav-item:hover { color: var(--pg-ink); }\n.pg-nav-item.is-active {\n  color: var(--pg-ink);\n  font-weight: 600;\n}\n.pg-nav-item.is-active::after {\n  content: '';\n  position: absolute;\n  left: 10px;\n  right: 10px;\n  bottom: 0;\n  height: 2px;\n  border-radius: 2px 2px 0 0;\n  background: var(--pg-brand);\n}\n\n.pg-nav-count {\n  font-size: 11.5px;\n  padding: 1px 6px;\n  border-radius: 99px;\n  background: var(--pg-surface);\n  color: var(--pg-muted);\n}\n.pg-nav-item.is-active .pg-nav-count {\n  background: var(--pg-brand-soft);\n  color: var(--pg-brand);\n}\n\n.pg-topbar-actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex: none;\n}\n\n.pg-live-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 4px 10px;\n  border-radius: 99px;\n  border: 1px solid var(--pg-brand-ring);\n  background: var(--pg-brand-soft);\n  color: var(--pg-brand);\n  font-size: 12.5px;\n  font-weight: 550;\n  cursor: pointer;\n  white-space: nowrap;\n  transition: background-color 150ms var(--pg-ease);\n}\n.pg-live-pill:hover { background: color-mix(in srgb, var(--pg-brand) 16%, transparent); }\n\n/* Compact KPI Strip */\n.pg-kpi-strip {\n  flex: none;\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px 24px;\n  padding: 7px 20px;\n  background: var(--pg-surface);\n  border-bottom: 1px solid var(--pg-line);\n  font-size: 12.5px;\n}\n\n.pg-kpi {\n  display: inline-flex;\n  align-items: baseline;\n  gap: 7px;\n}\n.pg-kpi-label { color: var(--pg-muted); }\n.pg-kpi strong { font-weight: 600; color: var(--pg-ink); }\n\n/* Main Scrollable Body */\n.pg-body {\n  flex: 1;\n  min-height: 0;\n  overflow: auto;\n  display: flex;\n  flex-direction: column;\n}\n\n/* Loading state */\n.pg-loading-shell {\n  align-items: center;\n  justify-content: center;\n  padding: 32px;\n}\n.pg-loading-card {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 10px;\n  max-width: 420px;\n  text-align: center;\n}\n.pg-loading-card h1 { margin: 0; font-size: 18px; }\n.pg-loading-card p { margin: 0; }\n\n/* Buttons */\n.pg-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  padding: 7px 13px;\n  border-radius: var(--pg-radius-sm);\n  border: 1px solid var(--pg-line-strong);\n  background: var(--pg-bg);\n  color: var(--pg-ink);\n  font-size: 13px;\n  font-weight: 500;\n  line-height: 1.3;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background-color 150ms var(--pg-ease), border-color 150ms var(--pg-ease), color 150ms var(--pg-ease);\n}\n.pg-btn:hover:not(:disabled) { background: var(--pg-surface); }\n.pg-btn:disabled { opacity: 0.48; cursor: not-allowed; }\n.pg-btn-sm { padding: 5px 10px; font-size: 12.5px; }\n.pg-btn-xs { padding: 3px 8px; font-size: 12px; gap: 4px; }\n\n.pg .pg-btn-primary {\n  background: var(--pg-brand);\n  border-color: var(--pg-brand);\n  color: var(--pg-bg);\n}\n.pg .pg-btn-primary:hover:not(:disabled) {\n  background: color-mix(in srgb, var(--pg-brand) 90%, var(--pg-ink));\n  border-color: color-mix(in srgb, var(--pg-brand) 90%, var(--pg-ink));\n  color: var(--pg-bg);\n}\n\n.pg-btn-secondary {\n  background: var(--pg-surface);\n  border-color: var(--pg-line-strong);\n}\n.pg-btn-secondary:hover:not(:disabled) { background: var(--pg-surface-2); }\n\n.pg-btn-ghost {\n  background: transparent;\n  border-color: transparent;\n  color: var(--pg-muted);\n}\n.pg-btn-ghost:hover:not(:disabled) {\n  background: var(--pg-surface);\n  color: var(--pg-ink);\n}\n\n.pg-btn-danger {\n  background: var(--pg-err-soft);\n  border-color: var(--pg-err-ring);\n  color: var(--pg-err);\n}\n.pg-btn-danger:hover:not(:disabled) {\n  background: color-mix(in srgb, var(--pg-err) 18%, transparent);\n}\n\n.pg-icon-btn {\n  width: 28px;\n  height: 28px;\n  padding: 0;\n  border-radius: var(--pg-radius-sm);\n  border: 1px solid transparent;\n  background: transparent;\n  color: var(--pg-muted);\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  cursor: pointer;\n  transition: background-color 150ms var(--pg-ease), color 150ms var(--pg-ease);\n}\n.pg-icon-btn:hover:not(:disabled) { background: var(--pg-surface); color: var(--pg-ink); }\n.pg-icon-btn:disabled { opacity: 0.35; cursor: not-allowed; }\n.pg-icon-btn-danger { color: var(--pg-err); }\n.pg-icon-btn-danger:hover:not(:disabled) { background: var(--pg-err-soft); color: var(--pg-err); }\n\n.pg-text-link {\n  border: 0;\n  background: transparent;\n  padding: 0;\n  color: var(--pg-brand);\n  cursor: pointer;\n  text-align: left;\n  font-weight: 500;\n}\n.pg-text-link:hover { text-decoration: underline; }\n\n.pg-btn-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }\n\n/* Banners & Toasts */\n.pg-banner {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 9px 12px;\n  border-radius: var(--pg-radius-sm);\n  border: 1px solid var(--pg-line);\n  font-size: 13px;\n  line-height: 1.45;\n}\n.pg-banner > .pg-ico { margin-top: 2px; }\n.pg-banner-warn { background: var(--pg-warn-soft); border-color: var(--pg-warn-ring); color: var(--pg-ink); }\n.pg-banner-warn > .pg-ico { color: var(--pg-warn); }\n.pg-banner-err { background: var(--pg-err-soft); border-color: var(--pg-err-ring); color: var(--pg-err); }\n.pg-banner-ok { background: var(--pg-ok-soft); border-color: var(--pg-ok-ring); color: var(--pg-ink); }\n.pg-banner-ok > .pg-ico { color: var(--pg-ok); }\n.pg-banner-info { background: var(--pg-brand-soft); border-color: var(--pg-brand-ring); color: var(--pg-ink); }\n.pg-banner-info > .pg-ico { color: var(--pg-brand); }\n\n.pg-toast {\n  margin: 10px 20px 0;\n  align-items: center;\n  justify-content: space-between;\n}\n.pg-toast > span { flex: 1; overflow-wrap: anywhere; }\n\n/* Semantic Status Pill & Runner Tag */\n.pg-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 2px 8px;\n  border-radius: 99px;\n  font-size: 12px;\n  font-weight: 550;\n  line-height: 1.4;\n  white-space: nowrap;\n  border: 1px solid transparent;\n}\n.pg-pill-success { background: var(--pg-ok-soft); border-color: var(--pg-ok-ring); color: var(--pg-ink); }\n.pg-pill-success .pg-dot { background: var(--pg-ok); }\n.pg-pill-error { background: var(--pg-err-soft); border-color: var(--pg-err-ring); color: var(--pg-err); }\n.pg-pill-warn { background: var(--pg-warn-soft); border-color: var(--pg-warn-ring); color: var(--pg-ink); }\n.pg-pill-warn .pg-dot { background: var(--pg-warn); }\n.pg-pill-brand { background: var(--pg-brand-soft); border-color: var(--pg-brand-ring); color: var(--pg-brand); }\n.pg-pill-neutral { background: var(--pg-surface); border-color: var(--pg-line); color: var(--pg-muted); }\n\n.pg-dot {\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: currentColor;\n  flex: none;\n}\n.pg-dot-pulse { animation: pg-pulse 1.5s ease-in-out infinite; }\n@keyframes pg-pulse {\n  0%, 100% { opacity: 1; transform: scale(1); }\n  50% { opacity: 0.4; transform: scale(0.8); }\n}\n\n.pg-runner {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: 12.5px;\n  color: var(--pg-ink);\n  min-width: 0;\n}\n.pg-runner-oracle .pg-ico { color: var(--pg-ok); }\n.pg-runner-nop .pg-ico { color: var(--pg-muted); }\n.pg-runner-dsh .pg-ico { color: var(--pg-brand); }\n.pg-runner-name { font-family: var(--pg-mono-font); font-size: 12px; font-weight: 550; }\n.pg-runner-model {\n  color: var(--pg-muted);\n  font-family: var(--pg-mono-font);\n  font-size: 11.5px;\n  max-width: 150px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.pg-mono-tag {\n  display: inline-flex;\n  align-items: center;\n  padding: 1px 6px;\n  border-radius: 4px;\n  background: var(--pg-surface);\n  border: 1px solid var(--pg-line);\n  font-family: var(--pg-mono-font);\n  font-size: 12px;\n  color: var(--pg-muted);\n  white-space: nowrap;\n}\n\n.pg-inline-code {\n  font-family: var(--pg-mono-font);\n  font-size: 12.5px;\n  padding: 1px 5px;\n  border-radius: 4px;\n  background: var(--pg-surface);\n  border: 1px solid var(--pg-line);\n}\n\n/* Reward Score Meter */\n.pg-reward {\n  display: inline-flex;\n  align-items: center;\n  gap: 7px;\n  white-space: nowrap;\n}\n.pg-reward-num {\n  font-family: var(--pg-mono-font);\n  font-weight: 650;\n  min-width: 18px;\n}\n.pg-reward-bar {\n  width: 40px;\n  height: 5px;\n  border-radius: 99px;\n  background: var(--pg-line);\n  overflow: hidden;\n  display: inline-block;\n}\n.pg-reward-fill {\n  display: block;\n  height: 100%;\n  border-radius: 99px;\n}\n.pg-reward-thresh {\n  font-family: var(--pg-mono-font);\n  font-size: 11.5px;\n  color: var(--pg-muted);\n}\n\n.pg-fill-success { background: var(--pg-ok); }\n.pg-fill-error { background: var(--pg-err); }\n.pg-fill-warn { background: var(--pg-warn); }\n.pg-fill-brand { background: var(--pg-brand); }\n.pg-fill-neutral { background: var(--pg-muted); }\n.pg-fill-muted { background: color-mix(in srgb, var(--pg-muted) 65%, var(--pg-line)); }\n\n/* ======================================================\n   VIEW 1: DATASETS & TASKS WORKSPACE\n   ====================================================== */\n.pg-split-layout {\n  flex: 1;\n  min-height: 0;\n  display: grid;\n  grid-template-columns: 276px minmax(0, 1fr);\n}\n\n.pg-rail {\n  border-right: 1px solid var(--pg-line);\n  background: color-mix(in srgb, var(--pg-surface) 55%, var(--pg-bg));\n  display: flex;\n  flex-direction: column;\n  min-height: 0;\n}\n\n.pg-rail-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 12px 14px;\n  border-bottom: 1px solid var(--pg-line);\n}\n.pg-rail-title { font-size: 12.5px; font-weight: 600; color: var(--pg-muted); }\n\n.pg-rail-list {\n  flex: 1;\n  overflow: auto;\n  padding: 8px;\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.pg-task-group { margin: 8px 12px 4px; color: var(--pg-muted); font-size: 13px; font-weight: 600; }\n.pg-suite-picker { margin-block: 10px; }\n.pg-suite-picker [aria-pressed=\"true\"] { color: var(--pg-brand); border-color: currentColor; background: var(--pg-brand-soft); }\n\n.pg-rail-item {\n  position: relative;\n  width: 100%;\n  text-align: left;\n  padding: 10px 12px;\n  border: 1px solid transparent;\n  border-radius: var(--pg-radius-md);\n  background: transparent;\n  cursor: pointer;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  transition: background-color 150ms var(--pg-ease), border-color 150ms var(--pg-ease);\n}\n.pg-rail-item:hover { background: var(--pg-surface); }\n.pg-rail-item.is-active {\n  background: var(--pg-bg);\n  border-color: var(--pg-line-strong);\n  box-shadow: 0 1px 2px color-mix(in srgb, var(--pg-ink) 5%, transparent);\n}\n.pg-rail-item.is-active::before {\n  content: '';\n  position: absolute;\n  left: -1px;\n  top: 8px;\n  bottom: 8px;\n  width: 2.5px;\n  border-radius: 2px;\n  background: var(--pg-brand);\n}\n\n.pg-rail-item-top {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 8px;\n}\n.pg-rail-item-title {\n  font-size: 13.5px;\n  font-weight: 600;\n  color: var(--pg-ink);\n  line-height: 1.35;\n}\n.pg-rail-item.is-active .pg-rail-item-title { color: var(--pg-brand); }\n\n.pg-rail-item-meta {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  font-size: 12px;\n  color: var(--pg-muted);\n}\n\n.pg-cal-dots {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-family: var(--pg-mono-font);\n  font-size: 11.5px;\n}\n.pg-cal-chip.is-ok { color: var(--pg-ok); }\n.pg-cal-chip.is-err { color: var(--pg-err); }\n.pg-cal-chip.is-warn { color: var(--pg-warn); }\n\n.pg-workspace {\n  container-type: inline-size;\n  min-width: 0;\n  padding: 18px 24px 28px;\n  overflow: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n}\n.pg-workspace > * { flex: none; }\n\n.pg-ws-header {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 12px 16px;\n  flex-wrap: wrap;\n}\n.pg-ws-title-group { min-width: 240px; flex: 1 1 240px; }\n.pg-ws-title {\n  margin: 0 0 6px;\n  font-size: 19px;\n  font-weight: 650;\n  letter-spacing: -0.02em;\n  line-height: 1.3;\n}\n.pg-ws-meta-row {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 8px;\n  font-size: 13px;\n}\n.pg-meta-sep { color: var(--pg-line-strong); }\n.pg-version-note { margin: 6px 0 0; font-size: 12.5px; color: var(--pg-muted); }\n\n.pg-inline-select {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  padding: 2px 8px;\n  border-radius: var(--pg-radius-sm);\n  border: 1px solid var(--pg-line-strong);\n  background: var(--pg-surface);\n  color: var(--pg-ink);\n}\n.pg-inline-select select {\n  border: 0;\n  background: transparent;\n  padding: 2px 0;\n  font-family: var(--pg-mono-font);\n  font-size: 12.5px;\n  cursor: pointer;\n}\n.pg-inline-select select:focus-visible { outline: none; }\n.pg-inline-select:focus-within { outline: 2px solid var(--pg-brand); outline-offset: 2px; }\n\n.pg-rule-inline { display: inline-flex; align-items: center; gap: 6px; }\n.pg-ws-actions { display: flex; align-items: center; gap: 8px; flex: none; }\n\n/* Sub-tabs */\n.pg-subtabs {\n  flex: none;\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  border-bottom: 1px solid var(--pg-line);\n  overflow-x: auto;\n  scrollbar-width: none;\n}\n.pg-subtabs::-webkit-scrollbar { display: none; }\n\n.pg-subtab {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 8px 12px;\n  border: 0;\n  background: transparent;\n  color: var(--pg-muted);\n  font-size: 13px;\n  font-weight: 500;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: color 150ms var(--pg-ease);\n}\n.pg-subtab:hover { color: var(--pg-ink); }\n.pg-subtab.is-active { color: var(--pg-brand); font-weight: 600; }\n.pg-subtab.is-active::after {\n  content: '';\n  position: absolute;\n  left: 8px;\n  right: 8px;\n  bottom: -1px;\n  height: 2px;\n  background: var(--pg-brand);\n}\n\n/* Task Overview Grid */\n.pg-overview-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) 310px;\n  gap: 20px;\n  align-items: start;\n}\n\n.pg-instruction-pane {\n  border: 1px solid var(--pg-line);\n  border-radius: var(--pg-radius-md);\n  background: var(--pg-bg);\n  overflow: hidden;\n}\n\n.pg-pane-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 10px 14px;\n  border-bottom: 1px solid var(--pg-line);\n  background: var(--pg-surface);\n  min-height: 40px;\n}\n.pg-pane-head h3 { margin: 0; font-size: 13.5px; font-weight: 600; }\n.pg-pane-title-row { overflow-wrap: anywhere; display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }\n.pg-pane-tools { display: flex; align-items: center; gap: 6px; flex: none; }\n.pg-sublabel { font-size: 12px; font-weight: 600; color: var(--pg-muted); }\n\n/* Markdown Instruction Sheet */\n.pg-markdown {\n  padding: 16px 20px 20px;\n  max-width: 72ch;\n}\n.pg-md-h { margin: 16px 0 8px; font-weight: 650; line-height: 1.35; }\n.pg-md-h:first-child { margin-top: 0; }\n.pg-md-h2 { font-size: 16px; }\n.pg-md-h3 { font-size: 14.5px; }\n.pg-md-h4 { font-size: 13.5px; }\n.pg-md-p { margin: 0 0 11px; line-height: 1.65; }\n.pg-md-p:last-child { margin-bottom: 0; }\n.pg-md-list { margin: 0 0 12px; padding-left: 20px; }\n.pg-md-list li { margin-bottom: 5px; line-height: 1.6; }\n.pg-md-code {\n  margin: 10px 0 14px;\n  padding: 12px 14px;\n  border-radius: var(--pg-radius-sm);\n  border: 1px solid var(--pg-line);\n  background: var(--pg-surface);\n  font-family: var(--pg-mono-font);\n  font-size: 12.5px;\n  line-height: 1.55;\n  overflow-x: auto;\n}\n\n/* Spec Right Rail */\n.pg-spec-rail {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n}\n.pg-spec-block, .pg-panel-box {\n  border: 1px solid var(--pg-line);\n  border-radius: var(--pg-radius-md);\n  background: var(--pg-bg);\n  padding: 14px 16px;\n}\n.pg-spec-title, .pg-box-title {\n  margin: 0 0 10px;\n  font-size: 13.5px;\n  font-weight: 650;\n}\n\n.pg-cal-grid { display: flex; flex-direction: column; gap: 8px; }\n.pg-cal-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 7px 10px;\n  border-radius: var(--pg-radius-sm);\n  background: var(--pg-surface);\n}\n.pg-cal-left { display: flex; align-items: center; gap: 8px; min-width: 0; }\n\n.pg-note-details {\n  margin-top: 10px;\n  padding-top: 10px;\n  border-top: 1px solid var(--pg-line);\n  font-size: 12px;\n}\n.pg-note-details summary { cursor: pointer; color: var(--pg-muted); font-weight: 500; }\n.pg-note-details p { margin: 6px 0 0; line-height: 1.5; }\n\n.pg-kv-list {\n  margin: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n.pg-kv-list > div {\n  display: grid;\n  grid-template-columns: 106px minmax(0, 1fr);\n  gap: 8px;\n  align-items: baseline;\n  font-size: 12.5px;\n}\n.pg-kv-list dt { color: var(--pg-muted); }\n.pg-kv-list dd { margin: 0; color: var(--pg-ink); }\n\n/* Files Split Explorer & Immutable Version Editor */\n.pg-files-split {\n  display: grid;\n  grid-template-columns: min(30%, 236px) minmax(0, 1fr);\n  border: 1px solid var(--pg-line);\n  border-radius: var(--pg-radius-md);\n  overflow: hidden;\n  min-height: 440px;\n  background: var(--pg-bg);\n}\n\n.pg-file-tree {\n  border-right: 1px solid var(--pg-line);\n  background: color-mix(in srgb, var(--pg-surface) 60%, var(--pg-bg));\n  padding: 8px;\n  overflow: auto;\n  max-height: 600px;\n}\n.pg-tree-help { margin: 4px 6px 10px; font-size: 12px; color: var(--pg-muted); line-height: 1.45; }\n.pg-tree-group { margin-bottom: 8px; }\n.pg-tree-folder {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  padding: 4px 8px;\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--pg-muted);\n}\n.pg-tree-file {\n  width: 100%;\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  padding: 5px 8px 5px 14px;\n  border: 0;\n  border-radius: 5px;\n  background: transparent;\n  color: var(--pg-ink);\n  font-family: var(--pg-mono-font);\n  font-size: 12px;\n  text-align: left;\n  cursor: pointer;\n  transition: background-color 140ms var(--pg-ease);\n}\n.pg-tree-file:hover { background: var(--pg-surface); }\n.pg-tree-file.is-active {\n  background: var(--pg-brand-soft);\n  color: var(--pg-brand);\n  font-weight: 600;\n}\n.pg-tree-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.pg-tree-size { font-size: 11px; color: var(--pg-muted); flex: none; }\n.pg-dirty-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--pg-warn); flex: none; }\n\n.pg-file-editor-pane {\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.pg-svg-preview { display: block; width: 100%; min-width: 0; max-height: 420px; object-fit: contain; background: white; }\n.pg-svg-pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 12px; padding: 12px; }\n.pg-svg-pair figure { margin: 0; min-width: 0; }\n.pg-svg-pair figcaption, .pg-visual-review { font-size: 13px; overflow-wrap: anywhere; margin: 0 0 8px; }\n.pg-visual-review { margin-inline: 12px; }\n\n.pg-code-textarea {\n  flex: 1;\n  width: 100%;\n  min-height: 320px;\n  padding: 12px 14px;\n  border: 0;\n  background: var(--pg-bg);\n  font-family: var(--pg-mono-font);\n  font-size: 12.5px;\n  line-height: 1.6;\n  resize: vertical;\n  tab-size: 2;\n}\n.pg-code-textarea:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--pg-brand-ring); }\n\n.pg-version-bar {\n  padding: 14px 16px;\n  border-top: 1px solid var(--pg-line);\n  background: var(--pg-surface);\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n.pg-version-bar-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 10px;\n}\n.pg-field-wide { grid-column: 1 / -1; }\n.pg-version-bar-foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n  font-size: 12px;\n}\n\n/* Code & Log Viewer */\n.pg-code-view {\n  overflow: auto;\n  background: var(--pg-bg);\n  font-family: var(--pg-mono-font);\n  font-size: 12.5px;\n  line-height: 1.55;\n  padding: 8px 0;\n}\n.pg-code-line {\n  display: flex;\n  padding: 0 14px 0 0;\n}\n.pg-code-line:hover { background: var(--pg-surface); }\n.pg-code-ln {\n  flex: none;\n  width: 46px;\n  padding-right: 12px;\n  text-align: right;\n  color: color-mix(in srgb, var(--pg-muted) 65%, transparent);\n  user-select: none;\n}\n.pg-code-txt {\n  flex: 1;\n  min-width: 0;\n  white-space: pre;\n}\n.pg-code-wrap .pg-code-txt {\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n.pg-row-link {\n  border: 0;\n  background: transparent;\n  padding: 0;\n  text-align: left;\n  cursor: pointer;\n  color: var(--pg-ink);\n}\n.pg-row-link:hover { color: var(--pg-brand); text-decoration: underline; }\n\n.pg-code-more {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 10px 14px;\n  border-top: 1px solid var(--pg-line);\n  background: var(--pg-surface);\n}\n\n.pg-code-empty, .pg-empty-block {\n  padding: 28px 18px;\n  color: var(--pg-muted);\n  text-align: center;\n  font-size: 13px;\n}\n\n/* ======================================================\n   VIEW 2: RUNS TABLE & TRACE INSPECTOR\n   ====================================================== */\n.pg-runs-page, .pg-compare-page {\n  padding: 16px 20px 28px;\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n}\n\n.pg-toolbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n}\n.pg-toolbar-wrap { flex-wrap: wrap; }\n\n.pg-filter-group {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  flex: 1;\n  min-width: 0;\n}\n\n.pg-search-box {\n  display: inline-flex;\n  align-items: center;\n  gap: 7px;\n  padding: 0 10px;\n  height: 32px;\n  min-width: 220px;\n  flex: 1 1 220px;\n  max-width: 320px;\n  border: 1px solid var(--pg-line-strong);\n  border-radius: var(--pg-radius-sm);\n  background: var(--pg-bg);\n  color: var(--pg-muted);\n}\n.pg-search-sm { min-width: 160px; max-width: 220px; height: 28px; }\n.pg-search-box input {\n  border: 0;\n  background: transparent;\n  width: 100%;\n  min-width: 0;\n  color: var(--pg-ink);\n  font-size: 13px;\n}\n.pg-search-box input:focus-visible { outline: none; }\n.pg-search-box:focus-within { border-color: var(--pg-brand); }\n\n.pg-filter-select {\n  height: 32px;\n  padding: 0 10px;\n  border: 1px solid var(--pg-line-strong);\n  border-radius: var(--pg-radius-sm);\n  background: var(--pg-bg);\n  font-size: 12.5px;\n  max-width: 220px;\n  cursor: pointer;\n}\n\n/* Tables */\n.pg-table-card {\n  border: 1px solid var(--pg-line);\n  border-radius: var(--pg-radius-md);\n  background: var(--pg-bg);\n}\n.pg-table-wrap { overflow-x: auto; }\n.pg-table {\n  width: 100%;\n  border-collapse: collapse;\n  text-align: left;\n  font-size: 13px;\n}\n.pg-table th {\n  padding: 9px 10px;\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--pg-muted);\n  background: var(--pg-surface);\n  border-bottom: 1px solid var(--pg-line);\n  white-space: nowrap;\n}\n.pg-table td {\n  padding: 9px 10px;\n  border-bottom: 1px solid var(--pg-line);\n  vertical-align: middle;\n}\n.pg-runs-table th, .pg-runs-table td { padding: 9px 8px; }\n.pg-table tbody tr:last-child td { border-bottom: 0; }\n.pg-tr-clickable {\n  cursor: pointer;\n  transition: background-color 140ms var(--pg-ease);\n}\n.pg-tr-clickable:hover { background: var(--pg-surface); }\n.pg-tr-clickable.is-running { background: color-mix(in srgb, var(--pg-brand) 4%, var(--pg-bg)); }\n\n.pg-col-check { width: 32px; text-align: center; }\n.pg-col-check input { accent-color: var(--pg-brand); cursor: pointer; }\n.pg-col-act { width: 38px; text-align: right; white-space: nowrap; }\n\n.pg-run-title-cell { display: flex; flex-direction: column; gap: 2px; min-width: 140px; max-width: 240px; }\n.pg-run-name { font-weight: 600; color: var(--pg-ink); }\n.pg-run-sub { display: flex; align-items: center; gap: 8px; font-size: 11.5px; color: var(--pg-muted); }\n.pg-rerun-badge {\n  display: inline-flex;\n  align-items: center;\n  gap: 3px;\n  color: var(--pg-brand);\n  font-family: var(--pg-mono-font);\n}\n\n.pg-empty-card {\n  padding: 36px 20px;\n  border: 1px dashed var(--pg-line-strong);\n  border-radius: var(--pg-radius-md);\n  text-align: center;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 12px;\n  color: var(--pg-muted);\n}\n.pg-empty-card p { margin: 0; }\n\n/* Run Trace Inspector */\n.pg-inspector-shell {\n  padding: 14px 20px 28px;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n\n.pg-insp-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px 14px;\n  flex-wrap: wrap;\n}\n.pg-insp-left { display: flex; align-items: center; gap: 10px; min-width: 260px; flex: 1 1 260px; flex-wrap: wrap; }\n.pg-stepper {\n  display: inline-flex;\n  border: 1px solid var(--pg-line);\n  border-radius: var(--pg-radius-sm);\n  overflow: hidden;\n}\n.pg-stepper .pg-icon-btn { border-radius: 0; width: 26px; height: 26px; }\n.pg-stepper .pg-icon-btn + .pg-icon-btn { border-left: 1px solid var(--pg-line); }\n\n.pg-insp-title-block { display: flex; flex-direction: column; gap: 3px; min-width: 0; }\n.pg-insp-title-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }\n.pg-insp-title-line h2 { margin: 0; font-size: 17px; font-weight: 650; letter-spacing: -0.02em; }\n.pg-insp-lineage { display: flex; align-items: center; gap: 5px; font-size: 12px; color: var(--pg-muted); }\n\n/* Telemetry Strip */\n.pg-telemetry-strip {\n  margin: 0;\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(128px, 1fr));\n  border: 1px solid var(--pg-line);\n  border-radius: var(--pg-radius-md);\n  background: var(--pg-surface);\n  overflow: hidden;\n}\n.pg-telemetry-strip > div {\n  padding: 9px 12px;\n  border-right: 1px solid var(--pg-line);\n  border-bottom: 1px solid var(--pg-line);\n  min-width: 0;\n}\n.pg-telemetry-strip dt { font-size: 11.5px; color: var(--pg-muted); margin-bottom: 3px; }\n.pg-telemetry-strip dd { margin: 0; font-weight: 600; font-size: 13px; }\n.pg-telemetry-strip .pg-runner { display: flex; flex-wrap: wrap; max-width: 100%; }\n\n.pg-verdict-banner {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n  padding: 10px 14px;\n  border-radius: var(--pg-radius-md);\n  border: 1px solid var(--pg-err-ring);\n  border-left: 3px solid var(--pg-err);\n  background: var(--pg-err-soft);\n  font-size: 13px;\n}\n.pg-verdict-banner > .pg-ico { color: var(--pg-err); margin-top: 2px; }\n.pg-verdict-lines { display: flex; flex-direction: column; gap: 4px; min-width: 0; overflow-wrap: anywhere; }\n\n/* LangSmith Waterfall Split */\n.pg-trace-split {\n  display: grid;\n  grid-template-columns: minmax(310px, 43%) minmax(0, 1fr);\n  border: 1px solid var(--pg-line);\n  border-radius: var(--pg-radius-md);\n  overflow: hidden;\n  min-height: 440px;\n  background: var(--pg-bg);\n}\n\n.pg-waterfall-pane {\n  border-right: 1px solid var(--pg-line);\n  display: flex;\n  flex-direction: column;\n  min-height: 0;\n}\n\n.pg-wf-list {\n  flex: 1;\n  overflow: auto;\n  max-height: 580px;\n  padding: 8px;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n\n.pg-wf-row {\n  width: 100%;\n  text-align: left;\n  padding: 8px 10px;\n  border: 1px solid transparent;\n  border-radius: var(--pg-radius-sm);\n  background: transparent;\n  cursor: pointer;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  transition: background-color 140ms var(--pg-ease), border-color 140ms var(--pg-ease);\n}\n.pg-wf-row:hover { background: var(--pg-surface); }\n.pg-wf-row.is-active {\n  background: var(--pg-brand-soft);\n  border-color: var(--pg-brand-ring);\n}\n\n.pg-wf-label-row {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  font-size: 13px;\n}\n.pg-wf-dot { width: 8px; height: 8px; border-radius: 2px; flex: none; }\n.pg-wf-name { flex: 1; font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.pg-wf-dur { color: var(--pg-muted); font-size: 12px; flex: none; }\n\n.pg-wf-track {\n  position: relative;\n  height: 7px;\n  border-radius: 99px;\n  background: var(--pg-surface-2);\n  overflow: hidden;\n}\n.pg-wf-bar {\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  border-radius: 99px;\n  min-width: 4px;\n}\n\n.pg-wf-children {\n  margin: 2px 0 6px 14px;\n  padding-left: 10px;\n  border-left: 1px solid var(--pg-line-strong);\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n\n.pg-wf-step {\n  width: 100%;\n  text-align: left;\n  padding: 6px 8px;\n  border: 1px solid transparent;\n  border-radius: 5px;\n  background: transparent;\n  cursor: pointer;\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  transition: background-color 140ms var(--pg-ease);\n}\n.pg-wf-step:hover { background: var(--pg-surface); }\n.pg-wf-step.is-active {\n  background: var(--pg-brand-soft);\n  border-color: var(--pg-brand-ring);\n}\n.pg-step-idx {\n  flex: none;\n  min-width: 22px;\n  height: 20px;\n  line-height: 20px;\n  text-align: center;\n  border-radius: 4px;\n  background: var(--pg-surface);\n  color: var(--pg-muted);\n  font-size: 11px;\n}\n.pg-step-body { flex: 1; min-width: 0; }\n.pg-step-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }\n.pg-step-title { font-size: 12.5px; font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.pg-step-tok { font-size: 11px; color: var(--pg-muted); flex: none; }\n.pg-step-preview {\n  font-size: 12px;\n  color: var(--pg-muted);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  margin-top: 2px;\n}\n\n.pg-wf-check {\n  width: 100%;\n  text-align: left;\n  padding: 5px 8px;\n  border: 1px solid transparent;\n  border-radius: 5px;\n  background: transparent;\n  cursor: pointer;\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  font-size: 12px;\n}\n.pg-wf-check:hover { background: var(--pg-surface); }\n.pg-wf-check.is-active { background: var(--pg-ok-soft); border-color: var(--pg-ok-ring); }\n\n.pg-wf-note {\n  margin: 8px 6px 2px;\n  font-size: 12px;\n  color: var(--pg-muted);\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n.pg-wf-sec-head { padding: 6px 8px 4px; }\n\n/* Right Node Inspector */\n.pg-node-inspector {\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n}\n.pg-node-meta {\n  margin: 0;\n  padding: 10px 14px;\n  display: flex;\n  flex-wrap: wrap;\n  gap: 10px 22px;\n  border-bottom: 1px solid var(--pg-line);\n  font-size: 12.5px;\n}\n.pg-node-meta dt { font-size: 11.5px; color: var(--pg-muted); }\n.pg-node-meta dd { margin: 2px 0 0; font-weight: 550; }\n.pg-node-summary {\n  padding: 10px 14px;\n  border-bottom: 1px solid var(--pg-line);\n  background: var(--pg-surface);\n  font-size: 13px;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.pg-json-box { display: flex; flex-direction: column; flex: 1; min-height: 0; }\n.pg-json-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 8px 14px;\n  border-bottom: 1px solid var(--pg-line);\n}\n\n/* Verifier Grading Grid */\n.pg-verifier-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);\n  gap: 16px;\n  align-items: start;\n}\n.pg-sub-section { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--pg-line); }\n.pg-sub-section h4 { margin: 0 0 8px; }\n.pg-checks-list {\n  list-style: none;\n  margin: 10px 0 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n.pg-checks-list li {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 6px 10px;\n  border-radius: var(--pg-radius-sm);\n  background: var(--pg-surface);\n}\n.pg-file-links { display: flex; flex-wrap: wrap; gap: 6px; }\n\n/* Logs Stream */\n.pg-logs-pane {\n  border: 1px solid var(--pg-line);\n  border-radius: var(--pg-radius-md);\n  overflow: hidden;\n  background: var(--pg-bg);\n}\n.pg-logs-pane > .pg-toolbar {\n  padding: 8px 12px;\n  background: var(--pg-surface);\n  border-bottom: 1px solid var(--pg-line);\n}\n.pg-stream-tabs { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }\n.pg-chip-tab {\n  padding: 4px 9px;\n  border-radius: 5px;\n  border: 1px solid transparent;\n  background: transparent;\n  color: var(--pg-muted);\n  font-size: 12px;\n  cursor: pointer;\n}\n.pg-chip-tab:hover { background: var(--pg-bg); color: var(--pg-ink); }\n.pg-chip-tab.is-active {\n  background: var(--pg-bg);\n  border-color: var(--pg-line-strong);\n  color: var(--pg-ink);\n  font-weight: 600;\n}\n.pg-log-tools { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }\n.pg-check-inline {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 12.5px;\n  color: var(--pg-muted);\n  cursor: pointer;\n  white-space: nowrap;\n}\n.pg-check-inline input { accent-color: var(--pg-brand); }\n\n/* ======================================================\n   VIEW 3: COMPARE MATRIX & SIDE-BY-SIDE DIFF\n   ====================================================== */\n.pg-section-block { display: flex; flex-direction: column; gap: 10px; }\n.pg-section-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n}\n.pg-section-head-wrap { flex-wrap: wrap; }\n.pg-section-head h2 { margin: 0; font-size: 16px; font-weight: 650; }\n.pg-section-head p { margin: 3px 0 0; }\n\n.pg-matrix-cell-btn {\n  display: inline-flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 4px;\n  padding: 6px 8px;\n  border-radius: var(--pg-radius-sm);\n  border: 1px solid transparent;\n  background: transparent;\n  cursor: pointer;\n  text-align: left;\n  transition: background-color 140ms var(--pg-ease), border-color 140ms var(--pg-ease);\n}\n.pg-matrix-cell-btn:hover { background: var(--pg-surface); border-color: var(--pg-line); }\n.pg-matrix-meta { font-size: 11.5px; color: var(--pg-muted); padding-left: 2px; }\n\n.pg-compare-table th.pg-cmp-dim {\n  width: 148px;\n  min-width: 132px;\n  vertical-align: top;\n  background: var(--pg-surface);\n  font-weight: 600;\n  color: var(--pg-muted);\n}\n.pg-cmp-col { min-width: 210px; vertical-align: top; }\n.pg-cmp-col-head { display: flex; flex-direction: column; gap: 4px; font-weight: 400; }\n.pg-cmp-col-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 11.5px; }\n.pg-cmp-title { font-size: 13.5px; font-weight: 600; }\n.pg-cmp-sub { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n\n.pg-cmp-val-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }\n.pg-delta { font-family: var(--pg-mono-font); font-size: 12px; font-weight: 650; }\n\n.pg-stage-stack {\n  margin-top: 6px;\n  height: 6px;\n  border-radius: 99px;\n  overflow: hidden;\n  display: flex;\n  gap: 1px;\n  background: var(--pg-surface-2);\n  max-width: 180px;\n}\n.pg-stage-stack > span { height: 100%; display: block; }\n\n.pg-mini-checks {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n.pg-mini-checks li { display: flex; align-items: center; gap: 5px; }\n\n.pg-matrix-table td { white-space: nowrap; }\n.pg-matrix-table td:first-child { min-width: 180px; max-width: 220px; white-space: normal; }\n.pg-matrix-table .pg-matrix-cell-btn { min-width: 85px; }\n.pg-matrix-table .pg-matrix-model { min-width: 180px; max-width: 260px; white-space: normal; }\n.pg-matrix-model strong { overflow-wrap: anywhere; }\n.pg-matrix-model details { font-weight: 400; margin-top: 5px; }\n.pg-matrix-model summary { cursor: pointer; }\n\n/* Unified Line Diff */\n.pg-diff-panel {\n  border: 1px solid var(--pg-line);\n  border-radius: var(--pg-radius-md);\n  overflow: hidden;\n  background: var(--pg-bg);\n}\n.pg-diff-view {\n  max-height: 440px;\n  overflow: auto;\n  font-family: var(--pg-mono-font);\n  font-size: 12px;\n  line-height: 1.55;\n}\n.pg-diff-row { display: flex; padding-right: 12px; }\n.pg-diff-add { background: var(--pg-ok-soft); }\n.pg-diff-del { background: var(--pg-err-soft); }\n.pg-diff-ln {\n  flex: none;\n  width: 38px;\n  padding: 0 6px;\n  text-align: right;\n  color: color-mix(in srgb, var(--pg-muted) 65%, transparent);\n  user-select: none;\n}\n.pg-diff-sign {\n  flex: none;\n  width: 18px;\n  text-align: center;\n  font-weight: 700;\n  user-select: none;\n}\n.pg-diff-add .pg-diff-sign { color: var(--pg-ok); }\n.pg-diff-del .pg-diff-sign { color: var(--pg-err); }\n.pg-diff-txt { flex: 1; white-space: pre-wrap; overflow-wrap: anywhere; }\n\n/* ======================================================\n   VIEW 4: RUNTIME & SETTINGS\n   ====================================================== */\n.pg-runtime-grid {\n  padding: 18px 20px 28px;\n  display: grid;\n  grid-template-columns: minmax(280px, 420px) minmax(0, 680px);\n  gap: 18px;\n  align-items: start;\n}\n\n.pg-runtime-limits {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(min(165px, 100%), 1fr));\n  gap: 12px;\n}\n\n.pg-runtime-probe .pg-pane-head {\n  margin: -14px -16px 14px;\n  border-radius: var(--pg-radius-md) var(--pg-radius-md) 0 0;\n}\n.pg-runtime-probe .pg-box-title { margin-bottom: 2px; }\n.pg-runtime-probe p { margin: 0; }\n\n.pg-probe-list { display: flex; flex-direction: column; gap: 10px; }\n.pg-probe-row {\n  padding: 10px 12px;\n  border-radius: var(--pg-radius-sm);\n  border: 1px solid var(--pg-line);\n  background: var(--pg-surface);\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n.pg-probe-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }\n.pg-probe-detail {\n  margin: 0;\n  font-family: var(--pg-mono-font);\n  font-size: 11.5px;\n  color: var(--pg-muted);\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.pg-fieldset {\n  min-width: 0;\n  border: 0;\n  margin: 0 0 16px;\n  padding: 0 0 16px;\n  border-bottom: 1px solid var(--pg-line);\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.pg-fieldset:last-of-type { border-bottom: 0; padding-bottom: 0; }\n.pg-fieldset legend {\n  font-size: 12.5px;\n  font-weight: 600;\n  color: var(--pg-muted);\n  margin-bottom: 8px;\n  padding: 0;\n}\n\n.pg-field {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  min-width: 0;\n}\n.pg-field > span { font-size: 12.5px; font-weight: 550; color: var(--pg-ink); }\n.pg-field input:not([type=checkbox]), .pg-field select {\n  width: 100%;\n  min-width: 0;\n  height: 36px;\n  padding: 0 10px;\n  border: 1px solid var(--pg-line-strong);\n  border-radius: var(--pg-radius-sm);\n  background: var(--pg-bg);\n}\n.pg-field input:disabled, .pg-field select:disabled {\n  background: var(--pg-surface);\n  color: var(--pg-muted);\n  cursor: not-allowed;\n}\n.pg-field-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }\n\n.pg-segmented {\n  display: inline-flex;\n  max-width: 100%;\n  flex-wrap: wrap;\n  padding: 3px;\n  border-radius: var(--pg-radius-sm);\n  background: var(--pg-surface);\n  border: 1px solid var(--pg-line);\n  width: fit-content;\n}\n.pg-seg-btn {\n  flex: 1 1 auto;\n  padding: 5px 12px;\n  border: 0;\n  border-radius: 4px;\n  background: transparent;\n  color: var(--pg-muted);\n  font-size: 12.5px;\n  font-weight: 500;\n  cursor: pointer;\n  transition: background-color 140ms var(--pg-ease), color 140ms var(--pg-ease);\n}\n.pg-seg-btn.is-active {\n  background: var(--pg-bg);\n  color: var(--pg-ink);\n  font-weight: 600;\n  box-shadow: 0 1px 2px color-mix(in srgb, var(--pg-ink) 8%, transparent);\n}\n.pg-form-actions { display: flex; justify-content: flex-end; margin-top: 12px; }\n\n/* ======================================================\n   BOUNDED NATIVE DIALOGS\n   ====================================================== */\n.pg-dialog {\n  width: calc(100% - 28px);\n  padding: 0;\n  border: 1px solid var(--pg-line-strong);\n  border-radius: var(--pg-radius-lg);\n  background: var(--pg-bg);\n  color: var(--pg-ink);\n  box-shadow: 0 20px 56px color-mix(in srgb, var(--pg-ink) 20%, transparent);\n  overflow: hidden;\n}\n.pg-dialog::backdrop {\n  background: color-mix(in srgb, var(--pg-ink) 32%, transparent);\n  backdrop-filter: blur(2px);\n}\n.pg-dialog-shell {\n  display: flex;\n  flex-direction: column;\n  max-height: min(86vh, 720px);\n}\n.pg-dialog-head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 16px 20px 14px;\n  border-bottom: 1px solid var(--pg-line);\n}\n.pg-dialog-titles h2 { margin: 0; font-size: 16px; font-weight: 650; }\n.pg-dialog-titles p { margin: 3px 0 0; font-size: 12.5px; }\n.pg-dialog-body {\n  padding: 16px 20px;\n  overflow: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n}\n.pg-dialog-foot {\n  padding: 12px 20px;\n  border-top: 1px solid var(--pg-line);\n  background: var(--pg-surface);\n}\n.pg-dialog-foot-row { width: 100%; }\n\n.pg-runner-cards {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 8px;\n}\n.pg-runner-card {\n  text-align: left;\n  padding: 10px 11px;\n  border-radius: var(--pg-radius-md);\n  border: 1px solid var(--pg-line-strong);\n  background: var(--pg-bg);\n  cursor: pointer;\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  transition: border-color 140ms var(--pg-ease), background-color 140ms var(--pg-ease);\n}\n.pg-runner-card:hover:not(:disabled) { background: var(--pg-surface); }\n.pg-runner-card.is-selected {\n  border-color: var(--pg-brand);\n  background: var(--pg-brand-soft);\n}\n.pg-runner-card:disabled { opacity: 0.6; cursor: not-allowed; }\n.pg-runner-card-head { display: flex; align-items: center; gap: 6px; font-size: 12.5px; }\n.pg-runner-card p { margin: 0; line-height: 1.4; }\n\n.pg-dsh-confirm-box {\n  padding: 12px;\n  border-radius: var(--pg-radius-md);\n  border: 1px solid var(--pg-line);\n  background: var(--pg-surface);\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.pg-kv-inline {\n  margin: 0;\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 8px 14px;\n  font-size: 12px;\n}\n.pg-kv-inline dt { color: var(--pg-muted); }\n.pg-kv-inline dd { margin: 2px 0 0; font-weight: 600; overflow-wrap: anywhere; }\n\n.pg-check-box {\n  display: flex;\n  align-items: flex-start;\n  gap: 9px;\n  font-size: 13px;\n  line-height: 1.45;\n  cursor: pointer;\n}\n.pg-check-box input { margin-top: 3px; accent-color: var(--pg-brand); flex: none; }\n.pg-import-form { display: flex; flex-direction: column; gap: 12px; }\n\n/* ======================================================\n   RESPONSIVE BREAKPOINTS (Tablet & 390px Narrow Mobile)\n   ====================================================== */\n@container (max-width: 720px) {\n  .pg-overview-grid { grid-template-columns: minmax(0, 1fr); }\n  .pg-spec-rail { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); }\n}\n\n@media (max-width: 1024px) {\n  .pg-split-layout { grid-template-columns: 230px minmax(0, 1fr); }\n  .pg-trace-split { grid-template-columns: 1fr; }\n  .pg-waterfall-pane { border-right: 0; border-bottom: 1px solid var(--pg-line); }\n  .pg-verifier-grid { grid-template-columns: 1fr; }\n  .pg-runtime-grid { grid-template-columns: 1fr; }\n  .pg-col-tokens, .pg-col-started { display: none; }\n}\n\n@media (max-width: 720px) {\n  .pg-topbar {\n    flex-wrap: wrap;\n    padding: 8px 12px 0;\n    gap: 8px;\n    min-height: auto;\n  }\n  .pg-brand { order: 1; }\n  .pg-topbar-actions { order: 2; flex-wrap: wrap; justify-content: flex-end; max-width: 100%; min-width: 0; }\n  .pg-live-pill { max-width: 100%; min-width: 0; }\n  .pg-live-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n  .pg-nav {\n    order: 3;\n    width: calc(100% + 24px);\n    border-top: 1px solid var(--pg-line);\n    margin: 4px -12px 0;\n    padding: 0 6px;\n    gap: 0;\n    justify-content: space-between;\n  }\n  .pg-nav-item { height: 38px; padding: 0 7px; gap: 4px; font-size: 12px; }\n  .pg-nav-item .pg-ico { display: none; }\n  .pg-nav-count { display: none; }\n  .pg-kpi-strip { padding: 7px 12px; gap: 6px 14px; font-size: 12px; }\n  .pg-hide-sm { display: none; }\n\n  .pg-split-layout { grid-template-columns: 1fr; }\n  .pg-rail { border-right: 0; border-bottom: 1px solid var(--pg-line); max-height: 220px; }\n  .pg-workspace, .pg-runs-page, .pg-compare-page, .pg-inspector-shell, .pg-runtime-grid {\n    padding: 12px 12px 24px;\n  }\n  .pg-ws-header { flex-direction: column; align-items: stretch; gap: 10px; }\n  .pg-ws-title-group { min-width: 0; flex: none; }\n  .pg-ws-title { font-size: 17px; }\n  .pg-ws-actions { width: 100%; justify-content: flex-start; flex-wrap: wrap; }\n  .pg-subtabs { gap: 2px; }\n  .pg-subtab { padding: 7px 8px; font-size: 12px; gap: 4px; }\n  .pg-subtab .pg-ico { display: none; }\n  .pg-files-split { grid-template-columns: 1fr; }\n  .pg-file-tree { border-right: 0; border-bottom: 1px solid var(--pg-line); max-height: 190px; }\n  .pg-version-bar-grid, .pg-field-grid-2, .pg-runner-cards, .pg-kv-inline {\n    grid-template-columns: 1fr;\n  }\n  .pg-col-check, .pg-col-ver, .pg-col-runner, .pg-col-latency { display: none; }\n  .pg-runs-table { table-layout: fixed; }\n  .pg-runs-table th, .pg-runs-table td { padding: 8px 6px; }\n  .pg-col-task { width: 46%; }\n  .pg-run-title-cell { min-width: 0; max-width: none; }\n  .pg-run-name { overflow-wrap: anywhere; font-size: 12.5px; }\n  .pg-reward-bar { width: 24px; }\n  .pg-reward { gap: 4px; }\n  .pg-search-box { max-width: none; }\n  .pg-telemetry-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n}\n\n/* Experiment setup and paired trials */\n.pg-experiments { width: 100%; box-sizing: border-box; max-width: 1160px; padding: 20px 24px 32px; margin: 0 auto; }\n.pg-experiments h2, .pg-experiments h3 { margin: 0; color: var(--pg-ink); line-height: 1.4; overflow-wrap: anywhere; }\n.pg-experiments h2 { font-size: 18px; }\n.pg-experiments h3 { font-size: 15px; }\n.pg-ex-line { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }\n.pg-ex-head { padding-bottom: 16px; }\n.pg-ex-summary { display: flex; gap: 12px 24px; flex-wrap: wrap; border-block: 1px solid var(--pg-line); padding-block: 12px; }\n.pg-ex-overall { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); flex: 1 1 280px; gap: 6px 12px; font-variant-numeric: tabular-nums; }\n.pg-ex-overall strong { grid-column: 1 / -1; }\n.pg-ex-overall span { color: var(--pg-muted); font-size: 13px; }\n.pg-ex-head .pg-field { flex: 1; max-width: 460px; }\n.pg-ex-draft { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 28px; }\n.pg-ex-models { border-left: 1px solid var(--pg-line); padding-left: 28px; }\n.pg-ex-models p { margin: 14px 0; }\n.pg-ex-model { margin-top: 12px; padding-bottom: 14px; border-bottom: 1px solid var(--pg-line); }\n.pg-ex-model .pg-ex-line { margin-bottom: 8px; }\n.pg-ex-wide { grid-column: 1 / -1; }\n.pg-ex-title { margin: 20px 0 6px; }\n.pg-ex-task { display: grid; grid-template-columns: minmax(0, 1fr) minmax(145px, 44%); gap: 6px; align-items: center; min-height: 54px; border-top: 1px solid var(--pg-line); }\n.pg-ex-task .pg-check-inline { white-space: normal; overflow-wrap: anywhere; cursor: pointer; }\n.pg-ex-task .pg-check-inline:only-child { grid-column: 1 / -1; }\n.pg-ex-task:has(.pg-check-inline:only-child) { min-height: 38px; }\n.pg-ex-task input, .pg-experiments input[type=checkbox] { accent-color: var(--pg-brand); flex: none; }\n.pg-ex-models .pg-ex-line .pg-field { max-width: 138px; }\n.pg-ex-count { text-align: right; font-variant-numeric: tabular-nums; }\n.pg-ex-count strong { font-size: 16px; }\n.pg-ex-review { margin: 0; padding: 0; list-style: none; overflow-wrap: anywhere; }\n.pg-ex-review li { padding: 7px 0; border-bottom: 1px solid var(--pg-line); }\n.pg-ex-report .pg-ex-line > div { min-width: 0; }\n.pg-ex-report .pg-ex-line .pg-text-link { margin-left: 10px; }\n.pg-ex-totals { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 0; }\n.pg-ex-section { padding-top: 12px; }\n.pg-ex-section .pg-ex-line { background: var(--pg-surface); padding: 10px 12px; border-radius: var(--pg-radius-sm); }\n.pg-ex-cell { display: grid; grid-template-columns: minmax(150px, 1.2fr) minmax(98px, 0.7fr) minmax(120px, 0.7fr) minmax(158px, 1.5fr); gap: 12px; align-items: center; padding: 12px; border-bottom: 1px solid var(--pg-line); }\n.pg-ex-cell .pg-muted { font-size: 13px; }\n.pg-ex-samples { display: flex; flex-wrap: wrap; gap: 4px 14px; }\n.pg-ex-sample { display: flex; gap: 6px; align-items: center; font-size: 13px; }\n.pg-ex-sample .pg-text-link { font-size: inherit; }\n.pg-ex-regressed, .pg-btn.pg-ex-regressed { color: var(--pg-err); }\n.pg-ex-improved, .pg-btn.pg-ex-improved { color: var(--pg-ok); }\n.pg-insp-lineage { flex-wrap: wrap; overflow-wrap: anywhere; }\n@container (max-width: 1100px) {\n  .pg-topbar { flex-wrap: wrap; padding-top: 8px; gap: 4px 12px; }\n  .pg-topbar-actions { margin-left: auto; }\n  .pg-nav { order: 3; flex: 0 0 100%; }\n  .pg-nav-item { height: 40px; }\n}\n@container (max-width: 640px) {\n  .pg-nav { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; }\n  .pg-nav-item { height: 34px; justify-content: center; padding: 0 2px; white-space: normal; line-height: 1.15; }\n  .pg-nav-item .pg-ico, .pg-nav-count { display: none; }\n}\n@media (max-width: 1120px) {\n  .pg-ex-cell { grid-template-columns: minmax(140px, 1fr) minmax(110px, .75fr) minmax(105px, .75fr); }\n  .pg-ex-samples { grid-column: 1 / -1; }\n}\n@media (max-width: 840px) {\n  .pg-experiments { padding: 14px; }\n  .pg-ex-draft { grid-template-columns: minmax(0, 1fr); gap: 18px; }\n  .pg-ex-models { border: 0; padding: 0; }\n  .pg-ex-task .pg-field select { font-size: 13px; padding-inline: 5px; }\n  .pg-ex-cell { grid-template-columns: 1fr 1fr; padding-inline: 4px; gap: 8px; }\n  .pg-ex-cell > :first-child { grid-column: 1 / -1; }\n  .pg-ex-head .pg-field { flex-basis: 188px; }\n}\n\n/* Model fingerprint checks */\n.pg-fingerprint { width: 100%; max-width: 1080px; margin-inline: auto; padding: 20px 24px 32px; font-size: 14px; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }\n.pg-fingerprint h2, .pg-fingerprint h3, .pg-fingerprint p { margin: 0; }\n.pg-fingerprint h2 { font-size: 20px; }\n.pg-fingerprint h3 { font-size: 14px; font-weight: 600; }\n.pg-fingerprint p { margin-top: 6px; }\n.pg-fp-form { display: flex; align-items: end; gap: 12px; flex-wrap: wrap; padding-block: 18px; border-bottom: 1px solid var(--pg-line); }\n.pg-fp-form > div:first-child { flex: 1 1 360px; min-width: 0; }\n.pg-fp-form [role=alert] { flex-basis: 100%; order: 1; }\n.pg-fp-form .pg-btn { min-height: 36px; }\n.pg-fp-compare { margin-top: 18px; max-width: 440px; }\n.pg-fp-results { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(350px, 100%), 1fr)); gap: 24px; }\n.pg-fp-result { min-width: 0; padding: 18px 0 6px; }\n.pg-fp-lead, .pg-fp-meta { display: flex; flex-wrap: wrap; gap: 8px 32px; margin-top: 12px; }\n.pg-fp-meta, .pg-fp-lead span, .pg-fingerprint > .pg-muted { font-size: 13px; color: var(--pg-muted); }\n.pg-fp-lead strong { display: block; font-size: 20px; line-height: 1.35; }\n.pg-fp-ranking { list-style: none; margin: 12px 0; padding: 0; }\n.pg-fp-ranking li { display: grid; grid-template-columns: 16px minmax(110px, 1fr) minmax(36px, 1fr) minmax(68px, auto); gap: 10px; align-items: center; padding-block: 5px; }\n.pg-fp-ranking li span:nth-child(4) { text-align: right; }\n.pg-fp-bar { height: 6px; background: var(--pg-line); border-radius: 4px; }\n.pg-fp-bar span { display: block; height: 100%; background: var(--pg-brand); border-radius: inherit; }\n.pg-fp-samples { margin-top: 10px; }\n.pg-fp-samples summary { cursor: pointer; color: var(--pg-ink); }\n.pg-fp-samples details { margin: 8px 0 8px 14px; font-size: 13px; }\n.pg-fp-history { margin-top: 22px; }\n.pg-fp-history .pg-ex-line { padding-bottom: 8px; }\n.pg-fp-history button { width: 100%; display: grid; grid-template-columns: 145px 1fr 1fr 86px; align-items: center; gap: 8px; text-align: left; border: 0; border-top: 1px solid var(--pg-line); padding: 10px 8px; cursor: pointer; background: transparent; }\n.pg-fp-history button:hover { background: var(--pg-surface); }\n.pg-fp-history [aria-pressed=true] { background: var(--pg-brand-soft); }\n.pg-fp-history button span:last-child { text-align: right; }\n@media (max-width: 960px) {\n  .pg-fp-history button { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }\n  .pg-fp-history button time { color: var(--pg-muted); }\n  .pg-fp-history button span:nth-child(2) { text-align: right; }\n  .pg-fingerprint { padding: 16px; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .pg *, .pg *::before, .pg *::after {\n    animation-duration: 0.01ms !important;\n    animation-iteration-count: 1 !important;\n    transition-duration: 0.01ms !important;\n  }\n}\n";
    return {
      inject: ['slots', 'layout', 'locale'],
      apply(ctx) {
        for (const [lang, dictionary] of Object.entries(dictionaries)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dictionary));
        }
        const t = ctx.locale.bind(NS);
        const api = async (input, signal) => {
          const response = await fetch('/api/playground-88e8a75e', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(input),
            signal,
          });
          const result = await response.json();
          if (!response.ok || result.error) throw new Error(result.error || `HTTP ${response.status}`);
          return result.value;
        };

// --- src/lib/icons.js ---
// Inline SVG icon primitives sized for high-density evaluation UI
function SvgIcon({ children, size = 15, className = '' }) {
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: className ? `pg-ico ${className}` : 'pg-ico',
    'aria-hidden': true,
  }, children);
}

function BrandIcon({ size = 20 }) {
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }, h('path', { d: 'M8 3h8M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M8 15h8M10 18l1.5 1.5L15 16' }));
}

const Icons = {
  tasks: (p) => h(SvgIcon, p,
    h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 2 }),
    h('path', { d: 'M3 10h18M9 4v16' }),
  ),
  runs: (p) => h(SvgIcon, p,
    h('path', { d: 'M3 6h6M3 12h12M3 18h9' }),
    h('circle', { cx: 18, cy: 6, r: 2 }),
    h('circle', { cx: 19, cy: 12, r: 2 }),
    h('circle', { cx: 16, cy: 18, r: 2 }),
  ),
  compare: (p) => h(SvgIcon, p,
    h('rect', { x: 3, y: 4, width: 7, height: 16, rx: 1.5 }),
    h('rect', { x: 14, y: 4, width: 7, height: 16, rx: 1.5 }),
    h('path', { d: 'M10 9h4M10 15h4' }),
  ),
  fingerprint: (p) => h(SvgIcon, p,
    h('path', { d: 'M3 11a9 9 0 0 1 18 0v3M4 16l.4-2M7 19c.7-2.1 1-4 1-7a4 4 0 1 1 8 0c0 3 .5 5.2 1.6 7M12 12c0 3-.3 6-1.3 9M14 18l.5 3M5.5 14V11a6.5 6.5 0 0 1 13 0l.4 5' }),
  ),
  runtime: (p) => h(SvgIcon, p,
    h('rect', { x: 3, y: 4, width: 18, height: 7, rx: 2 }),
    h('rect', { x: 3, y: 13, width: 18, height: 7, rx: 2 }),
    h('path', { d: 'M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6' }),
  ),
  play: (p) => h(SvgIcon, p,
    h('polygon', { points: '6 4 20 12 6 20 6 4', fill: 'currentColor', stroke: 'none' }),
  ),
  stop: (p) => h(SvgIcon, p,
    h('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2, fill: 'currentColor', stroke: 'none' }),
  ),
  rerun: (p) => h(SvgIcon, p,
    h('path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' }),
    h('path', { d: 'M3 3v5h5' }),
  ),
  refresh: (p) => h(SvgIcon, p,
    h('path', { d: 'M21 12a9 9 0 0 1-15.5 6.3L3 16' }),
    h('path', { d: 'M3 12a9 9 0 0 1 15.5-6.3L21 8' }),
    h('path', { d: 'M21 3v5h-5M3 21v-5h5' }),
  ),
  plus: (p) => h(SvgIcon, p,
    h('path', { d: 'M12 5v14M5 12h14' }),
  ),
  close: (p) => h(SvgIcon, p,
    h('path', { d: 'M18 6 6 18M6 6l12 12' }),
  ),
  back: (p) => h(SvgIcon, p,
    h('path', { d: 'm15 18-6-6 6-6' }),
  ),
  check: (p) => h(SvgIcon, p,
    h('path', { d: 'm5 12 5 5L20 7' }),
  ),
  checkCircle: (p) => h(SvgIcon, p,
    h('circle', { cx: 12, cy: 12, r: 9 }),
    h('path', { d: 'm9 12 2 2 4-4' }),
  ),
  xCircle: (p) => h(SvgIcon, p,
    h('circle', { cx: 12, cy: 12, r: 9 }),
    h('path', { d: 'm15 9-6 6M9 9l6 6' }),
  ),
  alert: (p) => h(SvgIcon, p,
    h('path', { d: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z' }),
    h('path', { d: 'M12 9v4M12 17h.01' }),
  ),
  clock: (p) => h(SvgIcon, p,
    h('circle', { cx: 12, cy: 12, r: 9 }),
    h('path', { d: 'M12 7v5l3 2' }),
  ),
  file: (p) => h(SvgIcon, p,
    h('path', { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z' }),
    h('path', { d: 'M14 2v6h6' }),
  ),
  folder: (p) => h(SvgIcon, p,
    h('path', { d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z' }),
  ),
  terminal: (p) => h(SvgIcon, p,
    h('polyline', { points: '4 17 10 11 4 5' }),
    h('line', { x1: 12, y1: 19, x2: 20, y2: 19 }),
  ),
  shield: (p) => h(SvgIcon, p,
    h('path', { d: 'M12 3 4 7v5c0 5 3.4 8.4 8 10 4.6-1.6 8-5 8-10V7Z' }),
    h('path', { d: 'm9 12 2 2 4-4' }),
  ),
  ban: (p) => h(SvgIcon, p,
    h('circle', { cx: 12, cy: 12, r: 9 }),
    h('path', { d: 'm5.6 5.6 12.8 12.8' }),
  ),
  cpu: (p) => h(SvgIcon, p,
    h('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2 }),
    h('path', { d: 'M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4' }),
  ),
  gitBranch: (p) => h(SvgIcon, p,
    h('circle', { cx: 6, cy: 6, r: 2.5 }),
    h('circle', { cx: 18, cy: 6, r: 2.5 }),
    h('circle', { cx: 6, cy: 18, r: 2.5 }),
    h('path', { d: 'M6 8.5v7M18 8.5c0 4-3 5.5-12 5.5' }),
  ),
  copy: (p) => h(SvgIcon, p,
    h('rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }),
    h('path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }),
  ),
  search: (p) => h(SvgIcon, p,
    h('circle', { cx: 11, cy: 11, r: 7 }),
    h('path', { d: 'm20 20-3.5-3.5' }),
  ),
  upload: (p) => h(SvgIcon, p,
    h('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
    h('polyline', { points: '17 8 12 3 7 8' }),
    h('line', { x1: 12, y1: 3, x2: 12, y2: 15 }),
  ),
  layers: (p) => h(SvgIcon, p,
    h('polygon', { points: '12 2 2 7 12 12 22 7 12 2' }),
    h('polyline', { points: '2 12 12 17 22 12' }),
    h('polyline', { points: '2 17 12 22 22 17' }),
  ),
  edit: (p) => h(SvgIcon, p,
    h('path', { d: 'M12 20h9' }),
    h('path', { d: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z' }),
  ),
  chevronRight: (p) => h(SvgIcon, p,
    h('path', { d: 'm9 6 6 6-6 6' }),
  ),
  chevronDown: (p) => h(SvgIcon, p,
    h('path', { d: 'm6 9 6 6 6-6' }),
  ),
  external: (p) => h(SvgIcon, p,
    h('path', { d: 'M14 3h7v7M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5' }),
  ),
};

function RunnerIcon({ agent, size = 14 }) {
  if (agent === 'oracle' || agent === 'regrade') return h(Icons.shield, { size });
  if (agent === 'nop') return h(Icons.ban, { size });
  return h(Icons.cpu, { size });
}

// --- src/lib/format.js ---
// Pure formatting, Markdown rendering, task.toml parsing, timing waterfall and diff utilities

const ACTIVE_STATUSES = ['starting', 'running', 'stopping'];

function isActiveStatus(status) {
  return ACTIVE_STATUSES.includes(status);
}

function taskGroups(tasks) {
  const groups = { dailySuite: [], popularSuite: [], starterSuite: [], importedTasks: [] };
  for (const task of tasks) {
    const group = task.suite ?? (task.source === `seeds/${task.id}` ? 'starterSuite' : 'importedTasks');
    groups[group].push(task);
  }
  return Object.entries(groups).filter(([, items]) => items.length);
}

function shortId(id) {
  if (!id || typeof id !== 'string') return '—';
  return id.slice(0, 8);
}

function formatDurationMs(ms) {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return '—';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec < 10 ? sec.toFixed(1) : Math.round(sec)}s`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  if (m < 60) return `${m}m ${s}s`;
  const hr = Math.floor(m / 60);
  return `${hr}h ${m % 60}m`;
}

function runElapsedMs(run, nowMs = Date.now()) {
  if (!run?.createdAt) return null;
  const start = Date.parse(run.createdAt);
  if (!Number.isFinite(start)) return null;
  const end = run.finishedAt ? Date.parse(run.finishedAt) : nowMs;
  if (!Number.isFinite(end)) return null;
  return Math.max(0, end - start);
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatTimeOnly(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatRelativeTime(iso, nowMs = Date.now()) {
  if (!iso) return '—';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '—';
  const diffSec = Math.max(0, Math.round((nowMs - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return formatDateTime(iso);
}

function formatNumber(n) {
  if (n == null || !Number.isFinite(n)) return '—';
  return n.toLocaleString();
}

function formatTokensPair(usage) {
  if (!usage) return '—';
  const hasIn = usage.inputTokens != null && Number.isFinite(usage.inputTokens);
  const hasOut = usage.outputTokens != null && Number.isFinite(usage.outputTokens);
  if (!hasIn && !hasOut) return '—';
  return `${hasIn ? formatNumber(usage.inputTokens) : '—'} / ${hasOut ? formatNumber(usage.outputTokens) : '—'}`;
}

function formatCost(costUsd, unknownLabel) {
  if (costUsd == null || !Number.isFinite(costUsd)) return unknownLabel;
  if (costUsd === 0) return '$0.00';
  if (costUsd < 0.01) return `$${costUsd.toFixed(4)}`;
  return `$${costUsd.toFixed(3)}`;
}

function formatBytes(bytes) {
  if (bytes == null || !Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parseTimingRange(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const start = entry.started_at ? Date.parse(entry.started_at) : NaN;
  const end = entry.finished_at ? Date.parse(entry.finished_at) : NaN;
  if (!Number.isFinite(start)) return null;
  const durationMs = Number.isFinite(end) ? Math.max(0, end - start) : null;
  return { start, end: Number.isFinite(end) ? end : null, durationMs, raw: entry };
}

function buildWaterfallSpans(detail, t, nowMs = Date.now()) {
  if (!detail) return { spans: [], totalMs: 0, originMs: 0 };
  const originMs = Date.parse(detail.createdAt) || nowMs;
  const endMs = detail.finishedAt ? Date.parse(detail.finishedAt) : nowMs;
  const totalMs = Math.max(1, endMs - originMs);

  const stageDefs = [
    { id: 'stage:environment', key: 'environment', label: t('stageEnv'), tone: 'neutral', startEvent: 'environment-start', endEvent: 'agent-start' },
    { id: 'stage:setup', key: 'setup', label: t('stageSetup'), tone: 'muted', startEvent: null, endEvent: null },
    { id: 'stage:agent', key: 'agent', label: t('stageAgent'), tone: 'brand', startEvent: 'agent-start', endEvent: 'agent-end' },
    { id: 'stage:verifier', key: 'verifier', label: t('stageVerifier'), tone: detail.status === 'passed' ? 'success' : detail.status === 'failed' ? 'error' : 'warn', startEvent: 'verification-start', endEvent: 'end' },
  ];

  const eventMap = new Map();
  for (const ev of detail.events || []) {
    const parsedTs = ev?.timestamp ? Date.parse(ev.timestamp) : NaN;
    if (ev?.event && Number.isFinite(parsedTs) && !eventMap.has(ev.event)) {
      eventMap.set(ev.event, parsedTs);
    }
  }

  const spans = [];
  for (const def of stageDefs) {
    const timed = parseTimingRange(detail.timings?.[def.key]);
    if (timed) {
      const startOff = Math.max(0, timed.start - originMs);
      const dur = timed.durationMs ?? Math.max(0, nowMs - timed.start);
      spans.push({
        id: def.id,
        kind: 'stage',
        stageKey: def.key,
        label: def.label,
        tone: def.tone,
        startMs: timed.start,
        endMs: timed.end,
        durationMs: timed.durationMs,
        offsetPct: Math.min(98, (startOff / totalMs) * 100),
        widthPct: Math.max(2, Math.min(100 - (startOff / totalMs) * 100, (dur / totalMs) * 100)),
        payload: { stage: def.key, timing: timed.raw },
      });
    } else if (def.startEvent && eventMap.has(def.startEvent)) {
      const s = eventMap.get(def.startEvent);
      const e = (def.endEvent && eventMap.has(def.endEvent)) ? eventMap.get(def.endEvent) : (isActiveStatus(detail.status) ? nowMs : null);
      const dur = Number.isFinite(e) ? Math.max(0, e - s) : null;
      const startOff = Math.max(0, s - originMs);
      spans.push({
        id: def.id,
        kind: 'stage',
        stageKey: def.key,
        label: def.label,
        tone: def.tone,
        startMs: s,
        endMs: Number.isFinite(e) ? e : null,
        durationMs: dur,
        offsetPct: Math.min(98, (startOff / totalMs) * 100),
        widthPct: dur != null ? Math.max(2, Math.min(100 - (startOff / totalMs) * 100, (dur / totalMs) * 100)) : 2,
        payload: { stage: def.key, source: 'events.jsonl', startedAt: new Date(s).toISOString(), endedAt: Number.isFinite(e) ? new Date(e).toISOString() : null },
      });
    }
  }

  // Fallback to raw lifecycle events if no structured timing ranges exist yet
  if (!spans.length && detail.events?.length) {
    for (let i = 0; i < detail.events.length; i++) {
      const ev = detail.events[i];
      if (!ev?.event) continue;
      const s = ev.timestamp ? Date.parse(ev.timestamp) : NaN;
      const nextRaw = detail.events[i + 1]?.timestamp ? Date.parse(detail.events[i + 1].timestamp) : NaN;
      const next = Number.isFinite(nextRaw) ? nextRaw : (isActiveStatus(detail.status) ? nowMs : s);
      const dur = Number.isFinite(s) && Number.isFinite(next) ? Math.max(0, next - s) : null;
      const startOff = Number.isFinite(s) ? Math.max(0, s - originMs) : 0;
      spans.push({
        id: `event:${i}`,
        kind: 'event',
        stageKey: ev.event,
        label: t(ev.event) || ev.event,
        tone: ev.event === 'verification-start' ? 'warn' : ev.event === 'agent-start' ? 'brand' : 'neutral',
        startMs: Number.isFinite(s) ? s : null,
        endMs: Number.isFinite(next) ? next : null,
        durationMs: dur,
        offsetPct: Math.min(98, (startOff / totalMs) * 100),
        widthPct: dur != null ? Math.max(2, Math.min(100 - (startOff / totalMs) * 100, (dur / totalMs) * 100)) : 2,
        payload: ev,
      });
    }
  }

  return { spans, totalMs, originMs };
}

// Lightweight read-only parser for Harbor task.toml
function parseTaskToml(text) {
  if (!text || typeof text !== 'string') return null;
  const spec = { version: null, metadata: {}, verifier: {}, agent: {}, environment: {}, artifacts: [] };
  let section = 'root';
  let inArtifacts = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    if (inArtifacts) {
      const strs = [...line.matchAll(/"([^"]+)"|'([^']+)'/g)].map(m => m[1] || m[2]);
      spec.artifacts.push(...strs);
      if (line.includes(']')) inArtifacts = false;
      continue;
    }
    const secMatch = line.match(/^\[([^\]]+)\]$/);
    if (secMatch) {
      section = secMatch[1].trim();
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_.-]+)\s*=\s*(.+)$/);
    if (!kv) continue;
    const key = kv[1];
    const valRaw = kv[2].trim();
    if (key === 'artifacts' && valRaw.startsWith('[')) {
      const strs = [...valRaw.matchAll(/"([^"]+)"|'([^']+)'/g)].map(m => m[1] || m[2]);
      spec.artifacts.push(...strs);
      if (!valRaw.includes(']')) inArtifacts = true;
      continue;
    }
    const unquoted = valRaw.replace(/^["']|["']$/g, '');
    if (section === 'root' && (key === 'version' || key === 'schema_version')) spec.version = unquoted;
    else if (section === 'metadata') spec.metadata[key] = unquoted;
    else if (section === 'verifier') spec.verifier[key] = unquoted;
    else if (section === 'agent') spec.agent[key] = unquoted;
    else if (section === 'environment') spec.environment[key] = unquoted;
  }
  return spec;
}

// Group relative file paths into folder tree buckets
function groupFilesByFolder(paths) {
  const groups = new Map();
  for (const p of paths || []) {
    const idx = p.indexOf('/');
    const folder = idx === -1 ? '.' : p.slice(0, idx);
    if (!groups.has(folder)) groups.set(folder, []);
    groups.get(folder).push(p);
  }
  const order = ['.', 'environment', 'tests', 'solution'];
  return [...groups.entries()].sort((a, b) => {
    const ia = order.indexOf(a[0]);
    const ib = order.indexOf(b[0]);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a[0].localeCompare(b[0]);
  });
}

// Safe inline Markdown formatting (code, bold) returning React elements
function renderInlineMd(text) {
  const parts = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let last = 0;
  let m;
  let k = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith('`')) {
      parts.push(h('code', { key: k++, className: 'pg-inline-code' }, token.slice(1, -1)));
    } else if (token.startsWith('**')) {
      parts.push(h('strong', { key: k++ }, token.slice(2, -2)));
    }
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

// Lightweight safe block Markdown renderer for instruction.md
function renderMarkdownBlocks(markdown) {
  if (!markdown) return null;
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const isHeadingLine = (l) => /^(#{1,4})(?:\s+(.*))?$/.exec(l);
  const isUl = (l) => /^\s*[-*]\s+/.test(l);
  const isOl = (l) => /^\s*\d+\.\s+/.test(l);
  const blocks = [];
  let i = 0;
  let key = 0;
  while (i < lines.length) {
    const startIdx = i;
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    // Fenced code block
    if (line.trim().startsWith('```')) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(h('pre', { key: key++, className: 'pg-md-code' }, h('code', null, codeLines.join('\n'))));
      continue;
    }
    // Headings (handles empty heading lines without stalling)
    const heading = isHeadingLine(line);
    if (heading) {
      const content = (heading[2] || '').trim();
      if (content) {
        const level = Math.min(4, heading[1].length + 1);
        blocks.push(h(`h${level}`, { key: key++, className: `pg-md-h pg-md-h${level}` }, renderInlineMd(content)));
      }
      i++;
      continue;
    }
    // Unordered list
    if (isUl(line)) {
      const items = [];
      while (i < lines.length && isUl(lines[i])) {
        items.push(h('li', { key: items.length }, renderInlineMd(lines[i].replace(/^\s*[-*]\s+/, ''))));
        i++;
      }
      blocks.push(h('ul', { key: key++, className: 'pg-md-list' }, items));
      continue;
    }
    // Ordered list
    if (isOl(line)) {
      const items = [];
      while (i < lines.length && isOl(lines[i])) {
        items.push(h('li', { key: items.length }, renderInlineMd(lines[i].replace(/^\s*\d+\.\s+/, ''))));
        i++;
      }
      blocks.push(h('ol', { key: key++, className: 'pg-md-list' }, items));
      continue;
    }
    // Paragraph
    const para = [];
    while (i < lines.length && lines[i].trim() && !lines[i].trim().startsWith('```') && !isHeadingLine(lines[i]) && !isUl(lines[i]) && !isOl(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    if (para.length) {
      blocks.push(h('p', { key: key++, className: 'pg-md-p' }, renderInlineMd(para.join(' '))));
    }
    if (i === startIdx) i++;
  }
  return blocks;
}

// Compact LCS line diff capped cleanly for browser responsiveness
function computeLineDiff(textA, textB, maxLines = 400) {
  const fullA = (textA || '').split(/\r?\n/);
  const fullB = (textB || '').split(/\r?\n/);
  const exactEqual = (textA || '') === (textB || '');
  const a = fullA.slice(0, maxLines);
  const b = fullB.slice(0, maxLines);
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const result = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: 'same', lineA: i + 1, lineB: j + 1, text: a[i] });
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'del', lineA: i + 1, lineB: null, text: a[i] });
      i++;
    } else {
      result.push({ type: 'add', lineA: null, lineB: j + 1, text: b[j] });
      j++;
    }
  }
  while (i < m) { result.push({ type: 'del', lineA: i + 1, lineB: null, text: a[i] }); i++; }
  while (j < n) { result.push({ type: 'add', lineA: null, lineB: j + 1, text: b[j] }); j++; }
  const truncated = fullA.length > maxLines || fullB.length > maxLines;
  return { rows: result, truncated, exactEqual };
}

// --- src/components/Primitives.js ---
// Shared accessible UI primitives for DSH Playground

let dialogCounter = 0;

function BoundedDialog({ open, onClose, title, subtitle, width = 560, children, footer }) {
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

function StatusPill({ status, phase, t }) {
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

function RunnerTag({ agent, model, t, compact = false }) {
  const label = compact ? (t(`${agent}Short`) || agent) : (t(agent) || agent);
  return h('span', { className: `pg-runner pg-runner-${agent}` },
    h(RunnerIcon, { agent, size: 13 }),
    h('span', { className: 'pg-runner-name' }, label),
    agent === 'dsh' && model && h('span', { className: 'pg-runner-model', title: model }, model),
  );
}

function RewardMeter({ reward, rule, status }) {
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

function CopyButton({ text, t, className = '' }) {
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

function SvgPreview({ text, label, t }) {
  const [failedText, setFailedText] = useState(null);
  if (text === failedText) return h('p', { className: 'pg-tone-error' }, t('svgError'));
  // Load untrusted artwork as an image, never as markup in the host document.
  return h('img', { className: 'pg-svg-preview', alt: label,
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text.toWellFormed())}`,
    onError: () => setFailedText(text),
  });
}

const CODE_CHUNK_SIZE = 1200;

function CodeViewer({ text, wrap = false, filter = '', follow = false, maxHeight = 460, emptyText = '', t }) {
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

function JsonPayload({ data, t }) {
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

// --- src/components/TasksView.js ---
// Datasets & Tasks workspace: task library rail, versioned spec, file explorer & immutable version editor

function TasksView({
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

// --- src/components/RunsView.js ---
// Experiments & Runs table + LangSmith-style Trace Waterfall & Inspector

function RunsView({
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

// --- src/components/CompareView.js ---
// LangSmith-style Experiment Comparison View: Task x Runner matrix + Side-by-side comparison + Line diff

function CompareView({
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

// --- src/components/RuntimeView.js ---
function useModelDirectory(isHost, selection) {
  const hostProvider = selection?.hostProvider || '';
  const [directory, setDirectory] = useState(null);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (!isHost) return;
    const abort = new AbortController();
    api({ action: 'models', hostProvider }, AbortSignal.any([abort.signal, AbortSignal.timeout(15000)]))
      .then(result => { if (!abort.signal.aborted) setDirectory({ ...result, hostProvider }); })
      .catch(() => {
        if (!abort.signal.aborted) setDirectory(old => ({ providers: old?.providers || [], hostProvider, models: [], error: true }));
      });
    return () => abort.abort();
  }, [isHost, hostProvider, refresh]);

  const providers = directory?.providers || [];
  const loading = directory?.hostProvider !== hostProvider;
  const models = loading ? [] : directory.models;
  const routeAvailable = providers.some(item => item.id === hostProvider);
  const modelAvailable = models.some(item => item.id === selection?.model);
  const retry = () => { setDirectory(null); setRefresh(n => n + 1); };
  return { directory, providers, models, routeAvailable, modelAvailable, loading, retry };
}

function HostModelFields({ settings, onChangeSettings, catalog, t }) {
  const hostProvider = settings?.hostProvider || '';
  const { directory, providers, routeAvailable, models, modelAvailable, loading, retry } = catalog;
  const options = items => items.map(({ id, name }) => h('option', { key: id, value: id }, name && name !== id ? `${name} (${id})` : id));

  return h(React.Fragment, null,
    h('div', { className: 'pg-field-grid-2' },
      h('label', { className: 'pg-field' },
        h('span', null, t('hostProvider')),
        h('select', {
          name: 'hostProvider', required: true, value: routeAvailable ? hostProvider : '',
          onChange: e => onChangeSettings({ ...settings, hostProvider: e.target.value, model: '' }),
        }, h('option', { value: '', disabled: true }, !directory ? t('catalogLoading')
          : hostProvider && !routeAvailable ? `${hostProvider} · ${t('unavailable')}` : t('chooseProvider')), options(providers)),
      ),
      h('label', { className: 'pg-field' },
        h('span', null, t('model')),
        h('select', {
          name: 'model', required: true, value: modelAvailable ? settings.model : '',
          disabled: !models.length, onChange: e => onChangeSettings({ ...settings, model: e.target.value }),
        }, h('option', { value: '', disabled: true }, loading ? t('catalogLoading')
          : settings.model && !modelAvailable ? `${settings.model} · ${t('unavailable')}` : t('chooseModel')), options(models)),
      ),
    ),
    !loading && (directory.error || !providers.length || (routeAvailable && !models.length)) && h('div', { role: 'alert', className: 'pg-banner pg-banner-warn' },
      h('span', null, t(directory.error ? 'catalogError' : !providers.length ? 'noProviders' : 'noModels')),
      h('button', { type: 'button', className: 'pg-btn pg-btn-secondary pg-btn-sm', onClick: retry }, t('retry')),
    ),
  );
}

// Runtime & Provider Configuration workspace

function RuntimeView({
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
  const isHost = provider === 'host';
  const checkedHost = deps?.dsh.provider === 'host';
  const catalog = useModelDirectory(isHost, settings);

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
                h('strong', null, t(checkedHost ? 'savedRoute' : 'credential')),
                h('span', { className: `pg-pill ${deps.credential ? 'pg-pill-success' : 'pg-pill-warn'}` },
                  h('span', { className: 'pg-dot', 'aria-hidden': true }),
                  t(deps.credential ? (checkedHost ? 'listed' : 'available') : 'unavailable'),
                ),
              ),
              h('p', { className: 'pg-muted pg-xs' }, deps.credentialError || t(deps.credential ? (checkedHost ? 'credentialNative' : 'credentialReady') : 'credentialMissing')),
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
            { value: 'host', label: t('hostRoute') },
            { value: 'deepseek-official', label: 'DeepSeek API' },
            { value: 'openai-compatible', label: 'OpenAI-compatible API' },
          ].map(opt => h('button', {
            key: opt.value,
            type: 'button',
            role: 'radio',
            'aria-checked': provider === opt.value,
            className: `pg-seg-btn ${provider === opt.value ? 'is-active' : ''}`,
            onClick: () => { if (provider !== opt.value) onChangeSettings({ ...settings, provider: opt.value, model: '' }); },
          }, opt.label)),
        ),

        isHost ? h(HostModelFields, { settings, onChangeSettings, catalog, t }) : h('label', { className: 'pg-field' },
          h('span', null, t('model')),
          h('input', {
            className: 'pg-mono',
            value: settings.model,
            onChange: (e) => onChangeSettings({ ...settings, model: e.target.value }),
            required: true,
          }),
        ),

        provider === 'openai-compatible' && h('div', { className: 'pg-field-grid-2' },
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
        ),
      ),

      h('fieldset', { className: 'pg-fieldset' },
        h('legend', null, t('guardrailSection')),
        h('div', { className: 'pg-runtime-limits' },
          (isHost || provider === 'openai-compatible') && h('label', { className: 'pg-field' },
            h('span', null, t('maxTokens')),
            h('input', {
              type: 'number',
              min: 256,
              required: true,
              value: settings.maxTokens ?? 8192,
              onChange: (e) => onChangeSettings({ ...settings, maxTokens: e.target.value }),
            }),
          ),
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
        !isHost && h('p', { className: 'pg-muted pg-xs' }, t('credentialHelp')),
        h('div', { className: 'pg-banner pg-banner-warn' },
          h(Icons.alert, { size: 15 }),
          h('span', null, t('budgetScope')),
        ),
      ),

      h('div', { className: 'pg-form-actions' },
        h('button', { type: 'submit', className: 'pg-btn pg-btn-primary', disabled: busy || (isHost && !catalog.modelAvailable) }, t('saveSettings')),
      ),
    ),
  );
}

// --- src/components/FingerprintView.js ---
function fpPercent(value) {
  if (!Number.isFinite(value)) return '—';
  if (value > 0 && value < 0.0001) return '<0.01%';
  if (value > 0.9999 && value < 1) return '>99.99%';
  return value.toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 2 });
}

function fpRecordLabel(entry) {
  return `${entry.hostProvider} / ${entry.model} · ${formatDateTime(entry.createdAt)}`;
}

function FingerprintSamples({ entry, t }) {
  const [samples, setSamples] = useState(null);
  const [error, setError] = useState(false);
  const load = async () => {
    setError(false);
    try { setSamples(await api({ action: 'fingerprintSamples', id: entry.id })); }
    catch { setError(true); }
  };
  return h('details', { className: 'pg-fp-samples', onToggle: e => { if (e.currentTarget.open && !samples) load(); } },
    h('summary', null, t('fpSamples')),
    error ? h('button', { className: 'pg-text-link', type: 'button', onClick: load }, t('retry'))
      : !samples ? t('loading') : samples.map((sample, i) => h('details', { key: i },
        h('summary', null, `${t('fpSampleLabel')} ${i + 1} · ${sample.count ?? '—'} / ${sample.expected}`,
          sample.outputTokens != null && ` · ${sample.outputTokens} tokens`,
          sample.accepted === false && ` · ${t('fpIgnored')}`),
        h('p', { dir: 'auto' }, sample.prompt),
        sample.numbers && h('p', { className: 'pg-mono' }, sample.numbers.join(', ')),
      )),
  );
}

function FingerprintResult({ entry, label, t }) {
  const [first] = entry.candidates;
  const reason = { partial: 'fpPartial', unscorable: 'fpUnscorable', not_model: 'fpNotModel' }[entry.decision];
  return h('section', { className: 'pg-fp-result' },
    h('h3', null, label && `${label} · `, fpRecordLabel(entry)),
    entry.error && h('p', { role: 'alert', className: 'pg-tone-error' }, t(entry.error)),
    !entry.error && entry.status !== 'finished' && h('p', null, t(entry.status)),
    reason && h('p', { className: 'pg-tone-warn' }, t(reason)),
    first && h(React.Fragment, null,
      h('div', { className: 'pg-fp-lead' },
        h('div', null, h('span', null, t('fpBest')), h('strong', null, first.model)),
        h('div', null, h('span', null, t('fpConfidence')), h('strong', null, first.probability == null ? t('fpNoConfidence') : fpPercent(first.probability))),
      ),
      h('p', null, entry.declaredRank ? `${t('fpRank')} ${entry.declaredRank} / ${entry.bankSize}` : t('fpAbsent'),
        ` · ${t('fpUsed')} ${entry.used} / 3`),
      h('ol', { className: 'pg-fp-ranking', 'aria-label': t('fpTop') },
        entry.candidates.map((candidate, index) => h('li', { key: candidate.model },
          h('span', { className: 'pg-muted' }, index + 1),
          h('span', { className: candidate.model === entry.model ? 'pg-tone-brand' : '' }, candidate.model),
          candidate.probability != null && h(React.Fragment, null,
            h('span', { className: 'pg-fp-bar', 'aria-hidden': true }, h('span', { style: { width: `${candidate.probability * 100}%` } })),
            h('span', null, fpPercent(candidate.probability)),
          ),
        )),
      ),
    ),
    h('div', { className: 'pg-fp-meta pg-muted' },
      entry.bankBuiltAt && h('span', { title: entry.bankBuiltAt }, `${t('fpBank')} · Dubias ${formatDateTime(entry.bankBuiltAt)}`),
      h('span', null, `${t('elapsed')} ${formatDurationMs(runElapsedMs(entry))}`),
    ),
    entry.samples.length > 0 && h(FingerprintSamples, { key: entry.id, entry, t }),
  );
}

function FingerprintView({ state, active, t, busy, working, request, applySnapshot, nowMs }) {
  const { settings, fingerprints } = state;
  const [choice, setChoice] = useState(() => active || (settings.provider === 'host' ? settings : { hostProvider: '', model: '' }));
  const catalog = useModelDirectory(true, choice);
  const [review, setReview] = useState(null);
  const [selected, setSelected] = useState(null);
  const [against, setAgainst] = useState(null);
  const [sameModel, setSameModel] = useState(false);
  const entry = fingerprints.find(item => item.id === selected) ?? fingerprints[0];
  const others = fingerprints.filter(item => item.id !== entry.id && item.candidates.length);
  const reference = others.find(item => item.id === against);
  const start = () => {
    setReview(null);
    request(async () => {
      const next = await api({ action: 'startFingerprint', hostProvider: choice.hostProvider, model: choice.model,
        expectedRevision: review.revision, budgetConfirmed: true, confirm: true });
      setSelected(null); setAgainst(null); applySnapshot(next);
    });
  };
  const stop = () => request(async () => applySnapshot(await api({ action: 'stopFingerprint', id: active.id })));

  return h('div', { className: 'pg-fingerprint' },
    h('h2', null, t('fingerprints')),
    h('p', null, t('fpIntro')),
    active ? h('div', { className: 'pg-fp-form', role: 'status' },
      h('div', null, h('strong', null, `${active.hostProvider} / ${active.model}`),
        h('p', null, active.status === 'starting' ? t('fpLoading') : `${t('fpReceived')} ${active.samples.filter(s => s.count != null).length} / 3`,
          ` · ${formatDurationMs(runElapsedMs(active, nowMs))}`)),
      h('button', { type: 'button', className: 'pg-btn pg-btn-danger', disabled: busy, onClick: stop }, h(Icons.stop, { size: 13 }), t('fpStop')),
    ) : h('form', { className: 'pg-fp-form', onSubmit: e => { e.preventDefault(); setReview(state); } },
      h(HostModelFields, { settings: choice, onChangeSettings: setChoice, catalog, t }),
      h('button', { type: 'submit', className: 'pg-btn pg-btn-primary', disabled: busy || working || !catalog.modelAvailable, title: working ? t('oneRun') : undefined },
        h(Icons.fingerprint, { size: 16 }), t('fpLaunch')),
    ),
    entry && !isActiveStatus(entry.status) && h(React.Fragment, null,
      entry.candidates.length > 0 && others.length > 0 && h('label', { className: 'pg-field pg-fp-compare' },
        h('span', null, t('fpAgainst')),
        h('select', { value: reference?.id ?? '', onChange: e => setAgainst(e.target.value) },
          h('option', { value: '' }, t('fpSingle')),
          others.map(row => h('option', { key: row.id, value: row.id }, fpRecordLabel(row))),
        ),
      ),
      h('div', { className: 'pg-fp-results' },
        h(FingerprintResult, { entry, label: reference && t('fpThis'), t }),
        reference && h(FingerprintResult, { entry: reference, label: t('fpReference'), t }),
      ),
      reference && reference.bankBuiltAt !== entry.bankBuiltAt && h('p', { className: 'pg-tone-warn' }, t('fpChangedBank')),
    ),
    (!entry || entry.candidates.length > 0) && h('p', { className: 'pg-muted' }, t('fpScope')),
    fingerprints.length > 0 && h('section', { className: 'pg-fp-history' },
      h('div', { className: 'pg-ex-line' }, h('h3', null, t('fpHistory')),
        fingerprints.length > 1 && h('label', { className: 'pg-check-inline' },
          h('input', { type: 'checkbox', checked: sameModel, onChange: e => setSameModel(e.target.checked) }), t('fpThisModel'))),
      fingerprints.filter(row => !sameModel || row.model === entry.model).map(row => h('button', {
        type: 'button', key: row.id, 'aria-pressed': entry.id === row.id,
        onClick: () => { setSelected(row.id); setAgainst(null); },
      },
        h('time', { dateTime: row.createdAt }, formatDateTime(row.createdAt)),
        h('span', null, `${row.hostProvider} / ${row.model}`),
        h('span', null, row.candidates[0]?.model ?? t(row.status === 'finished' ? 'fpNotRanked' : row.status)),
        h('span', null, fpPercent(row.candidates[0]?.probability)),
      )),
    ),
    review && h(BoundedDialog, {
      open: true, title: t('fpLaunch'), subtitle: `${choice.hostProvider} / ${choice.model}`, onClose: () => setReview(null),
      footer: h('div', { className: 'pg-btn-group' },
        h('button', { type: 'button', className: 'pg-btn pg-btn-secondary', onClick: () => setReview(null) }, t('cancelAction')),
        h('button', { type: 'button', className: 'pg-btn pg-btn-primary', disabled: busy || working || review.revision !== state.revision, onClick: start }, t('fpConfirm'))),
    },
      h('p', null, t('fpConsent')),
      h('strong', null, `${t('fpBudget')} $${review.settings.budget} · ${review.settings.timeout}s · ${review.settings.maxTokens} tokens/${t('requestUnit')}`),
      h('p', { className: 'pg-muted' }, t('budgetScope')),
      review.revision !== state.revision && h('p', { role: 'alert' }, t('reviewChanged')),
    ),
  );
}

// --- src/components/ExperimentsView.js ---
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
function experimentRows(experiment, runs) {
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

function pickSuite(items, versions, source) {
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

function ExperimentsView({ state, selection, onSelect, task, version, t, busy, working, request, applySnapshot, onInspect, onCompare }) {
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

// --- src/components/Modals.js ---
// Bounded accessible dialogs for launching trials and importing Harbor tasks

function RunLauncherDialog({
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

function ImportTaskDialog({ open, busy, dialogError, t, onClose, onImport }) {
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

function RegradeDialog({ state, source, busy, t, error, onClose, onSubmit }) {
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

// --- src/client.js ---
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

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: ID }, Page));
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: ID, order: 12, label: () => t('shortTitle') }, BrandIcon));
        ctx.effect(() => () => {
          if (ctx.layout.panelInfo.getSnapshot().activePanelId === ID) ctx.layout.selectPanel(null);
        });
      },
    };
  },
});
