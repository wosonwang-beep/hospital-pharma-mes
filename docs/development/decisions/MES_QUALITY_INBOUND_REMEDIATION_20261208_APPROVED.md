# 原辅料入库至检验全流程与质量管理模块修复设计确认记录（DESIGN LOCK）

- **状态**：`APPROVED / FROZEN`（用户于 `2026-12-08 20:58:45 +08:00` 明确回复「授权修复，批准修复设计」）
- **权威基线**：`FINAL BASELINE COMPLETE v1.0.23` + 已批准有界 DCP（含 `V065`–`V078`、`QC_OBJECT_ASSOCIATION_20261011`、`MES_GLOBAL_UX_INTERACTION_20261102_APPROVED`、`MES_NO_DRAWER_INTERACTION_20261115_APPROVED`、`MES_DESKTOP_ONLY_SCOPE_20261204_APPROVED`、`MES_BACKEND_PORT_8086_20261204_APPROVED`）
- **唯一任务状态台账**：`MES_TASKS.md`（本记录仅锁定本次修复设计边界，不替代最终人工 G5 验收）

## 1. 批准的修复范围与设计方案

### 1.1 增量数据库迁移（append-only，严禁修改 `V001`–`V078`）
- **新增迁移**：`backend/mes-boot/src/main/resources/db/migration/V079__quality_snapshot_and_investigator.sql`
  1. `qms_inspection_request` 追加 `specification_snapshot_json LONGTEXT NULL CHECK (specification_snapshot_json IS NULL OR JSON_VALID(specification_snapshot_json))`：所有新建/确认绑定 QC 标准的来料请验单持久化冻结 `QcStandardSnapshot` JSON；`V079` 之前的历史记录（该列为 `NULL`）只读回退至 `specs.read(...)`，确保既有数据零破坏。
  2. `qms_deviation` 追加 `investigated_by BIGINT NULL` 及 `fk_qms_deviation_investigated_by`（关联 `sys_user(id)`）：独立记录调查执行人，避免 `updated_by` 被其他更新覆盖导致职责分离绕过；历史 `NULL` 记录向后兼容回退检查 `updated_by`。

### 1.2 后端修复清单（`mes-qms` / `mes-qc` / `mes-release` / `mes-wms` / `mes-security`）
- **QM-C01（标准快照冻结与删除保护）**：
  - `IncomingQualityService` 在 `createRequest` / `confirmAndGenerate` 写入 `specificationSnapshotJson`，并在 `createTask` / `aggregate` 优先读取冻结快照（仅当历史行为 `NULL` 时回退 `specs.read`），防止基础库编辑破坏在途检验和已放行批次资格。
  - `ProductionQualityPlanService.frozenPlan` 复用已批准计划上的 `specificationSnapshotJson`，不再在批次下达时重查实时标准启用态。
  - `QcSpecificationService.delete` 捕获外键引用冲突并返回 `409 QC_SPEC_INUSE`（不再返回 `400 VALIDATION_ERROR`）。
- **QM-C02（多必检项 OOS 复检死锁）**：
  - `IncomingQualityService.createTask` 在复检样本（`RETEST_SAMPLE`）或同请验单已有前序执行记录时，按已签批有效 `AUTHORIZE_RETEST` 偏差对应的 `qcSpecificationItemId` 生成复检项目（跳过已执行且无复检授权的合格项目），避免 `submit-review` 死锁。
- **QM-C05（CAPA 接口安全放行）**：
  - `SecurityConfiguration` 补充 `/api/v1/deviations/{id}/capas`（`GET: qms:capa:view`、`POST: qms:capa:create`）与 `/api/v1/capas/{id}/start|complete`（`qms:capa:update`）、`/api/v1/capas/{id}/verify`（`qms:capa:verify`），复用 `V025` 既有权限码。
- **QM-C06（物料平衡重算权限收紧）**：
  - `SecurityConfiguration` 与 `MaterialBalanceService.recalculate` 校验写操作权限集合 `hasAnyAuthority("mes:quantity:record","balance:investigate","balance:approve")`（且保留 `balance:view`），阻止仅具只读 `balance:view` 的 `SYSTEM_ADMIN` / `QC_REVIEWER` 触发写库重算，同时保留既有 `PRODUCTION_OPERATOR` / `QC_OPERATOR` / `QA_APPROVER` 合法操作能力，不新增未初始化权限码。
- **QM-C07（成品检验报告选检项 FAIL 结论一致）**：
  - `FinishedInspectionService.aggregate` 中任意已检项目（含选检项）只要有效结论非 `PASS`，即置 `overallPass = false`。
- **QM-C09 / QM-H08 / QM-M07（QC 标准基础库隔离与一致性）**：
  - `QcSpecificationService` 通过 `MasterQueryService.unit(orgId, unitId)` 校验所有检验项计量单位的组织归属；`QcStore.touchRoot` 同步持久化 `material_id`；`edit` 捕获 `DuplicateKeyException` 转 `409 QC_SPEC_CODE_EXISTS` 并将 `effectiveDate`/`remark` 纳入幂等摘要；列表空字符串筛选参数按未传处理。
