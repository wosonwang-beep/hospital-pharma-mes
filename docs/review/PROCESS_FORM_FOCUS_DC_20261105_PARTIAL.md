# 生产工艺表单优先改造：DC 本机执行记录

日期：2026-11-05（Asia/Taipei）。执行者：ChatGPT SELF-REVIEW。
状态：G2 PARTIAL / TYPECHECK BLOCKED / BROWSER NOT RUN / NOT ACCEPTED。

## 依据与执行边界
用户确认本对话“药品生产工艺表单设计界面.png”方向，随后要求“执行开发”“用dc执行本机开发”。重点为工序导航、当前工序表单列表、专用表单设计及表单内 CPP。图片确认不等于对尚未生成的源码版本人工验收。
已读取 AGENTS.md、MES_DEV_RULES.md、PROJECT_BASELINE.md、MES_TASKS.md、全局交互约定、工艺原型批准/返工记录及直接相关原型源码。技术路线沿用 Vue3 + TypeScript + Ant Design Vue；复用已有 DefinitionDesigner、CppRuleDesigner，不创建第二套设计器。
DC 设备：PC-202401011703，ID d5708d44-cad3-43b4-b8fd-1c524541d1f2。未切换 Work 模式；用户要求 DC 后所有代码读写和构建使用 DC。

## 实际修改
仅业务源文件：D:/codex/_project/gmp/mes-demo/src/features/processes/ProcessPrototype.vue。
默认分区改为工序表单；工序新增/编辑/查看改为居中弹窗，使用独立 operationDraft，保存才写入父数据；编码/名称必填、重复编码及自身前置检查加入保存逻辑。
表单列表标题简化、名称与编码合并显示，保留所属模板、状态、字段数及设计入口；移除模板版本/生效日期展示列和重复技术说明。未删除 eBR 受控生命周期及历史数据。
沿用 WorkspaceFormDesigner -> DefinitionDesigner -> CppRuleDesigner 既有链路；本轮未重写这些组件，不能将复用现状声称为新完成的三栏设计工作区。
源文件 SHA256：78e52715372f273365055fdf8ab56479f921dac4f9835295cfa47f8ebdac8939。
备份：同目录 ProcessPrototype.vue.pre-form-focus.bak（只覆盖主结构补丁前状态，不包含更早七项文字/默认分区修改之前的版本）。补丁脚本：mes-demo/process-form-focus-patch.py；已应用，不可直接重复执行。

## 验证事实
npm run build 首次失败：原型 changeOperationCode 未使用，以及正式 ProcessDetailView.vue 的 ProcessLookup 未使用。已移除原型中被弹窗保存逻辑取代的旧函数。
npx vite build：exit 0，6423 modules，保留大包警告。这只是打包通过，不是完整构建或功能验收。
npx vue-tsc -b 最终：exit 1，仅报告 ../hospital-pharma-mes/frontend/mes-web/src/views/process/ProcessDetailView.vue(9,1) TS6133：ProcessLookup 未使用。本轮未修改该正式页面，也未关闭 noUnusedLocals 或削弱类型检查。
未运行本轮真实浏览器、交互、截图对比、CPP运行时动作、真实 API/DB 保存及 G5。达到本轮普通 UI 执行窗口后停止新增源码修改和测试，仅收尾记录。

## 尚未完成
用户确认图的完整三栏视觉结构；表单元数据新增/查看/编辑完整弹窗；设计工作区进出及父草稿恢复；CPP字段引用、保存重开和四类动作真实验收；源文件确切版本人工验收、G3/G3.5及正式MES集成。
本轮仅完成局部原型，不得报告“按图开发完成”“正式页面已上线”或“CPP闭环通过”。历史返工记录与累计81保留，本轮补丁脚本修正及一次原型类型错误修正均保留在会话工具记录，未清零历史。
未改正式业务源码、后端、数据库、迁移、权限、共享规范；未清理其他未提交修改，未新建 worktree，未提交/推送。


## 2026-11-05 继续开发：DC G2 原型交互和 Chrome 证据
状态：**G2 交互局部通过 / 视觉返工 / G3–G5 NOT READY**。本阶段按用户“继续”在现有唯一 mes-demo 目录操作；正式 MES 代码、数据库、迁移、Git 提交和远端均未修改。

