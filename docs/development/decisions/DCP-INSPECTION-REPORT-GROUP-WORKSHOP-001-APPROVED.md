# DCP-INSPECTION-REPORT-GROUP-WORKSHOP-001 — 检验报告分组与生产车间设计变更及跨文档一致性核查（APPROVED）

- **状态**：**`APPROVED / BOUNDED DESIGN CHANGE`**
- **批准时间**：`2026-12-09 12:24:05 +08:00`（用户针对 `FLOW-02` 选项 A/B 明确选择 **`b`**）
- **继承与不可变历史**：继承 `FINAL BASELINE COMPLETE v1.0.23` 及全部已批准 DCP；`v1.0.23` 历史基线及 Flyway `V001`–`V079` 保持不可变，不改写既有受控签名、放行或历史检验记录。
- **视觉基线绑定**：严格继承已获用户批准冻结的简洁三列报告样式 [MES_INSPECTION_REPORT_SIMPLE_STYLE_20261204_APPROVED.md](MES_INSPECTION_REPORT_SIMPLE_STYLE_20261204_APPROVED.md)（`InspectionReportPrototype.vue` SHA256 `ec5485b126dd2498a9d81031c35a545bb689334dfc5438d24b0678a513c95e68`），仅桌面端 `1440 / 1280`，零 `a-drawer`。

## 1. 有界变更范围
1. **数据库（append-only 增量迁移 `V080__inspection_report_group_and_workshop.sql`）**：
   - `qc_specification_item` 新增可空列 `item_group VARCHAR(50) NULL`（检验项目分组，如「性状」「鉴别」「检查」，不强制既有标准回填）。
   - `prd_production_order` 新增可空列 `workshop VARCHAR(100) NULL`（生产车间）。
   - `prd_main_batch` 新增可空列 `workshop VARCHAR(100) NULL`（生产车间，批次创建未显式填写时自动继承生产订单车间）。
2. **领域与服务边界**：
   - `mes-masterdata`：`MasterQueryService` 新增只读 `organizationName(long orgId)`，从 `md_organization` 读取机构名称（供报告抬头投影，不改写组织写模型）。
   - `mes-qc`：`SpecificationItemEntity`、`SpecificationItemSnapshot`、`QcCommands.Item`、`QcViews.Item`、`QcSpecificationRules`、`QcStore`、`QcSpecificationService`、`QcSpecificationQueryService` 支持可选 `itemGroup`（上限 50 字，保留历史无分组 JSON 反序列化兼容）。
   - `mes-production`：`OrderEntity`、`BatchEntity`、`ProductionInput`、`ProductionService` 支持可选 `workshop`（上限 100 字）；`ProductionQueryService.batchFact` 自动包含 `workshop`。
   - `mes-qms`：`IncomingQualityService` 与 `FinishedInspectionService` 报告只读投影新增 `organizationName`（机构名称）、`workshop`（成品报告生产车间）及项目 `itemGroup`（仅取自冻结快照/关联标准，**严禁按项目名字符串猜组、严禁覆盖已签名 `evidenceDigest`、严禁以 `generatedBy`/`approvedBy` 冒充检验者/复核者**）。
3. **前端实现边界**：
   - `QcSpecificationItems.vue` & `api/qcSpecifications.ts`：居中弹窗与子表支持可选「检验分组」（常用值 `性状` / `鉴别` / `检查` 或自定义文本）。
   - `productionModel.ts` & `production-contract.json`：订单/批次/指令表单支持可选「生产车间」（`workshop`）。
   - 新增 `InspectionReportDocument.vue`（T3 简洁三列报告组件：`检验项目 21% | 标准规定 42% | 检验结果 37%`，按真实 `itemGroup` 分组展示 `【性状】/【鉴别】/【检查】`，无分组项目平铺不猜组，支持阅读/纸张版式切换），接入来料报告（`InspectionReportOverview.vue`）与成品报告（`FinishedDetailView.vue`），彻底消除 `FLOW-02` 1440/1280 判定列裁切。

## 2. 跨文档一致性核查（AGENTS.md 10 条治理核对）
- **Database / Migration**：仅新增 `V080`，`V001`–`V079` 零改动；MariaDB 兼容可空列，零破坏性变更。
- **Domain / State Machine**：不改动任何质量状态机、生产状态机或审批流程。
- **API / OpenAPI**：纯向后兼容新增可选字段（`itemGroup`、`workshop`）与只读报告投影字段（`organizationName`、`workshop`、`itemGroup`）。
- **Permissions / GxP / Signatures**：零新增权限码；电子签名、独立复核、`evidenceDigest` 与历史快照完全保留。
- **UI / Accessibility**：继承 UI V2 / T3 冻结视觉样式、`MES_DESKTOP_ONLY`（1440/1280）、零抽屉、不展示内部数值 ID 冒充业务名称。
- **Tests / Verification**：补充 `mes-qc` / `mes-production` / `mes-qms` 单元测试、前端 Vitest 及真实 `5173/8086` CUAWright 单会话 SPA + `mes-ui-ux-audit` 清单校验。
