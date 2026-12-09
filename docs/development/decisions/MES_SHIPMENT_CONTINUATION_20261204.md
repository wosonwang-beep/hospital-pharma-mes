# 发货新增页草稿保护接续执行锁

用户18:29附近明确继续任务，并明确批准停止ruoyi-admin释放8080。18:31后核实PID20772命令指向ADAE/external/ruoyi-react/ruoyi-admin/target/ruoyi-admin.jar后已停止。此批准不扩展为执行先前停止的R10测试/V078迁移。

继续G5-FLOW/FLOW-05/SHIP-01未完成项，保留原17:24:52–17:54:52窗口和原首次修复、工具记录。本轮新增有界阶段18:32:46–19:02:46（按首份执行锁实际创建时间前移纠正，未延长）北京时间，最多20轮且旧累计不清零。遵循AGENTS、MES_DEV_RULES及上一执行锁、PROJECT_BASELINE当前权威、现有成品合同与UI V2/T2；实读本机文件，未替换设计。沿用systematic-debugging、TDD、verification-before-completion及已读取UI审查技能，所有页面审查仍SELF-REVIEW。

新发现待复现：onBeforeRouteLeave不覆盖同组件路由更新，而watch fullPath会在查询参数/锚点变化时重置表单。测试先证明有意义来源变化的确认保护，以及非来源参数/锚点不得清空输入。最小实现复用既有确认，按实际读取的path/mainBatchId/inboundRequestId识别来源；不增加草稿实体/保存/业务字段/权限/路由/数据库。

写入白名单：FinishedDetailView.vue、现有新增navigation测试追加用例；FinishedReportCriteria.review.test.ts与inspectionDetailLoading.review.test.ts若因新增router生命周期需要，仅补mock导出，原断言不变；本锁、结果、MES_TASKS、private-data-audit/shipment-continuation-20261204。任何页面/字段/业务合同重做不在范围。

数据沿用上一批三个有意义的局部未提交草稿，business-payload.json副本及来源记录；655只作组件路由中技术引用，没有读取其受控业务内容、生成单据/质量证据或写DEV。无数量/单位/人员/签名构造。每次测试完整实读数据规范/§9/9A，checker及语义核查独立登记。只读环境预检使用根.env在同一DEV事务READ ONLY中查迁移历史与表是否存在，ROLLBACK结束；不执行旧预检中的655业务链查询、不自动应用待迁移或启动旧jar。

端口可用不等于启动门禁通过。若V078仍待执行且原R10停止有效，先形成准确影响与当前状态，再请求具体恢复范围；不靠禁用Flyway/改端口/旧jar或mock页面冒充正式验收。源码逻辑回归可以独立推进。

用户随后明确改MES端口8086，按MES_BACKEND_PORT_8086_20261204_APPROVED扩展当前配置/文档写入白名单；与前端缺陷同一接续阶段，不重置截止时间。