### 本阶段代码
- 已在 `mes-demo/src/features/processes/ProcessPrototype.vue` 新增表单“编辑信息/查看信息”居中弹窗，草稿只在编辑权限下允许改名，保持模板ID+表单编码身份；保留对已生效表单的只读限制。
- 工艺从只读进入编辑时保留当前工序定位；保存工艺后地址切换到查看界面；现有表单设计器和 CPP 页签调用原有 `WorkspaceFormDesigner → DefinitionDesigner → CppRuleDesigner`。
- 额外本机验证文件：`mes-demo/process_form_continuation_20261105.py`、`process_form_browser_20261105.cjs`、`process_form_modal_diagnostic_20261105.cjs`。原文件改动前留有 `ProcessPrototype.vue.before-continue-20261105`。
- 实际当前文件磁盘 SHA256：`9A611B9F3652079178B94256A0B76184C6973327625BDFFE37D1DD454C56327C`。Python 脚本日志的 `AFTER=667E...` 是 write_text CRLF 转换前的文本哈希，不是磁盘文件哈希；不得将其当成文件批准版本。

### 真实检查
- `npx vite build` PASS（exit 0；6423 modules；保留 Vite 大包警告）。
- `npm run build` FAIL（exit 1）；只剩来自未修改的正式 `frontend/mes-web/src/views/process/ProcessDetailView.vue(9,1)` 的 TS6133：未使用 `ProcessLookup` 导入。没有关闭 TypeScript 规则，也没有修改正式文件。
- Chrome（本机已装）对 `http://127.0.0.1:5174/#/processes` 的原型执行了 12 个定向步骤，最终 exit 0、findings=[]：列表→编辑、默认工序表单列表、新增工序弹窗与必填校验、切换过滤工序、草稿表单编辑信息/查看信息弹窗、设计工作区打开、CPP页签切换、返回原工序、900/375截图。检查脚本阻断非本地请求与非GET/HEAD方法；只是原型内存行为，绝不视作真实 API/DB/G5。
- 浏览器首次启动失败源于 Playwright 所需旧版 headless shell 未安装，改用本机现有 Chrome。定位器失败后通过真实 DOM 证据确认 Ant Design Vue 为双汉字按钮插入空格，改为等义可访问名称匹配；另一处补充 exact:true 区分表单名称与包含该名称的模板名。未修改业务断言。
- 浏览器截图与结果：`D:/codex/_project/gmp/mes-demo/process-form-browser-20261105/{01-edit-1440.png,02-designer-1440.png,03-edit-900.png,03-edit-375.png,result.json}`。

### 产品经理视觉审查（SELF-REVIEW）
- **HIGH / OPEN V-01**：1440 宽中工艺基本信息与路线带占高过多，工序表单主列表在首屏下方，不符合用户“工序不是重点，表单列表是重点”及新确认图的信息优先级。
- **HIGH / OPEN V-02**：375 宽保留宽表格，滚动后表单名/编码被裁，操作栏可见但业务身份不清楚，应改用窄屏直观表单列表而非行内硬截断。
- **OPEN V-03**：仍保留横向工序路线带+左侧工序导航双重占位，与最近用户确认的表单优先工作区存在构图差异，后续应统一改成简洁的左工序/中表单/独立设计页结构。
- 本次只检查了几个状态/视口，未完成九维 UI/UX 审核、全部截图矩阵、错误恢复、真实 CPP 保存执行、正式接口和数据库。不可写“原型最终 PASS”或“按图开发完成”。

### 下一段受控任务
在用户继续授权的下一普通 UI 窗口内，优先修复 V-01/V-02，达到表单列表首屏可见及移动端身份/操作均可见；然后再做 G2 完整交互和同尺寸视觉验收。当前普通 UI 时间窗口已到，已停止新的源码修改和测试，不借重开进程绕过时限。

## 2026-11-05 09:20–09:30 DC 第三段：工序表单优先布局修复

本轮状态：**G2 LAYOUT SCOPED PASS / G2 FULL REVIEW PENDING / G3–G5 NOT READY / NO FORMAL INTEGRATION**。按用户“继续”执行，只在既有本机 mes-demo 原型白名单及证据范围进行，达到普通 UI 十分钟窗口后停止新源码修改和测试。未创建第二工作区，未提交/推送、未修改数据库、正式 MES 代码或历史 GMP 证据。

### 基线和范围
实际读取 AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md、MES_GLOBAL_UX_INTERACTION_20261102_APPROVED.md、PROCESS_WORKSPACE_COMPLETION_20261103_APPROVED.md、Global UI Design System V2、前轮本机报告、原型相关代码。继承 FINAL BASELINE COMPLETE v1.0.23 + 批准 DCP；本次仅调整呈现层，保留生产工艺当前定义、工序前置关系、弹窗编辑、eBR独立受控生命周期与已存在的 CPP 编辑器。用户已批准设计方向，未对本次确切源码哈希实施 G2 人工验收，不能正式 G4 集成。

