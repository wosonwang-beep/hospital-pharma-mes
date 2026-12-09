# 原辅料入库至检验全流程与质量管理模块修复与验收结果报告（2026-12-08）

## 1. 基线依据
- 实读文件：[AGENTS.md](../../AGENTS.md)、[MES_DEV_RULES.md](../development/MES_DEV_RULES.md)、[MES_TEST_DATA_RULES.md](../development/MES_TEST_DATA_RULES.md)（SHA256 `f911c6f8021b344eb157969c094f1e1debd600c889d1b0c8f935fb52f71b151f`）、[PROJECT_BASELINE.md](../PROJECT_BASELINE.md)、[MES_TASKS.md](../../MES_TASKS.md)、[MES_PAGE_TEMPLATE_STANDARD_V2.md](../ui/MES_PAGE_TEMPLATE_STANDARD_V2.md)、[QC_OBJECT_ASSOCIATION_20261011.md](../development/decisions/QC_OBJECT_ASSOCIATION_20261011.md)、[MES_DESKTOP_ONLY_SCOPE_20261204_APPROVED.md](../development/decisions/MES_DESKTOP_ONLY_SCOPE_20261204_APPROVED.md)、[MES_BACKEND_PORT_8086_20261204_APPROVED.md](../development/decisions/MES_BACKEND_PORT_8086_20261204_APPROVED.md)。
- 业务与 UI 权威：`FINAL BASELINE COMPLETE v1.0.23` + 批准的有界 DCP；Global UI V2 / T1–T6；仅桌面端范围（1440 / 1280）；本地单一环境（MariaDB `3306/hospital_pharma_mes_dev`、Redis `6379`、后端 `8086`、正式前端 `5173`、原型 `5174`）。
- 授权记录：
  - `2026-12-08 20:58:45 +08:00`：用户批准修复设计与代码实施（[MES_QUALITY_INBOUND_REMEDIATION_20261208_APPROVED.md](../development/decisions/MES_QUALITY_INBOUND_REMEDIATION_20261208_APPROVED.md)）；
  - `2026-12-08 21:32:30 +08:00`：用户明确回复「确认」，批准执行 `V079` 迁移与 `8086` 重启、真实 `5173/8086` 只读桌面验收与 `mes-ui-ux-audit`，以及 `mes-demo`（`5174`）§2A 原型制作。
- **评审身份声明（Mandatory Self-Review Disclosure）**：本报告全部代码实现与浏览器视觉/交互审查均由同一执行代理完成，记为 **`Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max`**（`ui-ux-pro-max/SKILL.md` SHA256 `8b827fe03b349aeea99a7d6cf4ccd892e6065b672859fdb11e13a1919453eddc`），不宣称独立 QA 评审，也不替代人工验收与原型审批。

---

## 2. 设计差异与已实施修复

### 2.1 数据库增量迁移（已于本机 DEV 成功应用）
- `V079__quality_snapshot_and_investigator.sql`：append-only 增量迁移，未修改 `V001`–`V078` 任何历史脚本或校验和。
  - 为 `qms_inspection_request` 追加可空列 `specification_snapshot_json LONGTEXT NULL CHECK (specification_snapshot_json IS NULL OR JSON_VALID(specification_snapshot_json))`；
  - 为 `qms_deviation` 追加可空列 `investigated_by BIGINT NULL` 及外键 `fk_qms_deviation_investigated_by -> sys_user(id)`。
- **DEV 迁移前后核对**：迁移前 `flyway_schema_history` 共 `78` 条成功、`0` 失败，`qms_inspection_request=25`、`qms_deviation=2`；迁移后 `79` 条成功、`0` 失败（`V079` 耗时 `0.134s`），`qms_inspection_request=25`、`qms_deviation=2` 既有业务与受控历史记录完整无损。

