# 生产指令审查问题修复执行锁

用户2026-12-05明确要求“处理发现的问题”，承接PI-01–14报告，授权按现有合同修复实现缺陷；此前仅只读限制对本次源码修复解除，不扩大至历史业务写入、签署、放行、清理或R10夹具。本批普通UI实施预算12:56–13:26，最多20次失败后修复；继承此前所有计数，本批首次实现单列，禁止通过分批重置。

已实读AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md相关入口、PROJECT_BASELINE.md、BASIC_CURRENT_DEFINITION_CONTRACT、两份生产审查报告、UI V2/T1–T6相关规则、全局普通T2交互及mes-ui-ux-audit/ui-ux-pro-max。权威v1.0.23及有界补充不变。实际ProductionService冻结prescription；MaterialRequestService按prescription存在优先且沿用formulaItemId别名，修复消费者不改实体或API。

复用：现有冻结snapshot、IncomingFormFields上下文、ControlledRequest、路由守卫/确认、ReadReference、IncomingFacts、已有日期显示和当前权限。生产列表T1、普通编辑T2、批概览T4、执行T5保留；不改区域顺序、视觉token、字段/业务状态/接口。PI-06/07及PI-09的子表整页交互重做需准确原型版本，不以本通用修复指令代替具体设计批准；先形成差异处理方案。标题等已明确的简单偏差可恢复合同。

写白名单：frontend/mes-web/src/views/production/{ProductionListView,ProductionDetailView,BatchOverview,ExecutionWorkbench,ExecutionOverview}.vue及相关新共享冻结读取/显示函数、定向测试；views/wms/{MaterialRequestDetailView,IssueDetailView}.vue；views/quality/{FunctionalQualityActions,QualityCommandForm,MaterialBalanceView,IncomingFacts}.vue中与上述问题直接关联的读取/保护/显示；可选生产专用Facts组件；views/ebr/RuntimeFormView.vue既有值的显示；本执行锁、审查报告、MES_TASKS及private-data-audit/production-audit-fix-20261205。新增应用文件只限复用提取，先做影响分析。禁止后端/迁移/原断言/配置/凭据/签名历史/全局UI改造。

定向单元场景使用既有批582喉咽茶合剂冻结数据的最小内存投影：400000mL基准、威灵仙96kg，当前处方行1与历史工艺行204不同；无实验读数、资格或签名。错误/草稿场景只验证客户端内存，不能算真实业务提交。每次测试实读数据规范与§9/9A，记录来源、无持久写、准确场景和清理。真实5173→8086仅只读核查；不使用655既有签名证明现实质量。业务写入闭环、受限角色及完整G5未执行时保持NOT RUN。

PI-08直接依赖补充：ProductionQualityDetail.vue加入白名单，仅向现有QualityCommandForm提供已有GET重载回调、当前动作可用性。保留草稿，显式核对最新版本后才允许再次签名，不缓存或自动重用签名。WMS重载及IPC重载同样保留输入并要求核对确认；恢复失败维持冲突禁止提交。无新API/权限/状态。
