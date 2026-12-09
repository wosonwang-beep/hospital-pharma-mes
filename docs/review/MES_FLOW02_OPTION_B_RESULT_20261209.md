# FLOW-02 选项 B 实施与验收结果报告（DCP-INSPECTION-REPORT-GROUP-WORKSHOP-001）

- 日期：2026-12-09（北京时间）
- 审查方式披露：**Codex SELF-REVIEW using `mes-ui-ux-audit` and `ui-ux-pro-max`**（实施与审查为同一代理，非独立 QA；最终 `ACCEPTED` 需由人工确认）
- 绑定验证清单：`private-data-audit/flow02-report-optionb-20261209/audit-manifest-flow02-optionb-5173.json`
- 正式源码聚合 SHA256：`f05e0976852fa8a33fc1955303e55cb3aeef10ea9f201b8e81852c5560ef5cf8`
- 结论：**`READY FOR ACCEPTANCE`**（限本 `DCP-INSPECTION-REPORT-GROUP-WORKSHOP-001` 有界范围；整库总体仍保持 `IN PROGRESS / NOT READY`，R10 / 批 `655` / Q01 旧停止保持）

---

## 1. 基线依据

- 仓库权威基线：`AGENTS.md`、`FINAL BASELINE COMPLETE v1.0.23`、`docs/development/MES_DEV_RULES.md`、`docs/development/MES_TEST_DATA_RULES.md`
- 冻结视觉样式基线：`docs/development/decisions/MES_INSPECTION_REPORT_SIMPLE_STYLE_20261204_APPROVED.md`、`docs/development/MES_INSPECTION_REPORT_REFERENCE_SPEC_20261204.md`（参考原型 `mes-demo/src/features/quality/InspectionReportPrototype.vue`，SHA256 `ec5485b126dd2498a9d81031c35a545bb689334dfc5438d24b0678a513c95e68`）
- 本次有界设计变更锁定：`docs/development/decisions/DCP-INSPECTION-REPORT-GROUP-WORKSHOP-001-APPROVED.md`（用户于 2026-12-09 明确选择选项 B）
- 桌面端限定与无抽屉/全局交互规则：`docs/development/decisions/MES_DESKTOP_ONLY_SCOPE_20261204_APPROVED.md`、`docs/development/decisions/MES_GLOBAL_UX_INTERACTION_20261102_APPROVED.md`、`docs/development/decisions/MES_NO_DRAWER_INTERACTION_20261115_APPROVED.md`

---

## 2. 设计差异与根因闭环

| 问题域 | 规范要求 | 修复前实现 | 本次修改 |
| :--- | :--- | :--- | :--- |
| `FLOW-02` 成品报告列裁切 | 按已批准 3 列纸质报告样式（`检验项目 21% \| 标准规定 42% \| 检验结果 37%`），无横向滚动裁切结果/单位/判定 | 成品报告使用 5 列 `a-table` + 固定右侧列，窄桌面临界溢出 | `FinishedDetailView.vue`、`InspectionReportDocument.vue`、`inspectionReportModel.ts`、`inspectionReportDocument.css` |
| 来料报告视觉统一与防伪造分组 | 统一 T3 3 列文档与纸张版式切换（794px 宋体），仅按冻结 `itemGroup` 分组，历史无分组不伪造【性状】等标题 | 原卡片式 6 列表格，无纸张版式，缺少机构名与可选项目分组 | `InspectionReportOverview.vue`、`IncomingDocument.vue`、`InspectionReportDocument.vue` |
| `itemGroup` / `workshop` / `organizationName` 真源 | 禁止用项目名猜分组或用 `generatedBy`/`approvedBy` 充当检验者/复核者；车间、分组、机构名须由真实库字段提供且不改历史签名摘要 | DB 缺 `item_group` 与 `workshop` 列；报告未投射 `organizationName` | `V080__inspection_report_group_and_workshop.sql`、`MasterQueryService.java`、`mes-qc`、`mes-production`、`mes-qms`、`QcSpecificationItems.vue`、`productionModel.ts`、`production-contract.json` |
| 首轮视觉审查发现（Round 1/20） | 表格长文自动换行不重叠、卡片宽度一致、子批表头中文化、根组织名正常显示 | 首轮 `run_1` 暴露来料报告单元格继承 `nowrap` 导致碰撞/右溢、`org_id=1` 查 `md_organization` 主键得空、`报告打印` 卡片宽于 960px、子批表头漏译 `sequenceNo` | Round 1 定向修复 4 文件后 `run_2` 10/10 原图复审 0 CRITICAL / 0 HIGH / 0 MEDIUM |

---

## 3. 修改范围与数据库迁移

### 3.1 数据库增量迁移（Append-only）
- 新增：`backend/mes-boot/src/main/resources/db/migration/V080__inspection_report_group_and_workshop.sql`
  - `qc_specification_item.item_group VARCHAR(50) NULL`
  - `prd_production_order.workshop VARCHAR(100) NULL`
  - `prd_main_batch.workshop VARCHAR(100) NULL`
- 执行结果：已应用于单一本机 DEV（`localhost:3306/hospital_pharma_mes_dev`），耗时 `64ms`，`flyway_schema_history` `80/80` 成功、`0` 失败，`V001`–`V079` 零修改。
- 既有数据完整保留：`qc_specification_item=42`、`prd_production_order=9`、`prd_main_batch=9`、`qms_inspection_report=22`、`qms_finished_inspection_report=2`，历史已签署 `evidenceDigest` 与 `specificationContentHash` 零改写。

