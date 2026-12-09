# 喉咽茶完整DEV软件流程：生产执行前进度与待决授权

## 基线与用户目标

实际读取AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md相关路由、DCP-HYTEA-BATCH-655-CPP-EBR-EXECUTION-20261111.md及清理/来源记录。沿用FINAL BASELINE v1.0.23及批准补充；当前任务是批655完整软件流程测试，不是实际药品质量放行。用户明确“走测试的整个流程啊”，并授权仅本次本机测试使用已有DEV岗位凭据自动认证、密码不输出或写入脚本；详HYTEA_FULL_SOFTWARE_FLOW_20261111.md。

## 实际推进与设计差异

没有应用源码、接口、数据库结构或冻结流程设计变更。使用与现有业务场景匹配的19项构造输入，来源单独标注；不等待真实当批实验室读数，也不把构造结果当真实测量。未新增主数据、测试人员或占位业务记录。

| 环节 | 实际结果 |
| --- | --- |
| 六批原辅料检验 | 19项执行/结果签名完成，任务771–776均QC_PASSED |
| QC独立复核、报告及QA物料决定 | 分别由11568、11569正常岗位API执行；6份独立作者报告APPROVED，决定682–687；六批RELEASED/AVAILABLE |
| 生产质量计划 | 666 APPROVED，QA签名5271，contentHash非空 |
| 生产批下达 | 655 RELEASED，快照589，唯一执行单元628 |
| 工序/eBR初始化 | 工序779–786与表单822–829均8个；尚未启动工序 |
| 库存及领料 | 精确6行BOM已预留；领料单524 CONFIRMED |
| 称量与独立验证 | 129–134共6条VERIFIED，目标与实称96/48/48/16/30/1.4kg；设备77及既有冻结策略未改 |

数值/文字载荷词法检查exit0、0违规；17个数值单位和冻结限度逐项核查。所有业务写入通过正式8080 API，带必要If-Match、幂等键、资格和独立签名；未通过SQL写业务数据。认证源只在内存使用，认证请求/响应不写业务日志；不复制密码到脚本。技术幂等UUID不进入业务名称或编码。

## 当前待决范围

1. `mes:clearance:record`与`mes:clearance:review`目前仅admin拥有。8工序都冻结要求签名清场+独立复核；不能由同一admin完成两者。已提交生产角色287加记录权限、QC复核角色290加复核权限的精确DEV方案，未获批准、未写IAM。
2. 8份冻结eBR均要求生产角色287独立复核；当前该角色仅账号11572。已提出新建`production.reviewer／生产复核岗位`、绑定既有角色287并安全保存凭据的单独方案，未批准、未创建。不用管理员代录制造表面独立，不改冻结模板、快照或独立性要求。
3. 后续包装字段要求100ml药瓶及标签物料批。只读检查现有物料14/16无物料批；进入该步骤前需按本次已授权的软件测试场景，通过正常收货/质控流程准备有意义的包装记录，并核对现有供应商/单位/适用规则。尚未写入或伪造包装批号，不能用原料批充当包装批。

两项安全/身份授权方案及原角色快照见docs/development/decisions/HYTEA_DEV_CLEARANCE_ROLE_GRANTS_20261111.md；批准问题已发给用户。本轮不会把“使用已有凭据”误当作新增权限、角色或身份授权。

## 修改范围与验证

文件仅限private-data-audit/hytea-resume-20261111/内的只读检查、业务输入、独立来源元数据、局部流程驱动及脱敏执行日志，授权/权限提案、本报告与MES_TASKS.md；保护用户所有既有未提交文件。**迁移0，Flyway仍076；无Git提交/推送、无新环境。**

实际命令run_qc_flow.py（先771、再772–776）、release_batch.py、prepare_material_issue.py、prepare_weighings.py均exit0。最终重新登录读取6个release-review、计划、生产批、8工序、8表单、6称量及6预留：断言通过，工序启动数0，未把初始化当执行完成。

最新证据private-data-audit/hytea-resume-20261111/pre-operation-verification.json，SHA256 `6c52708caefadb96ddb3739ae09b8a279791550eb8e7705163c3846c528d3383`。每个具体业务POST的HTTP状态、脱敏载荷和返回证据在api-execution.jsonl；各QC链结果、批次/计划、领料与称量有独立回读文件。

前置探查中曾错误使用不存在的`/master/equipment`地址得到403，定位真实EquipmentController后使用`/equipment`；生产岗位不具设备目录查看权限，保持403未扩权，改由已有管理员只读核查。未因此修改门禁或业务角色。只读路线初次仅查current-definition未命中旧模型，通过模板497实际绑定的operationDefId核查得到8工序及9CPP，保留两次快照，不把未命中宣称路线不存在。

## 审查与结论

Codex **SELF-REVIEW**。当前API软件测试前置环节已验证；清场及独立生产复核身份仍待用户决定，后续工序、成品质控、QA成品放行、入库和归档未运行。没有应用编译/迁移需求，未运行会保留无意义夹具的测试。没有完整UI审查清单，**不声称G5、整批端到端PASS、临床GMP证据或ACCEPTED**。运行状态仅MES_TASKS.md。

## 追加证据：已批准的访问配置及OP01

上述执行前快照保留。用户随后批准两项清场权限及独立生产复核账号；正式IAM差异仅287加mes:clearance:record、290加mes:clearance:review，新账号19289只绑定287。对照clearance-role-before/after.json及production-reviewer-account.json可核验；凭据不在证据中。

批655已正常开始；779工序已有清场双人签名及四项投料，822已有生产提交/签名。独立复核HTTP403的根因是网关需要ebr:review:verify，而当前287无此权限；requestId e5cdf45d-9130-4c83-8fd3-ac87a42d771c。补充范围另列于原访问授权记录，等待明确答复，不把此前两项批准扩大成第三项权限。新账号通过正常登录且冻结独立角色检查保持不变。

OP01手工批号曾误填数据库ID。按EbrRuntimeRules的文本规范、实际显示值与字段“实际物料批号”语义，需使用对应lotNo。核对正式material-lot及charge GET后，采用已有管理员受控更正权限逐项追加四个修订，由原生产岗位重新提交和签名；没有管理员代审。前后证据op01-lot-correction-before/after.json：822从revision1至5、旧签名失效、四个业务批号正确、新生产签名有效。驱动后续批号同步修正。

本阶段三项定向脚本exit0；剩余角色及包装前置有只读盘点，sampler11566可复用。14/16无包装批次或供应关系，正常收货确认要求批准的物料供应来源，不能以无外键校验为理由填写不存在批次。保存此依赖，不制造供应资格。工具凭据存储适配和批号语义共两轮局部修正，前次失败事实不删除。仍为Codex SELF-REVIEW；无源码/迁移改动，未执行整批验收，实际状态只见MES_TASKS.md。

最终补充验证verify_current_stage.py：初次KeyError来自错误选用IAM详情DTO的口令策略字段；依据AuthController改读/auth/me。渲染provenance仅当前行，历史校验改由READ ONLY事务核对真实previous_revision_id和签名状态，保留完整验证目的。这是第3轮局部工具修正。重跑exit0；四字段修订1→2、前驱值仍存在、旧签名INVALIDATED且新签名VALID，实际工序完成数0。证据current-stage-verification.json SHA256 `d3c970fc28c4f87ed73cb99069ced645e8a6a94bb19e14e92e019e93e97446e1`，没有弱化产品测试或验收合同。
