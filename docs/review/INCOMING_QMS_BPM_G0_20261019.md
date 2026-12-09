> **后续裁定（2026-10-19）：** 用户已确认 A，即从待验原辅料批次按实际取样量扣减库存并关联取样任务。下文原“取样出库待选A/B”的内容是本轮前历史G0证据；最新候选合同与原型见 `docs/development/decisions/DCP-INCOMING-SAMPLING-OUTBOUND-001-PROPOSED.md`、`docs/review/INCOMING_SAMPLING_OUTBOUND_A_G1G2_20261019.md`。完成时点与正式实现仍待具体原型批准。

# 来料质量全链产品经理 G0 / G1 设计审查（2026-10-19）

Feature: `INCOMING-QMS-BPM-20261019`。状态：**G0 局部可推进；“取样出库”DESIGN_CHANGE_REQUIRED / USER_DECISION_REQUIRED**。负责人：ChatGPT BUSINESS_PRODUCT_MANAGER（SELF-REVIEW），不是独立 QA 或用户批准。

## 已核实的业务权威与证据
- 本次真实读取：`AGENTS.md`、`docs/development/MES_DEV_RULES.md`、`MES_TASKS.md`、`docs/PROJECT_BASELINE.md`；`business-product-manager/SKILL.md`、`business-product-design/SKILL.md`、`references/g0-gate.md`、`references/end-to-end-ownership.md`。
- 冻结合同：`docs/development/incoming-approved-chain-contract.md`，`docs/development/decisions/QC_OBJECT_ASSOCIATION_20261011.md`。来料检验对象继续以 materialLotId 关联；后续通过 inspectionRequestId / sampleId 追溯，不增加独立绑定表。
- 实现事实：`backend/mes-qms/src/main/java/com/hospital/mes/qms/api/IncomingQualityController.java` 已有请验、取样、样品、检验任务、原始执行/结果、报告的独立命名操作；`frontend/mes-web/src/router/index.ts` 已有列表、新增、详情、执行页面；`IncomingListView.vue`、`IncomingDetailView.vue`、`IncomingFormFields.vue` 消费冻结 schema。
- 实测：前端 incomingModel / incomingDetailModel / IncomingFacts / IncomingReferencePicker 共 **22/22**，证据 `docs/review/evidence/incoming-product-flow-unit-20261019.log`。这不是完整真实业务验收。
- 用户新要求：请验单、取样单、**取样出库**、检验任务填写、检验报告。此处“取样出库”不在已读冻结合同及现有QMS controller中作为独立动作存在；不能将取样完成、样品接收或仓库物料发料误认为已完成取样出库。

## 岗位目标和页面结构（不重做已验收系统）
| 环节 | 主岗位与第一眼信息 | 页面模板 / 正式路由 | 核心输入与动作 | 结果与边界 |
|---|---|---|---|---|
| 请验 | 仓库请验员；待验批号、生产企业、生产批号、有效期、标准 | T1 / T2 / T3 `/quality/inspection-requests`、`/create`、`/:id` | 选择检验对象(materialLotId)→批准QC标准版本→数量/单位/件数/日期/优先级→保存草稿→提交；QC独立接收 | DRAFT→SUBMITTED→ACCEPTED；不能因保存草稿自动触发取样/QA放行 |
| 取样任务 | QC取样员；请验批次、方案、包装容器、数量、取样位置 | T1 / T2 / T3 `/quality/sampling-tasks`、`/create`、`/:id/execute` | 制定/批准方案、分派、开始、逐容器记录取样数量/复封/样品分配、完成签名 | 取样明细产生样品；数量与容器必须一致，取样结束不代表检验完成 |
| 样品接收 | QC样品管理员；样品编号、来源、数量、储存位置、交接状态 | T1 / T3 `/quality/samples`、`/:id` | 按已生成样品执行接收、留样或受控处置 | CREATED→COLLECTED→RECEIVED；不允许绕开取样任务直接新建来料样品 |
| 检验任务 | 检验员；检验样品、冻结检验项目、方法/上下限、未完成项 | T1 / T2 / T3 `/quality/inspection-tasks`、`/create`、`/:id/execute` | 指派、开始、逐项记录原始执行数据/仪器/时间、数值或文本结果、签名、提交复核 | 结果与执行及冻结标准绑定；FAIL必须保留并走OOS，不允许直接改PASS |
| 检验报告 | QC复核/批准人员；请验来源、每个必检项目的已复核结果及异常 | T1 / T2 / T3 `/quality/inspection-reports`、`/create`、`/:id` | 由服务器自动汇总结果→独立复核→批准签名→查看/打印 | DRAFT→REVIEWED→APPROVED；不允许手抄另一套检验结论；报告批准≠QA放行 |
| 取样出库 | **待确认业务岗位**；待明确出库的是原辅料库存还是已采集样品 | **未批准新页面** | 待定出库触发时点、数量/单位、库存流水、复核人、与取样记录的对应关系 | 不写新出库API/DB/权限，不伪造库存减少 |

