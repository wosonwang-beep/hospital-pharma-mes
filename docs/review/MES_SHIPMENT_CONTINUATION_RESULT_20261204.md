# 发货新增接续与8086端口结果

## 基线依据

用户继续任务；明确批准停止ruoyi-admin释放8080，随后指定MES-GMP改用8086。实读AGENTS、MES_DEV_RULES、MES_TASKS当前入口、PROJECT_BASELINE、前批执行锁/结果、数据库验证策略、编号批准及待执行V078。沿用v1.0.23、UI V2/T2及普通交互规范。执行锁MES_SHIPMENT_CONTINUATION_20261204；端口批准MES_BACKEND_PORT_8086_20261204_APPROVED。Codex SELF-REVIEW，沿用根因排查/TDD/完成前验证。

## 问题、根因与修改

SHIP-02：同一个新增组件的来源参数变更不触发onBeforeRouteLeave，但watch fullPath会清空form；连仅改变页内锚点也会丢草稿。新9项先复现：9失败，原10项通过。最小修复只按实际来源path/mainBatchId/inboundRequestId识别重载，onBeforeRouteUpdate复用原确认。拒绝时保留路由及输入，接受才换来源；无关查询/锚点变化保留输入且不无故弹确认。既有取消修复、字段/签名/状态/读取乱序保护不改。

当前源码增加9项真实Vue Router测试；两份旧隔离测试仅补新生命周期mock，原断言/业务输入/期望保持。review-integrity.json留原导航用例前缀及两文件逆向恢复hash核对。首次实施通过，无失败后追加应用修补；旧UI8/R10=2等累计不重置。

8086：application-local.yml的server.port及Vite/api代理同步8086，前端5173。本地配置不stage/commit/push、凭据未改未输出。同步AGENTS/MES_DEV_RULES/PROJECT_BASELINE/数据库策略/README与当前审查技能的端口指针，旧报告不改。未启动第二MES环境。

## 范围与数据

应用文件FinishedDetailView.vue；追加navigation测试、两份旧测试仅mock；端口配置及批准文档/运行台账/私有证据。无业务模型/API路径/权限/质量/库存语义变更，无新迁移文件，无V078执行、业务保存、签名、扣库或清理。ruoyi-admin的PID20772已按明确批准核实停止，未停止之后其他新进程。

局部未提交草稿沿用按药房领用准备发货、整理入库、整理请验三种明确业务意图；655仅导航协议技术引用，未读取或认可任何对应质量事实，不是新有效业务单据。每次运行重新实读数据规则/§9/9A及时间hash记录，payload checker0违规；无随机业务号、无测量/人员/资质/签名构造。

## 验证证据

目录private-data-audit/shipment-continuation-20261204。

- 前置只读事务确认MariaDB/Redis可用，成功最高V077，分配表不存在；ROLLBACK结束，不查业务明细。
- 七类迁移来源只读计数均0候选/0水位桶；只证明当前V078没有待转入旧流水，不代表全库数据合规。
- 修复前19项：9失败/10通过；修复后3文件26/26，6.31秒，原断言保留。
- vue-tsc+Vite build exit0，Vite18.60秒，已有大chunk警告保留。
- 当前main工作树Maven package exit0，30.040秒；命令含-DskipTests，仅编译/打包，未运行后台测试或编号N01–N09，不把跳过写成测试PASS。
- 当前jar及V078 SHA、包内local端口8086已读取记录于runtime-preparation.json，包内迁移与源文件一致；后端尚未启动。
- 真实5173/8086页面/截图/角色/恢复/无障碍/G5未运行。前批manifest失败历史保持，不重跑已知缺图门禁来假装有进展。无新的完整UI或READY结论。

## 当前结论及下一条件

前端本批逻辑修复和端口配置已完成，整体IN PROGRESS / NOT READY。旧端口占用已解决，启动现在受V078原停止约束阻断：编号批准记录仍明确“不执行测试、生成器、迁移或重启部署”。本次端口批准不代表解除该特定停止。已形成MES_8086_RUNTIME_START_20261204_PROPOSED并请求最小恢复授权；批准后先必要验证，再执行现有V078并启动8086，不能跳过Flyway、使用旧jar、另开库或恢复旧不合规夹具。
