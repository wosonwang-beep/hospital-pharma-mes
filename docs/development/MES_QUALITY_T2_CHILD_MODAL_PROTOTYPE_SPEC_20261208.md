# 原辅料收货与质量命令 T2 子表居中弹窗原型及 FLOW-02 报告来源映射说明（2026-12-08）

- **状态**：**`PENDING HUMAN APPROVAL`**（待人工审阅并批准精确源码 SHA256 后，方可集成至正式 `frontend/mes-web`；严格遵守 `MES_DEV_RULES.md` §2A）
- **依据**：
  - `FINAL BASELINE COMPLETE v1.0.23` 及批准 DCP；
  - `Global UI Design System V2`、`MES_PAGE_TEMPLATE_STANDARD_V2.md`（T2/T3）；
  - [MES_GLOBAL_UX_INTERACTION_20261102_APPROVED.md](decisions/MES_GLOBAL_UX_INTERACTION_20261102_APPROVED.md)（普通 T2 仅保留标题；嵌套子表新增/编辑一律采用居中弹窗；按钮序：主操作在左 → 辅助在右 → 危险最后；水平标签控件同行；保护父单未保存编辑）；
  - [MES_NO_DRAWER_INTERACTION_20261115_APPROVED.md](decisions/MES_NO_DRAWER_INTERACTION_20261115_APPROVED.md)（禁止 `a-drawer`）；
  - [MES_DESKTOP_ONLY_SCOPE_20261204_APPROVED.md](decisions/MES_DESKTOP_ONLY_SCOPE_20261204_APPROVED.md)（仅桌面端 1440 / 1280）；
  - [MES_QUALITY_INBOUND_REMEDIATION_20261208_APPROVED.md](decisions/MES_QUALITY_INBOUND_REMEDIATION_20261208_APPROVED.md)（`QM-H12` 保留至 §2A 原型审批）。

---

## 1. 原型清单与精确源码哈希（`mes-demo` 端口 `5174`）

| 原型标识 | 本地预览地址 | 精确源码路径 | SHA256 | 适用模板与边界 | 状态 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `QM-H12-RECEIPT` | `http://127.0.0.1:5174/#/wms/receipt-line-modal` | `D:/codex/_project/gmp/mes-demo/src/features/wms/ReceiptLineModalPrototype.vue` | `82d91c63daee80bd8e5918ed1dacd022566f846504dc069f994efc7c9d1fb633` | T2；对应正式 `ReceiptLiveView.vue` 收货明细行居中弹窗改造 | `PENDING HUMAN APPROVAL` |
| `QM-H12-QUALITY-ARRAY` | `http://127.0.0.1:5174/#/quality/array-modal-prototype` | `D:/codex/_project/gmp/mes-demo/src/features/quality/QualityArrayModalPrototype.vue` | `f36f97386fb379d37891ee748aee60d964e763f4feec48899665d5bf945bc4d8` | T2；对应正式 `IncomingFormFields.vue` 嵌套数组项居中弹窗改造 | `PENDING HUMAN APPROVAL` |
| `FLOW-02-REPORT` | `http://127.0.0.1:5174/#/quality/inspection-report-reference` | `D:/codex/_project/gmp/mes-demo/src/features/quality/InspectionReportPrototype.vue` | `ec5485b126dd2498a9d81031c35a545bb689334dfc5438d24b0678a513c95e68` | T3 只读报告三列版式（视觉样式已于 2026-12-04 冻结批准，源码未动） | `VISUAL DESIGN APPROVED / FROZEN`（来源缺口见第 4 节） |

- 原型路由注册文件：`D:/codex/_project/gmp/mes-demo/src/PrototypeRoot.vue`（SHA256 `878255025aadfad40620ed7e90b708e8bfb55f22ce4d29d45f187dd97a36f6e7`），仅追加两个独立 hash 路由，零改动既有已批准原型。
- 原型业务数据词法核查：`python tools/check_business_seed_payload.py private-data-audit/quality-inbound-remediation-20261208/prototype-business-payload.json` → **`pass: true, violations: []`**（采用有意义医院制剂辅料数据 `药用甘油`、`羟丙甲纤维素`、`SH202612080001`、`QY202612080001`，零 `Demo/Test`/占位符/UUID 业务号）。

---

## 2. 原型 1 设计标注：`ReceiptLineModalPrototype.vue`（原辅料收货单明细行居中弹窗）

1. **T2 标题区（普通单据标题唯一原则）**：
   - 仅保留页面标题 `新增原辅料收货单`（脏态时右侧显示橙色 `有未保存修改` 标签），无副标题、无解释文案、无页头返回链接。
   - 右侧动作栏严格按 `保存收货单`（主按钮在左）→ `取消`（次按钮在右）排列。
2. **主表「基本信息」**：
   - 2 列栅格，全部采用 `96px` 右对齐水平标签 + 控件同行布局（收货单号、供应商、采购单号、送货单号、收货仓库、运输检查），零上下堆叠。
