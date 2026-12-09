# R10 第二阶段清理与生成源处理

2026-12-03，北京时间。Codex SELF-REVIEW。基线v1.0.23、日流水批准保持；具体读门禁、写范围及15:17截止见[续作记录](../development/decisions/BUSINESS_DATA_CLEANUP_CONTINUATION_20261203.md)。本轮未恢复测试，未修改原测试断言或执行UI工作。

## 已实施

1. V048来源的部门13–24共12条：业务名称、层级、编码及已知version1与样例记录一致；成员绑定0、外部子部门0。已先备份完整行，再锁定部门/成员表（成员关系无FK，不能只依赖外键），逐行核对全列SHA256，从叶到根删除12条。复读：目标部门0、绑定0、其他部门0，即原部门目录只有这12条样例，当前为空。没有删除组织、人员、角色、生产或质量记录，也没有伪造替代部门。V048原迁移不变。
2. `tools/prepare_real_business_seed.py`原逻辑把回滚用例改为@Commit、切换local配置、替换资格代码并改写检验读数，无法凭更名证明数据真实可靠。已移除这些生成逻辑；保留原命令入口，明确输出BUSINESS_SEED_SOURCE_REQUIRED并返回2，不生成/覆盖源码、不写库。旧源码转换器原文另存本地证据。不是跳过测试或给失败测试判PASS。
3. `tools/check_business_seed_payload.py`补充七个规范已明确的泛化占位短语，以及业务名称/编码/单号字段中的UUID32/36（含IR-等前缀）识别。请求ID/主键等技术字段未增加UUID禁令，原协议字段豁免与原self_test内容保持。较短随机串、真实来源、单位和关系仍需人工语义审查，不宣称词法门禁足够。
4. 已为剩余153条候选生成逐记录清单，包含表、ID、状态、处置、来源线索和引用表；文件`private-data-audit/business-data-cleanup-20261203/remaining-business-candidates.csv`。它是待核清单，不是可删除白名单。

## 核查后保留的范围

- 请验219/220/221与现有收货场景关联；220/221在RECEIPT_CLOSEOUT_20261019明确保留，219有同目录前轮执行证据。没有将草稿或随机编号等同于无意义记录。
- DEMO_SCALE字典被3台设备使用，直接删除会留下失配；7个账号有签名/生产/质量引用，17条ACTIVE资格涉及授权含义，不隐式删除或用新名称冒充真实资格。
- 127条QMS链记录、打印产物1、资格17、字典1、用户7合计153条仍留库。部分有明确开发场景来源，部分逐记录来源仍不足；不能声称153条都是垃圾或都是真实业务。
- 7条工艺缺名按用户原指令继续待确认。

## 证据、失败及结果边界

本地证据目录`private-data-audit/business-data-cleanup-20261203/`：

- `round2-readonly-dependencies.json`、`round2-department-current.json`、`exact-department-backup.json`：来源及删除前事实；`exact-department-cleanup-result.json`：guard=1、deleted=12、复读0，进程exit0。
- 首次SQL在守卫表达式阶段报MariaDB1100（LOCK TABLES下同一语句重复引用表），尚未进入DELETE。保留`exact-department-cleanup-first-failure.sql`和原错误日志；在同一写锁下将相同守卫逐条计算，一次定向修正后成功。未改数量、哈希、关联断言，未禁用外键。R10原编号实现修复1次 + 本次SQL修复1次，累计2；无重复失败后继续试补丁。
- `round2-source-static-review.json`：两Python文件仅compile语法检查，无入口执行；原self_test的AST与HEAD一致。没有运行自测、单元、集成、UI、数据生成器或迁移。既有Java13项编译结果为上一阶段证据，本阶段未冒称新增运行测试通过。

新增发现：现存`RealBusinessScenarioSeedIT.java`依然存在；IncomingQualityFixture等旧夹具仍有无意义值/随机业务编码，未在本轮擅自删测试或更改原断言。它们不能因准备工具已停用就视为已合规；恢复任何测试前须逐一执行强制数据准入。后续要以有来源的实际载荷重做这些场景，不能把检验限度直接当实测值。

未新增迁移；既有V078仍未执行、未部署。只读审查和源文件语法检查不代替N01–N09。任务维持IN PROGRESS / NOT READY，当前状态仅MES_TASKS.md。累计清理：菜单2、菜单关联8、部门12；原178条候选记录中已删14条，余164条（含11条技术误命中、153条业务候选），不是全库清零。

15:11:09成功同步原Planning task_plan/findings/progress至revision41，MES_TASKS已更新，在本次15:17截止前收尾。
