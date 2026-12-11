# DCP-EBR-SUBBATCH-USABILITY-20261211：电子批记录业务体验修复与工序级亚批（分锅/分柜）设计确认记录

- **状态**：`APPROVED / FROZEN`
- **批准时间**：2026-12-11（用户明确回复「按照上面审查的结果，确认和批准修改，修复审查的问题」）
- **基线依据**：`FINAL BASELINE v1.0.23`、`AGENTS.md`、`docs/development/MES_DEV_RULES.md`、`docs/development/decisions/MES_GLOBAL_UX_INTERACTION_20261102_APPROVED.md`、`docs/development/decisions/MES_NO_DRAWER_INTERACTION_20261115_APPROVED.md`

## 1. 批准的变更边界

### A. 工序级亚批（分锅 / 分柜 / 分批）
1. **数据库增量迁移**：新增 [V081__ebr_operation_sub_batch.sql](../../../backend/mes-boot/src/main/resources/db/migration/V081__ebr_operation_sub_batch.sql)，在 `ebr_form_instance` 上增量追加可空字段：
   - `sub_batch_label VARCHAR(100) NULL`（亚批显示标识，如 `第 1 锅（批号-01）`、`第 2 锅`）
   - `sub_batch_qty DECIMAL(18,6) NULL`（本亚批投入/装载数量）
   - `equipment_id BIGINT NULL`（本亚批使用设备 ID）
   - `voided_at DATETIME(3) NULL`、`voided_by BIGINT NULL`、`void_reason VARCHAR(500) NULL`（仅允许对**未保存任何字段值且无复核/签名的空草稿额外亚批（`occurrence_no > 1`）**执行软作废，绝不物理删除）
2. **模板表单定义扩展（向后兼容）**：
   - `EbrCommands.Form` 增量追加 `@JsonInclude(NON_NULL)` 可选字段 `allowSubBatch`（Boolean）与 `subBatchUnit`（String，如 `锅`/`柜`/`批`/`罐`），持久化在既有 `ebr_form_def.schema_json` 中；历史模板为 `null` 时序列化省略，**不改变任何历史模板 `contentHash` / `definitionHash`**。
3. **运行时 API 与规则**：
   - 新增 `POST /api/v1/execution-units/{executionId}/operations/{operationId}/forms/{formCode}/sub-batches`（权限 `ebr:form:edit`，`Idempotency-Key`）：工序处于 `IN_PROGRESS` 且表单已开启 `allowSubBatch`（或显式多锅配置）时，按冻结快照动态新增 `occurrence_no = max + 1` 的亚批表单实例。
   - 新增 `POST /api/v1/forms/{id}/void-empty`（权限 `ebr:form:edit`，`If-Match` + `Idempotency-Key`）：仅允许作废 `occurrence_no > 1`、状态 `DRAFT`、且 0 字段修订、0 复核、0 签名的空草稿亚批；写审计快照，保留记录。
   - `EbrRuntimeService.requireInitialized` / `evaluateOperation` / `requireOperationComplete`：忽略 `voidedAt != null` 的已作废空亚批；所有有效亚批表单均须提交并满足复核与签名要求，工序才允许完工。
   - `EbrRuntimeTransactions`：支持首次草稿保存与提交时提供默认业务原因（当未手填时后端可接收显式原因，前端对首次保存/提交提供清晰默认原因或一键“保存并提交”，**受控更正与复核驳回/通过仍强制填写原因**）。

### B. eBR 目录模板、表单设计器、整册批记录与现场体验修复
1. **批记录目录模板（`BookTemplateListView.vue` / `BookTemplateEditorView.vue` / `BookDefinition.java` / `BookSourceAdapter.java`）**：
   - 补齐已发布模板的「停用」按钮（复用后端既有 `POST /ebr/book-templates/{id}/deactivate`），解除升级目录模板时的 `BOOK_MAPPING_CONFLICT` 死锁；
   - 新增 `MATERIAL_RETURNS`（WMS 退料单）与 `BATCH_BASIC`（批次基本信息汇总）支持，并在前端 `businessOptions` 中暴露已实现的 `PROCESS_INSTRUCTIONS`（工艺规程）和 `CLEARANCE`（清场记录），同时对已添加的业务单据去重防误重复勾选；
   - 修复 `moveEntry` 跨章节串位 Bug（改为仅在当前章节内上下移动并重新归一化 `order`）；
   - 修正按钮顺序（重要在左：`发布 / 保存 → 预览 → 关闭`，弹窗显式 `确定 → 取消`）；
   - 列表页「创建人」优先展示姓名（后端补充 `createdByName`，兼容既有 `createdBy`）。