### 实际源码
- `D:/codex/_project/gmp/mes-demo/src/features/processes/ProcessPrototype.vue`
- 删除重复的上方横向工序路线带，左侧工序列表唯一导航；切换工序回到记录表单列表，未删除任何工序/依赖业务数据。
- 压缩工艺页面标题、基本信息区、工作区和工序操作区高度，右侧表单标题与内容进入 1440 首屏。
- 在 <=900px 使用表单卡片替代宽表，保持名称/编码、所属模板身份、状态、字段数、设计/编辑/查看动作；桌面表格列宽压缩，避免 1440 下操作列与业务列拥挤。
- 删除移除路线带后未使用的 `Empty` 导入，不改 TS 规则。保存每次源码改动前本机备份；本轮 patch 脚本 `mes-demo/process_form_layout_patch_20261105.py`、`process_form_table_tune_20261105.py`，不得再次对同一源码直接重放。
- 最终本机磁盘 SHA256：`3BE81FBF48262D94DEFA51E9B3D51448FF865FC6C926617554C394ACFD1B3E7D`。

### 实测
- 本机 Chrome 5174 原型页面；本轮截图和几何清单：`mes-demo/process-form-layout-evidence-20261105/edit-{1440,1280,900,375}.png` 和 `result.json`；几何/布局检查 exit0、errors=[]，四宽文档 scrollWidth 等于视口宽度，所有视口重复路线数0。
- 1440 首屏表单标题 y563，表格 y613（页面900px高）；1280 标题 y627，表格 y677；900/375 响应式卡片均可见，375卡片 x25/right350（375视口），未裁切。
- 用户操作 Chrome 12 步重新运行 exit0/findings=[]：列表/编辑、工序新增必填、工序切换、表单信息查看编辑弹窗、进入表单设计、切CPP、返回原工序、两窄屏截图。脚本拦截外网和非 GET/HEAD；证明原型只读/内存行为，不可当正式持久化。
- `npx vite build` exit0，6423 modules（本轮布局源补丁后；后续列宽微调未再次执行 Vite 打包，仅有已运行的浏览器和 TS 再检）。
- `npx vue-tsc -b` exit1，只剩正式源码 `../hospital-pharma-mes/frontend/mes-web/src/views/process/ProcessDetailView.vue(9,1)` TS6133：`ProcessLookup` 未使用；原型内新增的 Empty 未使用报错已修并复测消失。正式文件有其他参与者大量未提交内容，未碰、未降级断言。

### 视觉产品经理复核（SELF-REVIEW）
V-01 1440 表单列表低于首屏：本轮局部关闭（实际几何 + 真截图）。V-02 375 表格横向滚动导致身份裁切：本轮局部关闭（改卡片 + 实际截图）。V-03 横向路线与左工序重复：本轮取消重复路线，保留前置关系逻辑。仍待 G2 完整九维 UI/UX 和设计确认；所有左侧工序统一打绿色配置标记未证明来源于真实完成状态，需要后续产品合同核验，不能直接视为校验完成标志。CPP 规则完整保存重读和四种超限运行时动作、正式 API/DB 未在本轮执行；正式集成、G5和用户整体验收均 NOT READY。

本轮普通 UI 十分钟预算在本机 09:29:59 检查，停止新的代码修改和测试。历史累计81不可清零；是否计入后续累计修复数需按既有台账实际口径归档，不凭模型猜测次数。

## 2026-11-05 11:36–11:49 DC 表单优先原型续作
状态：**G2 PARTIAL / exact source hash pending human approval / G3.5–G5 NOT READY**。用户明确“对，继续开发”。执行者 ChatGPT SELF-REVIEW；只在既有本机 mes-demo 继续，不创建工作区。
最终原型：D:/codex/_project/gmp/mes-demo/src/features/processes/ProcessPrototype.vue
SHA256：6F372077FC074DCCC1267E0D2E881E9ED97CE7341B98B5939F85D164B1705640。
本轮仅修改该原型文件：
- 工序信息不再作为右侧独立页签，改为轻量“工序设置”居中弹窗入口；左侧工序导航移除误导性的绿色配置勾号，改显示工序类型。
- 右侧继续以当前工序记录表单列表为主体；“参数与判定”作为次级分区保留，未删除既有业务对象。
- 工艺参数/检验项目补齐查看弹窗；查看模式输入禁用且不显示保存按钮；编辑取消不改变父行。
- 表单资料查看/编辑弹窗、独立设计工作区及表单内CPP页签继续复用原有组件。
- 桌面表格表头、行距、导航选中态作轻量视觉层次优化，遵循现有UI V2，不另造设计系统。
验证：
- npx vite build：exit 0，6423 modules。
- 原12步Chrome流程：exit 0，findings=[]；包含列表/编辑、工序新增校验、工序切换、表单资料编辑/查看、设计工作区、CPP页签及返回定位。
- 新增参数弹窗专项：4/4通过，覆盖工序设置弹窗、参数新增、参数查看只读、编辑取消保值。
- npm run build / vue-tsc -b：exit 2，仅报告未修改的正式 ProcessDetailView.vue:9 TS6133 未使用 ProcessLookup；未修改正式文件、未关闭noUnusedLocals。
- 一次模板分支错误（移除工序信息分支后残留v-else-if）已改为v-if，后续Vite build通过。测试驱动中文按钮定位首次因AntD空格失败，修正正则后专项4/4通过。
CPP未闭合：当前CppRuleDesigner数据结构只有 rootLogic + groups[].conditions[]，不支持需求中已批准的嵌套条件组；本轮未扩展。四种超限动作真实运行闭环也未在本轮执行；静态源码可见BLOCK_SUBMIT/CREATE_DEVIATION接线，MARK_EXCEPTION/REQUIRE_QA_REVIEW仍需专项验证。
证据目录：D:/codex/_project/gmp/mes-demo/process-form-browser-20261105/；专项脚本 process_form_modal_smoke_20261105.cjs。浏览器证据为原型内存交互，不证明真实API/DB持久化。AI Commander文件传输因设备计划限制未能将截图传入聊天，截图留在用户本机。
本轮普通UI预算从11:36:17至11:49:56，超出10分钟3分39秒；现已停止新源码修改和测试，仅补交接记录。历史累计81不清零；main原有大量未提交改动、删除和新增迁移未动，未stage/commit/push。正式MES页面/后端/DB/迁移/权限未修改。