### 2.2 后端修复（`mes-qms` / `mes-qc` / `mes-release` / `mes-wms` / `mes-security`）
- `QM-C01`：来料请验单在 `createRequest` / `confirmAndGenerate` 冻结 `specificationSnapshotJson`，`createTask` / `aggregate` 优先读取冻结快照（历史空值回退）；`ProductionQualityPlanService.frozenPlan` 校验冻结快照；`QcSpecificationService.delete` 捕获外键引用返回 `409 QC_SPEC_IN_USE`。
- `QM-C02`：修复多必检项单项 OOS 复检死锁，`createTask` 仅生成授权复检项目。
- `QM-C05` / `QM-C06`：`SecurityConfiguration` 补齐 CAPA 路由权限规则，收紧 `/material-balance/recalculate` 为 `balance:view` + 写操作权限（`mes:quantity:record`/`balance:investigate`/`balance:approve`）；同步 `MaterialBalanceService.recalculate` 与 `view()`。
- `QM-C07`：`FinishedInspectionService.aggregate` 中任意已检项目（含选检项）非 `PASS` 即置 `overallPass=false`。
- `QM-C09` / `QM-H08` / `QM-M07`：`QcSpecificationService` 校验 `unitId` 组织归属、`QcStore.touchRoot` 持久化 `material_id`、`edit` 唯一键 409 且 `effectiveDate`/`remark` 纳入幂等、列表忽略空白筛选。
- `QM-H01`–`QM-H06` / `QM-M03`–`QM-M04`：OOS 全额授权复检关闭门禁；跨岗位请验防无计划手动取样绕过扣库并校验件数上限；补齐偏差 `investigatedBy`、报告与放行独立性；消除 GET 中 `FOR UPDATE`；支持 `SUPPLEMENTARY`/`INVESTIGATION` 请验提交；幂等摘要纳入真实 `target` ID；防样品重复绑定多任务；细化 `allowedActions`。
- `QM-H07` / `QM-H09` / `QM-H10` / `QM-M01` / `QM-M02` / `QM-M05` / `QM-M06`：`ProductionQualityService.autoOos` 改用 `V078` 日流水并判重、`createTest` 补 `specificationHash`；`FinishedReleaseService.review` 对 v2 `expiryDate`/`balance` 判空并单次读取 `releaseEvidence`；`FinishedReleaseRules` 禁同结论空转替代；`FinishedInspectionService` 防每批多请验单 500 并补 `accept` 独立/资质校验；`IpcService.requireComplete` 拦截未独立复核选检 IPC；新增 `QmsExceptionAdvice` 与 `ReleaseExceptionAdvice`；`InspectionTaskListMapper` 改为按 `r.material_lot_id` 关联修复待取样任务丢批号/名称；`WmsSamplingOutboundService` 校验冻结/仓库启用并先排序后加锁；`InventoryDecisionService` 仅对 `RELEASED+FROZEN` 暴露 `UNFREEZE`；`MaterialBalanceService` 补 `REVERSAL` `operationExecutionId` 与 `BALANCE_RULE_MISSING`。

### 2.3 前端修复（含真实 `5173/8086` 视觉复查闭环的 7 项 `HIGH` 桌面缺陷）
- `QM-C03` / `QM-C04` / `QM-C08` / `QM-H14`：修复接收样品权限 `qms:sample:receive`、生产检验选择器 `/quality/specifications/{id}`、QC 标准三步保存逐步回写 `versionNo`、补齐 `SamplingDetailCommand` 来源库位/容器并接入 `PUT /deviations/{id}` 与 `POST /quality/sampling-tasks/{id}/plan`。
- `QM-H11` / `QM-M11` / `QM-H12`（非重构部分）：统一 9 弹窗与 2 动作栏为「主操作在左 → 辅助/取消在右 → 危险最后」；修复 QC 弹窗 `.master-form` 水平标签对齐；收敛 T2 标题栏。
- `QM-H13` / `QM-H15` / `QM-M09` / `QM-M10` / `QM-M12`：补齐收货→批次 360°、取样→样品、报告→放行入口、新建页 `route.query` 预填与列表直达复核区；补齐 `:id` 监听、新建重置、真实脏值离开保护、列表竞态序号/卸载清理、收货确认防重与 `Promise.allSettled`；修复北京时间、查询保留与平衡重算写权限门禁。
- **真实 1440/1280 视觉复查中发现并闭环的 7 项桌面 `HIGH` 缺陷（`UX-QM-01`–`UX-QM-07`）**：
  1. `QcSpecificationListView.vue`：固定右侧 `操作` 列并开启单元格自动换行，解决 1440/1280 裁切操作列及固定列文字重叠；
  2. `QcSpecificationItems.vue`：固定子表右侧 `操作` 列并开启换行，解决 1280 裁切 `编辑`/`移除` 与 `合格标准`/`方法` 重叠；
  3. `IncomingListView.vue`：显式列宽 + 固定 `操作` 列 + 单元格换行，解决 1280 隐藏 `操作` 与单元格溢出重叠；
  4. `InspectionTaskList.vue`：加宽 `样品编号` 与 `检验人` 列，消除 1280/1440 双重省略号碰撞与人名断词；
  5. `ReceiptLiveView.vue`：收紧收货列表列宽、加深查询标签对比度（`#334155` ≥ 10:1）、加高粘性操作列层级与边框、修复 `随货资料` 单卡半宽留白；
  6. `ReceiptAttachments.vue`：以中文化按钮 `选择文件` + 文件名展示替代浏览器原生英文 `Choose File` 与裁切字符；
  7. `FinishedReleaseView.vue`：补全 `RELEASED -> 已下达` 等中文状态映射与 18 项 Gate 阻断码中文翻译（含 `EBR_REVIEW_REQUIRED`）、顶部对齐长卡片角标，并将 `刷新证据` 置于 `返回生产指令` 左侧。