3. **嵌套子表「物料明细」**：
   - 取消正式页现有的表内多行编辑/卡片展开模式，收敛为清晰只读摘要表（序号、物料名称、物料批号、供应商批号、收货数量与单位、包装件数与规格、存放库位、有效期至、到货检查 5/5 摘要、操作：编辑 / 移除）。
   - 卡片右上角提供主操作按钮 `+ 新增物料明细`。
4. **居中弹窗（`<a-modal centered :width="780" :mask-closable="false">`）**：
   - 新增/编辑同一居中弹窗，支持完整字段校验（物料必填、批号防重、数量 > 0、件数正整数、有效期不早于生产日期），校验失败顶部展示错误摘要并保留输入，取消/Esc 不影响父单已有修改。
   - 弹窗内全部 2 列水平标签/控件同行对齐；到货检查 5 项复选框跨双列横向排布。
   - 自定义 `#footer` 严格遵守 `确定`（主操作在左）→ `取消`（辅助在右）。
5. **父单未保存保护与删除二次确认**：
   - 移除明细行弹出危险确认（`确认移除` 危险态 + `取消`）；存在未保存修改点击取消弹出确认框保护编辑（`继续编辑` 主操作 + `放弃修改` 危险态）。

---

## 3. 原型 2 设计标注：`QualityArrayModalPrototype.vue`（`IncomingFormFields` 数组项居中弹窗）

1. **适用范围**：替代正式 `IncomingFormFields.vue` 中所有 `scalarType === 'array'`（如 `SamplingDetailCommand` 取样明细行、生产质量计划规则数组项等）的行内堆叠 `.array-row` 表单块。
2. **结构与交互**：
   - T2 标题栏仅保留 `取样执行录入` + 单号标签 + `保存取样记录` → `取消`。
   - 上方只读上下文卡片显示单一 `检验对象`（物料名称 / 批号）、关联请验单、计划取样量与上限件数、实时汇总已录数量与件数。
   - 下方「取样明细」只读汇总表展示来源库位、来源容器、取样件数、取样量与单位、取样工具、取样部位说明及行操作（`编辑` / `移除`），右上角 `+ 新增取样明细`。
   - 点击新增/编辑打开居中弹窗（`<a-modal centered :width="680" :mask-closable="false">`），水平标签同行、完整表单校验、自定义 `#footer` `确定` → `取消`，并校验总件数不超过请验/计划上限。

---

## 4. `FLOW-02` 检验报告三列版式源码级字段映射结论（无猜测、无隐式新增字段）

本轮已基于正式后端源码完成 `MES_INSPECTION_REPORT_REFERENCE_SPEC_20261204.md` 遗留来源缺口核查：

| 样张字段 | 源码实核结果 | 正式接入约束 / 需拍板项 |
| :--- | :--- | :--- |
| 报告编号、名称、批号、项目与标准、实际结果、结论、检验者、复核者 | 现有 `qms_inspection_report` / `qms_finished_inspection_report`、冻结 `specification_snapshot_json`（`V079`）、`TestExecutionRow.performedBy`、`TestResultRevisionRow.recordedBy`、`ProductionTestReviewRow.reviewedBy` 与 `md_material` / `md_product` 均有明确来源 | 可直接按冻结语义投影展示，禁止用 `generatedBy` 替代检验者或用报告审批人替代逐项复核人 |
| 产品规格 / 原料规格与包装 | `MaterialEntity.specification` / `packSpec` / `packUnitId`、`ProductEntity.specification` 及 `batchFact.processSnapshot` 存在 | 接入时须读取批次/物料批历史快照而非实时主数据，不得将样张包装材质硬编码 |
| **机构名称（抬头）** | `md_organization` 存在组织主数据，但当前报告只读投影 DTO 未携带 `organizationName` | 若需展示真实机构名称，需通过有界只读投影补出（不改动写模型） |
| **生产车间** | 实查 `backend/mes-production`、`prod_main_batch`、`ProductionOrder` 源码：**冻结模型无 `workshop` 字段** | **DESIGN CHANGE REQUIRED**（若需展示车间，必须经正式设计变更定义字段来源；不得猜值或硬编码） |
| **【性状】/【鉴别】/【检查】项目分组** | 实查 `backend/mes-qc` 源码：`qc_specification_item` 仅含 `itemCode`/`itemName`/`valueType`/`unitId`/`lowerLimit`/`upperLimit`/`acceptableText`/`methodCode`/`methodVersion`/`requiredFlag`，**无 `itemGroup` 分组列** | **USER DECISION REQUIRED**：选项 A——正式报告直接按平铺三列「检验项目 / 标准规定 / 检验结果」呈现（零库表变更，可立即进入接入设计）；选项 B——批准新 Design Change 为 `qc_specification_item` 增加可选分组字段后再分组呈现（禁止按项目名正则猜组） |