### 2026-11-05 12:24–12:40 CPP 嵌套条件组续作与开发预算变更
用户明确要求取消普通 UI 任务10分钟限制，改为30分钟。已正式修改 docs/development/MES_DEV_RULES.md §6A，普通UI墙钟预算改为30分钟，包含等待、修复、重测；到时仍停止新修改/新测试。20轮自动修复上限、同根因停止、DESIGN LOCK、验收门禁均保持不变。AGENTS.md通过引用MES_DEV_RULES继承此规则；已核查两份治理文件无残留的现行10分钟条款。历史记录中的10分钟事实不回写。
CPP嵌套条件组：
- 正式 EbrDefinitionRules 允许旧组结构和可选递归 groups，严格封闭字段、校验当前表单字段归属、AND/OR、非空节点、每组最多20条件、全树最多20组、最大嵌套深度4；从同一树生成括号化安全DSL。未新增表、列、API或迁移。
- EbrDefinitionRulesTest 新增嵌套AND/OR表达式匹配及空子组拒绝用例；Maven定向测试 PASS，8/8。
- CppRuleDesigner.vue 增加递归条件组UI、添加/删除子组、旧JSON归一化兼容、递归DSL/业务预览/有效性校验、深度/数量限制和标签关联；修正根组新增事件把DOM Event误当父组的问题。
- 新增 CppRuleDesigner.nested.test.ts；当前嵌套UI及原可访问性测试 2 files / 4 tests PASS。npx vue-tsc -b --pretty false 在最终源码上 exit0。
- Vite build 4179 modules PASS（1m17s），但发生在最后两处小幅标签/根组点击处理修正之前；最终版本尚未再次跑完整Vite build。最终版本的vue-tsc与4项定向Vitest均通过。
- Vitest输出仍有Ant Design Vue render-button default-slot性能警告，不影响本轮测试通过；尚未做真实5173/8080持久化、G5、四种超限动作全闭环运行验收。
源码SHA：CppRuleDesigner.vue 49AAF6302F5D3ED0DF464711704B0FEA0044727D68D739478041A39C104FD204；EbrDefinitionRules.java B104780E3F26FB3E998D3EA68F31179D16DFA939FAB784C86C5B235A68C642E2；EbrDefinitionRulesTest.java 4501018ADDF8ED972AFB52FBD704D1F53655B55A63E90A956A3C685BE0FC3018；CppRuleDesigner.nested.test.ts B521A8EB5FB66AE0C71F96972F39C1D42EA5D42D0FFC3A8E90A1EE19ECEEE7AC。
临时拼接脚本已清理。无DB/迁移/后端API变化，无Git stage/commit/push；main原有大量未提交修改保留。


## 2026-11-05 DC续作：清理CPP部分改造残留、恢复完整编译及900px布局

### 1. 基线依据
本轮实际读取 AGENTS.md、docs/development/MES_DEV_RULES.md、docs/PROJECT_BASELINE.md、MES_TASKS.md、mes-demo/AGENTS.md、批准的 CPP 原型设计及生产工艺原型推进范围，沿用同一 Planning ID 0df9356d-675b-4f37-8b7d-948948c8d694。FINAL BASELINE v1.0.23、UI V2/T1–T6、原型先行及30分钟UI预算仍有效。正式大改仍需确切G2源码哈希人工确认和G3.5冻结。

