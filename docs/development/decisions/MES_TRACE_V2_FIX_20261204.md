# FLOW-01 成品追溯兼容修复执行锁

用户本轮明确要求“修复问题，继续做业务和功能页面的审查，发现问题就修复”。归属既有 REV-20261203-G5-FLOW，单次有界修复，不开启下一 MES 任务。

实施窗口：2026-12-04 09:09–09:39（北京时间），30分钟；首次实现后自动修复上限20，重复根因立即停止。此前导航脚本工具修正2及停止事实、UI累计8、R10累计2全部保留，本轮不运行旧导航/取消/焦点脚本。窗口按首个执行读门禁09:09:45向前取整，修正原预填09:13时间，不增加预算。

## 依据与复用

实读 AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md、PRODUCT_FINISHED_CONTRACT.md 方案B、Global UI V2、Page Template V2 的 T4 段、mes-ui-ux-audit、ui-ux-pro-max 与 cuawright-mes。方案B明确 MainBatch 为成品主体、独立成品库存流水，旧物料批关系保留。TraceService 已返回 MAIN_BATCH→RELEASE_DECISION 和 FINISHED_INVENTORY_LEDGER→MAIN_BATCH，现有前端未消费。分类和跳转修复，无新增业务契约或页面重设计，无需新原型。

沿用 TraceView 的 T4、六环节、查询字段、图和居中详情弹窗；标题、布局、控件宽度及按钮顺序保持批准页面。复用现有 /qa/batches/:id/review、/finished/inventory/:id 路由，分别受 qa:batch-review、wms:inventory:view 控制。后端 /trace 返回的类型和边是唯一事实来源；不从数字相同或节点显示名称猜关系。

## 写入白名单

- frontend/mes-web/src/views/production/tracePresentation.ts：新旧成品主体关系解析、中文库存类型、受权限控制的来源路由。
- frontend/mes-web/src/views/production/TraceView.vue：复用同一关系解析进行环节分组。
- frontend/mes-web/src/views/production/tracePresentation.test.ts：仅追加用例，原断言原样保留。
- 本执行锁、对应修复报告、MES_TASKS.md、Planning追加记录及 private-data-audit/trace-v2-fix-20261204/ 证据。

不修改后端、权限码、路由定义、数据库、迁移、签名或旧报告。发现其他页面问题仅登记到原任务。7条工艺缺名继续待确认。

## 验证与数据

每次命令前重新完整读 MES_TEST_DATA_RULES.md 和 MES_DEV_RULES §9/9A并记SHA、时间、范围。单元用例仅技术图结构（实体类型、技术ID、关系码），没有业务名称/编号/数量/结果/签名载荷，验证V1/V2/来料/权限/缺关系/同ID不同类型。不写库、不需清理。现有两个用例与关系文案断言保持。

真实5173/8080桌面1440/1280，仅对已知构造来源DEV批655的追溯投影作只读诊断；不证明真实生产/检验/放行，不调用任何业务写接口、不生成业务编号。CUAWright会话显式关闭业务写入。不能以该历史数据或HTTP200作全业务验收。新正常写入流程仍受R10来源及V078准入阻断。

证据矩阵：追溯默认、完整图、QA来源弹窗、库存来源弹窗及来源路由，两桌面尺寸；权限正反例单元覆盖，真实受限角色、键盘完整返回、错误恢复和完整九维/WCAG缺项标NOT RUN。SELF-REVIEW，完整G5未齐不得READY。

## 09:13 同页来源分类补充

用户“发现问题就修复”的范围内，继续核查发现 SAMPLE/RESULT_REVISION 两种共享类型被静态放进成品环节；接口明确返回 SAMPLING_DETAIL→SAMPLE（712→1419/1420）、TEST_EXECUTION→RESULT_REVISION（702→816），属于来料链。沿用同一 traceSubjectStage，按这些实际边归回“来料与供应商”，成品来源和旧断言保持。只扩展本批同页分类修复与追加测试，不改布局/来源API/业务状态，文件白名单和09:39截止不变。本批应用整改计1轮（原QA/库存定向验证已通过后发现的另一分类缺陷），浏览器工具修正1：数字3过滤命中过多节点，库存节点未进入首18条；改按库存类型过滤，原失败保留。
