# 来料质量跨岗位：取样提交→仓管确认出库 G2 定向修正（2026-10-19）

**Feature:** INCOMING-QMS-CROSSROLE-002 / sampling handover. **状态：G2 REWORK IN PROGRESS／未获人工原型批准／G3–G5 不授权。** 本轮所有修改均在 mes-demo 隔离原型，未改正式 WMS/QMS、数据库、迁移、权限、电子签名或 Git 分支。

## 1. 业务决定与设计依据
用户已明确：QC 确认请验生成取样单与待样品检验任务；**检验人员在仓库实际取样并提交取样记录，不执行库存扣减；仓管员核对实际样品出库数量后，才一次性扣减对应待验物料批次的原库位库存。** 不能因任何环节成功而自动QA放行。最新设计待审批见 `docs/development/decisions/DCP-INCOMING-CROSSROLE-FLOW-002-PROPOSED.md`。

本轮实际读取：AGENTS.md、docs/development/MES_DEV_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md、BPM V2.5 与 business-product-design 规则、samplingOutboundModel.ts、SamplingOutboundPrototype.vue、现有获批准取样链。开始前 git 工作区已有独立未提交修改，已保护。

## 2. 授权与文件白名单
- `D:/codex/_project/gmp/mes-demo/src/features/quality/samplingOutboundModel.ts`：增加有界原型待仓库状态与 submitToWarehouse/confirmWarehouse 两个独立命令、相应来源事实、按任务及明细防重。
- `D:/codex/_project/gmp/mes-demo/src/features/quality/SamplingOutboundPrototype.vue`：检验员只可提交记录；仓管员只读检查批次/取样量后才能确认实际出库，完成后显示只读流水。
- 证据目录 `D:/codex/_project/gmp/mes-demo/evidence/incoming-crossrole-sampling-g2-20261019/`：修改前备份、SHA、构建与浏览器日志、截图。
- 正式 `hospital-pharma-mes` 仅本报告及 MES_TASKS.md 状态增量。正式项目 WMS 库存、QMS状态机、表结构、客户端权限均未更改。

## 3. 实际执行与检查
- `python evidence/incoming-crossrole-sampling-g2-20261019/patch.py`：成功，并保留两个源码修改前快照。
- `npm run build`：**exit0 PASS**，vue-tsc＋Vite完成；保留原有大 bundle 提示。
- `node evidence/incoming-crossrole-sampling-g2-20261019/browser.cjs`：**7/7 PASS**。检验员保存不扣库存、提交后状态 PENDING_WAREHOUSE 仍不扣减、仓管只读核对、独立仓管确认、0.200千克单次扣减、刷新持久与原型无正式API写入。独立浏览器会话的数据为构造场景，不是实际库存证据。
- 实际目视读取修改后 `01-sampler-submitted-1440.png`、`02-warehouse-completed-1440.png`：主业务顺序与回显可辨识，出库前125.000、出库后124.800，仍标待验。可见原型仍有独立简化侧栏，与完整MES菜单不一致，未达到完整G2视觉门禁。
- `node evidence/incoming-crossrole-sampling-g2-20261019/negative.cjs`：**0/1 FAIL**。首例期望空明细阻断时，校验显示了错误，但脚本随后读取尚未调用 writeStore 的 null sessionStorage，出现 `TypeError: Cannot read properties of null (reading 'issues')`。这是浏览器测试脚本**未初始化存储的测试工具错误**，不是已证明的负库存扣减/服务端异常；后续负向项未执行，保留原日志，未偷偷改断言声称PASS。需要单独修正测试工具取值语义并重新取得结果。

## 4. 产品经理必须继续关闭的阻断
| 编号 | 问题 | 当前状态 |
|---|---|---|
| PM-S01 | 原型固定使用“千克”且最大三位小数，正式系统需要引用物料批准单位与换算精度 | HIGH/OPEN；不能由当前JS数值模型推导正式DDL |
| PM-S02 | 来源库存仅有单一 location，真实同批多库位/多容器与并发锁/来源流水要求未完成 | HIGH/OPEN |
| PM-S03 | 页面仍是专用简化侧栏与角色下拉演示，未与原完整MES菜单以及真实服务器权限连接 | HIGH/OPEN |
| PM-S04 | 浏览器负向第一项测试工具错误，库存不足、越权与重试场景未获可核验证据 | HIGH/OPEN |
| PM-S05 | 当前模拟的仓管身份与实际电子签名/组织隔离/库存事务无关，只能证明原型交互分工 | G4/G5专用/NOT RUN |
| PM-S06 | QC确认同时生成取样单/待样品检验任务、收货一键自动请验、检验结果→报告等其他跨岗位流程仍未完成整链G2版本锁 | CR-01…08依旧 PROPOSED |

**G2状态：REWORK_REQUIRED，不是用户已批准原型。** 受影响新G3详细设计、G3.5 Codex无损交接、G4真实WMS库存扣减、G5真实接口/签名/审计/并发/库存回归均 NOT READY。已正式接入且 READY FOR ACCEPTANCE 的检验记录T1单独保留，不重做或篡改其历史终验状态。

## 5. 精确源码版本与下一步
- SamplingOutboundPrototype.vue SHA256：`87F4582D5413F125471F6CD9543A21F77D54C7C0F2E2230D2DFCB24163EBEF6B`
- samplingOutboundModel.ts SHA256：`F064537A875DF0A79B14081DA8E465789CCDCAE0060AC611DA9DCC43814B59EF`
- 当前入口：`http://127.0.0.1:5174/#/quality/sampling-outbound/QY-20261019-0121`，必须记住这是**独立示例原型，不写正式库存**。
- 下一轮在不放宽业务规则的前提下核实单位换算/多库位模型、恢复完整MENU/受控打印入口、负向与状态矩阵；产品经理先对照设计/原型从检验人员和仓管人员用户视角复验，完成后提交用户确认精确Vue SHA。没有新的人类原型批准，禁止把这次修正搬到正式库。

本轮没有提交/推送，保护之前的未提交文件和历史失败日志。