### 2.4 Phase C：`mes-demo`（`5174`）§2A 原型与 `FLOW-02` 字段映射（待人工审批，未迁入正式项目）
- 详见 [MES_QUALITY_T2_CHILD_MODAL_PROTOTYPE_SPEC_20261208.md](../development/MES_QUALITY_T2_CHILD_MODAL_PROTOTYPE_SPEC_20261208.md)：
  - `ReceiptLineModalPrototype.vue`（`http://127.0.0.1:5174/#/wms/receipt-line-modal`，SHA256 `82d91c63daee80bd8e5918ed1dacd022566f846504dc069f994efc7c9d1fb633`）；
  - `QualityArrayModalPrototype.vue`（`http://127.0.0.1:5174/#/quality/array-modal-prototype`，SHA256 `f36f97386fb379d37891ee748aee60d964e763f4feec48899665d5bf945bc4d8`）；
  - `InspectionReportPrototype.vue`（SHA256 `ec5485b126dd2498a9d81031c35a545bb689334dfc5438d24b0678a513c95e68` 保持冻结未改）：源码核实冻结模型不含 `workshop`（需 Design Change）与 `qc_specification_item.itemGroup` 分组列（待用户拍板平铺三列或追加分组字段）。

---

## 3. 修改范围、迁移与数据保护
- **新增文件**：`V079__quality_snapshot_and_investigator.sql`、`QmsExceptionAdvice.java`、`ReleaseExceptionAdvice.java`、`FinishedReleaseRulesTest.java`、`QualityRemediation20261208.test.ts`、`MES_QUALITY_T2_CHILD_MODAL_PROTOTYPE_SPEC_20261208.md`、`mes-demo` 2 套独立原型组件及私有审计证据目录 `private-data-audit/quality-inbound-remediation-20261208/`。
- **修改文件**：17 个后端源文件/测试 + 20 个前端源文件/契约（含 `ReceiptAttachments.vue`）+ `mes-demo/src/PrototypeRoot.vue`（仅追加 2 个路由）+ `MES_TASKS.md`。
- **数据与环境边界**：本机仅运行单套 `8086`/`5173`/`5174` 与 `3306/hospital_pharma_mes_dev`；全部浏览器验证均开启严格只读路由拦截（`blocked_writes=0`，零 DEV 业务写入/签名/清理），显式排除已停止的 R10 数据与 `655` 批复签，未修改 `.env` / 数据库配置，未提交/推送 GitHub。

---

## 4. 验收证据、数据准入与 Required G5 `ui-ux-audit` 绑定

### 4.1 强制测试数据读门禁与准入记录
- 每次执行单测、构建与 Playwright 脚本前均于当次实读 `docs/development/MES_TEST_DATA_RULES.md` 全文与 `MES_DEV_RULES.md` §9/9A（本轮追加实读时间：`2026-12-08 21:35:06`、`21:40:37`、`21:41:25`、`21:43:46`、`21:48:11`、`21:49:20`、`21:50:53`、`21:51:42`、`21:57:15 +08:00`）。
- 正式只读审计准入记录：[data-admission-gate.json](../../private-data-audit/quality-inbound-remediation-20261208/data-admission-gate.json)（`ALLOW`，使用实有 DEV 记录：收货单 `1379`、物料批 `1355`、QC 标准 `1635`、请验单 `914`、报告 `1020`、偏差 `135`、非 `655` 批次 `582`；0 业务写库）。
- 原型业务数据词法与语义检查：`python tools/check_business_seed_payload.py private-data-audit/quality-inbound-remediation-20261208/prototype-business-payload.json` → **`pass: true, violations: []`**。

### 4.2 §6A 修复轮次全量留痕（未重置、未改既有断言）
- 轮次 1–2：首轮前端 Vitest 适配 `FinishedReleaseView.time.test.ts` 的 `vue-router` 局部 mock（改用 `router.beforeEach`，未改测试文件）。
- 轮次 3：修复 1440/1280 视觉首审发现的 7 项 `HIGH` 桌面缺陷 + 适配 `ProductionQualityList.product.test.ts` 局部 mock（`request.clear?.()`）。
- 轮次 4：修复第 3 轮引入的 AntD 固定列单元格换行冲突、补齐 `EBR_REVIEW_REQUIRED` 裸键映射及 1280 粘性列比例。
- **累计自动修复轮次**：`4 / 20`（零重复同因失败循环）。