## 可执行的追踪矩阵（产品需求 → 业务来源 → 页面 → 验收）
| REQ | 依据 | 页面/动作 | 验收场景 | 状态 |
|---|---|---|---|---|
| IQ-01 请验身份与QC接收 | incoming-approved-chain-contract §3 Request | inspection-requests/create/submit/accept | 正常请验、标准失效、重复提交、组织隔离、数量上限 | SOURCE_REVIEW；REAL_API未跑 |
| IQ-02 取样计划与逐容器执行 | §3 SamplingTask | sampling-tasks/create/execute/details/complete | 方案审批、人员分派、复封、数量守恒、签名失败回滚 | SOURCE_REVIEW；REAL_API未跑 |
| IQ-03 样品来源/接收/储存 | §3 Sample | samples/:id/receive/retain/dispose | 检验样/留样独立身份、接收前不得开始检验 | SOURCE_REVIEW；REAL_API未跑 |
| IQ-04 检验任务原始数据和结果 | §3 InspectionTask/TestExecution/ResultRevision | inspection-tasks/:id/execute、inspection-items/... | 必检项目齐全、数值精度、OOS/复检、审查独立性 | SOURCE_REVIEW；REAL_API未跑 |
| IQ-05 报告自动汇总与批准 | §3 Report | inspection-reports/create/review/approve | 缺项不得生成、结论不可手改、独立签名、历史不可覆盖 | SOURCE_REVIEW；REAL_API未跑 |
| IQ-06 取样出库 | 用户本轮要求，冻结合同缺少动作 | 未授权页面 | 确定库存归属/出库触发/扣减与否后设计 | **BLOCKED** |
| IQ-07 权限/版本/审计/QA边界 | incoming-approved-chain-contract §1,§3 | 所有状态动作 | 401/403/409/422、幂等、签名、QA独立放行 | SOURCE_REVIEW；REAL_API未跑 |

## G0 判定与产品经理决定
- BusinessGoal / Roles / Flows / Traceability / UserFirst：既有来料链有来源；保留正式合同，禁止“页面可点”代替业务闭环。
- RulesStatePermission / BrownfieldFit：现有请求→取样→样品→检验→报告可继续既有合同的**定向集成验证与缺陷修复**；独立“取样出库”未冻结，受影响的业务规则和库存影响必须阻断。
- ScreenBehavior / Efficiency：使用已批准 Global UI V2 T1/T2/T3，所有标签/输入同行；来源字段自动带出、主从关联不重复填写；不擅自重新设计。
- Epistemics：现有API/路由是FACT；独立取样出库缺失是CONFLICT；“应扣库存多少”不能由产品经理猜测。
- HandoffReady：**NOT READY**，不得生成冒称冻结批准的Codex实施包。
- G1/G2：新出库业务必须先有经产品经理审查的设计稿与可交互原型，用户确认精确版本/哈希后才可 G3/G3.5/G4；已验收既有页面仅做差异审查，不重新造界面。
- G5：真实登录角色、真实API/DB、全链状态与视觉审查未完成；不得标 ACCEPTED。

## 需用户裁定的唯一关键业务问题
**“取样出库”是从原辅料仓库按实际取样数量扣减物料库存，还是将已采集样品从样品库/暂存区出库交给检验室？** 两者的出库主体、单据、权限、库存流水和质量控制不同，不能互换。确认后再做最小受控DCP与原型，既有请验/取样/检验/报告合同不变。

## 写入边界
本轮只新增此产品审查记录、需求/追踪矩阵和责任状态；未改正式业务源码、迁移、权限、质量状态或用户数据。此前已验收功能状态不撤销。
