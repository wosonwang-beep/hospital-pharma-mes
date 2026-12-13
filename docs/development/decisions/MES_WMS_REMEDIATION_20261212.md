# WMS-REMEDIATION-20261212：仓库管理审查问题修复执行卡

状态：IMPLEMENTED / TARGETED VERIFIED；完整G5 NOT READY。用户在本轮明确指令“修复问题”，承接 docs/review/MES_WMS_PRODUCT_DESIGN_REVIEW_20261212.md 的具体问题与五个整改包。
本记录锁定已有批准功能的实现修复，不建立新业务基线或新页面原型，不将一般修复指令冒充冻结合同扩展批准。

## 基线与适用规则

- 真实读取 AGENTS.md（SHA256 36f3ce9b1ab0e45120f9d8c4e0a43732b193cea77b727c05364fb2e571b2b8a1）、MES_DEV_RULES.md（137229aa6ac51afbfd25c3b041062f29574d8c6861e05a7f72638fe2e29bc1d2）、当前MES_TASKS、PROJECT_BASELINE相关WMS权威路由、MES_TEST_DATA_RULES全文。
- FINAL BASELINE v1.0.23及已批准WMS/收货/跨岗补充；DCP_WMS_REQUEST_ISSUE_BUSINESS_FLOW_20261210.md v3，原型锁 EB3DC37A10C3E063345D789C996A8374EEDE6B78246938B0698948FC9432C072。
- Global UI V2 / T1–T6；收货12月8日居中明细弹窗锁、11月2日交互规则、桌面1440/1280批准。
- 唯一实际开发/构建/验证目录为 D:\codex\_project\gmp\hospital-pharma-mes，main / 012082662953b7548b5f4ccdd58b755097f48633，5173→8086、既有MariaDB/Redis。
- 已有MES_TASKS.md审查条目及application-local.yml修改保留；本轮不修改用户本地配置。历史ACCEPTED与R10/655/Q01的停止和原失败保留。只读列表出现655不等于操作该批。
- mes-feature-workflow为显式调用技能，本任务没有启用它；继续执行仓库已有工程门禁及必需mes-ui-ux-audit/ui-ux-pro-max，不生成新的阶段签名或批准事实。

## 范围、影响与复用

1. OUT-01/02/03：统一已有处方身份读取/命令投影；创建成功即固定身份、保留两步提交恢复；按现有单位换算和六位精度同量纲判断，不改后端额度门禁。
2. OUT-04–12：本单累计配量/取消副本、草稿需求上下文、候选约束和失败重试、来源切换保护、退料409保值、预留条件说明、FEFO/原数值、退料信息一致及来源活动状态。
3. IN-01–08：提示匹配现有单号查询；已选库位真实归属；关联错误态；旧合同必填；附件/赋号同意图重试；成功读取刷新；补已有PENDING_WAREHOUSE筛选。同步既有状态选项不是新增状态；若发现实际冻结契约冲突先记录，不扩大。
4. INV-01–13：新操作初始化、摘要重载/可见来源、原收货量标签、已有厂家批号投影、门禁说明、旧结果范围、精确显示、授权单位标签、冻结409、V2颜色、长码、状态复用与技术标签业务表达。
5. 低优先级仅做同结构内的已批准标签/显示/间距/必填标记修正；不重构T4为新弹窗，不新增菜单/表/状态/权限/接口/盘点/采购财务/移动端，不重写历史编号、质量或签名证据。
6. 复验取样与预留跨域语义、一键请验日期业务定义等报告中的待核项只继续定位，不臆造释放预留/改历史日期。产品增强需先与既有批准范围相符。
7. 实现直接修改权威Windows当前文件，每次写前校验原文/哈希；云端只留分析/证据和传输脚本，不编辑/构建镜像应用。

## 文件白名单及职责

- root：backend/mes-wms/src/main/java/com/hospital/mes/wms/application/WmsViews.java；
  backend/mes-wms/src/test/java/com/hospital/mes/wms/application/WmsIssueProjectionTest.java。
- 出库组：frontend/mes-web/src/views/wms/MaterialRequestDetailView.vue、IssueDetailView.vue、IssueReturnCreateView.vue、MaterialRequestPicker.vue；
  wmsQuantity.ts、wmsQuantity.test.ts、WmsOutboundRemediation.test.ts。
- 收货组：frontend/mes-web/src/views/wms/ReceiptLiveView.vue、receiptLiveRuntime.ts、ReceiptAttachments.vue、WmsLookup.vue、WmsReceiptRemediation.test.ts；
  frontend/mes-web/src/views/quality/IncomingListView.vue、incoming-contract.json。
- 库存组：frontend/mes-web/src/views/wms/WmsManagementListView.vue、MaterialLotView.vue、MaterialLotLineage.vue、types.ts、WmsInventoryRemediation.test.ts；
  frontend/mes-web/src/views/quality/FunctionalQualityActions.vue、InventoryDecisionRecovery.test.ts。