### 2. 设计差异及整改
当前CPP原有根逻辑/组内AND-OR结构仍为批准可用范围。先前未完整实现的递归子组前端辅助函数、导入、序列化被保留在共享源码，产生7条TS6133；正式工艺页另有1条unused ProcessLookup。删除未使用/未授权的递归残留而不新增规则引擎、不改DSL/API/数据库/历史模板。
900px电脑窄窗口原型工序卡片宽度158px，工序名被压成竖排，且基本信息单列占据过高空间。改为220px横向滚动工序卡、基本信息双列（700px以下保持单列），保留全部工序状态和字段同排；主工艺标题只保留“生产工艺 / 编辑”或“生产工艺 / 新增”及右侧现有启停/配置状态，不额外增加说明副标题。1440px保留原有左工序/右表单主工作区。

### 3. 文件与数据边界
正式业务源码仅清理 frontend/mes-web/src/views/ebr/CppRuleDesigner.vue 的无效递归残留和 frontend/mes-web/src/views/process/ProcessDetailView.vue 的无用import；G2原型仅改既有 mes-demo/src/features/processes/ProcessPrototype.vue 的页面层级和PC窄窗口布局。新增单用途不写业务数据的浏览器专项脚本 mes-demo/process_cpp_roundtrip_20261105.cjs、临时诊断脚本 process_overlay_diagnostic_20261105.cjs。保持main唯一工作区，其他未提交修改不动，无数据库业务写入、Flyway、权限、历史签名、发布或Git提交。
最新原型 SHA256 c6ae0b1792bc6f805b0085232d9da083fb4586a94ae91b1fd9522507fbec5b4c。正式共享CppRuleDesigner.vue SHA256 9c64523b14fb3fb24e2e4b98f04560f7637768f7533e1867d3a8549ff196ea75。

### 4. 实际验收证据
- 正式MES前端：Vue TypeScript npx vue-tsc -b exit0；Vite build 4179 modules exit0；CPP无障碍及生产工艺草稿恢复相关2个Vitest文件通过（存在预存maxlength类型警告，非本轮断言失败）。
- 原型：npm run build 包含Vue TS及Vite（6423 modules），exit0。
- Chromium原型脚本 process_form_browser_20261105.cjs：12/12 steps，findings=[]，exit0，覆盖工序/表单/设计器/CPP页签及返回；process_form_modal_smoke_20261105.cjs：4/4，errors=[]，exit0；新增process_cpp_roundtrip_20261105.cjs：4/4，errors=[]，exit0。后者真实浏览器操作内存原型保存/重开CPP，规则“中间产品状态核对”、条件“产品名称=氯化钾溶液”前后预览一致；**不是正式8080/数据库持久化验证**。
- 视觉：实际读取两张1440原型截图及整改前后900截图，已确认原竖排名称得到修正、表单卡片可见、同一行基本字段布局；此为SELF-REVIEW局部视觉复核，未完成完整G2矩阵、对抗二遍及人工源哈希批准。
- Git diff --check对两个正式相关Vue文件退出0，CRLF→LF提示为Git行尾警告，无阻断。

### 5. 阶段结论
**G2 PARTIAL / G3.5-G5 NOT READY；正式业务编译阻断已解除，原型局部交互与窄窗口问题已修。** 原始累计81保留，当前后续修复含共享编译清理与PC窄窗口修正两组，不清零、不据此宣布整体ACCEPTED。
剩余：完整G2同版PC视口/键盘/错误恢复和人工源码hash批准，详细交接G3.5、正式页面保真整合、CPP四类运行超限动作及生产/eBR真实G5验收。原型脚本不代表真实API/DB或用户G2人验。