### 4.3 全部门禁执行结果
- **后端打包与部署（8086）**：`mvn -B -ntp -pl backend/mes-boot -am -DskipTests package` → **PASS**（20/20 模块，22.26s）；`8086` `/actuator/health=UP`、`/api/v1/foundation/status=ready`、Flyway `V079` 成功（79/79）。
- **后端 5 模块单元测试**：`mvn -B -ntp -pl backend/mes-security,backend/mes-qc,backend/mes-qms,backend/mes-release,backend/mes-wms test` → **PASS**（54.33s）。
- **前端全量质量/WMS/无抽屉 Vitest**：`npm.cmd run test -- --run src/views/quality/ src/views/wms/ src/views/noDrawerUiContract.test.ts` → **PASS**（**32/32 文件，167/167 用例通过，0 跳过**）。
- **前端构建**：`frontend/mes-web` `npm.cmd run build` → **PASS**（19.84s）；`mes-demo` `npm.cmd run build` → **PASS**（1.84s）。
- **实时 `8086` 只读 API 契约探针**：`13/13` **PASS**（含空白参数 `QM-L1`、`404` 非 `500`、待取样列表零缺批号 `QM-M01`、`GET /deviations/135/capas` 跨组织返回 `404` 非 `403` 验证 `QM-C05` 路由放通、`material-balance` 权限控制 `QM-C06`）；浏览器实测 `0` 非 401 HTTP 错误、`0` 页面异常、`0` 写入拦截。
- **Required G5 `ui-ux-audit`（正式 `5173/8086`，`MES_DESKTOP_ONLY`）**：
  - `integration_acceptance.ui_ux_audit` = `product_experience_review.audit_manifest` = `private-data-audit/quality-inbound-remediation-20261208/audit-manifest-formal-5173.json`
  - `python .agents/skills/mes-ui-ux-audit/scripts/validate_audit_manifest.py private-data-audit/quality-inbound-remediation-20261208/audit-manifest-formal-5173.json` → **PASS（exit 0，`verdict: READY FOR ACCEPTANCE`，`screenshots=32 coverage=32`，8 组知识检索、144 项九维检查、19 项 WCAG 2.2 检查、原分辨率视觉首审与对抗式二次复审全部完成，0 CRITICAL / 0 HIGH 未闭环）**。
- **原型 `ui-ux-audit`（`mes-demo` `5174`，`MES_DESKTOP_ONLY`）**：
  - `private-data-audit/quality-inbound-remediation-20261208/audit-manifest-prototype-5174.json` → **PASS（exit 0，`verdict: PASS FOR PROTOTYPE`，`screenshots=8 coverage=8`）**。

---

## 5. 结论、剩余技术债与下一步需人工拍板事项
- **本有界修复范围结论**：**`READY FOR ACCEPTANCE`**（`Codex SELF-REVIEW`，等待用户人工验收后方可记为 `ACCEPTED`；禁止由此推定未执行的写入/多角色/全系统已通过）。
- **Phase C 原型结论**：**`PASS FOR PROTOTYPE / PENDING HUMAN APPROVAL`**（尚未迁入正式 `frontend/mes-web`）。
- **保留的非阻断技术债（MEDIUM/LOW）**：
  1. `QcSpecificationDetailView` 维护记录维护人显示内部数值 ID `11556`（`UX-QM-M01`）；
  2. `ProductionQualityList` 生产检验列表 `项目编码` 仅显示英文代码缺中文名称（`UX-QM-M02`）；
  3. 1280 宽表横向滚动边界处个别非核心列半遮挡提示与下拉空白 placeholder 润色；
  4. 后端 `FinishedTestReadService` 全表内存扫描（`QM-M08`）、孤立废弃文件 `ReceiptDetailView.vue`、`WmsService.adjust` 预留余量校验；
  5. 完整多角色写入/电子签名/放行全闭环 E2E（仍受既定 R10 数据准入停止与不复签 `655` 约束）。
- **下一步需您人工确认/拍板**：
  1. 验收并确认本次正式 `5173/8086` 质量与入库修复是否记为 `ACCEPTED`；
  2. 预览 `5174` 两套 T2 居中弹窗原型（`#/wms/receipt-line-modal`、`#/quality/array-modal-prototype`），确认是否批准其精确源码 SHA256 进入正式 `frontend/mes-web` 集成；
  3. 针对 `FLOW-02` 报告来源缺口选择：**选项 A**（按现有冻结字段直接平铺三列「检验项目 / 标准规定 / 检验结果」接入，零库表变更）或 **选项 B**（发起 Design Change 增补 `workshop` / `itemGroup` 字段后再分组接入）。