2. **工序表单模板与设计器（`TemplateListView.vue` / `TemplateDetailView.vue` / `DefinitionDesigner.vue` / `CppRuleDesigner.vue`）**：
   - 修复详情页 `DefinitionDesigner` 重复渲染缺陷；
   - 设计器顶部补齐「模板名称」编辑、「发布模板」与「查看详情」入口，修正返回按钮文案；
   - 表单属性增加「允许工序内分亚批（多锅/多柜）」开关与「亚批单位（锅/柜/批/罐）」配置；
   - 规则与签名面板补齐 `VERIFY / APPROVE` 切换与未保存规则删除；CPP 设计器支持删除未保存草稿规则与点击左侧字段快捷填入条件。
3. **现场填报页（`RuntimeFormView.vue`）与执行工作台（`ExecutionWorkbench.vue` / `ExecutionOverview.vue`）**：
   - 顶部增加亚批标识、本亚批列表切换与「＋ 新增亚批（第 N 锅/柜）」/「作废空亚批」入口；
   - `DATETIME` 改为原生 `datetime-local` 控件并自动与 ISO UTC 互转，彻底消除手敲 UTC 字符串；
   - 独立更正弹窗 `correctionReason`，避免与外层 `reason` 串值；
   - 首次填写保存草稿/提交支持一键「保存并提交」，不再强迫两次重复填写操作原因；
   - 展示可读的人名（`submittedByName`、`recordedByName`、`reviewerName`）与本地格式化时间。
4. **整册电子批记录（`BatchBookView.vue` / `BookSourceAdapter.java` / `BookService.java`）**：
   - `BookSourceAdapter` 中文化常见业务字段映射与枚举值，支持 `MATERIAL_RETURNS`（退料单）与 `BATCH_BASIC`（批次基本信息），工序表单标题明确展示亚批/锅次标识，电子签名补充签署人姓名、角色、签署含义与签署时间（`signatureDetails`）；
   - `BatchBookView.vue` 中文化来源类型、归档类型（审核副本/正式归档）及本地时间格式，清晰展示电子签名详情。

## 2. 修改文件白名单
- 数据库：`backend/mes-boot/src/main/resources/db/migration/V081__ebr_operation_sub_batch.sql`
- 后端 `mes-ebr`：`EbrCommands.java`、`EbrDefinitions.java`、`EbrRuntimeCommands.java`、`RuntimeFormEntity.java`、`EbrRuntimeModel.java`、`EbrRuntimeService.java`、`EbrRuntimeTransactions.java`、`EbrRuntimeController.java`
- 后端 `mes-release`：`BookDefinition.java`、`BookSourceAdapter.java`、`BookTemplateService.java`
- 前端 `mes-web`：`api/ebrRuntime.ts`、`views/ebr/types.ts`、`views/ebr/bookModel.ts`、`views/ebr/BookTemplateListView.vue`、`views/ebr/BookTemplateEditorView.vue`、`views/ebr/TemplateListView.vue`、`views/ebr/TemplateDetailView.vue`、`views/ebr/DefinitionDesigner.vue`、`views/ebr/CppRuleDesigner.vue`、`views/ebr/RuntimeFormView.vue`、`views/ebr/BatchBookView.vue`
- 测试：受影响的后端单测与前端 Vitest 用例。

## 3. 禁止修改项
- 不修改任何已执行 Flyway 迁移（V001–V080）；
- 不改变既有历史模板与历史批次的 `contentHash` / `definitionHash`；
- 不物理删除任何业务或受控表单记录；
- 不修改 `.env`、`application-local.yml`、`application-ci.yml` 或无关未提交文件。

## 4. 补充批准的 4 项完善（2026-12-11 用户回复「4项一起补齐」）
1. **现场填报分组渲染与系统业务字段自动回填**：`EbrRuntimeModel.render` 返回冻结 `sections` 并对 `SYSTEM` 业务字段（`BATCH_NO` / `PRODUCT_NAME` / `SPECIFICATION` / `OPERATOR`）自动从批次/用户上下文回填；`RuntimeFormView.vue` 按分组渲染并支持只读版式概览。
2. **批记录实例列表进度与归档状态**：新增 `GET /api/v1/main-batches/book-summaries?batchIds=...`，`ProductionListView.vue`（`/ebr/batches`）展示「批记录进度」与「归档状态」列。
3. **表单设计器字段校验可视化**：`DefinitionDesigner.vue` 将 `validationJson` 改造为“最小值 / 最大值 / 小数位数 / 长度限制”结构化控件，原始 `dataType` 与 `validationJson` 折叠进高级属性。
4. **整册电子批记录 9 类业务单据专用多列表格**：`BookSourceAdapter.java` 为领料申请、清场、请验、取样、检验记录、检验报告、偏差、物料平衡、QA 放行输出可读的中文多列表格。

