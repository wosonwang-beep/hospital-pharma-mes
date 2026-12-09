# 原辅料收货与质量命令 T2 子表居中弹窗原型批准与正式集成设计锁（2026-12-08）

- **状态**：**`APPROVED / FROZEN FOR FORMAL INTEGRATION`**
- **批准时间**：`2026-12-08 23:10:52 +08:00`（用户针对明确列出的 1440/1280 原型验收结果与精确 SHA256 回复「确认。」）
- **同时确认事项**：
  1. 本次有界质量与入库修复（`V079` + 后端 17 文件 + 前端 20 文件 + 真实 `5173/8086` 32 图 `audit-manifest-formal-5173.json` 校验通过）经用户确认记为 **`ACCEPTED`**；
  2. 以下两套 `mes-demo`（`5174`）§2A 原型经精确源码 SHA256 冻结批准，授权正式集成至 `frontend/mes-web`；
  3. `FLOW-02` 检验报告三列版式接入因用户尚未明确选定「选项 A（平铺三列、零库表变更）」或「选项 B（Design Change 增补 `workshop`/`itemGroup`）」，保持 **`USER DECISION REQUIRED`** 暂停，不猜选、不隐式改库表。

## 批准的精确原型源码与目标正式文件

| 原型标识 | 预览地址 | 批准源码路径 | 冻结 SHA256 | 正式集成目标 | 原型审计清单 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `QM-H12-RECEIPT` | `http://127.0.0.1:5174/#/wms/receipt-line-modal` | `D:/codex/_project/gmp/mes-demo/src/features/wms/ReceiptLineModalPrototype.vue` | `82d91c63daee80bd8e5918ed1dacd022566f846504dc069f994efc7c9d1fb633` | `frontend/mes-web/src/views/wms/ReceiptLiveView.vue`（T2 新建/草稿编辑页） | `audit-manifest-prototype-5174.json`（`PASS FOR PROTOTYPE`，8/8） |
| `QM-H12-QUALITY-ARRAY` | `http://127.0.0.1:5174/#/quality/array-modal-prototype` | `D:/codex/_project/gmp/mes-demo/src/features/quality/QualityArrayModalPrototype.vue` | `f36f97386fb379d37891ee748aee60d964e763f4feec48899665d5bf945bc4d8` | `frontend/mes-web/src/views/quality/IncomingFormFields.vue`（数组项渲染） | `audit-manifest-prototype-5174.json`（`PASS FOR PROTOTYPE`，8/8） |

## 集成硬边界
- 严格保留全部后端 API、DTO、权限码、乐观锁、`number-reservations` 自动赋号、`sourceFor` 生产企业匹配、电子签名与未保存离开保护；零后端/数据库迁移。
- 严格遵守 `MES_GLOBAL_UX_INTERACTION_20261102_APPROVED.md`（普通 T2 标题唯一无副标题/页头返回链接、居中弹窗新增/编辑嵌套子表、按钮序主操作左 → 取消右 → 危险最后、水平标签同行、保护父单未保存编辑）与 `MES_NO_DRAWER_INTERACTION_20261115_APPROVED.md`（零 `a-drawer`）。
- 保留既有停止边界（R10、批次 `655`、Q01 处方原型），不提交/推送 GitHub。
