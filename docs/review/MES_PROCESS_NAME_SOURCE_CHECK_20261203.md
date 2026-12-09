# 七条工艺缺名来源核查 — 2026-12-03

结论：7条当前`package_name`确为NULL，详情HTTP与数据库逐条一致，属于历史未维护，未发现可恢复的正式名称。不是前端漏取产品名；产品名称不等于工艺名称。本批只核查，不回填、不删除、不重跑历史生成器。

## 核查依据与边界

实际读取AGENTS、MES_DEV_RULES、数据库验证策略、R07执行卡、`ProcessListView.vue`/`model.ts`、`ProcessService.packageView`、`PackageEntity`及V075。列表仅在`packageName`空值时显示“工艺名称未维护”；服务直接投影`proc_package.package_name`，没有从产品名派生。

V075 `process_package_current_metadata` 在本机成功安装时间为2026-11-04 15:05:36（Flyway原始时间字段，不推断其时区）；仅新增可空`package_name`和`description`，不回填历史。以下7条均于10月创建，最后更新时间也早于该迁移。它们的7次CREATE响应、13次后续维护响应（共20条幂等历史响应）均不含`packageName`键。这支持“旧记录从未在已检索证据中维护名称”，不能证明任何外部文件都不存在名称。

## 逐条证据

创建时间取真实API UTC字段；账号名称为当前sys_user.display_name关联结果，不把账号记录认定为真人操作或工艺负责人。创建响应ID来自`platform_idempotency_record`。

| 工艺ID | 既有编码 | 创建时间UTC | 创建账号ID / 当前显示名 | 关联产品 / 工序数 | CREATE响应ID |
|---|---|---|---|---|---|
| 1 | KCL30-制备工艺 | 10-07 10:53:04.311 | 11556 / 系统管理员 | 氯化钾溶液 / 6 | 69 |
| 2 | HYTEA100-制备工艺 | 10-07 10:55:07.200 | 11556 / 系统管理员 | 喉咽茶合剂 / 8 | 78 |
| 8 | KCL30-INT-20261007225254 | 10-07 14:52:56.206 | 11572 / 刘峰（生产） | 氯化钾溶液 / 2 | 752 |
| 9 | KCL30-INT-20261007230003 | 10-07 15:00:03.600 | 11572 / 刘峰（生产） | 氯化钾溶液 / 2 | 843 |
| 11 | KCL30-INT-20261007230237 | 10-07 15:02:37.587 | 11572 / 刘峰（生产） | 氯化钾溶液 / 2 | 990 |
| 12 | KCL30-PKG-20261007230246 | 10-07 15:02:46.395 | 11565 / 李倩（仓储） | 氯化钾溶液 / 1 | 1081 |
| 577 | KCL30-INT-20261012234332 | 10-12 15:43:32.814 | 11572 / 刘峰（生产） | 氯化钾溶液 / 2 | 21590 |

7个`/api/v1/process-packages/{id}`均HTTP200、complete=true，无脱敏字段；name均NULL。源数据证据位于`private-data-audit/mes-ui-batch3-20261203/process-{id}-http.json`、`provenance.json`、`history-source.json`和`source-check.json`。

577另有明确的[2026-10-12场景生成记录](REAL_BUSINESS_SCENARIO_SEED_20261012.md)，其中记录同一ID/编码，声明为DEV软件场景、不是医院生产/GMP证据。当前`RealBusinessScenarioSeedIT.prepareProcessAndEbr`仍使用两参数PackageCreate（产品ID、编码），未提供名称；这里只读源码，未执行。8/9/11编码与生成器模式相似，但没有精确执行证据，不能据此断言由某个脚本生成。1/2/12也未找到额外正式命名文件；编码中的“制备工艺”等字样只是编码内容，不是已批准的名称字段。

当前库无`gxp_audit_event`，已定位既有V077及[DCP-MES-NO-GXP-AUDIT-AND-SQL-DELETE-001](../development/decisions/DCP-MES-NO-GXP-AUDIT-AND-SQL-DELETE-001.md)明确移除审计表。因此本次使用现存幂等响应作技术来源证据，不将其称作完整GxP审计链，也不恢复历史表或改迁移。根AGENTS/PROJECT_BASELINE与该批准补充的文档一致性仍归R09。

## 下一处理条件

- R07来源调查完成7/7，名称维护仍待生产工艺业务负责人提供各ID对应的有效命名依据，并确认这些旧DEV记录的保留/使用目的；不能把创建账号直接指定为责任人。
- 收到具体命名依据后，再按既有`process:package:edit`及完整当前配置保存合同准备逐条修改、完整对象前后比对和精确写入边界；本次不调用保存接口、不混改工序/配方。
- PM010/011字典/权限整理仍待后续；本次来源空值与前端字典映射没有已发现的直接因果关系，不能靠改字典或扩权限“修复名称”。

## 验证与状态

真实HTTP/数据库核对7/7一致；历史响应20条无名称键；当前另2条工艺有名称，列表总数9、缺名数7相符。SQL使用根.env、本机单一DEV、`START TRANSACTION READ ONLY`及ROLLBACK，无业务/迁移写。首次CLI中文显示解码不匹配输出保留，正式证据改用HEX(JSON)解码UTF-8并写文件；以正式JSON及HTTP交叉验证为准。

R07保持IN PROGRESS（来源已核查、业务命名未获依据），不标READY/ACCEPTED。没有将有限查询宣称为全库命名审计或全部历史恢复。