- **QM-H01 / QM-H02 / QM-H03 / QM-H04 / QM-H05 / QM-H06 / QM-M03 / QM-M04（来料质量 GxP 与并发收口）**：
  - OOS 关闭（`AUTHORIZE_RETEST`）强制校验全部授权复检次数已完成独立复核且无未处理失败；
  - 禁止对跨岗位请验单通过无计划手动取样绕过仓库取样出库，并校验 `requiredPackageCount <= request.requestedPackageCount`；
  - 补齐偏差 `investigatedBy` 独立性、报告复核/批准对 `result.recordedBy`/`task.reviewedBy` 独立性、放行 `REJECTED`/`OTHER_DISPOSITION` 独立性；
  - 读取路径使用无锁 `db.get(TASK, ...)` 消除 `GET` 中的 `SELECT ... FOR UPDATE`；
  - `SUPPLEMENTARY`/`INVESTIGATION` 请验单提交仅在批次仍为 `QUARANTINE` 时执行 `SUBMIT_INSPECTION`，不再阻断已离开待检的合法补验/调查请验；
  - `execution`/`result`/`decideRelease` 向 `mutate` 传入真实 `target` ID 修复幂等串单；
  - `bindSample` 与 `createTask` 统一禁止同一样品重复绑定多个检验任务；
  - 收紧 `allowedActions` 与实际权限/状态的一致性。
- **QM-H07 / QM-H09 / QM-H10 / QM-M01 / QM-M02 / QM-M05 / QM-M06**：
  - `ProductionQualityService.autoOos` 改用 `BusinessNumberService.next(..., DEVIATION)` 且对同一检验实例判重；`createTest` 填入有效 `specificationHash`；列表空参数安全忽略；
  - `FinishedReleaseService.review` 对 v2 `expiryDate`/`balance` 判空并复用单次 `releaseEvidence`；`FinishedReleaseRules` 禁止同结论空转替代；
  - `FinishedInspectionService` 校核每批单请验单并在 `releaseEvidence` 防多行 500，修正 `SAMPLE` `allowedActions` 与 `accept` 独立/资质门禁；
  - `IpcService.requireComplete` 拦截已录入结果但仍未独立复核（`TESTING`）或 `INVALIDATED` 未复检的选检 IPC；
  - 新增 `QmsExceptionAdvice` 与 `ReleaseExceptionAdvice` 统一映射 `400/409`，并在 `IncomingQualityService.mutate` 调用 `ScopedStore.translateConcurrency`；
  - `InspectionTaskListMapper` 改为按 `r.material_lot_id` 关联 `md_material_lot`，修复待取样任务列表 `sampleName`/`lotNo` 为空；
  - `WmsSamplingOutboundService` 校验冻结态与仓库 `ACTIVE` 且先排序后加锁；`InventoryDecisionService.view` 仅对 `RELEASED`+`FROZEN` 暴露 `UNFREEZE`；`MaterialBalanceService.inputs` 校验 `REVERSAL` 的 `operationExecutionId`。

### 1.3 前端修复清单（`frontend/mes-web/src/`）
- **QM-C03 / QM-C04 / QM-C08 / QM-H14**：修正 `incoming-contract.json` 接收样品权限 `qms:sample:receive` 并补充 `SamplingDetailCommand` 的 `sourceLocationId`/`sourceContainerId`；修正 `IncomingReferencePicker.vue` 404 路径为 `/quality/specifications/${id}`；修正 `QcSpecificationDetailView.vue` 三步保存逐步回写 `detail` 与 `versionNo`；在 `IncomingDetailView.vue`/`incomingModel.ts` 接入 `PUT /deviations/{id}` 与 `POST /quality/sampling-tasks/{id}/plan`。
- **QM-H11 / QM-M11（全局按钮顺序与同行标签）**：全部 9 处质量/收货弹窗与确认框覆盖 AntD 默认底部顺序为「主操作 → 取消」右对齐，修正 `FinishedReleaseView`（签名放行在左、拒绝在右）与 `QcSpecificationDetailView`（保存标准在左、删除标准在右）动作栏顺序；修复 `QcSpecificationDetailView` 弹窗 `.master-form` 水平标签容器。
- **QM-H12（仅限非重构 T2 标题栏收敛）**：移除 `IncomingDetailView` 新建态与 `QcSpecificationDetailView` 新增/编辑态标题栏返回链接/副标题；保留 T2 子表居中弹窗改造（`ReceiptLiveView` 收货行、`IncomingFormFields` 数组项）与 `FLOW-02` Word 报告排版至各自独立 `mes-demo` 5174 原型批准流程（遵守 §2A）。
- **QM-H13 / QM-H15 / QM-M09 / QM-M10 / QM-M12**：补齐收货→批次 360°、取样→样品、报告→物料放行直达入口与新建页 `route.query` 预填；修复 `MaterialLotView` `:id` 监听、`QcSpecificationDetailView` 新建态重置、`IncomingDetailView` 真实脏值与 `qcForm` 离开保护、各列表竞态序号与卸载清理、确认收货防重 `:loading/:disabled` 及 `Promise.allSettled`；修正 `ReceiptLiveView` 原始库位/物料 ID 显示、`InspectionTaskList` / `MaterialLotView` / `MaterialLotLineage` / `QcSpecification*` 北京时间展示与列表筛选保留；同步 `MaterialBalanceView` 重算按钮权限判定。

## 2. 禁止修改项与边界
- 严禁修改、重命名、重排任何已执行迁移 `V001`–`V078`。
- 不修改 `V077` 既有审计策略、不删除/覆盖持久 DEV 既有业务记录、不擅自提交/推送 GitHub、不改动无关未提交文件。
- 严格遵循 `MES_DEV_RULES.md` §6A（20 轮上限、同失败签名即停、不削弱断言）与 `MES_TEST_DATA_RULES.md` 每次测试前实读与载荷审查门禁。
