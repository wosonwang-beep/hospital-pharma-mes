# MES-BASIC-VISUAL-FIX-20261211

状态：本批定向修复完成并复验；全局仍IN PROGRESS / NOT READY。用户2026-12-11明确要求“组织/设备类型的中文显示一致性 → 1280 下编码断字 → 已登记的历史命名欠账”，并指示“修复发现的问题”。

依据：本机AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md；FINAL BASELINE v1.0.23 + BASIC_CURRENT_DEFINITION_CONTRACT、Global UI V2、T1–T6；2026-12-09基础9页已接受记录和2026-12-11真实90图复核。此次为已确认缺陷纠正，沿用既有页面模板，不新增页面原型。

实施：列表/详情/编辑统一现有字典options API（含selectedValue）；设备/组织/资格编码完整单行，必要时表内水平滚动，右侧操作固定；供应商表头为资格状态；两物料子表弹窗仅通过afterClose回调恢复焦点，防止跨弹窗抢焦点。

数据：仅精确纠正现有DEV字典中文标签、补缺失电子秤字典项、7条当前工艺空名；资格旧编码须先查运行配置及历史引用，再同步纠正当前基础记录和配置。ID、人员、有效期、状态、原工艺编码、签名和冻结快照保持原事实；无新增资格授予、无删除。数据处理前后均存本机备份/哈希/精确行清单，所有既有Flyway不改。

预算：普通UI修复从以下实施时间起30分钟；数据/运行配置联动为独立复杂依赖处理，初始预算60分钟。累计修复3/20继续，当前为有界首次实现，失败后的修复继续累计；不得改测试断言或门禁。

验收：实际5173/8086、1440/1280针对性截图/DOM/字典值/编码完整性、模态Esc/取消和跨弹窗焦点；typecheck、构建、受影响现有单测。未运行的全套G5及非admin、写入业务流程保持NOT RUN，不能宣称全系统READY。

白名单：
- frontend/mes-web/src/views/admin/dictionaryModel.ts
- frontend/mes-web/src/views/master/MasterListView.vue
- frontend/mes-web/src/views/master/MasterDetailView.vue
- frontend/mes-web/src/views/master/MaterialConversions.vue
- frontend/mes-web/src/views/master/MaterialSuppliers.vue
- 本执行卡、MES_TASKS.md、private-data-audit本任务证据

实施开始：2026-12-11T22:54:04.137602+08:00
- 扩充白名单：frontend/mes-web/src/views/admin/dictionaryLabels.test.ts。新增3项回归覆盖中文同值标签、重复行请求合并、停用当前值以及错误传播；既有断言不改。仅内存样本、与现有字典代码和中文标签一致，无持久化或资格事实。

新回归夹具修复：beforeEach表达式意外返回mock函数，被Vitest当作cleanup执行。改块函数使返回void；三个既有断言保持。累计4/20（保守计入本轮）。失败记录保留。

## 资格命名依赖核对与受控切换
已确认17条当前资格，7类编码，仅去除MES_DEMO_前缀。运行绑定10处旧编码同步；人员、有效期、状态、版本和17行ID不变。4个历史证据列逐行SHA256比较，保留原编码和签名正文。旧种子生成器受载荷守卫阻止，不运行，不改其历史断言。

扩充白名单：backend/mes-boot/src/main/resources/application-local.yml（仅10处资格编码；敏感配置禁止提交）、config/application-local.yml（无凭证的同一local配置覆盖），private-data-audit中精确切换、原文备份、服务启动和恢复证据。原Java命令、JAR SHA256已保存；现有JAR与源application-local.yml完全一致。使用原JAR和原local profile，在本机DEV/8086单实例重启，显式加载绝对路径资格覆盖配置；不重编无关后端。

数据边界：改当前主数据编码并同步配置不改变资格事实或授权期限；不是新增资格授予。当前命名清理不改历史固化门禁证据。复杂依赖预算60分钟，原UI证据继续保留。

环境适配：旧Java终止已成功，但psutil.wait的SYNCHRONIZE权限被拒，原切换在SQL前停止。确认旧PID及8086均不存在、17旧编码和配置未动后，改为只读PID/端口确认并受控续接。初次启动因覆盖配置尚未建立退出，旧日志保留。保守累计5/20。

## 最终截图发现的本批维护时间戳修正
最后4张资格截图发现维护时间领先8小时。已核实：ScopedStore以UTC LocalDateTime写入，MasterMutation加Z，页面转Asia/Shanghai；维护SQL在SYSTEM/+08会话使用CURRENT_TIMESTAMP导致二次偏移。仅对本批17条md_qualification与7条proc_package的updated_at减8小时，恢复原维护瞬间；完整行并发守卫、事务锁及逐字段后验，资格有效期/状态/人员/版本/历史证据不变。sys_dict_item控制器自身使用CURRENT_TIMESTAMP且DTO不返回时间，故该表时间不在本次修正范围。继续既定60分钟数据依赖预算，不改UI源码、不改全局时区、不新增重启。保守累计7/20（时间戳修正与一次未执行到远端的脚本封装语法错误均计入），原证据不覆盖。

收尾：2026-12-11 23:37（北京时间）。最终源码8文件hash与复验时一致；35主图已逐张复核，最后时间戳25/25通过，新增时间偏移已关闭。详细结果见docs/review/MES_BASIC_VISUAL_FIX_RESULT_20261211.md。未新增ACCEPTED/READY，未提交推送。

## 提交推送授权
2026-12-11 23:47 用户明确指示“提交推送合并代码”。执行本批9文件白名单提交至现有main；排除两个local配置和所有私有证据。当前源码哈希与复验一致；原基线CI失败如实保留，不改变门禁或宣称全套验收。Git提交/推送结果记录于本机private-data-audit/commit-push-20261211及远端提交。