### 3.2 实际修改源码文件
- 设计锁与迁移（2）：`docs/development/decisions/DCP-INSPECTION-REPORT-GROUP-WORKSHOP-001-APPROVED.md`、`backend/mes-boot/src/main/resources/db/migration/V080__inspection_report_group_and_workshop.sql`
- 后端主代码（15）：
  - `backend/mes-masterdata/.../MasterQueryService.java`
  - `backend/mes-qc/.../SpecificationItemEntity.java`、`SpecificationItemSnapshot.java`、`QcCommands.java`、`QcViews.java`、`QcSpecificationRules.java`、`QcStore.java`、`QcSpecificationService.java`、`QcSpecificationQueryService.java`
  - `backend/mes-production/.../OrderEntity.java`、`BatchEntity.java`、`ProductionInput.java`、`ProductionService.java`
  - `backend/mes-qms/.../IncomingQualityService.java`、`FinishedInspectionService.java`
- 后端单元测试（2）：`QcSpecificationRulesTest.java`、`ProductionViewsTest.java`
- 前端主代码（9）：
  - `frontend/mes-web/src/api/qcSpecifications.ts`
  - `frontend/mes-web/src/views/quality/QcSpecificationItems.vue`
  - `frontend/mes-web/src/views/quality/inspectionReportModel.ts`（新增）
  - `frontend/mes-web/src/views/quality/inspectionReportDocument.css`（新增）
  - `frontend/mes-web/src/views/quality/InspectionReportDocument.vue`（新增）
  - `frontend/mes-web/src/views/quality/InspectionReportOverview.vue`
  - `frontend/mes-web/src/views/quality/IncomingDocument.vue`
  - `frontend/mes-web/src/views/finished/FinishedDetailView.vue`
  - `frontend/mes-web/src/views/production/productionModel.ts`、`production-contract.json`
- 前端单元测试（1）：`frontend/mes-web/src/views/quality/InspectionReportDocument.test.ts`（新增）

---

## 4. 验收证据

| 门禁 | 结果 | 证据摘要 |
| :--- | :--- | :--- |
| 数据准入读门禁 | **PASS** | 每次测试与重测前均实读 `MES_TEST_DATA_RULES.md`（全文）与 `MES_DEV_RULES.md §9/9A`；只读验证记录固化于 `private-data-audit/flow02-report-optionb-20261209/data-admission-gate.json`（`ALLOW`）；0 业务写库、0 伪造数据、避开批 `655` 与 R10 |
| 后端单元测试 | **PASS** | `mvn -B -ntp -pl backend/mes-masterdata,backend/mes-qc,backend/mes-production,backend/mes-qms -am test` — `BUILD SUCCESS`（0 失败 / 0 错误 / 0 跳过；含新增 `itemGroup` 校验与 `workshop` 投影单测） |
| 后端打包与 `8086` 部署 | **PASS** | `mvn -B -ntp -pl backend/mes-boot -am -DskipTests package` 20/20 `BUILD SUCCESS`（28.875s）；`8086` 守护进程启动成功（8.521s），`/actuator/health = UP`，`V080` `80/80` 成功 |
| 前端单测 + 无抽屉门禁 + 构建 | **PASS** | Vitest `45/45` 文件、`285/285` 用例通过（0 失败 / 0 跳过，含既有 `FinishedReportCriteria.review.test.ts`、`InspectionReportOverview.review.test.ts`、`noDrawerUiContract.test.ts` 零修改断言）；`vue-tsc -b && vite build` 通过（23.14s） |
| CUAWright 单会话 SPA `5173/8086` 实测 | **PASS** | `private-data-audit/flow02-report-optionb-20261209/final_runs/run_2/final_script.py` 耗时 `9.34s`，完成 10 张双桌面（`1440x1000` / `1280x900`）截图与几何检查：`overflowX=0`、`tableOverflow=0`、`drawers=0`、`httpErr=0`、`pageErr=0`、`blockedWrites=0`、`pairingViolations=0`、`escClosed=true`，来料与成品报告均显示 `中山大学附属第三医院` 与真实 `检验者：周敏（QC检验）` / `复核者：王睿（QC复核）` |
| 原分辨率视觉审查（Round 1 -> Run 2） | **PASS** | 经只读视觉审查子代理逐张检查 `run_2` 全部 10 张原图：**10/10 PASS，0 CRITICAL / 0 HIGH / 0 MEDIUM**（§6A 累计修复 1/20 轮，未修改任何验收断言） |
| Required G5 `mes-ui-ux-audit` 清单校验 | **PASS** | `validate_audit_manifest.py` 校验 `audit-manifest-flow02-optionb-5173.json` 退出码 `0`（`PASS: FLOW02-INSPECTION-REPORT-OPTIONB-5173-20261209 — READY FOR ACCEPTANCE; screenshots=8 coverage=8`，另含 2 张 794px 纸张版式交互证据，`MES_DESKTOP_ONLY` 模式） |

### 留记非阻断技术债（LOW）
1. `UX-RPT-L01`（LOW）：历史 DEV 成品报告 `#97` 冻结快照内存储的 `9.500000 - 10.500000` 与 `百分比` 单位名称按原样忠实呈现，不篡改受控历史证据。
2. `UX-RPT-L02`（LOW）：既有 `QcSpecificationItems.vue` 弹窗内必填项未展示红色 `*` 标记，可归入后续低优先级润色。

---

## 5. 结论与边界声明

- 本次 `DCP-INSPECTION-REPORT-GROUP-WORKSHOP-001`（`FLOW-02` 选项 B）交付状态：**`READY FOR ACCEPTANCE`**（需人工确认后方可置为 `ACCEPTED`）。
- 未执行且禁止宣称的事项：未向本机 DEV 写入/修改/清理任何业务记录；未修改历史已签署记录与 `V001`–`V079`；未提交或推送 GitHub；未解除 R10、批 `655`、Q01 处方原型及整库 `IN PROGRESS / NOT READY` 状态。
