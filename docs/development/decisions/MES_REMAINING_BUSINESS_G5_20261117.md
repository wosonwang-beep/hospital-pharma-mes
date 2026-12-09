# MES 剩余业务页面复核与 G5 收尾（2026-11-17）

状态：IN PROGRESS。用户指令：完成剩余业务页面复核与 G5 收尾，随后统一检查、提交、推送；明确不重新运行批次655生产流程或QA放行/签名。

## 基线与已读约束
- FINAL BASELINE v1.0.23；Global UI V2/T1–T6；MES_GLOBAL_UX_INTERACTION_20261102_APPROVED；MES_NO_DRAWER_INTERACTION_20261115_APPROVED。
- 已读取 AGENTS.md、docs/development/MES_DEV_RULES.md、MES_TASKS.md、docs/PROJECT_BASELINE.md、生产工艺直接实施授权、PC-only scope、最新 20261107 source-final G5 manifest、G5 remaining human acceptance、ui-ux-pro-max 及 mes-ui-ux-audit 技能。
- 所有检查只读；不写业务数据库、不修改角色权限、不创建/修改工艺或EBR模板、不重新签名/审批、不改 Flyway/API/状态机/权限/路由。

## 本轮允许的显示层改动
1. ProcessListView：把无名称记录的错误断言“未命名（历史工艺）”改为中性“工艺名称未维护”；当前 API 显示这些记录状态为 ACTIVE，不能从状态/数据推断为历史。
2. RoleDetailView：对已选但目录中已停用的权限，保留原权限代码和保存行为，同时利用既有 resource/action 映射显示中文业务释义；不授予、撤销或修改任何权限。
3. InspectionRecordOverview / inspectionIdentityFacts：数量展示去除无意义尾随零并分组；单位引用缺失用“单位信息暂不可读取”；样品/请验单/标准/单位ID显示带业务对象上下文；UTC时间戳按Asia/Shanghai显示北京时间日期，LocalDate原样保留。

## G5范围
- 生产工艺页按用户批准的 PC-only scope：1440/1280/900，不建立手机专属页面。保留 375 N/A 的原始批准记录，不能伪造覆盖。
- 角色、设备、字典、检验列表/详情按适用的 1440/1280/900/375 做真实浏览器只读复核；缺少真实检验记录时将详情状态标 NOT RUN，不造业务数据。
- 复用现有 7 角色 read-only G5 证据，不执行批次655生产或QA审批。
- 最新工艺 G5 30 张截图已逐图复看；需补齐 54 项全维度记录和 19 项 WCAG 结果。任何 NOT RUN、FAIL 都不能产生 READY verdict。
- Windows Narrator/真实读屏器测试会影响当前桌面语音输出；没有用户明确批准前不启动，保留为唯一人工授权门禁。

## Write scope
frontend/mes-web/src/views/process/ProcessListView.vue, frontend/mes-web/src/views/process/model.ts, frontend/mes-web/src/views/process/model.test.ts, frontend/mes-web/src/views/admin/RoleDetailView.vue, frontend/mes-web/src/views/admin/RoleDetailView.test.ts, frontend/mes-web/src/views/quality/InspectionRecordOverview.vue, frontend/mes-web/src/views/quality/inspectionIdentityFacts.ts, frontend/mes-web/src/views/quality/inspectionIdentityFacts.test.ts, G5 evidence/manifest and MES_TASKS.md. All other files are read-only.
