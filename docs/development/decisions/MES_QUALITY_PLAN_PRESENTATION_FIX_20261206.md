# 质量计划引用与显示修复锁

来源：用户要求“修复问题”，承接QD-UI-01–03及既有PI09；实读AGENTS/MES_DEV_RULES、当前MES_TASKS/PROJECT_BASELINE、前轮质量保护报告、全局普通T2交互批准与生产质量字段/现有引用实现。v1.0.23及有界补充、Global UI V2/T1–T6保持。非布局重设计：恢复普通新增/编辑仅标题；技术常量dslVersion继续入参但不显示为可编辑业务字段；引用名称复用已获授权GET，保留状态过滤及权限，不放宽DRAFT/产品门禁。

本轮先诊断403实际来源及当前引用缺名；不假定两者同根因。mainBatchId=582已RELEASED，不属于新计划DRAFT候选，前轮带该查询参数仅为已有记录只读观察，不作为可新增有效场景。真实修后有效场景优先使用现有DRAFT指令；不创建/保存质量计划或编造检验值。未知/无权限/状态不符的引用不得假装有效选项。

诊断白名单补充：api/http.ts可暂时在403分支记录请求路径（不含query、header、body或token），只用于定位实际请求；保留修改前副本，定位后完全恢复，此诊断不作为业务修复发布。

根因与直接依赖补充：实际403为ReadReference产品空值''发送/products/，该文件加入白名单，仅阻止空值发请求，保留有效ID行为。已恢复诊断http.ts。Picker针对已有mainBatchId缺名使用既有单条GET读取，不改变候选分页/状态筛选；缺名回退与GET失败均保留ID，不冒充可选记录。固定dslVersion在表单渲染层跳过，原初始值/commandBody仍保留。读操作不涉及schema变更。

为完成剩余长表单/子表弹窗的可审阅交付，扩展至独立mes-demo原型：已读该目录AGENTS。仅新增src/features/quality/plan/QualityPlanPrototype.vue及局部表达式组件/内存metadata，PrototypeRoot.vue增加单一路由分支；原型源码副本/hash保留在本轮证据。生产质量计划字段沿正式合同，规则编辑复用既有安全表达式类型，不连接任何API/DB。该具体原型状态PENDING HUMAN APPROVAL，未经源码hash确认不迁入正式项目。父页draft、规则添加/编辑/取消、验证、重复编码、服务失败恢复、只读及未保存离开行为均需交付。继续共用原13:00–13:30预算，不另开批规避。

写白名单：quality/{ProductionQualityDetail,IncomingReferencePicker,IncomingFormFields,QualityCommandForm}.vue及productionQualityModel.ts中本次标签/固定值呈现；必要独立引用显示helper与本轮测试；docs报告/MES_TASKS和private-data-audit/quality-plan-presentation-fix-20261206。每个修改前保留当前工作树副本，不改旧断言。禁止API/权限/状态、后端/迁移/数据库/历史证据。子表整页居中弹窗重做仍需准确原型，不在本轮隐式实施；先修可直接恢复规范的局部问题。

复用已批准确认/取消保护、现有Picker/ReadReference和原单位/数量合同。测试门禁每次全文读取测试数据规范及§9/9A，记录来源、精确归属、单位数量/编号/清理。组件内存样本使用喉咽茶合剂100ml/瓶、计划400000mL、批号HYTEA-20261109-001及原处方威灵仙96kg，只测试读取/显示/筛选不造签名或质量事实；动态校验现有DEV合适DRAFT记录后另记准确ID。无新记录，不清理。预算13:00–13:30，历史累计保持、最多20轮、同根因修复后重复失败即停。
