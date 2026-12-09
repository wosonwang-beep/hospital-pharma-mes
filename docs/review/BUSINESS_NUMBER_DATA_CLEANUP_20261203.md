# 自动编号修复与无意义数据清理记录

2026-12-03。执行者Codex SELF-REVIEW。当前状态只在MES_TASKS.md维护；本文件记录事实，不作验收批准。

## 1. 基线与批准

实读AGENTS.md、MES_DEV_RULES.md、MES_TEST_DATA_RULES.md、MES_TASKS.md当前索引、PROJECT_BASELINE.md、database-and-validation-strategy.md及受影响代码。业务基线v1.0.23及现有有界补充；本次用户确认与影响矩阵见[日流水设计锁](../development/decisions/BUSINESS_DAILY_NUMBER_20261203_APPROVED.md)。单一main工作区、现有修改保留。用户“停止测试”持续有效。

每次测试前必须完整读取数据规范的要求，已写入AGENTS和MES_DEV_RULES，新增独立MES_TEST_DATA_RULES；本次也写入已批准编号规则。不能把现有DEV记录或HTTP200当作真实可靠的数据来源证明。

## 2. 设计差异与实现

IncomingQualityService原以IR/SM/IT/SP/RP/OOS/DV+UUID生成业务号；ProductionQualityService生成PDEV+UUID；ExecutionService设备运行号拼接ID和UUID。已替换为共享BusinessNumberService，七类单据按组织/类型/上海业务日期分桶，纯数字YYYYMMDD0001–9999。偏差各种原因共用DEVIATION序列；分配独立事务持久化，业务回滚不回收；唯一索引冲突在新事务内有界重试。原业务幂等继续包裹生成调用。

新增平台分配实体、mapper、类型枚举与服务，三个业务服务注入该能力。无新增模块依赖、API、权限、UI、状态、签名规则。物料月批号、手工输入编号、历史随机号及其关联/签名/快照未重写。没有通过截断显示掩盖源值。

源码V078只增加分配记录，并从既有12位日期号提取水位；最高已执行077，V078未执行。后端服务未重启，运行中服务尚未切换新规则。

## 3. 精确清理与剩余范围

只读盘点覆盖74表126个字符串业务候选列，命中185字段/178记录。这是词法/UUID候选扫描，不是全库语义审查：JSON、归档及其他名称/字段可能仍有遗漏。候选含11条技术误命中（1条Flyway说明和10条幂等操作代码），不删除。

菜单100/101来源已由[原菜单执行报告](MENU_CONFIGURATION_RUNTIME_20261010.md)证实为两次测试创建记录，均INACTIVE，无子菜单、无角色菜单授权。用户已明确要求删除无意义数据。本次备份完整行后，事务内锁定并比较全部列SHA256、准确数量和依赖，删除2条菜单及8条sys_menu_permission关系；没有删除权限定义或角色授予。删除后复读两个菜单数0、关联数0、角色菜单数0。

证据位于private-data-audit/business-data-cleanup-20261203：exact-menu-backup.json、exact-menu-cleanup.sql、exact-menu-cleanup-result.json。清理脚本最后把MariaDB用户变量JSON字符串计数与整数比较，误报exit1；原结果清楚记录guard="1"/deletedMenus="2"/deletedLinks="8"及复读0。删除已经提交，没有重跑删除或改原结果掩盖该错误。

原命中范围仍有176条记录，其中11条技术误命中；165条业务候选保持待核：127条QMS链记录（请验25、取样任务20、样品40、检验任务18、报告22、偏差2）、打印产物1、资格17、部门12、字典1、用户7。QMS含APPROVED/COMPLETED与签名/放行依赖，账号被签名及生产等引用；没有因为随机单号就把整条链判为可删。资格/字典还存在代码语义引用，FK清单不等于完整依赖闭包。

上述165条仍需逐条追溯来源和全部引用；受控历史处置需要精确有界决定，不能以笼统清理绕过不可删除生产/受控记录规则。7条工艺缺名继续待确认，不删除/回填。数据库没有重置，没有创建其他环境，没有修改Flyway历史。

## 4. 编译与审查证据

- 执行 `mvn -pl mes-qms -am -DskipTests compile`，只编译主源码，无测试目标、启动服务或业务数据写入。首次在IncomingQualityService:167发现辅助方法无c变量，属于实现错误；将既有调用上下文传入该私有方法，定向修复1次。
- 第二次同命令exit0，13个reactor项SUCCESS，5.202秒，14:43:14结束。compile.log保留首次失败，compile-after-context-fix.log记录成功。没有修改原断言/阈值/跳过条件或原测试文件。
- 人工静态审查：七类映射一致；OOS/DV/PDEV共用类型；唯一键含组织/类型/日期/序号；独立事务记录保留；上限拒绝而非循环；消费者没有新增依赖环；历史文件与签名不改。source-checkpoint.json保存相关文件SHA256。此为SELF-REVIEW，不是独立审查。
- 单元/并发/跨日/回滚/幂等/溢出/迁移验证、真实接口与UI验收全部NOT RUN，遵守用户停止测试。编译不证明这些行为通过；并发竞争和外层事务占用连接时的连接池容量仍需实际验证。未Git提交/推送。
- 盘点工具曾有编码读取、错误排序列及清理脚本生成语法问题，均在只读/本地文件阶段失败；准确备份成功后才执行一次删除。没有把这些诊断算为业务测试通过。

## 5. 后续与结论边界

源代码修复已编译；数据仅完成上述2+8精确清理，不能宣称“全部无意义数据已删除”。待恢复测试后按强制实读门禁准备有来源的最小数据，执行设计锁N01–N09；验证V078后再部署。剩余165条候选先完成来源及依赖闭包，再决定逐条清理/保留，不篡改历史证据。原第五批UI失败及停止状态、各历史修复累计保留，不因本编号工作清零。

2026-12-03 14:45:55已成功追加原Planning的task_plan/findings/progress，确认revision40；MES_TASKS同步该结果。此前第五批传输失败记录不抹除。
