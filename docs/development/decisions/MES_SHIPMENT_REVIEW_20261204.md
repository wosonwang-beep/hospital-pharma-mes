# 成品发货功能审查执行锁

用户2026-12-04明确要求继续其他功能审查、测试和修复。归属现有G5-FLOW/FLOW-05与R11，不重开MES已验收任务。复用v1.0.23及PRODUCT_FINISHED_CONTRACT的主批次成品合同；Global UI V2、T2/T3、20261102普通页面交互规范及20261204桌面补充。

实读AGENTS.md、MES_DEV_RULES.md、MES_TASKS当前入口、PROJECT_BASELINE、MES_REVIEW_REMEDIATION_20261203、MES_BUSINESS_FLOW_REVIEW_20261204、产品成品DCP及其当前合同/设计锁相关章节、UI V2/T2/T3、上述交互决定、mes-ui-ux-audit与ui-ux-pro-max及其审查矩阵。Codex SELF-REVIEW；根因排查、测试先行、完成前验证技能。

已定位：FLOW-05新增分支头部返回/说明/重复标题违背T2；SHIP-01取消先清form再导航使现有离开守卫无法检测输入（HIGH）。保持既有字段、区域、实体选择器、按钮主次、API/权限/签名/状态/编号。只修已有行为，不新增或重做页面，不将报告样式批准扩展到本页面。

复用：FinishedDetailView共用入库/请验/发货新增；其onBeforeRouteLeave已有确认，router导航负责取消；复用既有form/controlled请求，不另建草稿存储。改新增取消为先导航，由现有守卫决定；不提前清空。T3详情头部及动作保持。数量、QA放行、库存扣减与后端合同不在改动范围。

白名单：FinishedDetailView.vue；新增FinishedDetailView.navigation.test.ts；本锁、结果文档、MES_TASKS及private-data-audit/shipment-review-20261204证据。原组件已有未提交修改，保存before字节，不回退旧修复。禁止旧测试断言、API/后台/迁移/配置/历史数据/其他页面改动。

预算：从首份源码快照/执行锁实际创建17:24:52至17:54:52（北京时间；原预估17:26–17:56已按文件时间前移纠正，不延长预算），最多20轮，重复同根因立即停止；本缺陷首次修复，历史UI8/R10=2/原型及工具累计均不重置。用户当前授权只覆盖本批其他功能，不自动恢复旧停止项目。

数据：business-payload.json为未提交局部草稿语义，不是有效发货/入库/请验记录。门诊药房接收方及三种操作原因表达实际业务意图，仅内存输入；不填随机号、批次、单位、数量、人员或质量结论，不保存。没有后端编号生成路径被调用，现有手填发货单号合同不改。组件测试使用真实Vue Router与组件、外部API仅隔离；不能算真实业务验收。浏览器使用真实5173/8080且业务写保护开启，既有Picker数据只读诊断，不判定其生产事实。无新DEV记录、无清理。每条测试命令完整重读测试规范与§9/9A，独立时间/hash/准入记录；载荷checker及语义均通过后才输入。

覆盖：发货新增1440/1280默认/填写/校验/焦点/取消拒绝/取消接受/空表单取消/离开恢复；入库和请验新增共用逻辑定向回归。所有控件稳态、角色/保存错误/成功与完整WCAG/G5另逐项登记，未做标NOT RUN，不能用组件或几何代替正式验收。真实保存受数据准入限制不执行。

环境核查补记：8080实际进程24956为ADAE/external/ruoyi-react/ruoyi-admin/target/ruoyi-admin.jar；两次正常登录尝试返回200但仅msg/code，无MES身份data。未继续任何业务路由/动作，未绕过身份校验，未停止该用户服务。新启本任务Vite23888已核对命令后停止，5174原进程保持。真实UI门禁DEPENDENCY_NOT_READY；本次组件修复完成后不继续盲目登录。
