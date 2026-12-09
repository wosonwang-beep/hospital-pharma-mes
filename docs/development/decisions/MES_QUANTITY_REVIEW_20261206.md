# 产量数量记录与冲销审查锁

用户2026-12-06 18:43要求继续其他功能审查和验收；延续G5-FLOW/PI-08，首次核查BatchQualityControls数量列表/录入/冲销链，不恢复其他已停止子项。读取AGENTS、MES_DEV_RULES、MES_TASKS当前18:07 WMS记录、docs/PROJECT_BASELINE、UI V2/T3/T4及mes-ui-ux-audit、production-quality-contract、ProductionQuantityService/Controller、QualityCommandForm与ProductionDetailView/BatchOverview直接消费者。v1.0.23及批准补充不变。backend8086/frontend5173复用，无迁移/服务重启/数据库写入/生产签名/冲销；R10、655历史数据限制及WMS点击失败停止保持。

直接合同：quantity-events GET需要balance:view；record/reverse分别mes:quantity:record/reverse，均只允许IN_PROGRESS；批根versionNo/If-Match，PRODUCTION_QUANTITY对象batchId:version、VERIFY签名。冲销只能原生产观察且未被冲销，不能从本页面改投料/物流/冲销记录。重载只用已授权GET，不改API/权限/状态/签名/历史事实。分页100，失败不得跳页或串批；源码loader用组件生命周期/请求归属解决。

现有T4质量页区域、字段/布局/控件/间距不重做；不集成未确认原型。复用QualityCommandForm.confirmDiscard、reload/allowed、ControlledRequest及ReadReference。写白名单：BatchQualityControls.vue与ProductionDetailView.vue中必要父子保护接线、新QuantityControlsRecovery.test.ts、当前执行锁/报告/MES_TASKS/private-data-audit/quantity-review-20261206。全部修改前保留工作树副本，用户/其他线程改动不回退；不修改WMS或共享签名实现。对父页命令切换如需关闭数量draft，必须确认且其他保护通过后才关闭；路由继续沿子组件既有守卫，不重复注册父子确认。

当前普通UI实施预算18:48–19:18，首次实施子项计数单列，最多20轮/同失败针对修复后复发即停止；旧BAL5轮、PI追加3/R10=2、质量/原型及WMS一次0追加等全部保持，不借本锁重置旧预算。

数据仅组件内存及实际DEV只读。使用既有655/HYTEA-20261109-002/喉咽茶合剂100ml/瓶400000mL；原数量352 OUTPUT398000mL与353 SAMPLE2000mL（3980瓶+20瓶=4000瓶）、sourceRef OP07-FINISHED-OUTPUT-655-20261112/OP07-RETAINED-SAMPLE-655-20261112，来源前轮真实GET冻结inputSnapshot。版本、mutable和分页分支仅传输投影，不声明DEV655可以记录/冲销；没有构造新实验值、质量判定/资格/签名/放行事实。录入仅原因草稿“核对喉咽茶合剂包装产出与留样记录”，不执行POST/reauth。旧直接回归威灵仙96kg/48kg、ID-only技术探针保持。所有测试前全文读取数据规则及§9/9A，记录实际载荷/编号/所有权/清理，checker和语义均需通过。组件卸载/本地浏览器内存清理，无持久新记录。

完整原54面矩阵保留并补数量历史/冲销状态；角色、键盘、读屏、几何和真实写入未执行保持NOT RUN。Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max；只有符合全部门禁才允许READY，不把组件/HTTP200当完整验收。

18:51原图确认数量折叠摘要只有96.000000/398000.000000等数值，无单位。仅在同一摘要复用businessQuantity/ReadReference显示原unitId对应单位，不改字段/布局/记录；没有读取权限保留明确单位不可读提示，不猜单位。新增反向验证：未打开数量draft时，背景列表读取不能阻塞父生产命令；只有当前数量草稿/提交忙碌参与父命令保护。初次用例错误比较不同Vue Test Utils包装代理，改为相同真实内部实例的恒等性；原代码回放仍12失败/2通过，候选43通过，业务保留/确认/实例不重建标准未放宽，旧断言未改。

18:56展开原数量352证据后，finishedSchemaVersion英文长标签与值发生可见重叠，时间为原始UTC字符串。仅此组件向既有IncomingFacts传局部label/value formatter和unitId引用：成品结构版本中文标签、既有productionTime北京时间呈现、businessQuantity原精度显示。所有原字段仍可见，不修改IncomingFacts全局组件或原始快照/时间/版本/签名。

19:07补查冲突恢复发现父概览仍可能持有旧batch版本/动作。仅用内部sync事件把既有GET读取的同ID、非回退版本投影交给父页，不调用会销毁draft的父load；父子状态一致且输入保留。不是新的业务事件/API/状态命令。此项仍在原18:48–19:18预算内，历史计数不重置。
