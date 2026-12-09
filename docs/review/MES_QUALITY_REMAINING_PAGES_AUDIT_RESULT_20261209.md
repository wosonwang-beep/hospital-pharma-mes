# 质量管理模块剩余 18 页面双桌面只读审查与缺陷闭环结果报告（2026-12-09）

- 日期：2026-12-09（北京时间）
- 审查方式披露：**Codex SELF-REVIEW using `mes-ui-ux-audit` and `ui-ux-pro-max`**（实施与审查为同一代理，非独立 QA；最终 `ACCEPTED` 需人工确认）
- 绑定验证清单：`private-data-audit/quality-remaining-audit-20261209/audit-manifest-quality-remaining-5173.json`
- 本轮修复源码聚合 SHA256：`190fff9e220f4132b9a2494d8f489e2af930f8a8e0ee4cdf33ae77f309bb4d97`
- 结论：**`READY FOR ACCEPTANCE`**（限本 18 页面 / 36 图只读桌面审查与 4 项缺陷修复有界范围；多角色真实写入/电子签名/放行闭环仍未执行，整库总体仍保持 `IN PROGRESS / NOT READY`，R10 / 批 `655` / Q01 旧停止保持）

---

## 1. 基线依据

- 权威基线：`AGENTS.md`、`FINAL BASELINE COMPLETE v1.0.23`、`docs/development/MES_DEV_RULES.md`、`docs/development/MES_TEST_DATA_RULES.md`
- UI 与桌面限定：`docs/ui/MES_GLOBAL_UI_DESIGN_SYSTEM_V2.md`、`docs/ui/MES_PAGE_TEMPLATE_STANDARD_V2.md`、`docs/development/decisions/MES_DESKTOP_ONLY_SCOPE_20261204_APPROVED.md`、`docs/development/decisions/MES_GLOBAL_UX_INTERACTION_20261102_APPROVED.md`、`docs/development/decisions/MES_NO_DRAWER_INTERACTION_20261115_APPROVED.md`
- 既有审查锁定：`docs/development/decisions/MES_QUALITY_INBOUND_REMEDIATION_20261208_APPROVED.md`

---

## 2. 审查覆盖面与 Round 1 缺陷闭环（18 页面 / 36 张原图）

本轮通过 `tools/cuawright/run_suite.py --suite quality_remaining` 一次性补齐质量管理与成品质量剩余的全部 18 个次级路由（`1440x1000` & `1280x900`）：
- **Batch A（9 页面 / 18 图，首轮全部 PASS，0 CRITICAL / 0 HIGH）**：
  - 来料新建 T2：`quality/inspection-requests/create`、`quality/sampling-tasks/create`、`quality/inspection-tasks/create`、`quality/inspection-reports/create`、`deviations/create`、`quality/production-tests/create`
  - 来料执行态：`quality/sampling-tasks/880/execute`、`quality/inspection-tasks/859/execute`
  - 成品请验列表：`finished/requests`
- **Batch B（9 页面 / 18 图，首轮检出 3 HIGH + 1 MEDIUM，Round 1/20 全部闭环并复验 PASS）**：

| 缺陷等级 | 页面 | 首轮原图发现的问题 | 根因与定向修复 | `run_2` 复验结果 |
| :--- | :--- | :--- | :--- | :--- |
| **HIGH** | `q_fin_tests_list`（`/finished/tests`） | (1) 1280px 下右侧 `操作` 列 `查看检验记录` 被裁切为 `查看`；(2) `检验项目` 列全量显示英文裸码（`YEAST_MOLD_COUNT`、`KCL_ASSAY` 等） | `FinishedTestReadService.java` 从冻结 `specificationSnapshotJson` 增量投射只读 `itemName` 并纳入关键字过滤；`NavigationEntryList.vue` 渲染 `itemName \|\| testCode`、显式列宽 + 固定右侧 `操作` 列 + 单元格换行 | **PASS**（9 行全部显示中文检验项目名；1280/1440 `查看检验记录` 零裁切） |
| **HIGH** | `q_fin_tests_detail`（`/finished/tests/513`） | 页头状态旁显示原始英文裸码 `KCL_ASSAY` 而非中文项目名 | `ProductionQualityDetail.vue` 页头改显 `standard.itemName ?? record.testCode` | **PASS**（页头清晰显示 `氯化钾含量` + `已完成`） |
| **HIGH** | `q_fin_req_detail`（`/finished/requests/107`） | 1280px 下 `取样记录与样品` 嵌套表超宽，导致 `取样时间` 被裁切为 `2026/10/` | `FinishedDetailView.vue` 收紧该 6 列表格列宽总和（`1040 -> 830`） | **PASS**（1280/1440 无需横向滚动，完整显示 `2026/10/12 23:43` 与 `查看取样与样品`） |
| **MEDIUM** | `q_fin_sampling_list`（`/finished/sampling`） | `成品请验单` 列错误显示生产批号而非请验单号 | `FinishedListView.vue` 对 `sampling`/`reports` 不再先命中 `record.mainBatchId`，正确回退到可点击 `finishedInspectionRequestId` | **PASS**（1280/1440 均显示 `FG-IQ-20261012234332`、`FQ-HYTEA-655-20261113`） |

