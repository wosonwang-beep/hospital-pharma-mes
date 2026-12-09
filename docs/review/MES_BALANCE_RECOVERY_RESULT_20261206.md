# 生产物料平衡读取、输入保护与恢复复核

## 1. 基线依据

用户2026-12-06要求“继续审查，继续修复”。承接生产G5-FLOW/PI-08及PI-11/13直接入口、显示依赖，执行锁为[MES_BALANCE_RECOVERY_REVIEW_20261206](../development/decisions/MES_BALANCE_RECOVERY_REVIEW_20261206.md)。真实读取AGENTS、MES_DEV_RULES、MES_TASKS、docs/PROJECT_BASELINE、v1.0.23生产成品入口API合同、Global UI V2/T3、直接production-quality-contract及MaterialBalanceController/Service、NavigationQueryService，复用QualityCommandForm的草稿确认、reload与allowed机制。当前business authority v1.0.23及有界补充不变。

Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max，非独立审查。入口保持T1，平衡页保持T3，无页面重做或mes-demo正式集成。本轮实施预算16:26–16:56；前轮质量计划原型及停止、所有历史计数保持，不以本轮重置。首次尝试误读根PROJECT_BASELINE.md，已改读实际docs/PROJECT_BASELINE.md后才实施；未凭记忆忽略必读文件。

## 2. 设计差异与修复

| 编号 | 规范/实际违反 | 实施与验证边界 |
|---|---|---|
| BAL-01 HIGH | 同组件换指令不清旧数据、旧响应/旧失败可覆盖当前页、卸载后回填 | 每次读取捕获指令ID和序号，立即清空旧摘要/结果/选择，仅当前序号接收成功/错误/结束；卸载失效。定向异步/失败/卸载用例验证 |
| BAL-02 HIGH | 点结果行/规则或换命令可绕过当前表单的未保存保护 | 复用实际子组件confirmDiscard；拒绝保留输入及选择，同记录/同命令不重复打开。表格与链接均走同一选择逻辑 |
| BAL-03 MEDIUM | 未接reload/allowed，409后无法读取最新绑定并核对 | 复用同一范围GET；保留当前命令/原因，准确更新原batch或原调查source，缺失原绑定时拒绝恢复，不自动改绑；动作/权限失效禁止继续。新版本只能显式确认后入form。真实重算/调查/签名未执行 |
| BAL-04 MEDIUM | 加入选择保护后规则链接事件冒泡到行，拒绝时出现两次放弃询问 | 事件级用例先复现2次询问；链接stop冒泡，保持一次询问。没有取消保护或弱化断言 |
| BAL-05 MEDIUM | 实际582无质量计划，却提示“完成调查或重新计算” | 既有QUALITY_PLAN_REQUIRED/BALANCE_RESULT_MISSING/STALE/FAILED分开解释，未知码保留通用阻断；未新增状态、规则或操作入口 |
| BAL-06 HIGH | 物料平衡入口仍将生产RELEASED显示已放行 | 只对balance context的行及筛选标签显示已下达；QA_RELEASED仍已QA放行，原状态/筛选值及质量、成品通用含义不改 |
| BAL-07 MEDIUM | 选择405/406后调查卡仅显相同状态，无法辨别计算上下文 | 调查卡重用原ruleName/ruleContext显示冻结规则、计算次数和北京时间；不新增业务字段。实际406选中后显示第2次14:19；组件切换回405显示第1次 |

不是7个独立业务模型变更。原合同仍由后端校验currentResult、版本、状态、独立批准及签名；前端保护不替代这些校验。创建调查/重算仍使用batch版本，调查记录/批准仍使用原调查版本。

## 3. 修改范围与数据保护

应用文件仅`frontend/mes-web/src/views/quality/MaterialBalanceView.vue`和`frontend/mes-web/src/views/navigation/NavigationEntryList.vue`；新增`BalanceRecovery.test.ts`及执行锁/本报告/本轮证据、MES_TASKS当前记录。逐文件修改前当前工作树副本、完整hash和本轮diff在`private-data-audit/balance-recovery-20261206/`，没有回滚已有未提交修改。QualityCommandForm和mes-demo本轮未改。

**迁移：无新增、无执行。** 没有后端修改、MES重启、业务保存/重算/调查/批准/签署、库存动作、数据库清理、Git发布。复用8086/5173、现有数据库及Redis。R10数据准入/真实写入停止继续有效。

真实只读数据：582/HYTEA-20261109-001与655/HYTEA-20261109-002，均喉咽茶合剂100ml/瓶、计划400000mL；655原结果405/406、规则623、单位2千克、两次均原有239.4kg，ISSUE对CHARGE；未新增或改写合格/放行事实。582接口明确results空、QUALITY_PLAN_REQUIRED、allowedActions空，不能用作可重算/可调查样本。