- 所有共享数量helper由出库组单独写，库存组只消费；backend投影由root写。若现有组件/API依赖要求其它文件，先更新有依据的影响分析与白名单，再修改。
- 文档：本执行卡、MES_TASKS.md、本轮结果报告；private-data-audit/wms-remediation-20261212内的原始数据准入/哈希/命令/日志/截图/审查文件。现有测试断言、门禁、迁移、批准原型与冻结releases只读。

## 验证与数据准入

- 必须在每次测试、重跑或浏览器采证前完整实读MES_TEST_DATA_RULES及DEV_RULES §9/9A，记录命令/时间/hash和实际载荷语义；词法检查不替代业务审查。
- 新后端投影测试为无DB内存序列化，表达旧处方/新冻结处方出库明细身份、原单位和数量；没有业务写入或质量事实生成。
- 新前端回归验证用户操作和失败恢复，使用有来源/单位关系的内存样本；不得用mock称真实页面验收。应用改动前尽可能记录新回归的RED，旧断言不改；高风险问题必须有针对性GREEN证据。
- root集中调度最小受影响Vitest、WMS Java单元与编译/前端构建；不自动跑全库回归、旧停用IT或修改测试契约。实际业务写入只在来源/关系/编号/精确归属与回滚均完整准入后执行；不写用户既有受控业务记录。
- CUAWright复用本机真实环境，先覆盖上一轮现场缺陷，再按当前可用样本验证恢复、来源与数量；完整矩阵仍保留，未运行状态不得缩成通过。
- 必要的当前应用构建及本机8086更新属于修复验证，仍需先查当前唯一进程与迁移影响，保存现有启动方式；不引入第二后端或改变本地配置。
- 审查为ChatGPT SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max；最终绑定真实manifest。修复闭环与完整G5分别报告，不自动标ACCEPTED。

## 预算与停止

本任务同时涉及后端投影、前端数量精度、幂等编排、跨模块交接及真实联调，按MES_DEV_RULES §6A的非普通UI集成任务预先设120分钟初始实施/验证预算；从首个应用/新回归写入开始记录。不是将普通页面美化任务延时。该任务不改变普通UI30分钟规定，也不重置任何历史任务轮次。
本轮首次实现后最多20次自动修复，root统一累计，各组不得另开计数。相同失败经一次针对性修复仍复现即按根因停止并报告；设计冲突/无可靠数据/破坏性动作按原门禁处理。达到预算不继续新修改或测试，不借分组延长。


## 本轮实施与验证收尾

- 记录时间：2026-12-12T18:56:12.663017+08:00；统一首写17:22:13+08，固定截止19:22:13+08，使用7次修复轮次，没有重置预算。
- 16个应用文件及6个新增测试文件已落权威Windows main；未改旧测试断言、DB/API/权限合同、迁移或用户本地配置。
- R6影响补记：实际出库列表长单号硬裁经源码定位后，根代理明确授权扩入 frontend/mes-web/src/views/wms/WmsListView.vue，只修出库分支列宽、完整值及可发现/键盘横滚，现有收货读取逻辑保持。R7仅复用既有TableOverflowHint覆盖申请/退料列表。
- 新前端54/54、既有选中13/13、后端11/11，共78唯一用例PASS；R7受影响组14/14为同一集合重跑，不重复累计。最终vue-tsc/Vite构建PASS。
- 162张实际原图全部逐张审查，107个最新canonical，360组标签/控件配对、0违规；历史25张含FAIL原图保持，最终原图没有FAIL分类。管理员GET/auth与未保存输入/取消/滚动/导航，无真实业务写入。
- 原validator实际exit1/FAIL：缺必需截图和完整交互/几何；19项WCAG保留NOT RUN。冻结33surface×状态/视口162单元，只观察82，缺80；含新增补证198单元缺91。不宣称完整G5或用户ACCEPTED。
- INV02保留部分修复：摘要保值和来源提示已解决，缺trace/receipt权限仍不能读取原收货事实；不新增来源投影或扫库回填。
- 报告：docs/review/MES_WMS_REMEDIATION_RESULT_20261212.md；完整manifest：private-data-audit/wms-remediation-20261212/audit-manifest.json；原始日志、各轮失败、before/after、8份逐图分审与最终源码hash同目录。
- 应用组合SHA256：6fc6551dd3328133d149c8c4f4764c8e83e14b2c7e84d606a9693d2b9d778360；manifestSHA256：b2871e9a018f1674e98992156c6b02285d8a8e6d010f774b833452957bf0f416。
- 本轮未提交、推送或合并；保留MES_TASKS既有历史、用户application-local修改、R10/655/Q01停止记录及无关未跟踪文件。
