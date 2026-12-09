# 生产质量计划弹窗原型说明

状态：PENDING HUMAN APPROVAL；不是正式页面验收。准确版本SHA256：`94989ecd227be3455a607423c4d7de1b79e7bd57c742c6b6200f4eaf843383ab`。逐文件hash及原始源码副本见`private-data-audit/quality-plan-presentation-fix-20261206/prototype-source-hashes.json`与`prototype-source-snapshot/`。

入口：http://127.0.0.1:5174/#/quality/production-plan-layout 。`?filled=1`为已填写场景，追加`&failSave=1`为首次本地保存失败；`?readonly=1`为只读。切场景需刷新，hash参数不是业务路由。所有提交仅内存反馈，不访问API/数据库。

## 结构与标注

沿Global UI V2普通T2：标题单独呈现；计划信息、规则表、操作原因及提交/取消顺序。256px侧栏/64px顶栏，桌面1440与1280；主区24px边距，卡片20px内距。两列表单，112px右对齐标签、12px标签控件间距、16px行距。规则表集中展示编码/范围/关系/阈值/时点/操作；点击添加或编辑打开960px居中弹窗，九项字段后为预期/实际表达式两列；确认前不修改父draft，取消丢弃弹窗修改并保留父draft；有修改需确认。按钮确认→取消，危险移除在行末并确认。无侧抽屉、无行内编辑。

## 现有合同映射

父页对应ProductionPlanCreate/Edit的mainBatchId、qcSpecificationVersionId、balances及reason。规则对应ProductionBalanceDefinition：balanceCode、basis、operationCode、materialId、unitId、formulaExpr、toleranceLow/High、checkPoint。dslVersion固定1留在数据模型，不显示。安全表达式复用现有表达式类型/校验，不执行JS/SQL/SpEL。实际集成必须继续使用正式commandBody剔除可选空值、真实引用筛选/服务端验证及原签名/草稿/权限，不把内存演示保存当成API验证。

原型仅有界定义规则；如OPERATION或OPERATION_COMPLETE，现有后端要求operationCode非空且≤80，普通schema允许可选文本≤1000，原型保持此条件约束，不改任一合同。复杂表达式最大64节点/8层，未完成全状态验证。

## 数据来源与边界

假定草稿HYTEA-20261206-001、喉咽茶合剂100ml/瓶、400000mL（4000瓶）；不是实际DEV指令。产品2、标准1419及INPUT_MATERIAL_BALANCE定义来源为已有指令655冻结计划666；仅复用定义身份，未复制批准/签名/检验结果。预期ISSUE/实际CHARGE、kg、±0.5%为规则定义而非伪造实测。批号沿现有手工输入合同，未自动分配。provenance与完整payload、检查结果在本轮证据，业务字段不夹带数据集身份。

## 已观察及未完成

本地添加后可见规则行、重复编码提示、取消保留父页、本地失败后重试与只读状态已有截图。完整矩阵在prototype-coverage.json；复杂表达式、键盘/焦点/导航、全部校验及最终版本所有状态重拍未完成。构建通过不构成PASS FOR PROTOTYPE。当前仅供具体设计审阅，完整G2证据补齐与准确版本人工批准后才允许正式集成。
