# 逐模块、菜单、页面审查：生产管理 / 生产处方

用户2026-12-06明确按模块→菜单→页面逐项审查、测试、修复，数据须有意义且真实可靠。本轮仅菜单“生产处方”，不是再跳组件或其他菜单。页面清单：T1列表（查询/重置/分页/查看/编辑入口），T2新增、T2草稿编辑（含物料行/取消），T3查看（含在用/停用入口）；生产订单等菜单本轮不开始。当前状态唯一入口MES_TASKS，报告仅本轮证据快照，不把过去功能ACCEPTED当本轮验收通过。

已实读AGENTS、MES_DEV_RULES、MES_TASKS、docs/PROJECT_BASELINE、UI V2/T1–T3、20261013处方查找控件宽度记录与全局T1/T2批准、PrescriptionController/Service、prescriptionModel及两页源码/ProcessLookup。v1.0.23及有界补充保持；处方code人工输入、DRAFT→ACTIVE→INACTIVE、单产品在用唯一、原因/版本/审计、当前工艺适用性及处方冻结均不变。记录型新增/修改/在用/停用不得拿既有用户记录作为可变夹具。

复用现有GET/权限、实体查询、businessQuantity/ReadReference、已有确认/读取归属模式。白名单：PrescriptionListView.vue、PrescriptionDetailView.vue及必要局部helper、本轮独立测试/报告/数据准入/private-data-audit/prescription-menu-20261206/MES_TASKS。保存修改前工作树，保留全部旧整改及其他未提交代码。不改API/后端/迁移/字段/状态/签名/审计；不改共享ProcessLookup旧冻结版本。页头仅标题可恢复已批准普通T2规范；内联物料编辑→居中弹窗是现行交互差异，未经具体原型确认不得直接重做。

先现场发现并核实当前系统已有处方→产品/工艺/物料/单位关系，记录精确ID和来源。只有核查通过的原记录投影进入后续用例；不编造处方名/编码/用量/状态、不生成随机号，不把HTTP200、DEV现存行或组件回放当现实生产事实。错误/乱序为技术故障注入，业务响应仍取实读原记录。实际页面仅读取或未提交编辑/取消，不保存/启停既有处方；写入/角色/完整布局等缺口保留，不能假称已验收。

普通UI首次实施预算21:08–21:38，最多20轮、同失败针对修复后复发即停；旧数量5轮/BAL5轮、PI/R10/质量/原型/WMS等全部累计保持。R10、655、WMS定位和待确认原型的停止不解除。每次测试/脚本/浏览器用例前实读完整数据规则及§9/9A，记录命令/来源/归属/单位数量/编号/清理，数据不足不编样本。

覆盖冻结：列表default/filtered/empty/loading/error/pagination/return/restricted-role/keyboard；新增default/filled/validation-error/save-error/dirty-cancel/busy；编辑loaded/dirty/cancel-rejected/conflict/save-error/non-draft/busy；查看default/long-content/active/inactive/state-action/restricted-role。1440/1280；未执行NOT RUN。按mes-ui-ux-audit与ui-ux-pro-max完整审查，Codex SELF-REVIEW，不独立评审。模块其他菜单保持未开始；当前菜单未闭环不跳下一项。

21:20真实1280截图补充发现现有配料表980px最小宽度下操作列裁切。仅为既有操作列增加右侧固定定位，保留列顺序/宽度/编辑交互/所有字段与业务控制；复用V2表格固定操作列，不构成子表编辑模式重做。新增页面/修改表单结构仍不在白名单。原覆盖只增不减：所有页面额外登记focus/keyboard/restricted-role/success/server-error等适用缺口，未执行保留NOT RUN。