- 其余 5 个 Batch B 页面（`finished/requests/create`、`finished/sampling/106`、`finished/qa-reviews`、`finished/releases`、`production/batches/325/balance`）两轮均 **PASS**（零回归）。

---

## 3. 修改范围与数据库状态

- **数据库迁移**：无新增迁移（维持 Flyway `V080` `80/80` 成功、零写库）。
- **后端源码（1）**：`backend/mes-qms/src/main/java/com/hospital/mes/qms/application/FinishedTestReadService.java`（仅增量只读投射 `itemName`，保留 `testCode` 与既有契约）。
- **前端源码（4）**：`frontend/mes-web/src/views/navigation/NavigationEntryList.vue`、`frontend/mes-web/src/views/quality/ProductionQualityDetail.vue`、`frontend/mes-web/src/views/finished/FinishedDetailView.vue`、`frontend/mes-web/src/views/finished/FinishedListView.vue`。
- **测试套件（1）**：`tools/cuawright/suites.py`（新增 `quality_remaining` 18 页面只读套件）。

---

## 4. 验收证据

| 门禁 | 结果 | 证据摘要 |
| :--- | :--- | :--- |
| 数据准入读门禁 | **PASS** | 每次测试/采图前均实读 `MES_TEST_DATA_RULES.md`（全文）与 `MES_DEV_RULES.md §9/9A`；只读数据准入见 `private-data-audit/quality-remaining-audit-20261209/final_runs/run_2/data-admission-gate.json`（`ALLOW`，全程非 `655` 批与非 R10 记录，0 业务写入） |
| 后端打包与 `8086` 重启 | **PASS** | `mvn -B -ntp -pl backend/mes-boot -am -DskipTests package` `BUILD SUCCESS`（38.75s）；`8086` 重启后 `/actuator/health=UP`、Flyway `80/80` |
| 前端单测 + 无抽屉门禁 + 构建 | **PASS** | `npm.cmd run test -- --run src/views/navigation/ src/views/finished/ src/views/quality/ src/layouts/noDrawerUiContract.test.ts` 全量通过（零改断言）；`vue-tsc -b && vite build` 通过（28.17s） |
| CUAWright 单会话 SPA `run_2` | **PASS** | `python tools/cuawright/run_suite.py --suite quality_remaining --out private-data-audit/quality-remaining-audit-20261209 --emit-manifest` 耗时 **`23.05s`**，36/36 截图、`httpErr=0`、`pageErr=0`、`blockedWrites=0`、`overflowX=0`、`tableOverflow=0`、`drawers=0`、`failures=0` |
| 原分辨率视觉审查与 Required G5 清单 | **PASS** | Batch A（18 图）+ Batch B 修复复审（12 图）全部 **PASS（0 CRITICAL / 0 HIGH）**；`validate_audit_manifest.py` 校验 `audit-manifest-quality-remaining-5173.json` 退出码 `0`（`PASS: QUALITY-REMAINING-PAGES-5173-20261209 — READY FOR ACCEPTANCE; screenshots=36 coverage=36`，`MES_DESKTOP_ONLY`） |

### 留记非阻断技术债（MEDIUM/LOW）
- `UX-QR-M01`（MEDIUM）：`q_sampling_execute` 原始 ISO UTC 时间戳与 8 位小数尾零（`2.00000000`）。
- `UX-QR-M02`（MEDIUM）：`q_insp_task_execute` 底部项目卡显示内部执行主键（`检验执行 723/724`）。
- `UX-QR-M03`（MEDIUM）：`q_inc_req_create` / `q_deviation_create` 原生 `<select>`/`<input type="date">` 边框与 AntD 控件略有差异。
- 历史既有 MEDIUM（`UX-QM-M01` 维护人数字 ID、`UX-QM-M02` 生产检验列表英文 `testCode`、`UX-T2-M01/M02` 弹窗润色）仍保持留记。

---

## 5. 结论与边界声明

- 至此，质量管理模块（原辅料来料检验全链路 + 质量标准/生产质量计划/生产检验 + 成品请验/取样/检验/报告/QA 审核放行 + 物料平衡）**全部桌面只读页面均已补齐双桌面（1440/1280）原分辨率视觉审查，所有 CRITICAL / HIGH 缺陷均已闭环**。
- 本次剩余 18 页面审查与 4 项修复交付状态：**`READY FOR ACCEPTANCE`**（待人工确认后方可置为 `ACCEPTED`）。
- 未执行且禁止宣称的事项：未执行多角色真实写入/电子签名/放行 E2E；未向 DEV 写入/修改/清理任何业务记录；未提交/推送 GitHub；R10、批 `655`、Q01 处方原型及整库 `IN PROGRESS / NOT READY` 保持不变。
