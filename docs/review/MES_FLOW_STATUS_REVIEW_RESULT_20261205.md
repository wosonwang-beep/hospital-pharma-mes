# FLOW-06 中文状态定向审查与修复

## 基线依据

用户继续任务；归属现有G5-FLOW/FLOW-06。实读AGENTS、MES_DEV_RULES、MES_TASKS当前入口、PROJECT_BASELINE、业务流程审查锁、追溯修复锁及DCP-PRODUCTION-FINISHED-ENTRY-001-APPROVED；每次执行另完整实读MES_TEST_DATA_RULES和§9/9A。沿用v1.0.23、UI V2及现有T1/T3/T4。具体白名单/30分钟窗口见MES_FLOW_STATUS_REVIEW_20261205。Codex SELF-REVIEW；不是独立QA或整页验收。

## 差异、根因与修复

1. READY/CONFIRMED等已有中文翻译由productionModel副作用注册。入口和追溯只依赖incomingModel，首次直达时不加载该模块，显示结果受访问顺序影响。将既有生产枚举初始化移至共享模块，移除生产侧重复注册；补入固定合同PENDING、DIRECT和SUB_BATCH。原状态码与翻译含义保持。
2. NavigationEntryList执行类型列未使用display，默认直出代码。补调用已有display，DIRECT显示直接执行，SUB_BATCH显示子批执行。
3. FinishedDetailView样品只有三个本地状态翻译，虽共享映射已有TEST_COMPLETED，该页没有使用。保留COLLECTED的已取样用词，其他状态复用display；检验完成不等于检验合格或QA放行。

未修改查询值、API、操作资格、权限码、状态机、业务数据或布局。未知状态仍保留原文，不假装已完成。

## 修改范围与数据

四个应用文件：quality/incomingModel.ts、production/productionModel.ts、navigation/NavigationEntryList.vue、finished/FinishedDetailView.vue。新增quality/incomingStatusDisplay.test.ts、navigation/FlowStatusRendering.test.ts；另本锁/报告、MES_TASKS与私有证据。既有未提交改动和旧断言保留；相对本轮备份的独立diff、源码SHA已保存。

测试仅固定API枚举、只含状态字段的内存投影和既有技术图关系，不构造完整业务记录、业务号、数量单位、实验读数、签名、合格或放行事实。技术路由/外键不读取相应DEV记录。无正常HTTP、DB读写、种子、生成器、持久清理或新编号；卸载组件后结束。每命令gate.json记录规范SHA、时间、场景、来源、所有权和清理方式。旧incomingModel.test.ts有未审准业务载荷，未运行或改写。没有新增或执行迁移，V078及原R10停止保持，没有启动服务/Git提交推送。

## 验证证据

证据目录private-data-audit/flow-status-review-20261205。

| 门禁 | 实际结果 |
|---|---|
| 修复前11项 | 6失败/5通过，3.58秒；覆盖未加载生产模块、模块后加载改变显示、执行类型单元格缺中文、样品完成英文、入库确认英文 |
| 修复后直接测试和回归 | 3文件20/20，3.31秒，exit0；新增11项加原追溯9项，原断言未改 |
| vue-tsc及Vite build | exit0，Vite17.25秒；已有大chunk警告保持 |
| 静态SELF-REVIEW | 四文件有界显示修复，状态码/权限/路由/后端/质量事实不变；根因及源码差异记录可查 |
| 实际5173/8086与完整G5 | NOT RUN；截图/完整知识查询/九维/几何/角色/恢复/对抗复查/manifest未形成新通过证据 |

入口表格测试桩仅执行真实Vue单元格槽，修复前该槽为空；此前真实页面英文来源由旧截图及默认表格回退记录证明。没有把桩的空白当作真实页面新空白缺陷。组件测试不能替代实际Ant布局或接口联验。

## 结论和剩余项

本次显示根因已修复并通过定向验证；FLOW-06仍IN PROGRESS，真实页面/整体G5 NOT READY。首次应用实现即通过，额外应用/工具修复0；旧UI8、R10=2与QA时间工具修正1等全部保留。剩余真实页面验证受后台启动前V078旧停止约束，按已有具体恢复方案处理，不借本次继续任务绕过。未自动开启下一MES任务。
