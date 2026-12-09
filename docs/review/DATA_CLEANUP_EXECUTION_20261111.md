# 已批准 DEV 构造数据清理执行结果 — 2026-11-11

## 1. 基线依据与授权

用户明确批准“删除数据”，执行边界见docs/development/decisions/DATA_CLEANUP_APPROVED_20261111.md。真实读取AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md当前清理记录、PROJECT_BASELINE.md相关路由、数据库策略及前轮残留报告；六批来源另核对DCP-QC-SIMPLE-DEV-ENTRY-20261110.md、QC-SIMPLE-DEV-SIX-LOT-CLOSEOUT.md、QC-QA-EVIDENCE-GATE.md、IncomingQualityService既有启动/复核语义。FINAL BASELINE v1.0.23及既有补充未改。

唯一工作区D:\codex\_project\gmp\hospital-pharma-mes，main；固定数据库hospital_pharma_mes_dev、127.0.0.1:3306。删除继续使用之前被拦截的同一AI Commander remote_exec通道，新授权后实际执行成功；未以其他通道规避拒绝。只读查询及文件工作使用本机工具。

## 2. 设计差异与清理范围

无数据库结构、业务状态机、接口、权限或UI契约变更。所有ID来自前轮候选快照并逐创建人及关系确认；不按时间或关键词直接批量删除。清单外FK引用检查0。

| 实际执行事务 | 删除记录数 | 结果 |
| --- | ---: | --- |
| eBR字段值291/292/293 | 3 | 提交，重读0残留 |
| 其余61表并发夹具 | 2926 | 提交，重读0残留 |
| 两条旧临时QC标准及子记录 | 10 | 提交，重读0残留 |
| 六批构造执行603–621及空报告833–844 | 31 | 提交，重读0残留 |
| **本次授权后删除合计** | **2970** | **三次事务均成功** |

其中并发夹具2929条包括24物料、24单位、24供应商、24仓库、24库位、26产品、25工艺包、24QC标准、11设备、120用户及其独立构造业务链；该独立夹具的1453审计/154签名随夹具移除，并保留清理前备份和盘点。原业务链的审计、签名证据没有随之删除。

六批物料1121–1126恢复TESTING/BLOCKED，请验721–726及任务771–776恢复IN_PROGRESS/EFFECTIVE，六检验样品恢复RECEIVED；清除任务对已删除合成结果的提交/复核指针。37条相关结论签名4691–4727注销为INVALIDATED，原签名行、摘要、认证证据保留。所有受影响可变记录version_no只递增1，无回退；原始收货、取样、样品数量、出库数量及其他原始业务属性保留。此为移除DEV构造质量结论，不代表实际检验完成或药品质量合格。

## 3. 修改范围、备份与迁移

全库备份位于D:\codex\_project\gmp\_backups\hospital-pharma-mes\hospital_pharma_mes_dev-approved-delete-20261111-181317.sql，9819128 bytes；SHA256 46df7dd7c36b5330f8f716c8c37caf06dea30126405c33eb4f8f93ba156419e5。两次主要执行均重新校验备份哈希。

仓库文件仅新增private-data-audit/cleanup-20261111/下只读计划、生成SQL、执行日志、前后快照及校验文件；新增本报告和授权边界记录；MES_TASKS.md追加执行状态。未编辑应用源码或迁移，保留用户所有既有未提交改动，无Git提交/推送、无新worktree或第二数据库。

**新迁移0，Flyway仍076；触发器仍0。** 不创建触发器、不关闭外键、不执行Flyway repair/clean、不清空或重建数据库。唯一循环解除为测试IPC实例7的可空结果指针，且与该实例及结果的删除处于同一事务。

## 4. 实际验证与审查证据

三个删除事务均经AI Commander remote_exec返回exit0。首批3条、主批2926条、剩余41条的实际ROW_COUNT与预期一致，异常处理均ROLLBACK。完整原始工具结果分别保留在private-data-audit/cleanup-20261111/field-values-delete-execution.json、fixture-delete-execution.json、remaining-cleanup-execution.json。

最终验证命令：`python private-data-audit/cleanup-20261111/verify_cleanup_readonly.py`，**exit0**。数据库快照时间2026-11-11 18:26:51：

- 原62表2929个候选ID全部0残留，额外41个精确删除ID全部0残留。
- 全库411组已声明FK逐组孤儿检查，**0孤儿**，@@foreign_key_checks=1。
- 十类主数据目录与清理前快照逐字段比较：只少批准删除ID，所有其他已有ID/业务属性未变。
- 六批恢复记录的全部非清理字段逐项与remaining-before.json比较，0意外差异；61条恢复/注销记录版本均原值+1，状态及清理字段全部匹配。
- 物料16、单位15、供应商10、仓库4、库位8、产品2、工艺包9、QC标准18、设备5、用户13；这些是保留目录数量，不能当作垃圾残留数量。
- 原物料ID1–16全部保留，37签名证据保留并失效；无构造报告批准或无决定的六批放行状态残留。

最终证据private-data-audit/cleanup-20261111/verification-after.json，SHA256 b5758fee4ec75405c382c563de32b20a38e9352becbc803e3546f8e6ea533b88；原始查询响应verification-after-raw.jsonl。

审查方式：**Codex SELF-REVIEW**，不是独立审查人。采用verification-before-completion做最终证据核对；只读校验初轮遇到MariaDB JSON_OBJECT把@@foreign_key_checks写为非JSON的ON，明确定位后仅改为CAST AS UNSIGNED，复核退出0；未降低断言、跳过FK或改业务数据来使校验通过。另一次只读探查误用qc_specification_id列名，返回1054后按真实元数据specification_id纠正，无写入。SQL执行本身无失败、无盲目修复重试。本阶段校验脚本修复1轮，既往记录保留。

没有运行会再次留下构造夹具的集成测试。应用构建/UI验收/部署未涉及，未声称正式页面或全系统验收。数据库删除、目录保护、FK、版本和恢复状态验证已完成。

## 5. 剩余范围与结论

已确认并锁定的两批构造来源及旧临时标准清理完成，无已知本清单残留和孤儿。原有真实/有意义基础资料、原始业务链、审计和原始签名证据保留。不能据此宣称全库每个历史业务值均通过命名规范，也未将既有有意义业务账号/目录仅因名称含历史标识而删除；2026-10-12命名清理历史事实不被本报告改写。

本次范围数据验证通过，待人工验收；不自动置ACCEPTED。实际运行状态仅以MES_TASKS.md最新记录为准。
