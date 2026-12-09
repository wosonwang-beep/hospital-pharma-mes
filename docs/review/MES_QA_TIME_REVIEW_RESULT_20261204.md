# QA时间显示审查与修复结果

## 基线依据

任务G5-FLOW/FLOW-03；用户要求继续审查、测试、修复。实读AGENTS、MES_DEV_RULES全文件、MES_TEST_DATA_RULES、MES_TASKS当前索引、PROJECT_BASELINE和业务流程执行锁；具体边界见MES_QA_TIME_REVIEW_20261204。v1.0.23、UI V2/T6保持。依据实际FinishedDecisionQuery→IncomingStore.view及EbrArchiveService.bean，两个接口的LocalDateTime都以UTC Instant输出。Codex SELF-REVIEW；不是独立验收。

## 设计差异与根因

FLOW-03：批次摘要调用businessTime按Asia/Shanghai显示，而QA关联决定及PDF生成时间使用replace/slice直接截UTC文本。北京时间午夜后，后两项仍显示前一日。现复用原组件businessTime；原始title及数据不变，无历史时间回写。异常null归档时间原会在replace处抛错，现复用既有缺失值提示。

仅两处时间表达式改变，不修改布局、字段、DTO、API、权限、状态、签名、归档摘要或有效决定判断。保持已有所有未提交改动。

## 修改范围与数据

- frontend/mes-web/src/views/quality/FinishedReleaseView.vue：两处显示调用。
- 相邻新增FinishedReleaseView.time.test.ts：7个时间投影用例。
- 执行锁、本报告、MES_TASKS及private-data-audit/qa-time-review-20261204证据。

数据为明确的技术边界片段：UTC跨日/跨年/闰日、已有+08:00、-05:00、毫秒边界和缺失。按UTC+8独立人工核算预期。655/88/89仅内存技术路由/关联，不读取对应业务记录；REJECTED仅枚举展示分支，不构造实际质量决定、签名或合格事实。无业务载荷、名称、编号、单位或数量，无HTTP/DB写入；卸载容器即清理。每命令前重新全文读取数据规范和§9/9A，SHA/时间/场景/命令见各gate.json。无新增或执行迁移；V078和旧R10停测保持；8086/5173未启动。

## 验证证据

证据目录private-data-audit/qa-time-review-20261204，完整命令/退出码/失败日志均保留。

| 门禁 | 实际结果 |
|---|---|
| 修复前组件复现 | 7失败：6个时间文本不一致、null导致replace异常；继发卸载错误也保留 |
| 首次修复后 | 日期/缺失断言通过；6个后续title断言因测试错误定位td而失败，实际title在子span |
| 定位纠正 | 仅定位到既有span，预期值和业务断言不改；补齐Ant组件桩，未改产品迎合测试 |
| 本机组件测试 | 1文件7/7，3.22秒，exit0 |
| TZ=America/Los_Angeles | 同7例7/7，3.83秒，exit0；并非14个不同用例 |
| vue-tsc和Vite build | exit0，Vite18.36秒；已有大chunk警告保留 |
| 源码复查 | review-integrity.json确认相对本轮备份仅两处时间表达式；源码SHA及task-only.diff已保存 |
| 真实页面/UI/G5 | NOT RUN；没有运行服务或新截图，九维/八组查询/锚点/完整恢复/对抗评审和manifest均未形成新的通过证据 |

本轮不运行全套回归。既有finishedReleaseModel.test.ts包含MB-41等待语义准入样本且此次没有修改决定模型，不擅自更改其数据/断言或启动未审准场景；本次结果仅覆盖真实Vue渲染槽中的时间显示。用户时间函数使用不同来源语义，未复用/修改，也未无端重跑其套件。

## 结论与剩余项

FLOW-03时间逻辑定向验证通过，页面集成仍IN PROGRESS / NOT READY。首次应用实现后额外应用修复0；测试工具定位修正1，旧UI8/R10=2及历史失败不重置。真实5173/8086页面和完整G5仍依赖此前明确暂停的V078验证/迁移/启动步骤恢复；不绕过迁移启动，不生成新质量链或重跑655签名。未提交/推送Git，未改业务数据。时间缺陷不等于整个QA页面完成审查或验收。
