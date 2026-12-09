# 取样出库 A｜产品经理 G1/G2 设计与原型证据（2026-10-19）

**状态：G1设计说明及隔离原型已产出，G2浏览器定向场景已通过；完整UIUX审查/具体原型人工确认仍 PENDING。G3冻结/G3.5交接/G4正式开发/G5真实集成均 NOT AUTHORIZED/NOT RUN。**

## 业务决定与批准边界
用户已明确确认 A：从待验原辅料批次按实际取样量扣减库存，并关联取样单。**未批准**特定取样完成时点、WMS事件代码、正式数据库迁移或此版原型源文件。候选详细合同见 `docs/development/decisions/DCP-INCOMING-SAMPLING-OUTBOUND-001-PROPOSED.md`，不得修改历史已批准QMS/WMS状态机。

## 本轮真实读取的来源
`AGENTS.md`、`docs/development/MES_DEV_RULES.md`、`MES_TASKS.md`、`docs/PROJECT_BASELINE.md`、`docs/ui/MES_GLOBAL_UI_DESIGN_SYSTEM_V2.md`、`docs/ui/MES_PAGE_TEMPLATE_STANDARD_V2.md`、`docs/development/incoming-approved-chain-contract.md`、`docs/development/decisions/QC_OBJECT_ASSOCIATION_20261011.md`、QMS `IncomingQualityController` / `IncomingQualityService`、WMS `LedgerEntity` / `WmsService`、`business-product-manager`、`business-product-design`、`mes-ui-ux-audit` 与 `ui-ux-pro-max`。

## 双重设计交付（同一 DCP）
- **G1设计说明：** DCP 的「T1/T2/T3页面及设计锁」「状态/权限/数据/接口差异」「验收矩阵」，源规格 `product-spec.json`、`rtm.json`，设计任务包 `UI_UX_TASK.md`、`PRODUCT_DESIGN_TASK.md`（完整相同规格附录）。
- **G2交互原型：** 本机 `mes-demo` Vue3 + TS + Ant Design Vue，路径 `http://127.0.0.1:5174/#/quality/sampling-outbound/list`。列表T1、来源选择T2、取样执行及扣减预览T3。**所有数据仅保存在浏览器 sessionStorage，不连接正式接口**。
- **截图：** `mes-demo/evidence/sampling-outbound-20261019/` 下 01-list-1440.png, 01-t1-list-1440.png, 02-create-1440.png, 02-t2-select-1440.png, 03-t3-before-1440.png, 04-t3-filled-1440.png, 05-confirm-dialog-1440.png, 06-completed-1440.png, 07-validation-error-1440.png, 08-completed-1280.png, 08-completed-375.png, 08-completed-900.png, failure.png；截图为浏览器真实渲染，图中业务数值是构造场景，不是医院正式库存数据。

## 当前源码版本（SHA256）
- `src\features\quality\SamplingOutboundPrototype.vue`: `efdab8a9d1494e8c7b0b733a7c16bf945e5ceff7d0debcbbdef0b329812eef75`
- `src\features\quality\samplingOutboundModel.ts`: `03793393eecddb1b2330d5cebfe7cde88f7e516edf49a0f308bfeacadd8d1792`
- `src\features\quality\sampling-outbound.css`: `20f4c6b16175adb8ef9f79650a6b78fb0987c890529c1684b530351429a3acf1`
- `src\PrototypeRoot.vue`: `2d8316c4d1d6a282235dfe7638c528a98395392f6ab1c8dcd916e150ded20a35`


## 已运行验证
- 统一产品规格校验 `validate_spec.py` exit0，RTM校验 `validate_rtm.py` exit0；责任账本 `validate_ownership.py` exit0。结构校验不代替业务验收。
- 原型 TypeScript/Vite `npm run build` exit0；既有 bundle 大文件体积警告仍在。
- 浏览器正常链：**11/11**，T1查询重置、T2选择任务、逐容器取样、保存不扣减、一次扣减0.200kg（125.000→124.800）、完成后只读及刷新防重复、样品分配不平衡阻断、1280/900/375页面无整体横溢、无JS错误和正式API写入。
- 浏览器负向链：**4/4**，库存不足不扣减、只读岗位隐藏动作、版本冲突保留输入、浏览器存储失败不假报成功。
- ui-ux-pro-max八组知识检索已运行并保存 `mes-demo/evidence/sampling-outbound-20261019/knowledge/`，实际读取截图并修正路由重叠、900px基本信息布局、窄窗口表格滚动提示。
- **未运行**真实WMS负向库存流水、跨组织/签名/审计故障回滚、同批并发事务、单位换算精度、完整九维视觉清单/每张截图签核、5173/8080完整链。角色选择仅是原型表现，不是正式后端RBAC。

## 产品经理自审仍未关闭项
1. 当前原型为 G1/G2候选，需用户针对上述源文件版本/截图明确确认，不能自动冻结。
2. 完整九维 UIUX/WCAG矩阵与对抗式二次复核未全覆盖；不可称 `PASS FOR PROTOTYPE`。
3. WMS负向取样事件类型、来源唯一键、跨库位/容器余额、单位精度与QMS完成事务边界待G3详细设计批准；不允许借用普通库存调整或生产发料。
4. 原型中的 `CYCK-` 编号是展示用记录号，正式编号与数据库列/索引必须单独核定；历史已完成取样不自动追补扣减。

## 下一步
用户确认确切 G2版本 → 产品经理关闭UIUX剩余项并记录确认 → G3详细设计与DCP批准冻结 → G3.5生成可核验交接包 → Codex仅在已确认Vue原型基础上接入既有QMS取样完成和WMS受控负向流水 → G5真实MariaDB/HTTP/角色/签名/并发/报告链测试 → 用户最终验收。**本轮没有修改正式业务代码、Flyway、权限或正式数据库，也没有Git提交。**