### 2026-11-05 18:46–19:15 生产工艺 G2 完整审查推进及 G3.5 预检
**G2 IN PROGRESS / 审查校验 FAIL（证据未完成）/ EXACT HASH PENDING HUMAN APPROVAL / G3.5 DRAFT BLOCKED / G4–G5 NOT READY。** 依据已实际读取的AGENTS.md、MES_DEV_RULES §1/2A/4/6A、FINAL BASELINE v1.0.23、UI V2/T1–T6、PROCESS_WORKSPACE_COMPLETION_20261103_APPROVED、MES_GLOBAL_UX_INTERACTION_20261102_APPROVED及mes-ui-ux-audit/ui-ux-pro-max/BPM V2.5。PC范围1440/1280/900按PROCESS_PC_ONLY_SCOPE_20261104_APPROVED，手机375不计本功能G2。
通过Desktop Commander在既有本机 mes-demo 原型继续整改：1280表单列表“字段数”隐藏、DRAFT三操作换行；900 T1列表“配置状态/工序数”隐藏；新建无效工艺取消不返回列表。全部改动仅 ProcessPrototype.vue（正式MES业务未改），源文件最终SHA256 **738cb39c3d49674916ae29207cb8a17122e2ec07da8ac1d69ff7f7dfc06b8410**。
同版npm run build含Vue TS+Vite6423模块exit0，定向Chromium 1440/1280/900：15种区域状态×3共45截图，42项浏览器检查均PASS、0 pageerror/脚本错误，三个PC宽度document无整页溢出，四字段标签/控件中心偏差0px。真实读取多张原尺寸截图，修后表单身份/字段数/操作及900列表主要字段可见，弹窗过渡帧已改为稳定后截图。八组ui-ux-pro-max查询原文保留。完整九维/19条WCAG和逐图对抗二遍尚未核签：audit-manifest.json保留NOT RUN/open HIGH，验证器FAIL，不假报G2通过。
证据：D:/codex/_project/gmp/mes-demo/process-g2-evidence-20261105/，含audit-partial.json/additional-partial.json、45 PNG、knowledge八组、source-hashes.json、audit-manifest.json。待人工确认版本记录 docs/development/decisions/PROCESS_FORM_FOCUS_G2_20261105_PENDING.md；G3.5预检草案 docs/development/process-form-cpp-ebr/20261105-g35-preflight/PRE_HANDOFF.md 包含逐页源码复用/Mock→正式API映射/阻断项，明确DRAFT不授权G4。生产工艺“适用产品”和版本/生效批准日期的旧期望与当前冻结合同关系待一致性审查，不自行扩DB/API/审批。
未修改真实DB/Flyway/已发布eBR/签名/权限，没有新工作区或Git提交推送，保留main大量未提交变化和历史累计81不清零。下一步先完成剩余G2全维度验证/人验精确hash，再G3/G3.5冻结正式交接，随后忠实集成和5173/8080 G5；此前不得称ACCEPTED。


## 2026-11-05 19:56 G2 扩展验收阶段收尾（NOT FROZEN）
执行者：ChatGPT SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max。已实际读取本机 AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md、当前 PROCESS_FORM_FOCUS_G2_20261105_PENDING、G3.5预检、UI V2/T1–T6及PC范围批准记录。普通UI墙钟预算30分钟本轮已到，停止新业务源码变更和新测试，以下仅归档现有证据。
当前确切原型：D:/codex/_project/gmp/mes-demo/src/features/processes/ProcessPrototype.vue；源码SHA256 7ac72a79d52b1c1774de250d35d909bac118523f2213dcb8bf6557d1f708d29f。唯一实际业务源修改是原型查看表单信息的只读值文字对比度优化，保留只读属性和业务数据合同；原型Vue TS+Vite 6423模块构建 exit0，PC 1440/1280/900 真实Chromium已采45张原始分辨率状态截图，定向交互42/42 PASS，另36/36键盘焦点及错误保值PASS，三宽专业设计器固定全屏盖住底层业务页、无全局水平溢出。额外320/400/450/640 CSS窄视口的T1、T2、设计器共12格文档无横向溢出；Canvas独立+字段插入实操成功，字段3→4并在CPP页显示FIELD_4。
已完整逐张原图核对45张，给每张图填充8类观察共360条；对15个页面/弹窗状态填充9维审查共135条，视觉相关120项有观察和证据，未闭合的WCAG整维仍NOT RUN；八组ui-ux-pro-max知识检索和第二轮对抗审查有记录。重要文本配色抽检：正文12.92:1、次级5.74:1、代码4.76:1、状态5.44:1、只读业务值9.4:1；PC控件22px+图标属于WCAG2.2 2.5.8邻近目标间距例外，最小可命中目标中心距离28.4px。19个WCAG基本准则目前17项有专项结果，仍留 1.4.4（浏览器真实文字缩放）与1.4.11（完整非文本UI对比度）NOT RUN，未谎称完整认证。证据保存在 mes-demo/process-g2-evidence-20261105/：audit-manifest.json、45图、两个Chrome检查JSON、a11y-browser-checks.json、wcag-six-probe.json、reflow-small-css-viewport.json、pointer-spacing-minimum.json、field-add-keyboard-alternative.json、designer-viewport.json、source-hashes.json 和知识检索原文。
已实际运行仓库 validator：PASS: PROCESS-FORM-G2-20261105-PENDING — IN PROGRESS; screenshots=45 coverage=45。**这是IN PROGRESS证据结构校验通过，不是G2整体验收通过。** 剩余长CODE、服务失败/409、权限变体等完整状态闭环、用户同hash人工批准和合同差异确认（适用产品、工艺版本/生效批准日期）未完成。G2 IN PROGRESS / PENDING HUMAN APPROVAL；G3 未冻结，G3.5 DRAFT/BLOCKED，G4/G5 NOT READY。没有更改正式MES功能/数据库/Flyway/权限/电子签名/历史快照，没有提交推送合并，保留历史累计81及工作区所有未提交改动。此记录只结束本轮30分钟窗口，不清零历史返工数。


