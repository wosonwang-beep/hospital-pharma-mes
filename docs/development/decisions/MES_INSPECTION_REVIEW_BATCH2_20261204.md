# 请验与报告第二批：先审查后修复

用户在上一批收尾后明确继续，要求代理「先审查，发现问题，再修改」。本批承接R11/G5-FLOW，不另开MES业务任务，不重置历史失败和轮数。实施预算2026-12-04 15:04–15:34，北京时间；首次实施，失败后修复从既有累计继续登记。旧弹窗、V078/生成器停止与7工艺缺名待确认不变。

## 已读与设计依据

本轮实读AGENTS.md、MES_DEV_RULES.md全文、MES_TASKS.md当前索引、PROJECT_BASELINE.md相关路由、UI V2/T3、MES_INSPECTION_SIMPLIFICATION_20261204.md及上一批结果。使用mes-ui-ux-audit、ui-ux-pro-max、cuawright-mes；SELF-REVIEW。附件Word版本与明确简化要求沿上一批记录。正式页只修确定的显示/恢复错误；完整三列排版先在mes-demo制作原型，未取得该版本确认前不集成。

## 修改前源码审查

| ID | 严重度 | 问题与直接证据 | 处理 |
|---|---|---|---|
| IR2-01 | HIGH | InspectionReportOverview.name关联缺失时返回String(id)，物料批号还直接回退materialLotId；权限不足/加载失败可把内部ID冒充名称或批号 | 缺来源明确显示未读取，禁止伪造业务号；保留真实来源和路由 |
| IR2-02 | HIGH | FinishedDetailView标准要求用lower/upper拼接，单边标准出现“— ～ 上限”且零值/空文本边界未明确 | 复用现有inspectionSummaryRows范围语义：≥、≤、区间、文本 |
| IR2-03 | HIGH | 两类详情load未清除上页记录、无请求先后保护；切换ID后读取失败/旧响应晚回可能出现错误单据与操作入口 | 同一资源独立读取序列；切换前清除已加载数据与动作；只应用最新响应，旧失败不覆盖新页 |
| IR2-04 | MEDIUM | 附件三列报告与当前五/六列表格不同，基本信息缺少已核实的来源投影 | 原型及字段映射；不硬编码样张医院、车间、包装到正式记录 |
| IR2-05 | MEDIUM | 两类报告时间格式不同，成品以浏览器默认解析UTC LocalDateTime；原料显式标UTC | 来源核对后另行有界处理，不混淆createdAt数据库时间与事件UTC |

## 复用与范围

复用incomingDetailModel.inspectionSummaryRows、现有业务数量格式工具、原api和controlledRequest、Vue watch；不增加API/数据库/状态/权限。保持关联数据读取失败反馈、原数字业务号和原断言。上述修改不属于整页重设计。

正式文件白名单：FinishedDetailView.vue、IncomingDetailView.vue、InspectionReportOverview.vue；如需共用纯技术读取顺序工具，其限定于`frontend/mes-web/src/api/latestRead.ts`及新测试；新的报告展示组件测试。文档/证据/台账/Planning同步。原型白名单：mes-demo/src/features/quality/InspectionReportPrototype.vue、其局部样张JSON、PrototypeRoot.vue新增原型入口；必须先读mes-demo/AGENTS，禁止修改已批准原型实现。无后台、迁移、环境配置或断言变更。

## 数据与验证边界

8080/5173/5174当前均无监听。正式真实页面验证暂缺环境，不能以组件mock代替G5。纯技术读取顺序测试不含业务记录；报告组件测试优先使用用户附件的真实历史样张/明确空态，无数据库写，原件不改，禁止将其作为当前批次质量结果。每次调用测试/构建/验证器前重新实读测试规则并保存独立准入记录。

原型只读重现用户2024样张，不创建DEV业务号，不调用8080，不构造签名和新增检验结论。新自动业务编号仍按YYYYMMDD四位每日流水，历史样张业务号不重写。最终只报告完成的验证，不写完整UI PASS。


## 本批停止与交接（15:26收尾）

三项正式修复9/9及build通过。原型8图已逐图审查；键盘首轮Tab未到按钮，补统一radio name后首次Tab仍停BODY，归并同类失败。按§6A停止再修补/重测，应用修复1、工具修正2；旧累计不重置。完整原型尚不具备集成确认条件，不请求用户逐页修改。结果及下一段最小范围见MES_INSPECTION_REVIEW_BATCH2_RESULT_20261204.md；后续需明确授权定位初始焦点/观察时序，并保持原断言。
