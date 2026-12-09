# 来料质量跨岗位 G1 静态设计复核 — 2026-10-19

**G1 静态草案已生成，待用户确认／不是 G2 交互原型／不授权正式开发**。

单一来源：`docs/development/decisions/DCP-INCOMING-CROSSROLE-FLOW-002-PROPOSED.md`、`docs/development/INCOMING_CROSSROLE_002_G1_PAGE_SPEC.md` 和9条RTM。

原图：`D:\codex\_project\gmp\mes-demo\public\design\incoming-crossrole-002.html`；SHA256 `aa6e6d3d3d7f4d5860138e1d80bf242b4d31bf26fa956f798a7172b06e1c1c2e`。浏览器5174路径 `/design/incoming-crossrole-002.html?page=request`，切换 `request / qc / sampling / warehouse / inspection / report`。

Playwright使用本机Chrome在1440×900依次采集六页，全部6/6存在、无全页横向溢出、已检查的字段标签和控件中心偏差≤8px，浏览器JS异常0。证据：`mes-demo/evidence/incoming-crossrole-002-g1/result.json` 与六张1440截图。已逐页视觉查看六图，首页重点、岗位/状态、区块、同排字段、逐容器/检验项目表格、主操作及底部反馈未发现阻断布局；移动/1280/900及动态状态尚未完成，不能写完整G1/G2 PASS。

**已发现合同冲突**：仓库原请验创建需 QC 质量标准；QC接收现不生成取样/检验双单；检验任务需要样品主键；当前取样完成由取样员直接变 COMPLETED，仓管确认负向库存业务尚不存在。必须按DCP审批与G3后续才能变更正式代码/DB，不能直接复用旧独立取样扣减原型。

这六页是产品经理静态视觉稿，不具有录入/保存/权限/数据库交互，不可声称已经实现用户新业务。

## G1-v0.3 2026-10-19 一键生成请验修订

用户最新决定：已确认收货详情中**对每个需检验的物料批次一键生成并提交首次请验单，不弹窗，不由仓管手动录入检验标准**；QC使用既有请验列表及编辑，生成后可查看/状态允许时修改。旧仓库新建请验单静态图和弹窗草案均作废。

已改本机静态设计 `mes-demo/public/design/incoming-crossrole-002.html?page=request`，角色导航更正为WMS收货入口和QC既有菜单，不新增QC确认菜单或仓库样品出库独立菜单；列表内用每批「生成请验单／查看与修改」区分状态。当前静态源码SHA256：`e511378211bdfdf0985b2216519a129080ca6ffb414653f1b11503e3a059cb16`。

重拍六个1440px页面，浏览器基础DOM检查 **6/6 PASS、JS异常0**，图像在 `mes-demo/evidence/incoming-crossrole-002-g1/`，此状态仅表示静态设计捕获正常，**没有在这版上完成交互原型或业务端到端**。正式代码、DB、API/权限不改。

## G1-v0.4 T1 列表补漏与综合判定（2026-10-19）

用户指出上一版缺少列表，且要求检验记录显示检验单类型、合格/不合格/让步接收综合结论。本轮更新静态设计 `mes-demo/public/design/incoming-crossrole-002.html`，增加 `requests-list`、`sampling-list`、`inspection-list`、`reports-list` 四种独立T1页面，左侧现有质量菜单优先打开对应列表，操作列可由列表导航到已存在的详情设计；G1原有六页保留。检验详情增检验单类型、批量、计划/实取样量与相关日期，增综合检验结论区域及让步接收受控QA警示。所有构造数据只用于静态画面结构，非真实检验、企业批准或审计事实。

真实浏览器 Chrome/Playwright 在 **1440×900** 截取4张T1和6张其他详情静态设计：**T1列表4/4、其他6/6基础结构检查通过，JS异常0**，图片与日志见 `mes-demo/evidence/incoming-crossrole-002-g1/list-capture.json`、`result.json`。已检查4张T1截图，查询条件/分页/业务列齐全，检验类型与三种结论展示可见；仍需G1其它视口及完整UIUX审查，静态查询/打印按钮不连真实业务。

静态 HTML SHA256：`f70bc8f692b3300bcb87dc30f4f897ae7d011ee6b4fb3e4b67ea3cbae77689df`；RTM目前10条（NQ-01..10）。正式QMS结果枚举当前未包含让步接收的受控质量决定，**CR-08 未冻结**，不可用前端文案替代受控QA批准，也不可改写FAIL。此修改不构成G2批准或G4正式开发。

## G1-v0.5 正式物料列表样式与完整Demo菜单

已对照正式 \`MasterListView.vue\`、\`global-ui-v2.css\`、\`list-edit.css\` 源码。按正式物料列表的标题卡/查询卡/数据卡、查询按钮/分页、13px表格与32px操作控件改造四张静态T1；按 \`mes-demo/src/prototype-navigation.ts\` 输出全部6组45叶子菜单，默认展开WMS与质量组，其余可展开。已实现的菜单叶子直接打开现有Demo路由，其他叶子回到Demo目录；这并不代表所有叶子已有功能。1440px浏览器4个列表结构检查4/4 PASS，截图见 \`mes-demo/evidence/incoming-crossrole-002-g1/\`；本机5173源页面因未登录跳转登录页，故未取得正式登录态素材。视觉复核发现检验表格右操作列裁切、查询日期内容未完整显示，本轮定向CSS修正脚本重复断言失败（两次均没有覆盖页面），已停止进一步自动修复，状态REVIEW_REQUIRED。静态HTML SHA256 \`36d7e26aa49f6eb5e264e94fbaf5e47a89ab8b301a2a1c7f0f365954b066c874`。