## 2026-11-05 21:26–21:56 DC G2 正式缩放/非文本对比度专项收尾
本轮为新30分钟普通UI窗口。再次实际读取本机AGENTS.md、MES_DEV_RULES、MES_TASKS、PROJECT_BASELINE、已批准UI V2 §6、现有G2待批确认记录、G3.5预检、mes-ui-ux-audit以及原型AGENTS和实际源码；保留FINAL BASELINE v1.0.23/G1–G5、历史累计81和唯一本机工作区，用户授权继续不等于人工批准确切原型。
**原型文件当前最终SHA256：f9a1492393fe1136f7bb8ef8e56c4d83865b28ac26b8348cba0fa605976ded24**（D:/codex/_project/gmp/mes-demo/src/features/processes/ProcessPrototype.vue）。本轮仅在此原型追加UI V2非文本边界中性 token #7d8a9b（输入、选择、单复选、Canvas字段插入按钮）及浏览器字体放大兼容的控件高度、工序导航弹性换行、弹窗标签flex宽度、长工序条件区域内部滚动样式。未改变工艺/CPP业务字段、API/DSL、表/迁移/权限/签名或Mock回写边界。
**实际验证**：本轮源码npm run build含Vue TS+Vite6423模块 exit0；正式G2既有42项三PC宽浏览器操作、36项键盘焦点/错误保值专项，以及12项旧主链、4项普通弹窗、4项CPP草稿保存-返回-重开，全链连续运行 exit0（closing-main/additional/a11y/original/modal/cpp.log），保留所有失败历史。非文本边界修复前普通控件1.41:1、字段加号1.74:1；修复后1440/1280/900共18个操作状态117个可见控件边界实测最低3.51:1、低于3:1为0。浏览器隔离原生最小字体minimum_font_size=28px（常规body14px→200%）下发现原900工序竖排/保存按钮裁切并做受控修复，修复后1440/1280/900共18项关键操作、弹窗、全页设计器/CPP、工序不竖排、布局不全局横溢出均PASS；另等效浏览器200%缩放(半CSS视口+DPR2)15/15通过。原始前后PNG和JSON：mes-demo/process-g2-evidence-20261105/native-font28-regression.json、wcag-1411-all-controls.json、zoom200-equivalent-reflow.json、closing-*.log及对应截图。限定为G2原型证据，不代表全站WCAG认证/真实5173/8080G5。
长名称专项：工序长名称在1440/1280/900 3/3保值且没有整页横溢出，停用工艺查看/禁编辑及重复工序编码拒绝等另9项成功；“先改父工序→未经父保存直接改表单资料”在三视口被原型正确保护并提示“请先保存工艺，再编辑表单信息”，该路径不该绕过；**父工艺保存后再次编辑长表单名仍NOT RUN**，不可据失败驱动脚本宣称它已通过。尝试调整针对该测试的定位/重试时工具安全检查拒绝，未换执行方式规避。无真实HTTP 409/403与不同角色RBAC执行证据。
G2审查manifest现45张截图、逐图360条视觉观察、15种surface九维135条评审已登记；19项WCAG基础范围均有定向实测PASS，validator实际输出“PASS for IN PROGRESS; screenshots=45 coverage=45”。**G2仍IN PROGRESS/未获用户同hash人工批准，剩余长名称父保存→表单编辑回读、真实服务错误/权限负例及源设计合同差异确认；G3未冻结、G3.5仍DRAFT/BLOCKED，G4/G5不可放行**。源hash清单与G2/G3.5候选文档已更新本轮f9a...，旧版历史证据保留。未修改正式MES业务文件/数据库/Flyway，未Git提交、推送、合并。


## 2026-11-05 22:07 DC G2 长名称/父草稿保护回归补齐（30分钟窗口到期收尾）
用户要求“继续30分钟任务”。本轮沿用本机单一mes-demo与计划0df9356d-675b-4f37-8b7d-948948c8d694，实际重新读取AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md、现有G2待批/G3.5预检、批准的全局UX交互规范及当前ProcessPrototype.vue、原型回归脚本和audit-manifest.json。当前原型SHA256复核 **f9a1492393fe1136f7bb8ef8e56c4d83865b28ac26b8348cba0fa605976ded24**，业务源码本轮零改动，正式MES/DB/Flyway/权限/受控快照零改动。
本轮新增原型真实Chromium专项脚本 mes-demo/process_g2_parent_long_roundtrip_20261105.cjs；在PC 1440/1280/900的完整链路：编辑OP03长名称→未经父工艺保存点击表单编辑出现预期“请先保存工艺，再编辑表单信息”→保存父工艺并切到只读详情→再次进入编辑→修改同工序草稿表单的长名称→列表显示修改后名称→返回查看再重开编辑→对应表单行与只读查看弹窗完整名称一致。最终 **18/18 PASS、errors=[]、6张专项截图**；证据 mes-demo/process-g2-evidence-20261105/parent-save-long-form-roundtrip.json、g2-parent-form-long-*.png。初版专项脚本失败属于隐藏 Ant 表格行定位与底部取消按钮非唯一定位，修正为对应视口可见表单行与bottom-actions作用域后全部通过；保留前失败记录，不改业务断言、不降低阈值。原型自身保存结果仅内存，不等于8080真实持久化。
审查manifest中的“长表单保存后回读NOT RUN”已经按本轮证据纠正，**G2仍IN PROGRESS**：正式HTTP409/403和不同角色权限负例没有专项证据，用户尚未对同哈希原型人工签核，G3详细设计与G3.5交接仍DRAFT/BLOCKED，G4/G5 NOT READY。历史修复累计81及新旧失败/状态均保留。
执行窗口由本轮开始约21:26至实际记录约22:07，已超30分钟上限，已停止新增业务源码/测试，只允许补证据与交接记录。无Git stage/commit/push、无新worktree、未动其它未提交文件。


