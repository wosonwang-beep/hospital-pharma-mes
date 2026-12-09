# R10 下一阶段：旧夹具业务写入准入

APPROVED / 有界实施。用户明确回复“批准追加30分钟，仅应用准入阻断补丁并编译”。执行窗口为2026-12-03 15:30:44–16:00:44（北京时间），从本次首个实测时间起计；最多2次定向修复，原累计2继续。只允许下述三文件补丁、测试源码编译及记录同步，不解除“停止测试”。本文件保留原PROPOSED文件名以维护既有引用。

批准前事实：此前15:17窗口结束后只做只读审查与候选准备，没有延时实施或新增数据库写入/迁移/测试。以下“候选未应用”描述保留为提案时事实；实际应用与编译结果以本次结果记录及MES_TASKS为准。

## 已完成的具体审查

6个已知生成入口逐文件记录SHA256及准确问题行，见private-data-audit/business-data-cleanup-20261203/round3-producer-source-review.json。这是静态源码审查，不是全库/全仓库合规结论。

- IncomingQualityFixture:34–38在任何业务载荷门禁之前创建用户/资格、随机业务编码及Incoming kg/salt/source，10个直接子类共同使用此入口。
- RealBusinessScenarioSeedIT:174的@Commit仍在；176只检查四个值，未覆盖实际写入；286补造资格，442/489写固定结果；另外两个测试入口也未使用完整数据准入。停用准备工具不会使这份现存源码自动停用。
- 另4个入口为RealisticIntegrationSeedIT、RealisticProductionFinishedSeedIT、DemoRoleQualificationSeedIT、NativeConcurrencyIT，存在持久提交、资格写入、固定读数或泛化业务值等需进一步审查路径；本批不扩大为全部改造。

## 可审阅的最小候选

准确差异：private-data-audit/business-data-cleanup-20261203/next-stage-data-admission.patch；原/候选SHA256在相邻next-stage-data-admission-source-hashes.json。只准备文件，未应用。

1. BusinessSeedPayloadGuard开放既有静态检查入口，供来料夹具复用，不复制检查器。
2. IncomingQualityFixture把当前三项真实将写入的名称提为同一常量，先调用已有检查器再进入原setup；实际写入复用同一常量，避免“检查一份、写另一份”。目前这些值会被现有规则拒绝，必须先完成完整场景数据整改才可运行。
3. RealBusinessScenarioSeedIT增加@BeforeEach明确失败，阻断现存三个未完成来源审查的入口进入业务写入。保留原案例、@Commit、原断言和阈值；不是SKIP，不会给测试判PASS。只有完成实际来源、资格、读数和业务编码整改后，才可移除此临时准入阻断。

本候选只防止已知不合规入口继续污染；不声称已提供可运行的真实场景。不可通过随便改名称、删门禁或手填“已审核”标志解除。其他4个入口仍需完整数据审查；153条存量候选不因此可删。

## 请求的明确范围

从批准时起追加30分钟，最多2次定向修复（累计从2继续），仅应用上述3文件候选，编译测试源码但不执行测试，核对原断言/阈值不变并同步MES_TASKS及原Planning。若新增问题超出范围或同签名定向修复后再现立即停止。失败日志保留。

不恢复单元/集成/UI/生成器执行，不执行V078，不重启部署，不删除153条受控/待核记录，不动7条缺名。依据MES_DEV_RULES §6A：“任何需要扩大时间预算、增加修复次数或修改本节的请求，必须由用户明确批准。”本确认仅因已记录窗口结束；此前编号规则及安全清理授权不重复询问。
