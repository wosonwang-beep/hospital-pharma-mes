# FLOW-06 流程中文状态定向修复执行锁

用户2026-12-05继续审查、测试和修复；归属现有G5-FLOW/FLOW-06，不新启MES功能。阶段2026-12-05T00:08:54.526242+08:00至2026-12-05T00:38:54.526242+08:00，首次实施后最多20轮、重复根因提前停止；旧UI8/R10=2、QA时间工具修正1及全部历史计数/停止保持。

依据：已实读AGENTS.md、MES_DEV_RULES.md、MES_TEST_DATA_RULES.md（每次测试另读）、MES_TASKS当前入口、PROJECT_BASELINE、MES_BUSINESS_FLOW_REVIEW_20261204、MES_TRACE_V2_FIX_20261204与DCP-PRODUCTION-FINISHED-ENTRY-001-APPROVED。业务v1.0.23、UI V2以及现有入口T1/成品T3/追溯T4不变，无重设计或新原型。复用incomingModel.display、productionModel既有翻译；production-contract ExecutionUnit定义DIRECT/SUB_BATCH及六个状态，ProductionService.newExecution确认无子批DIRECT、有子批SUB_BATCH，分别展示直接执行/子批执行。PENDING为待开始，READY沿用就绪；TEST_COMPLETED为检验完成，绝非检验合格或QA放行。CONFIRMED沿用已确认。

根因：productionModel通过副作用向共享enumLabels注入READY/CONFIRMED等，仅访问对应模块后生效。NavigationEntryList/TraceView直接读取共享display，没有此依赖；入口unitType列又未调用display。成品样品有独立三态映射，缺检验完成。需要把已有生产枚举映射移至共享初始化，补既有执行类型与PENDING；入口unitType调用display；样品保留COLLECTED的已取样显示，其余复用display。移除生产侧重复注入，防止同一状态出现第二来源。

写入白名单：incomingModel.ts、productionModel.ts、NavigationEntryList.vue、FinishedDetailView.vue；新增状态显示定向测试、本锁/结果/MES_TASKS、private-data-audit/flow-status-review-20261205。现有断言/数据/合同/路由/权限/签名/DB/迁移/旧报告不改。无需新业务实体或服务，不运行旧停止焦点/R10夹具，不执行V078或启动后台。

数据为API契约中既有枚举和只含枚举的内存投影片段，不是有效业务记录或实际质量事实。无名字/编号/批号/单位数量/资质/实验读数/签名，不调用后端生成路径。接口以本地替身返回片段，用来验证真实Vue模板显示与保留状态码；不是运行页面验收。读规范、时间/哈希及清理记录每命令独立保存；组件卸载，无数据库清理。旧incomingModel测试含未审准读数/泛化原因，不执行或重写这些用例。直接回归限已审准的技术图投影/枚举消费。

审查为Codex SELF-REVIEW。真实5173/8086、1440/1280截图和完整UI九维/锚点/角色/恢复/对抗审查/manifest仍待依赖恢复；组件通过不能宣称G5或整体READY。本轮只闭合上述显示缺陷的代码验证。
