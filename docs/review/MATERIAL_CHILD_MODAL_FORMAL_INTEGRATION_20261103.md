# 物料编辑页子列表弹窗 — 正式 Vue 集成与定向回归（2026-11-03）

**结论：G3.5 有界源/字段/API映射核对完成；G4 代码集成完成且定向验证通过；完整 G5 / 人工验收仍 NOT RUN。** 不将隔离 API 夹具冒充真实 MariaDB 写入或系统级验收。

## 设计与冻结证据
- 用户明确批准 `MaterialChildListsUX.vue` 源码 SHA256 `4B25E76B653B57039EF821B44EC865AC3EFB37276C12B2532239821C43717E8C`（本机实际哈希核对一致）。
- [DESIGN LOCK](../development/decisions/MATERIAL_CHILD_LIST_MODAL_DESIGN_LOCK_20261103.md) 已记录批准原话、源哈希、交互/字段/API/权限/白名单；旧 [预检](../development/decisions/MATERIAL_CHILD_LIST_MODAL_G35_PREFLIGHT_20261103_DRAFT.md) 保留为历史状态。
- 原型：`D:\codex\_project\gmp\mes-demo\src\features\materials\MaterialChildListsUX.vue`，Vue 3 + Ant Design Vue；移植仅复用其弹窗操作与布局，不将内存样例/权限假数据带入正式系统。

## 实施文件（仅本次允许的两个生产组件）

| 文件 | 实施内容 | 当前 SHA256 |
| --- | --- | --- |
| `frontend/mes-web/src/views/master/MaterialConversions.vue` | 列表下展开表单→居中新增/编辑弹窗；原/目标单位、因子、重复/正数校验；保留 GET/POST/PUT、分页、搜索、幂等、权限；取消脏草稿确认、错误/409保值、API保存后刷新该子表；窄屏自适应 | `2F202DA2F801750A600C1BAEA06170C6EB4721DDA416C9EEBE9762C48723EECB` |
| `frontend/mes-web/src/views/master/MaterialSuppliers.vue` | 行内编辑→全只读表格+居中新增/编辑弹窗；合格供应商/厂家/资格只读/关系有效/首选/截止日期；整份关系清单 PUT 原子保存、撤销确认保留历史、首选唯一和409草稿/幂等恢复；权限与窄屏适配 | `5B448809C93F6669B9B28125DB9761BDAA8D5C2D2850CE4499CC698437B5F94F` |

原始基线的两个组件已被有界替换，其原 SHA 存在于 G35 预检文件。父页 `MaterialDetailView.vue` 为既有其他未提交改动，本任务没有修改它或其他应用业务文件。已批准的基础资料自动维护原因继续使用；未变更 API、DTO、权限、SQL、迁移、审计、现有物料供应商冻结来源机制。

## 验证事实

| 门禁 | 结果 | 限制 |
| --- | --- | --- |
| 正式 Vue `npm run typecheck` | PASS / exit 0 | 仅静态类型 |
| 定向 `vitest --run src/master/material.test.ts src/master/resources.test.ts` | PASS / 2 套件 12 项 | 前端模型单测 |
| 正式 `npm run build`（最终版） | PASS / exit 0 | 既有较大 chunk LOW 提示 |
| 本机 Chrome 真实 5173 Vue 页面，隔离 `/api/v1/**` | 定向 PASS / exit 0，7 次 API 形状写请求 | **非真实 8080 / DB 写入** |
| 两子表新增/编辑、取消脏值确认、切换唯一首选、撤销仍保留历史 | 定向 PASS | 见脚本及截图 |
| HTTP 409 供应商弹窗保留当前输入，次次请求使用新的幂等键重试成功 | 定向 PASS | 409 为隔离响应 |
| 物料主表未保存名称保持 | 定向 PASS | 编辑页面真实 Vue，API 隔离 |
| 无更新权限后进入 T3 详情，两个新增入口不可见 | 定向 PASS | 权限隔离夹具 |
| 1440/1280/900/375 页面、单位弹窗 DOM 边界 | PASS / 四宽无文档横向溢出 | 仅本次路径和状态 |
| 375 供应商弹窗宽度 | PASS / left 16、right 359、宽 343 px | 修复前发现固定宽度超出视口 |
| 完整九维 UI UX/19 WCAG/键盘/长文本/全状态证据矩阵 | NOT RUN | 不可标 G5 PASS |
| 正式 8080 + MariaDB 实际保存回读、冲突、权限负例 | NOT RUN | 不使用已有业务数据做写入夹具；需后续隔离真实联调 |

证据：`docs/review/evidence/material-child-modal-formal-20261103/`，有4宽正式页面及单位弹窗9张图（含375供应商弹窗），`material-modal-regression.cjs` 是在本机 Chrome/Playwright 执行的脚本；脚本使用 API 格式夹具，不改真实业务库。截图中消息提示短时残留属 Ant Design 动画，主操作、字段和可见性独立复核。

## 代码保护与剩余项
- 执行前核对 Git 状态：两个正式目标组件没有其它未提交改动，既有父页和其它项目未提交内容保留；单一 main 工作区，不建 worktree。
- `git diff --check` 对本轮两个组件及任务记录退出0；正式两个组件无新增后台契约。
- 本次不提交、不推送、不部署，不宣称数据库已验证或整个基础管理已验收。
- 下一阶段为**真实 5173/8080 + MariaDB 隔离事务回滚**，覆盖现有后端相关集成、真实权限/409、前端视觉与键盘/无障碍全矩阵，形成完整 G5 证据；用户最终确认后才能记为 ACCEPTED。
