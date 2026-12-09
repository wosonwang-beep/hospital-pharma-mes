# Codex交接准备 — 受阻，暂不可执行正式 G4

**状态：G3 技术设计候选，G3.5 BLOCKED；本文件是交接草案而非开发启动指令。**

获用户确认的 G2 原型九文件精确 SHA256 及差异证据在 `g35-development-handoff-DRAFT.json`，对应前轮19/19原型检查与24张采集截图。

## 最终研发目标
1. 收货每批一键首次请验，成功变查看，无仓管质量标准输入；QC接收时冻结批准标准及计划。
2. QC确认同一事务产生取样单与 CREATED/未绑定样品检验任务；拒绝缺字段/重复。
3. 取样员提交真实实取记录不扣库存；仓管独立签名确认 SAMPLE_OUT 负向流水，按物料批/库位/容器/单位精确扣减一次，库存仍质量受控。
4. 样品 RECEIVED 后才能绑定待样品检验任务，后续只复用原检验执行、独立复核、报告审批/打印，不能把FAIL变PASS或替代QA。

## 不能跳过的工程合同
- 拟追加迁移仅在 `docs/development/INCOMING_CROSSROLE_V067_PROPOSED_DO_NOT_RUN.sql`，必须先读 MariaDB preflight 并核对真实历史，不得直接复制到 Flyway。
- 既有 `qms_inspection_request` QC标准非空，`qms_inspection_task.sample_id` 非空，必须通过受控新合同兼容，不能客户端假填。
- G3 设计文件：`docs/development/INCOMING_CROSSROLE_002_G3_DETAILED_DESIGN_DRAFT.md`；未完成冻结前Codex不得接手编写正式代码。
- 保留既有正式 `InspectionTaskListView.vue` / 正式收货源码以及现存本机未提交改动，禁止格式化整个项目、清理数据库、擅自提交/推送。

## G3/5验收门禁
- BLOCKER: G3 schema preflight must verify MariaDB historical duplicate INITIAL requests, existing FK/check and actual WMS ledger precision
- BLOCKER: Controlled warehouse SAMPLE_OUT transaction, multi-location/container locking and approved conversion still need exact production interface/role signature implementation and tests
- BLOCKER: Sample-less inspection task bind and original sampling completion compatibility need repository contract review
- BLOCKER: New crossrole screens require full mes-ui-ux-audit and G3 source-to-formal mapping validation
- BLOCKER: Currently 8080 real backend integration/permissions/DB write tests not run; no G5 evidence
- BLOCKER: G2 user approved the shown 9-file crossrole version, not new report editing or QC result/QA override