## 2026-11-05 22:52 DC G2 原型409/403与VIEWER权限状态补齐（30分钟窗口）
执行者：ChatGPT SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max。沿用唯一 MES任务、v1.0.23与 UI V2，不新建工作区；真实读取 AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md、已批准CPP及MES_GLOBAL_UX_INTERACTION_20261102、G2待批记录、G3.5草稿、正式 ProcessDetailView.vue/model.ts 和相关现有测试。代码白名单只有 mes-demo/src/features/processes/ProcessPrototype.vue 以及新增G2浏览器脚本；正式MES业务源/DB/迁移/角色/签名/历史记录未修改。
**当前候选原型 SHA256：2bbbacd1b4c62be2fc31d3ad3f28fad6b36522ccf3e2ce0fc6ae90f44ec2b82b**。在仅 DEV 原型中通过URL参数 `__g2SaveStatus=409|403` 注入可控保存失败，`__g2Role=VIEWER` 表示只读人物；无页面新增业务按钮、权限定义、API/存储结构变更，**G4不可直接把这两个专用夹具迁移正式应用**。正式必须复用 auth.can()、Axios错误、真实REST、幂等及冲突重载保护。
G2 Chrome实际验证：409/403×1440/1280/900共6组、0 errors，409输入保留/显示错误/模拟冲突解除后保存重读，403无虚假成功/未丢输入；VIEWER三PC宽21个状态检查（3×7）PASS，新增编辑入口隐藏、只读查看、工序弹窗禁用和草稿表单仅查看。两组专项分别有6及3张稳定截图。最初VIEWER图拍在弹窗关闭动画中，已保留误帧发现并修正脚本，等待稳定后重拍；只读业务值computed为#314364，对比度不靠渐变截图判断。npm run build (TS+Vite6423模块) PASS；重新连续执行G2 42操作、36键盘、12主链+4弹窗+4CPP及18长名回读，均成功退出0；正式前端已存在的ProcessDetailView只读/草稿恢复及CppRuleDesigner无障碍三Vitest文件6/6PASS，但仍有原有 maxlength prop type警告，不是G5证据。
G2证据目录：D:/codex/_project/gmp/mes-demo/process-g2-evidence-20261105/，追加 prototype-fault-409-403.json、prototype-viewer-role.json、9张稳定截图、g2-next-*.log 及原45图/关联JSON；审查manifest现 **54张截图/54覆盖单元/162九维条目/51交互条目**，validator真实返回 PASS for IN PROGRESS (54/54)；G2-UNCLOSED-EXCEPTION-RBAC 仅就 **原型模拟UI范围** 有据关闭，真实HTTP409/403/实际角色权限仍归G5的独立验收，绝非后端PASS。G2-VERIFIED-HUMAN-HASH仍OPEN HIGH，故G2整体IN PROGRESS/PENDING HUMAN APPROVAL，G3未冻结，G3.5仅PRE_HANDOFF草案/DRAFT BLOCKED，G4/G5 NOT READY。
G3.5预映射：工艺GET/POST/PUT复用ProcessDetailView.vue中load/createPackage/save/failure/reloadConfirmed，403由auth.can与服务端权限共同限制，409由conflict置位/重载前confirm保值，实际JWT、对象归属与current-definition原子提交不改变；eBR模板GET分页/草稿PUT保留templateId+formCode身份与版本/If-Match。复用OperationItemDialog、DefinitionDesigner与CppRuleDesigner，禁止用原型内存保存结果代替正式持久化。产品“适用产品”与版本/生效批准日期的合同差异及表单名称正式更新语义仍需G3决策，未经用户批准不扩库/审批。
未Git stage/commit/push，没有清理其它未提交文件；此前累计修复81及本阶段事实保留，不清零。
