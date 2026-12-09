# 取样出库 A 方案产品经理阶段核查（2026-10-19）

**Feature:** INCOMING-SAMPLING-OUTBOUND-A-001  
**用户决策:** 取样出库＝待验原辅料批次按实际取样数量扣减库存，关联取样任务/明细。**G0 业务方向明确**，但不是任意出库 API/数据库方案与确切原型的最终批准。

## 标准门禁与已核对来源
已真实读取：`AGENTS.md`、`docs/development/MES_DEV_RULES.md`、`MES_TASKS.md`、`docs/PROJECT_BASELINE.md`、`business-product-manager/SKILL.md`、`business-product-design/SKILL.md`、`references/page-design-handoff.md`、`docs/ui/MES_PAGE_TEMPLATE_STANDARD_V2.md`、`docs/development/incoming-approved-chain-contract.md`、`docs/development/decisions/QC_OBJECT_ASSOCIATION_20261011.md`、`IncomingQualityService.java`、`WmsService.java`。已有产品经理草案 `docs/development/decisions/DCP-INCOMING-SAMPLING-OUTBOUND-001-PROPOSED.md`，其授权状态保持 PROPOSED。

## 提议的业务实现，不写入冻结状态机
- 继续沿用请验 → QC接收 → 取样任务 → 逐容器取样明细 → 检验样/留样 → 检验执行/结果 → 报告；不新建另一套质检单据，不增加通用库存调整入口。
- 取样执行页继承获批准方案与物料批次；逐容器保存实际取样量、取样点、来源库位/容器、取样人/时间、包装复封、样品分配。**保存草稿不扣库存**。
- 建议在**完成取样（既有受控签名动作）**时调用 WMS 内部受控服务：同一数据库事务锁定物料批次和源库位/容器，按已批准单位换算转换至库存基本单位，检查足额库存/组织、禁止负值，再插入逐明细不可变取样负向流水；与 QMS 取样完成一同提交或回滚。已成功完成的任务不得重复扣减。
- 可在 **BLOCKED/待验** 库存执行这一有界取样，不复用生产领料所需 RELEASED/AVAILABLE 资格。剩余库存仍待验、不可生产使用，QC结果/报告批准不会在这里触发QA放行。
- 以取样明细主键为来源幂等唯一键，必须防止同批并发扣减、重试重复扣减；签名失败、审计失败、库存不足、批次来源或单位异常均整事务回滚。
- 回退/更正不能物理删除或覆盖已完成流水；如果需要受控冲销，必须另外批准其业务权限和正向补录规则。旧已完成取样不自动追补库存扣减。

## 产品经理业务缺陷与分级
| Finding | 证据 | 严重度 / 后果 |
|---|---|---|
| SO-G2-01 | 本轮浏览器从 T2 选择任务到 T3 深链页面转场失败，同问题经过一次等待修正仍失败；日志 `mes-demo/evidence/sampling-outbound-20261019/checks.json` | HIGH：G2 不能签核，未继续盲改 |
| SO-G2-02 | `samplingOutboundModel.ts` 将样品量固定为千克/最多三位小数并使用千分整型；正式来料合同可能支持最多8位小数和批准单位换算 | HIGH：G3 必须使用受控 decimal 与主数据单位，不能按原型数值算法实施 |
| SO-G2-03 | 原型只有一个 `location`，未覆盖同批跨库位、容器分配、锁定源库存和负库存边界 | HIGH：真实库存扣减合同需要分库位/容器、每行来源、足额校验 |
| SO-G2-04 | 原型角色下拉仅演示显示角色，不等同实际授权和复签；browser=sessionStorage并非真实API/事务 | 有界原型限制；G4/G5 必须真实权限、签名和DB证据 |
| SO-G2-05 | 另一轮浏览器脚本的库存显示校验存在文本严格匹配多节点报错，不能计入通过；报告 `mes-demo/evidence/sampling-outbound-20261019/browser-results.json` | 测试选择器异常待复验，不据此断言扣减失败或成功 |

## 当前代码与受控阶段
- 原型源码：`D:\codex\_project\gmp\mes-demo\src\features\quality\SamplingOutboundPrototype.vue`、`samplingOutboundModel.ts`、`sampling-outbound.css`。
- 当前本机原型入口：`http://127.0.0.1:5174/#/quality/sampling-outbound/list`。展示独立浏览器会话构造数据，不修改真实 WMS/QMS 库。
- `npm run build`：本轮执行 **PASS**（vue-tsc + Vite），见 `mes-demo/evidence/sampling-outbound-build-20261019.log`；构建成功不代表浏览器交互和完整设计合格。
- G0：业务A已由用户确认，候选技术合同 DCP仍待冻结。
- G1：页面设计方案草案已存在，精确图稿/视觉复核仍未取得用户针对版本批准。
- G2：**REWORK_REQUIRED**，浏览器跳转阻断以及正式单位精度等差异待关闭。
- G3/G3.5：NOT READY；G4/G5：NOT RUN；**未新增正式API/DB迁移/权限或改动现有历史数据**。
- 禁止把本次 A 业务确认误记为“原型视觉/业务已批准”或“正式开发已完成”。

## 下一步复验
按现有 G1 方案限定修复 G2 缺陷，核对全部 T1 查询、T2 来源选择、T3 逐容器明细、未复封/超额/缺数错误、保存后库存不动、完成后一次扣减及刷新稳定；按 1440、1280、900、375 等要求截取同视口证据并运行完整 mes-ui-ux-audit。合格后提交**确切源码SHA、设计图与截图**供用户人工批准。之后产品经理补 G3 数据模型/交易时点/权限/数量精度/状态/DCP，生成 G3.5 交接包，Codex 仅做真实API/WMS库存流水集成，G5测试再核对每批原始证据、出库和检验报告。
