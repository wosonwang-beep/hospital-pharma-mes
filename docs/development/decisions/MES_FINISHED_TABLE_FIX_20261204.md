# FLOW-02 / FLOW-04 成品明细桌面可读性执行锁

授权：用户2026-12-04要求继续业务/功能页面审查测试，发现问题即修复，数据必须有意义。本批归属现有G5-FLOW/R11，处理同一FinishedDetailView的报告表与取样记录表；不启动下一MES任务。

时间：14:33–15:03北京时间，30分钟。原UI8、R10=2、FLOW-01应用1、历次导航/工具停止与累计保留。本批首次实现后修正计数从本批事实追加，最多20，重复根因停止；旧停止导航和快速Tab/焦点脚本不重跑。

依据：实读AGENTS、MES_DEV_RULES全文、MES_TASKS、PROJECT_BASELINE、方案B PRODUCT_FINISHED_CONTRACT、Global UI V2表格条款、T3模板、mes-ui-ux-audit/ui-ux-pro-max/cuawright-mes。FLOW-02/04见MES_BUSINESS_FLOW_REVIEW_20261204。沿既有T3明细布局，修复已存在字段被遮挡/缺单位；无新字段、业务规则、页面重设计或新原型。

复用：TableOverflowHint现有ResizeObserver/键盘焦点能力；增加可选提示文字以免把报告判定误称操作列，默认原文不变。报告保持检验项目/标准要求/实际结果/单位/判定顺序；为既有列设宽并固定右侧单位/判定，允许长结果换行。取样保持编号/样品/位置/数量/时间/操作顺序；数量用同页businessQty+ReadReference(unitId)，操作固定右侧。不修改数值、单位换算或结论。权限仍用现有auth.can。

写白名单：FinishedDetailView.vue；components/TableOverflowHint.vue及其test.ts（原断言保留）；本锁、报告、MES_TASKS、Planning和private-data-audit/finished-table-fix-20261204证据。禁止迁移、数据库业务写入、后端/路由/权限/状态/签名、其它页面改造。7条工艺缺名继续待确认。

数据准入：每次测试命令实读完整MES_TEST_DATA_RULES及§9/9A并记时间/SHA。技术组件用例仅DOM几何，无业务载荷；不以无意义业务值测试。真实页面仅只读诊断现有产品2/批655→请验108→取样107/样品1640→报告98的关联与展示，来源已记录为历史构造DEV链，明确不能认定真实质量/签名。取样100毫升由既有字段核对，不凭空补业务量。读取当前响应核查具体单位和关联后才作展示比较；不生成编号、不写结果/签名、不清理记录。V078/完整写入闭环仍不在准入范围。

覆盖：1440/1280报告与请验默认、横滚/键盘、来源查看及刷新；真实接口保留原响应，修改前后截图。空态、服务异常、真实受限角色、签名/写入和完整G5缺口如未执行必须NOT RUN；SELF-REVIEW，不把局部验证写为整体验收。
# 2026-12-04 本批用户纠正与收尾补充

用户指出原料/成品请验「详情页」布局内容不符，要求代理自主审查；提供喉咽茶检验记录Word作为报告格式依据，并要求简单、去掉审计功能。转向记录见MES_INSPECTION_SIMPLIFICATION_20261204.md；不将原表格修补当作详情页整体整改完成。本锁历史范围/预算及既有证据保留，仍14:33–15:03，不重置计数。结果见../../review/MES_INSPECTION_SIMPLIFICATION_RESULT_20261204.md。

