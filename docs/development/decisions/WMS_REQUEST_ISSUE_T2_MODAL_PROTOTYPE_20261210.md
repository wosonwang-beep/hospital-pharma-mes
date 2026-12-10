# WMS 领料申请与出库单 T2 子列表居中弹窗改造 — 原型确认记录（v2）

状态：**APPROVED / FROZEN**（用户于 2026-12-10 13:26 明确回复“确认原型并集成”，锁定 v2 原型源文件与精确 SHA256 `6411FF09D3CB4B880A409FDAFC444C8526246329169EDE8E9323E5019C20B502`，允许正式迁入 `frontend/mes-web`）。

- 日期：2026-12-10（v2 更新：12:59）
- 权威依据：`FINAL BASELINE COMPLETE v1.0.23`、[DCP-WMS-REQUEST-INVENTORY-RETURN-001-APPROVED-SCOPE.md](../DCP-WMS-REQUEST-INVENTORY-RETURN-001-APPROVED-SCOPE.md)、[MES_GLOBAL_UX_INTERACTION_20261102_APPROVED.md](MES_GLOBAL_UX_INTERACTION_20261102_APPROVED.md)、[MES_NO_DRAWER_INTERACTION_20261115_APPROVED.md](MES_NO_DRAWER_INTERACTION_20261115_APPROVED.md)、[MES_WMS_SOURCE_SWITCH_20261206.md](MES_WMS_SOURCE_SWITCH_20261206.md)
- 模板：`T2`（普通新增/编辑业务页面），无抽屉（`a-drawer` = 0）

## 1. 本机可操作原型版本与证据（v2）
- 源文件：`D:\codex\_project\gmp\mes-demo\src\features\wms\WmsRequestIssueModalPrototype.vue`
- SHA256：`6411FF09D3CB4B880A409FDAFC444C8526246329169EDE8E9323E5019C20B502`
- 5174 访问地址：
  - 领料申请 T2：`http://127.0.0.1:5174/#/wms/request-modal`
  - 出库单 T2：`http://127.0.0.1:5174/#/wms/issue-modal`
- 1440×900 实机截图证据（v2）：
  - [request_t2_v2_1440.png](../../review/evidence/wms-t2-modal-prototype-20261210/request_t2_v2_1440.png)
  - [issue_t2_v2_1440.png](../../review/evidence/wms-t2-modal-prototype-20261210/issue_t2_v2_1440.png)
  - 弹窗证据：[request_t2_modal_1440.png](../../review/evidence/wms-t2-modal-prototype-20261210/request_t2_modal_1440.png)、[issue_t2_modal_1440.png](../../review/evidence/wms-t2-modal-prototype-20261210/issue_t2_modal_1440.png)

## 2. 按用户反馈更新后的页面结构与交互锁定要点
1. **标题栏**：仅显示 `新增领料申请` / `编辑领料申请` 或 `新增出库单` / `编辑出库单`，不含副标题、不含返回链接。
2. **主表区（按用户 2026-12-10 标注更新）**：
   - 展示 `产品`、**`产品规格`**、**`生产批号`**（随所选生产指令自动带出，只读展示）；
   - **移除**技术性字段 `冻结处方（快照 ...）` 的前端展示（后端快照绑定逻辑保持不变）；
   - 保留 2026-12-06 批次/领料申请切换代次防串单逻辑。
3. **子列表区**：
   - 主页以只读摘要表格展示明细，标题栏右侧放置 `＋ 添加申请物料` / `＋ 添加出库明细`；
   - 新增与编辑均通过居中 `<a-modal>` 完成，弹窗内标签与控件同行，底部固定 `确定 → 取消`；
   - 已保存受控行显示“已保留”不可物理删除；未保存行可经居中确认弹窗移除；弹窗操作保留主表未保存输入。
4. **底部操作栏（按用户 2026-12-10 标注更新）**：
   - **移除**“受控操作”卡片标题与“操作原因 *”人工输入框；
   - 底部仅保留简洁操作栏，右对齐 `保存领料申请 → 取消` / `保存出库单 → 取消`；
   - 正式集成时前端在提交新建/编辑接口时自动生成有业务意义的默认审计原因（如 `新增领料申请` / `编辑领料申请` / `新增出库单` / `编辑出库单`），后端审计与冻结 API 契约不变（0 后端/迁移修改）。

## 3. 正式集成白名单（待批准后生效）
- 仅修改 `frontend/mes-web/src/views/wms/MaterialRequestDetailView.vue`、`frontend/mes-web/src/views/wms/IssueDetailView.vue` 及对应定向单元测试；不修改后端、API、权限、迁移或已冻结数据。