## G1-v0.6 检验记录 T1 真正产品经理审查与定向修正

执行者：`Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max`。用户明确指出此前只做视觉审核，且检验记录连最重要的样品名称都没有。本轮先按检验员岗位任务审查，再做布局修正。

首轮真实 1440 浏览器截图确认以下阻断问题：
- `PM-INS-001 / CRITICAL`：无样品名称和样品编号，检验员不能先辨认实物样品；“物料/内部批号”合并列不能替代样品身份。
- `PM-INS-002 / HIGH`：查询区 5 个条件拥挤换行，日期内容被裁切，重置/查询与主要条件分离。
- `PM-INS-003 / HIGH`：宽表右侧操作列裁切，核心动作不可稳定发现。
- `PM-INS-004 / HIGH`：“让步接收（待QA审批）”被放进检验任务综合判定，提前覆盖了原始不合格语义。
- `PM-INS-005 / HIGH`：报告号、任务号及“检验单号”的业务叫法未清晰区分。

已定向修改未冻结静态稿：第一列起依次为样品名称、样品编号、物料批号；查询压缩为样品身份关键字/任务状态/检验人/类型并与重置、查询同行；操作列固定可见；任务原始判定改为“不合格（待QA处置）”；报告列表采用“检验单号（报告号）”，任务列表保留“检验任务号”。样品名称来源、列宽及正式 DTO 缺口已写入 G1 规格。正式源码/API/DB/迁移/权限未修改。

修后已在同一真实本机浏览器复查 1440/1280/900/375 四个视口：1440/1280 的样品名称、样品编号、批号和所有行操作可见，查询动作同行；900/375 隐藏侧栏并增加“左右滚动查看任务状态、日期、综合判定与任务号”提示，首要样品身份和操作仍固定可见。375 是桌面项目的压力场景，样品编号会缩略且需横滚获取其余列，保留为开放 HIGH，不将压力场景说成完整响应式通过。

`ui-ux-pro-max` 已完成八组定向检索；产品首次窄查询无命中后按规则重试 `healthcare`，Vue 栈 `responsive data table accessibility` 与一次更窄 `table` 均无已验证命中，因此栈部分采用 Global UI V2 与本地快速参考，不伪称获得专用规则。采用的命中包括 Data-Dense Dashboard、Table Handling、Long Token Wrapping、Form Labels、Error Recovery、Empty States、Focus States、Keyboard Navigation 和企业可读字体层级。

证据清单：`docs/review/evidence/INCOMING_INSPECTION_T1_G1_V06_AUDIT.json`。清单真实记录静态稿没有查询、重置、键盘、焦点、加载/空/错误态等交互，因此为 `IN PROGRESS`；最终校验器 exit 1，只剩两项真实交互检查和一项窄视口几何检查未 PASS。未修改校验器或把 NOT RUN 伪装成 PASS。当前结论仍为 `G1 REWORK IN PROGRESS / NOT PRODUCT MANAGER APPROVED`，不得写产品经理验收通过。

## G1-v0.7 最终设计交付复审
执行者：Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max。继承已读技能与八组知识查询；本轮范围为未冻结G1列表及一致性修正。
发现并修正：批号排位不符合最新指令；任务号挤占报告号；默认本人/关键字与全体结果冲突；样品名称拼接无权威后缀；T3仍残留让步接收原始判定；取样总量与本检验样量混淆；所有行打开首条样品。报告号未生成保持空语义，不虚构编号。
最终画面：样品名称、物料批号前两列加重；样品编号第三；类型/任务状态/检验人/完整日期/综合判定/检验单号（报告号）/操作随后。1440与1280四条件及重置查询同排；900整组重排；375保留名称与批号优先，表格内横滚取其他列。真实浏览器4个视口HTTP200、JS错误0；已逐张查看，名称、批号、对齐、密度、操作区均已审查。1280的报告列须表格内横滚，已有明确提示；375非桌面操作验收。
已核对第二条微晶纤维素详情，名称、批号、样品号、任务号、报告号与列表一致，未显示首条药用甘油的结果。其他记录的项目结果/签名/权限验证留G2。
几何工具check_horizontal_labels对静态span识别0对，结果pass=false；不能用它证明表单几何通过。静态设计按截图人工核对标签控件同行；完整键盘/筛选/分页/错误/角色/签名/数据库场景NOT RUN。
基线：v1.0.23 + Global UI V2/T1；写入白名单：mes-demo/public/design/incoming-crossrole-002.html、当前候选G1规格/RTM/DCP、交接及复核状态/MES_TASKS；正式源码/DB/API/迁移无修改。
结论：本轮指定G1列表修订稿已交付审阅；G2/G5与产品经理最终验收未通过，待确切版本用户确认。原v0.6失败清单保持历史，不改判。