组件沿以上可追溯数量/关系；recalculate allowedActions与版本7/8只是内存传输分支，不声称DEV655可以重算。没有构造实际调查、检验读数、资质、签名或批准事实。原因“核对喉咽茶合剂出库与投料数量记录”仅验证保留，不表达调查结论。导航/旧读取回归的ID-only/枚举/日期为技术边界投影，不作为有效业务创建数据；金银花/甘草仅查询词。全部组件卸载清理，无持久记录/新业务号分配。

每次测试/浏览器用例前实际全文读取MES_TEST_DATA_RULES及DEV§9/9A，时间/hash/命令/来源/归属/编号/清理在逐次gate。business-payload禁止文本检查PASS并有以上语义核查。早期entry-final-tests门禁没有单列导航投影清单，保留为初步结果；再次全文审查相关回归源，补明确准入后重跑80项，再新增结果上下文复现后最终81项。没有事后覆盖旧门禁或以此前读取代替本次读取。

未筛选入口中看到既有SYNTHETIC_BOOK_BATCH_20261008等历史编号，本轮未将其作为有效业务样本、未删除或改写；当前命名来源治理停止不解除。不从本轮最小payload检查推定数据库命名零违规。

## 4. 验收证据

- 首次10项红测有1项ATable未装配；纠正测试装配后原应用10项全部按预期失败。首次候选及直接回归39/39通过。
- 事件追加红测：12项中1失败，实际确认2次；修复后含读取回归58/58。空态/动作红测14项中2失败，修复后60/60。
- 入口追加初测缺router.replace，先修装配再在未改Navigation源码上复现已放行≠已下达；候选后80/80。结果上下文追加17项中1失败，再补原字段显示后，**最终6文件81/81，0跳过，5.31秒**。
- 最终vue-tsc/Vite构建退出0，Vite17.10秒。保留原大chunk警告；组件日志有Ant Design未注册/测试stub prefix等装配警告，不伪称零警告，真实页未观察到对应运行异常。
- 修改旧测试断言/阈值/跳过条件：无。首次实施+事件、空态、入口、结果上下文4次追加，共5轮；装配纠正2次、数据准入描述补充1次、只读导出API路径纠正1次。没有同一失败针对性修复后重复出现再盲修。旧PI追加3、R10=2、前轮质量显示追加1与原型细化1/类型修复1等累计均保持。
- 实际5173/8086管理员正常登录后只读：655有结果、582无结果、HYTEA查询→两行入口→返回/打开→结果406选择；双桌面1440/1280原图均原始分辨率查看。最终manifest纳入默认/空/选择/筛选8图，中间前后图补充保留，不冒充全状态覆盖。认证初始化401历史输出保留；不宣称全系统控制台零错误。
- 两桌面各2对查询标签同排、中心差0px；锚点385/393及607/615，文档宽度等于视口，原始测量见query-geometry.json。详情无查询控件，通用工具0对不算通过；全部表单/签名/复杂证据锚点仍NOT RUN。

八组知识查询原始输出及命中条目留存。完整原49面不删，新增入口和四个平衡命令面，共54面并保留缺状态；九维/WCAG、真实签名/并发/角色/键盘、所有长证据与视觉对抗二遍尚未齐。required G5 ui-ux-audit按该完整manifest验证，不能用81项/构建/8图代替完整验收。integration_acceptance.ui_ux_audit与product_experience_review.audit_manifest绑定同一正式manifest，不使用原型代替。

## 5. 结论与剩余

BAL-01–07已实施并定向验证。PI-08在本平衡页补齐，其他数量事件/偏差等消费者未在本轮宣称完成。新记录BAL-UX-01 MEDIUM：入口查询动作与条件相距较远；摘要密度、全部表单/角色/键盘/真实写入闭环仍待完整审核，不越过原型及设计规则重做。旧质量计划长表单原型继续待完整审核与准确版本确认，本轮未集成。

当前**IN PROGRESS / NOT READY**。最终required ui-ux-audit结果与源码/截图完整性核查留在本轮证据；只有MES_TASKS为运行状态入口。没有自动开始另一个MES任务。

最终核查：81项及build退出0，源码/8张原图hash匹配。required ui-ux-audit最终退出1，缺截图格、完整交互/几何和对抗二遍等；初版新已修问题漏写recheck路径，补实际组件日志路径后仍按完整矩阵失败，未改门禁或断言，初版错误保留。最终integration-acceptance与product_experience_review引用同一manifest，整体FAIL。
