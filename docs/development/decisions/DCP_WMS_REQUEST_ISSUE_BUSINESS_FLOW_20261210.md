# DCP-WMS-REQUEST-ISSUE-FLOW-001：生产领料申请 → 仓管按单配批出库业务闭环改造（v3 原型锁）

状态：**APPROVED / FROZEN**（用户于 2026-12-10 19:42 明确回复“确认 v3 并集成”，锁定有界 DCP 与 v3 原型精确 SHA256 `EB3DC37A10C3E063345D789C996A8374EEDE6B78246938B0698948FC9432C072`，进入正式集成）。

## 1. 已批准的有界业务规则补充
1. **日流水自动编号扩展**（复用 V078 `platform_business_number_allocation` 与 `BusinessNumberService`，**0 新增数据库迁移**）：
   - 在 `BusinessDocumentType` 新增 `MATERIAL_REQUEST` 与 `MATERIAL_ISSUE`；
   - `POST /api/v1/material-requests` 与 `POST /api/v1/material-issues` 当 `requestNo` / `issueNo` 省略或为空时，服务端按组织 + 单据类型 + Asia/Shanghai 业务日期自动分配 12 位纯数字 `YYYYMMDD0001`（失败不回收，上限 9999）；
   - 若历史调用或既有集成测试显式传入非空单号，保持向后兼容，不破坏既有冻结测试契约。
2. **先领料申请、后按单出库**：
   - 前端新增出库单（`/wms/issues/create`）强制以“已提交 / 部分出库的领料申请”为必选前置步骤，不再提供跳过领料申请的自由新建入口；历史无关联申请的出库单继续保留 T3 只读查看兼容；
   - 后端保留 `materialRequestId` 可空以兼容历史数据与既有契约回归。

## 2. 本机可操作 v3 原型版本与证据
- 源文件：`D:\codex\_project\gmp\mes-demo\src\features\wms\WmsRequestIssueModalPrototype.vue`
- 精确 SHA256：`EB3DC37A10C3E063345D789C996A8374EEDE6B78246938B0698948FC9432C072`
- 5174 访问地址：
  - 领料申请 T2：`http://127.0.0.1:5174/#/wms/request-modal`
  - 仓管出库 T2：`http://127.0.0.1:5174/#/wms/issue-modal`
- 1440×900 实机截图证据：
  - [request_v3_1440.png](../../review/evidence/wms-t2-modal-prototype-20261210/request_v3_1440.png)
  - [issue_v3_1440.png](../../review/evidence/wms-t2-modal-prototype-20261210/issue_v3_1440.png)
  - [issue_v3_modal_1440.png](../../review/evidence/wms-t2-modal-prototype-20261210/issue_v3_modal_1440.png)

## 3. 核心业务闭环交互设计
- **领料申请 T2**：
  1. `申请单号` 只读提示“提交/保存时按日流水自动生成（YYYYMMDD0001）”；
  2. 选定生产指令后**自动带出该指令冻结处方的全部物料、规格、处方计划量及默认单位**，支持弹窗“调整数量”、移除本次不领的行或“重置为处方用量”；
  3. 底部右对齐提供 **`提交领料申请 → 保存草稿 → 取消`**，生产人员可一步提交给仓管（或先存草稿）。
- **仓管出库 T2**：
  1. `领料申请 *` 为必选前置项，`出库单号` 自动生成；选定后自动带出生产指令、生产批号、产品、产品规格及**需求配批明细表**；
  2. 明细表展示 `物料名称 / 规格`、`申请量`、`已发 / 待发量`、`分配物料批次与库位效期`、`本次出库量`、`单位`、`操作（配批出库 / 拆分批次）`；
  3. 点击“配批出库”打开居中弹窗：**仅展示当前物料已放行、可用（`RELEASED` + `AVAILABLE`）且有库存的批次**，按近效期（FEFO）优先排序并直接展示**效期、库位、可用量及本批已预留量**，仓管核对后填实发数量（不超过剩余待发量）。

## 4. 正式集成白名单（待批准 v3 原型后执行）
- 后端：`BusinessDocumentType.java`、`MaterialRequestService.java`、`WmsProductionService.java`（0 迁移、0 权限变更）
- 前端：`MaterialRequestDetailView.vue`、`IssueDetailView.vue` 及对应定向单元测试
