# 审查优先级调整：继续生产订单

2026-12-08用户明确“不要浪费太多时间在生产处方那里，生产处方基本上没有什么问题了”。据此暂缓Q01处方收尾，不再开启处方36–40轮；已有35累计、失败和未验收记录保留，不将该表述当作准确原型版本批准或全面ACCEPTED。转到原功能计划Q02生产订单，当前队列顺序服从该明确优先级。

本批15:04–15:34最多30分钟，只处理订单页面业务正确性和直接受影响控制流，不重新设计页面。依据AGENTS、MES_DEV_RULES、MES_TEST_DATA_RULES、v1.0.23、PRODUCT_FINISHED_CONTRACT方案B与V2/T1/T2/T3；新生产从main-batches直接创建，历史订单GET/旧关系和合法草稿编辑保留，不能因“历史查询”标题取消冻结允许的编辑。内部订单则不得独立修改，服务端allowedActions必须和当前权限/草稿状态一起生效。

候选问题：列表已检查allowedActions中的EDIT，详情编辑入口/直接edit地址/提交函数未统一检查，可能把不允许独立修改的内部订单显示成可编辑。先用实际只读页面/GET及有来源的最小内存样本复现，再定向修复。

15:16真实页面补查：旧订单详情进入编辑时丢失查询参数，取消回列表丢筛选；内部长号使详情状态重叠、列表操作列在1280被挤出；产品选择只显示“1 · 在用”不能识别名称规格。均为已有合同恢复，不新增业务。直接依赖白名单补IncomingReferencePicker.vue，仅productId分支将现有productCode/productName/specification投影为displayName，不改通用referenceRows优先级/筛选/值/权限；新增ProductReferenceName.test.ts。列表仅订单编号完整换行，不动生产指令分支或隐藏历史编号。

白名单：ProductionDetailView.vue中订单编辑允许性及必要同组件保护，新ProductionOrderReview.test.ts；若直接关联则ProductionListView.vue的查询/只读控制流；本次private-data-audit/production-order-review-20261208证据、报告、计划和MES_TASKS。不改处方原型、后端、API/状态/权限码、路由表、DB/迁移/环境、签名或历史记录。普通修复不新增字段/页面，不需要把既有规则恢复当作页面重设计。

复用当前serverAllows、ControlledRequest、现有路由守卫、订单/批服务端动作和IncomingFormFields。每次测试完整重读数据规范及§9/9A；先只读核对订单、产品、单位和关联批，现有不合规记录不作合格样本，禁止把用户订单当可写夹具。单元操作只在内存，不进行实际生产保存/创建/下达/签名或清理。

新业务测试须有业务意义的订单号、产品、数量和单位；同一可追溯源的拒绝/允许动作投影仅表示接口/权限分支，不冒充真实岗位或实际保存。运行状态只在MES_TASKS，历史MES任务不重开、不自动切下一菜单。所有已有生产共用组件累计保持，新订单问题单独登记实际修正，不重置旧停止。
