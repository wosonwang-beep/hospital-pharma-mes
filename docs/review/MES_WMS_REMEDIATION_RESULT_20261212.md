# 仓库管理问题修复与实际页面复核

2026年12月12日 · 医院制剂 MES · 当前本机 main · ChatGPT SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max

本轮已处理上一轮仓库管理审查的33个编号事项，并完成相关代码修复、指定回归、构建和实际页面复核。INV-02 的来源权限耦合仍为部分修复；完整业务写入、角色及全维验收没有被本报告标记为通过。

| 项目 | 本轮结果 |
| --- | --- |
| 权威仓库 | D:\codex\_project\gmp\hospital-pharma-mes |
| 基线提交 | main / 012082662953b7548b5f4ccdd58b755097f48633 |
| 实施变化 | 16个应用文件；6个新增测试文件；现有测试断言保持 |
| 指定回归 | 78个唯一选中用例通过：前端54新增+13既有、后端11 |
| 真实截图 | 162张原始PNG；1440/1280；每张8类原图审查；重复重拍分别保留 |
| 当前验证状态 | 指定修复验证已完成；完整G5未完成，审查manifest verdict为FAIL |
| 代码位置 | 本机工作区已更新；本轮未执行提交、推送或合并 |
| 记录时间 | 2026-12-12T18:52:41+08:00 |

## 一、这次修复了什么

| 业务环节 | 原问题及本轮结果 |
| --- | --- |
| 收货与请验 | 查询明确为收货单号；按已选库位读取真实仓库归属；区分请验关联读取失败与确实未请验；旧合同按原必填要求保存；附件/来源/赋号重试保留原输入及同一意图；请验后读取权威状态；补齐待仓管确认筛选。 |
| 领料申请 | 创建成功后固定已生成单据身份，提交失败恢复同一单据；CREATE结果不明时保留原请求与幂等意图；重新读取协调最新子行身份与本地数量；同来源并发读取不再清空版本冲突；非活动生产指令提前拦截。 |
| 出库配批 | 统一新旧冻结处方身份读取；按真实单位换算、精确十进制和累计本次分配量核对；取消拆批不污染父列表；草稿重开补回需求上下文；候选资格依赖现有服务端eligible结果，读取失败可重试且不降级为无限制选择。 |
| 退料 | 409重读保留来源行、数量、单位和原因，显式核对后恢复；原出库/累计已退/剩余可退按原单位展示；来源切换保留保护；统一登记页，并实点确认出库详情入口能带入正确来源。 |
| 库存与追溯 | 取消移库后新开调整清空本次目标/原因；同批次重载保留收货摘要；原收货量与当前库存明确区分；显示既有厂家批号/单位事实和日期门禁解释；查询失败注明旧结果范围；冻结操作及冲突恢复复用最新允许动作。 |
| 实际显示 | 1280库存长批号与固定右状态列完整可读；成功状态局部恢复绿色并保留文字；出库长单号不再硬裁，表内滚动可发现且可用方向键；补必填标记、移除目标物料/数量、已知追溯结论中文显示。 |

数量与库存语义保持原合同：申请不自动预留；出库确认表示交接/使用额度，投料时才实际扣减；退料校正未使用额度，不再次加库存，也不自动重开已满足的申请；账面可用量不等于生产使用资格。

## 二、实际页面核对结果

页面来自本机5173→8086。浏览器仅执行GET/登录、查询、未保存输入、取消、表内滚动和既有入口跳转，没有新建真实收货、领料、出库、退料、签名、质量或库存调整事实。

| 实际场景 | 观察结果 | 证据 |
| --- | --- | --- |
| 库存数量的时点 | 纯化水批次原收货量200,000毫升；当前两库位合计199,100毫升；原量与当前量分别标示，没有回写历史数量。 | run1 lot-overview / lot-inventory |
| 取消后重新操作 | 苯甲酸钠批次原收货2.5千克、当前2.375千克；填写移库原因后取消，再打开调整，原因值为空。 | run1 observations: adjust-new-intent-reason |
| 领料计划单位 | 同一生产指令的100克氯化钾、900毫升纯化水各自显示计划单位，申请量与单位分列。 | run1 request-create-instruction-selected |
| 退料入口 | 从实际出库205详情点击登记退料，进入带issueId=205的登记页；原明细为100克、900毫升，当前已退0，剩余量与原单位一致。 | run4 entry-origin / entry-result |
| 库存1280横滚 | 左端长批号完整；右侧质量/库存状态固定显示。方向键使scrollLeft从0变40，右端238；右端三数量及单位可读。 | run3 inventory-list原图及observations |
| 出库1280横滚 | 出库单号及生产指令完整，状态/查看固定；方向键使scrollLeft从0变240；右端出库时间可达。 | run3 issues-list原图及observations |
| 申请/退料空列表 | 1280显示横滚说明，两表方向键从0变40，最右106可读末列表头；填写后取消返回仍有提示。1440未溢出时不多显示。 | run5 defaults / keyboard / right / cancel |
| 取样入口 | 待仓管确认真实选项发送PENDING_WAREHOUSE；当前结果为空。1280容器滚到146后完成时间完整可读。 | run2 status-filter；run3 sampling-horizontal-scroll |
| 收货详情右侧列 | 1280原容器从0滚到486，质量、库存、请验关联、有效期及到货检查可读。 | run3 receipt-detail-horizontal-scroll |

上述横滚结论表示完整内容能通过局部滚动读取；没有声称1280同时容纳所有列。焦点/右滚图保留实际滚动位置，默认页构图以default原图为准。

**库存：首轮实际图暴露的右侧裁切**

长批号已经可读，但右侧库存状态被卡片边界裁掉；成功状态仍呈蓝色。该失败原图及审查结论完整保留。

原始证据：`final_runs/run_1/screenshots/inventory-list-default-1280.png`；SHA256 `a8252f4efde32ddfc4972c14b41385f4aec661afa976f3218fce63d866611b4c`。

**库存：修正后的1280实际图**

质量/库存状态固定在右侧，“禁止生产使用”完整显示，已放行/可用为绿色；其他数量列通过明确提示的表内横滚查看。

原始证据：`final_runs/run_3/screenshots/r6-inventory-list-default-1280.png`；SHA256 `053bca5b950213a0512f404a4fde78451496d3c836062e76041b19ba04a057a7`。

**出库：完整长单号与固定查看入口**

出库单号及生产指令保留完整原值，表格提供滚动提示，状态和查看入口固定。历史编号原值未重写。

原始证据：`final_runs/run_3/screenshots/r6-issues-list-default-1280.png`；SHA256 `9ef32495e08604dbdc89011c5e9b5de6f5b432af6e2b839a0af7120cb6063552`。

**领料申请：计划量各自带单位**

100克、900毫升分别表达处方计划需求；本次申请量没有把不同单位裸数字混作同一量纲。

原始证据：`final_runs/run_1/screenshots/request-create-instruction-selected-1280.png`；SHA256 `0c2f83d00f41e0bf899d4c4f0ea6604535e1e2be531f70f8d8edb26f71ea2d04`。

**库存调整：取消移库后重新打开**

原收货量2.5千克与当前2.375千克分开显示；操作原因为空。只打开并取消，没有提交调整。

原始证据：`final_runs/run_1/screenshots/lot-adjust-unsaved-1280.png`；SHA256 `936ddd852421ba15ab0a8342be3f52937ae1312806edda9f6b607e4fb10d88c0`。

**移除确认：明确目标物料和数量**

确认文案显示当前待移除物料、数量与单位，删除内部数据库措辞；本次操作取消，未保存业务单据。

原始证据：`final_runs/run_3/screenshots/r6-request-remove-modal-cancel-1280.png`；SHA256 `dbceb91327afb91ca2a52edb614144369691b7a624f21e6032f0cdab4478e4cb`。

**退料：从出库详情真实点击进入**

来源绑定出库205，原出库量、已退量及剩余可退量在原单位中可核对。这张图只证明导航和读取，不代表退料提交成功。

原始证据：`final_runs/run_4/screenshots/entry-return-create-from-issue-detail-1280.png`；SHA256 `7308376e3bad6e6ae33586b52057d09646a1b51777de847e84eb6d5524a9391b`。

**共享空列表：填写后取消返回的1280实际图**

表内横向滚动提示清楚；键盘和右端另有实测原图。没有为填充列表而创建退料记录。

原始证据：`final_runs/run_5/screenshots/r7-returns-list-return-cancel-1280.png`；SHA256 `a4fef83d2010558976b1aa8fd4276ae5d0cee0709a3093298d54c9b44328e4a7`。

## 三、测试、构建与采证

| 验证项 | 结果 | 范围与限度 | 原始记录 |
| --- | --- | --- | --- |
| 新增前端回归 | 54/54 PASS | 13收货+14库存/冻结+27出库/数量；隔离内存运输，不写真实数据。 | final-r6-result.json / final-r6-vitest.json |
| R7受影响组重跑 | 14/14 PASS | 最后只新增共享列表横滚提示；已包含于54个新用例，不重复计数。 | final-r7-result.json / final-r7-vitest.json |
| 既有受影响回归 | 13/13选中 PASS | 6来源切换+7选中生产/共享组件回归；另外16条未选中，不计通过。 | r6-tail-related-result.json / r6-related-vitest.json |
| 后端WMS回归 | 11/11 PASS | 新处方投影2+申请规则3+WMS规则6；无数据库业务写入。 | backend-regression-result.json / backend-regression.log |
| 前端生产构建 | PASS / exit0 | vue-tsc -b 与 Vite build，最终R7源版本。 | r7-tail-build-result.json / r7-tail-build.log |
| 后端构建与本机更新 | PASS / ready | 同一8086启动方式；81份迁移字节一致，无新增/删除/改写迁移，本地配置保持。 | backend-runtime-public-result.json |
| Git空白检查 | PASS / exit0 | 仅本轮应用及新测试/文档范围；行尾规范提示保留。 | current-source-status.json |
| 完整UI审查validator | FAIL / exit1 | 缺必需截图、完整交互与几何验证；19项WCAG另保留NOT RUN。原validator未改，范围未缩。 | validator-result.json / validator-output.txt |

| 采证轮 | 原图 | 标签/控件实际配对 | 业务HTTP错误 | 页面异常 | 拦截写请求 |
| --- | --- | --- | --- | --- | --- |
| run1 | 92 | 156 | 0 | 0 | 0 |
| run2 | 24 | 56 | 0 | 0 | 0 |
| run3 | 30 | 102 | 0 | 0 | 0 |
| run4 | 4 | 10 | 0 | 0 | 0 |
| run5 | 12 | 36 | 0 | 0 | 0 |

累计162张原图、360个实际配对检查、0项对齐违规。配对检查不是业务用例数，也不代替原图判断。每轮登录前存在3条会话引导401控制台记录，未将控制台描述为零错误。

首轮采证私有脚本重复监听原生确认，产生“已处理dialog再次accept”异常；未修改应用或抹去日志，R5去掉重复处理后重拍24张取消/筛选路径。R6再重拍30张受影响页面。run4补上真实出库详情按钮跳转，避免把直接访问登记URL冒充入口端到端验证。

## 四、33项逐条处理及证据边界

### IN-01 · 收货查询提示承诺物料/批号搜索，现有服务端 keyword 只按收货单号查询。

标签、无障碍名称和占位提示统一为收货单号；保持现有查询请求契约。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：实际业务写入、故障恢复分支由隔离回归验证；没有把只读页面当作真实提交验收。

逐项来源：inbound-closeout-map.json

### IN-02 · 合法已选库位落在首 100 条缓存之外时被误拒；异步库位读取还需保留页面归属。

对已选库位按 ID 读取真实仓库归属和 ACTIVE 状态；读取失败保留输入。保存固定原编辑意图与页面 epoch/path，离开后异步校验不得再发写请求。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：实际业务写入、故障恢复分支由隔离回归验证；没有把只读页面当作真实提交验收。

逐项来源：inbound-closeout-map.json

### IN-03 · 请验关联读取失败被显示为未请验，可能诱导再次生成。

按明细区分 loading/ready/error；只有成功空关联才能显示未请验及生成按钮。失败显示关联读取失败并提供重试；质量弹窗采用同一读取状态。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：实际业务写入、故障恢复分支由隔离回归验证；没有把只读页面当作真实提交验收。

逐项来源：inbound-closeout-map.json

### IN-04 · 历史 inputContract 为空的草稿被新合同必填拦截。

按既有 inputContract 选择必填要求；旧合同保持供货方批号和检查结果规则，不补造到货日期或生产批号，不自动升级合同。新 SOURCE_A 继续要求到货日期和生产批号。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：实际业务写入、故障恢复分支由隔离回归验证；没有把只读页面当作真实提交验收。

逐项来源：inbound-closeout-map.json

### IN-05 · 附件上传成功、关联 409 后整页重建会丢失文件 ID 和未提交输入。

刷新收货采用原对象原地更新，保持附件组件实例；versionNo 更新后清除冲突门禁。重试使用已上传 attachmentId，仅再次关联，保留文件、用途和原因。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：实际业务写入、故障恢复分支由隔离回归验证；没有把只读页面当作真实提交验收。

逐项来源：inbound-closeout-map.json

### IN-06 · 来源或内部批号分配失败后，同一物料/录入意图无法可靠重试；旧异步响应可影响后续输入。

来源错误有明确重试入口；同物料重试不清实物事实，沿用 assignmentKey:materialId 与受控幂等键。供应商切换先同步失效所有行，再带归属读取；读取中的行禁止进入编辑草稿。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：实际业务写入、故障恢复分支由隔离回归验证；没有把只读页面当作真实提交验收。

逐项来源：inbound-closeout-map.json

### IN-07 · 一键请验后只更新关联，批次质量状态仍是旧页面事实；刷新还可能丢未提交附件输入。

生成成功后重新 GET 权威收货及关联并原地更新批次投影；保持附件实例与未提交输入。读取失败明确提示仍显示上次状态。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：实际业务写入、故障恢复分支由隔离回归验证；没有把只读页面当作真实提交验收。

逐项来源：inbound-closeout-map.json

### IN-08 · 后端已存在 PENDING_WAREHOUSE，但取样列表运行时 schema 未列入，状态筛选无法发现待仓管任务。

仅将既有 PENDING_WAREHOUSE 同步到运行时 SamplingTask.status.enum；复用现有状态选项生成和中文标签，不新增后端状态、权限或 WMS 菜单。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：实际业务写入、故障恢复分支由隔离回归验证；没有把只读页面当作真实提交验收。

逐项来源：inbound-closeout-map.json

### INV-01 · 取消后操作残留

新移库/调整统一初始化目标、数量与原因；取消清空；有输入时切换操作需确认；成功后关闭本次输入。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：未改库存请求、单位/数量口径、后端版本和门禁。

逐项来源：inventory/inventory-closeout-map.json

### INV-02 · 收货摘要读取与权限耦合

同 lotId 重载保留原收货摘要；身份切换才清空；显式重载/操作成功触发现有追溯来源重读，库存分页不触发全部追溯读取；来源未读取或无权查看有明确说明。

实现状态：部分修复，来源权限边界保留

证据边界：没有新增 receiptId 投影或遍历收货单。没有 trace/收货来源权限时仍不能读取原收货量，因此不是完整解除来源权限耦合。

逐项来源：inventory/inventory-closeout-map.json

### INV-03 · 原收货量/当前库存

摘要原“批次数量”改为“原收货量”，保留原收货事实；当前物理库存继续在库存流转中展示。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：只修标签，没有重算或修订历史数量。

逐项来源：inventory/inventory-closeout-map.json

### INV-04 · 厂家生产批号

基本信息只读显示既有 manufacturerLotNo，并仅为 MaterialLot 补可选投影类型。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：未写生产批号、未回填历史记录、未新增 API/数据库字段。

逐项来源：inventory/inventory-closeout-map.json

### INV-05 · 库存日期/权限门禁说明

达到有效期有独立提示；库存操作附近说明整批冻结、有效期/复验期、权限与 allowedActions 限制；解冻限制就近说明。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：沿用后端 UTC 日期达到即受限的规则；未新算生产资格、未改变质量放行状态或解除冻结条件。

逐项来源：inventory/inventory-closeout-map.json

### INV-06 · 失败查询旧结果范围

查询失败保留旧结果，同时标注上次成功的查询条件/页并提供恢复条件动作。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：未改服务端过滤、分页或查询业务含义。

逐项来源：inventory/inventory-closeout-map.json

### INV-07 · 精确数量显示

库存列表及批次详情使用出库组统一 formatWmsQuantity，十进制字符串精确去尾零及分组显示，不经 Number 或固定小数位舍入。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：只修显示；未改变账面可用、预留、取样或库存计算。

逐项来源：inventory/inventory-closeout-map.json

### INV-08 · 冻结单位名称

库存行单位与既有冻结 baseUnitId 匹配且快照有 baseUnitName 时直接显示冻结名称；其余继续既有授权读取。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：未新增主数据权限；只覆盖已存在且匹配的冻结单位事实，不保证缺字段数据能获得名称。

逐项来源：inventory/inventory-closeout-map.json

### INV-09 · 冻结允许动作及409恢复

冻结/解冻采用 allowedActions 加既有操作与签名权限；409 直读同一批次，保留原因、清密码/旧签名意图、显式核对后才续；失败/取消重开/新禁用动作均不能绕过，换批清敏感输入。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：不新增签名权限/API；未改变整批冻结或日期门禁；不把真实 409 和真实签名标记为已运行。

逐项来源：inventory/inventory-closeout-map.json

### INV-10 · 状态颜色

库存管理列表状态使用 V2 绿/橙/红/默认灰标签，保留状态文字。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：未改变状态枚举、状态转换或质量事实。

逐项来源：inventory/inventory-closeout-map.json

### INV-11 · 长标识与末列

既有批号列加宽，标识保持不任意断行并保留完整 title；表格使用横向滚动容纳完整列。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：保留历史编号原值；没有截断、重写或压缩编号。

逐项来源：inventory/inventory-closeout-map.json

### INV-12 · 追溯状态一致

追溯表格状态复用 nodeStatus，图节点无状态时使用已授权读取的来源 recordStatus，与全流程摘要一致。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：只复用既有状态读取；未改历史收货单或追溯图。

逐项来源：inventory/inventory-closeout-map.json

### INV-13 · 追溯中文及来源上下文

已知技术前缀及原始/有效结论中文显示；签名沿实际签署边定位有权限的既有来源页面；工序/称量/投料与库存控制展示已有来源上下文。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：不新增签名读取 API，不改变图关系、不证明缺失质量证据，也不把广泛图关联当作直接业务因果。

逐项来源：inventory/inventory-closeout-map.json

### OUT-01 · OUT-01 新冻结处方身份

IssueDetailView 的 recipeId / formulaItems / materialIdFor、formulaName、formulaSpec 同时识别 formulaItemId、prescriptionItemId；加载和命令仍写现有 formulaItemId 合同。Request 也规范化同一身份。后端 WmsViews 兼容投影由 root 单独完成。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：现有 205 为旧处方，不能据此证明新处方真实 GET→编辑全流程已验收；须保留该未覆盖项。

逐项来源：outbound-remediation-handoff.md

### OUT-02 · OUT-02 创建/提交恢复

Request adoptRecord 固定草稿 ID、子行 ID、version，并进入同 ID 编辑路由；失败重试先 GET 同 ID，已提交则收敛到当前记录。CREATE 结果不明时保存原 body/提交意图并锁定输入，同指纹和幂等键恢复；明确 400/422 拒绝可修正。局部版本冲突在 controlled.failure 后保留；reloadConflict 按已有 ID/冻结处方身份协调最新行，保留用户数量及服务器新增行。load/提交等待阶段有来源所有权，失败重读保留原因。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：未在 DEV 人为制造重复单据、超时或 409；这些分支是内存故障注入，不能替代真实幂等集成验收。

逐项来源：outbound-remediation-handoff.md

### OUT-03 · OUT-03 数量/单位精度

wmsQuantity.ts 使用十进制字符串+BigInt，登记的直接换算、物料专用优先通用，不推导倒数或多跳；目标单位 scale、台账六位、十二位整数容量均检查。Issue 按申请单位累计；Return 按原出库单位核对。Request 的处方计划量独立显示计划单位，不随申请单位混用。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：原机尚无可配批申请，因此混合单位配批不能冒充已实机验证。无 master:uom:view 时不读取换算资料，按已有来源单位操作；不同单位需要可读取依据的人员核对。

逐项来源：outbound-remediation-handoff.md

### OUT-04 · OUT-04 拆批/取消/累计

Issue splitAllocation 只创建弹窗副本；确定后插入，取消不新增父列表行。allocationErrors 将同需求本单各批次换算后累计，避免每行独立小于剩余量却总量超发。弹窗等待换算后再次核对对象、index、route、loadTicket 和输入快照。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：真实批次拆分和混合单位分配仍需可用 SUBMITTED/PARTIALLY_ISSUED 来源，不造数据补覆盖。

逐项来源：outbound-remediation-handoff.md

### OUT-05 · OUT-05 已存草稿需求

Issue load 读取关联申请，将 requested/issued/remaining 和申请单位附回已存配批行，保留其 ID/批次/出库量，并补回尚未分配的待发需求；已存 DRAFT 也可拆批。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：当前历史 205/206/524 未关联申请，不能用于验证这一新申请关联草稿路径。

逐项来源：outbound-remediation-handoff.md

### OUT-06 · OUT-06 候选约束/错误空态

Issue loadEligibleLotsForMaterials 全分页读取状态候选，再调用现有 /wms/material-lots/{id}/eligibility；只接受 eligible===true。每物料资格调用分组最多 8 个；available=0 不被直接剔除，仍可使用既有本批预留。保留 loading/error/真正无候选的区别，失败可重试，取消 unrestricted picker/raw ID 输入降级。旧字段 allowed 不被当作 eligible。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：资格判断来自服务端，客户端不伪造放行、签名、调查或日期事实。实机需要有可选申请才能完整观察配批候选；本组未作质量写入。

逐项来源：outbound-remediation-handoff.md

### OUT-07 · OUT-07 来源切换保护

MaterialRequestPicker beforeChange 在修改 model/发送选择事件前交由 Issue 判断，已配批/输入原因需确认。Return selectIssue 对已有行/数量/原因先确认，取消保持原来源。现有 ticket 继续防迟到响应。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：浏览器可检查选择器行为；没有申请时不得用空列表冒充有配批输入的切换恢复通过。

逐项来源：outbound-remediation-handoff.md

### OUT-08 · OUT-08 退料 409 保值

Return load(true) 读取最新来源/历史，同时保留 itemId、quantity、unitId、reason；reloadConflict 后仍冻结，只有明确确认当前版本才可提交。submit 同时验证来源、正数、换算后可退量、busy 防重复，以及等待换算后的 source/line/input/lifecycle 所有权。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：实机已有 205 可以读原出库/已退/剩余和填写未保存草稿；未制造真实 409 或写退料记录。

逐项来源：outbound-remediation-handoff.md

### OUT-09 · OUT-09 既有预留条件

Issue 明示“对应生产指令、处方项、批次有效预留”且申请提交不会自动预留；reservationHint 只汇总同处方项同批次 ACTIVE 记录，并按原单位分别精确求和。读取失败/无查看权限明确提示。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：未新建预留入口、未新增自动预留、未释放旧预留，也未改变后台预留门禁。跨域预留操作本身仍不在本轮扩展范围。

逐项来源：outbound-remediation-handoff.md

### OUT-10 · OUT-10 FEFO/原数值

排序以效期升序为先，同效期按批号；预留仅作为提示。候选/申请/出库/退料使用原始十进制字符串做计算，显示才格式化；不再对“1,000”做 Number。全部分页读取。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：未做大规模库存压测；本轮功能样本覆盖不代表全量性能验收。

逐项来源：outbound-remediation-handoff.md

### OUT-11 · OUT-11 退料入口一致

Issue 详情“登记退料”导航到已有 /wms/returns/create?issueId=...，统一使用原出库/累计/剩余表。历史和选择器显示物料/批次/格式化数量，原技术明细 ID 不再作为主业务标签。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：root 应实际由 205 详情点击入口核对 query 来源和原单位，并观察 1280/1440 页面。

逐项来源：outbound-remediation-handoff.md

### OUT-12 · OUT-12 活动来源提前校验

Request 选择生产指令后即检查 RELEASED/IN_PROGRESS；其他状态不自动带出处方，batchReady=false，并在保存前阻断。复用原 IncomingReferencePicker，没有修改跨域共享组件。

实现状态：已实施；按本报告指定回归及实际页面范围核对

证据边界：可下拉出现其他状态，但选后立刻提示并阻断；没有将共享 picker 的单状态查询扩展成新接口或新筛选合同。

逐项来源：outbound-remediation-handoff.md

R6对INV-10/11/13的补充，以run3原图和各组追加审查为准：局部成功色覆盖已纠正；固定末列与可发现横滚可用；已知PASS且effective为空的结果改为“原始结论：合格 · 有效结论：未提供”，没有推断新的生效事实。

## 五、仍保留的边界

| 事项 | 当前结论 | 后续真正需要的条件 |
| --- | --- | --- |
| INV-02 来源权限耦合 | 同批次重载保留摘要、读取失败/无权限明确说明；缺追溯或收货权限仍无法取得原收货事实。 | 若要完全解除耦合，需核定批准范围内的来源只读投影与权限合同；本轮没有扫描全库或伪造原收货量。 |
| INV-08 单位名称数据边界 | 已有且匹配冻结基本单位名称可直接显示；缺字段或非基本单位仍走原有授权读取。 | 需要原数据或已授权的准确单位来源，不能猜单位。 |
| 真实受控写入/异常 | 没有执行真实保存、签名、确认、409、上传后关联失败、未知结果恢复及真实库存扣减。 | 合法来源、关系、编号、精确数据归属和回滚/清理条件全部准入后才能做集成验收。 |
| 当前不存在的业务状态 | 现有环境无可用于本轮的申请/关联出库草稿等部分样本；未造数据填充截图。 | 真实合法的待发申请、草稿和混合单位来源。 |
| 角色和无障碍 | 非管理员权限矩阵、完整键盘/读屏/缩放/对比度没有全跑。 | 沿冻结矩阵执行；19项WCAG均保留NOT RUN。 |
| 历史命名与冻结语义 | 历史前缀编号、质量/签名和库存事实原值保留；已登记的命名欠账没有伪称清偿。 | 另有明确批准的历史治理范围时再处理。 |

完整冻结矩阵含33个surface、162个状态×视口单元；精确已有截图覆盖82个，仍缺80个。加入实测新增状态后共198个单元、缺91个。全部缺口保存在manifest，没有删减范围以制造通过。

仓库mes-ui-ux-audit技能明确要求：缺必需状态、完整交互或维度未运行时不得报告READY FOR ACCEPTANCE。因此本次交付的是已实施修复及实测证据，完整G5保持FAIL/NOT READY；这与所列78个选中回归通过不是同一层结论。

## 六、修复轮次与失败证据

| 轮次 | 触发与处置 | 最终记录 |
| --- | --- | --- |
| 首次RED | 新后端投影出现预期失败；前端35条收集用例33失败/2通过，数量helper尚不存在的4条未收集。 | 原RED日志保留，不把未收集算成已执行失败。 |
| R1 | 修正新测试对VTU包装代理的实例断言目标；保留业务断言；补异步归属、未知CREATE及版本冲突恢复边界。 | 新用例分组GREEN；旧用例断言未更改。 |
| R2 | 失败重读导致申请原因丢失，保留原因/数量/冲突并增加对应行为回归。 | 出库27例通过。 |
| R3 | 私有验证runner括号语法错误，未启动测试/构建；只修runner语法。 | 原错误脚本及两次未执行日志保留。 |
| R4 | 既有回归揭示同来源watch与手动reload竞态；另有两处新测试Array.at不适配目标lib。 | 按来源合并在途读取；新测试改等价末项语法；54新+13既有及构建通过。 |
| R5 | 原生dialog重复处理属于采证脚本问题。 | 观察器仅记录，既有harness处理一次；24张重拍保留。 |
| R6 | 原图揭示库存状态末列裁切、成功色覆盖、出库长单号裁切和少量文案遗漏。 | 聚焦修复后54新+13既有+构建再次通过，30张重拍；原失败图保留。 |
| R7 | 共享领料申请/退料空列表仍缺横滚提示；R6修复只作用于库存分支。 | 复用既有滚动提示组件，实测默认和填写后取消返回、方向键及滚动端点，原低优先失败保留。 |

统一首写17:22:13+08，预算截至19:22:13+08；各组没有另开轮次或延长预算。代码修改以权威Windows文件当前hash为前提；本轮后端配置和81份迁移未改。WmsListView.vue为R6基于实际长单号裁切新增的受影响文件，只改出库呈现分支，既有收货查询逻辑保持。

## 七、源版本与证据索引

应用组合SHA256：6fc6551dd3328133d149c8c4f4764c8e83e14b2c7e84d606a9693d2b9d778360

审查manifest SHA256：b2871e9a018f1674e98992156c6b02285d8a8e6d010f774b833452957bf0f416

完整原始证据目录：D:\codex\_project\gmp\hospital-pharma-mes\private-data-audit\wms-remediation-20261212。报告内嵌主要实际图，其余原图、每图八类记录、完整九维、失败历史和命令日志均按下方索引保留。

| 应用文件 | 最终SHA256 |
| --- | --- |
| backend/mes-wms/src/main/java/com/hospital/mes/wms/application/WmsViews.java | 510a9a710cb6499a2ef5c6e2600093a000d444c1e20ea4fb9d56687e73452dc9 |
| frontend/mes-web/src/views/wms/ReceiptLiveView.vue | 55afa90416bde64fd0f3b1045733f6ee7e49095591a25131b51ce51f4660ae84 |
| frontend/mes-web/src/views/wms/receiptLiveRuntime.ts | d9d0b301b9ee71d462d562093960d3c4c95c3dda79213201385cffca7aa183b0 |
| frontend/mes-web/src/views/wms/ReceiptAttachments.vue | 293b5594ffb82ad75af8c65cbe11dc35d9a6d8b9205512081d96234365ed53d3 |
| frontend/mes-web/src/views/quality/incoming-contract.json | c6ce80e4aa08645f3fce35e4b00125ea1ce805fba89a1b93612b5720a84adeeb |
| frontend/mes-web/src/views/wms/WmsManagementListView.vue | 2a7b40c2afb057cea45c71a5a0c108c96bae71b8230a1b43f6eb950abd4d4f26 |
| frontend/mes-web/src/views/wms/MaterialLotView.vue | 92d2327a0f60094e8276a1e8d03b6bd5a2ebeb4cc3e3497548f5c0bbf47f4e8f |
| frontend/mes-web/src/views/wms/MaterialLotLineage.vue | cf381610daa6fc8b5d62fb53dd66079d64c6e5d4bf51c9509cb27f66fe26fbeb |
| frontend/mes-web/src/views/wms/types.ts | ccc1c412e27c1fe2b91735ba421f200f7b5c145f5fd36e51dc8eba32a5372eb8 |
| frontend/mes-web/src/views/quality/FunctionalQualityActions.vue | f93a378b7d7953ecce08d057e2ada8c751a7c6c332c7be7b7a1ca0fde762cf48 |
| frontend/mes-web/src/views/wms/MaterialRequestDetailView.vue | ba02ba545328f395ded212bdfba70a1b3bd839a3bbe4f893e140bf8ff9bab81d |
| frontend/mes-web/src/views/wms/IssueDetailView.vue | a0f29199e03c0aa78ae7d2354200abd5e43960a2e1f4b723a370038de8693e71 |
| frontend/mes-web/src/views/wms/IssueReturnCreateView.vue | a5cbdeee416010e778947d2bd16a1e5346ac9d6ba4c842df9f1890c0eb1f82e9 |
| frontend/mes-web/src/views/wms/MaterialRequestPicker.vue | c2136a9cc4ab9718d6363bad90638ae65c7ce8fe11b1d9eec3b0267f320c5fff |
| frontend/mes-web/src/views/wms/wmsQuantity.ts | 3dc6d499d2e6518a9d59465904572dc969920699bf53d6fb99283015a28daa56 |
| frontend/mes-web/src/views/wms/WmsListView.vue | 0709212a9785f22ee9644683f408bf610e48f8225d6f57c06af2315f61f054f9 |

| 审查文件 | SHA256 |
| --- | --- |
| visual-inbound.json | f9c1dd1febe4bf425ed87cfc52f342872b479115102510deb1af3c36489caf0f |
| visual-inventory.json | 03d15fd6e160354fe8bf4025ffe11deebdb89487b8d8d0cc973c6cbd396f498e |
| visual-outbound.json | 2eff9719fd73335aeaf297c0f7e5e10d1b62141c99514da6d9246f2e09dd7d22 |
| visual-inbound-run3.json | 05d5f248e41a2844fbab0fd3455d7d10c7284fd3a90df86468a58d51a89bfced |
| visual-inventory-run3.json | e251e5f28dd8a2f20d2a5129afe5fba25fd43fee4c330be3fab72c13c29016eb |
| visual-outbound-run3.json | cfffe01e510e9ef56e8acec38ec78977b0a561f43aa3a007e043a9d13e0b7acc |
| visual-outbound-run4.json | 13e60682bb414d25c90c7311195880d4e2444dd7d0e68ca07521752b9d8da788 |
| visual-outbound-run5.json | 8e59fbcd0587c0befdd6f93ac405e8e7140479b4c130f6f7eed7ad5f11e2ac73 |

| 原始截图（包含旧失败与重拍） | 宽度 | 八类审查计数 | SHA256 |
| --- | --- | --- | --- |
| final_runs/run_1/screenshots/receipts-list-default-1440.png | 1440 | PASS:7, N/A:1 | 0723fd74adca4418fc73d570ebb684e6a58c58771030b746d138e5f5524b4519 |
| final_runs/run_1/screenshots/receipts-list-default-1280.png | 1280 | PASS:7, N/A:1 | e38a6a3974cb0685e49845c099ef354baf6d2dd38f8837beb9ec512eee48868d |
| final_runs/run_1/screenshots/inventory-list-default-1440.png | 1440 | PASS:6, FAIL:1, N/A:1 | a3f8013cb1a87f65dae9941e454ae66ba3d6c5ffc1a29346789f9cbefb037425 |
| final_runs/run_1/screenshots/inventory-list-default-1280.png | 1280 | PASS:3, FAIL:4, N/A:1 | a8252f4efde32ddfc4972c14b41385f4aec661afa976f3218fce63d866611b4c |
| final_runs/run_1/screenshots/requests-list-default-1440.png | 1440 | PASS:7, N/A:1 | 0eaaf23a3bc06378ea9995410def4dff3e814d72815b9fed677bf7b3da81eca7 |
| final_runs/run_1/screenshots/requests-list-default-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | 162b2bc08df850a1470fc6240adb8c3fc3662e8a8d456190d5be15af22f497af |
| final_runs/run_1/screenshots/issues-list-default-1440.png | 1440 | PASS:5, FAIL:2, N/A:1 | af3779df22e0863bf23de90f97b1bfd8eb856962c65c5b9d89c458344752c86d |
| final_runs/run_1/screenshots/issues-list-default-1280.png | 1280 | PASS:5, FAIL:2, N/A:1 | d6cc968f0cb7dfc425118e4f932e813eb37602a0af8a3dabbab56cd3ae769031 |
| final_runs/run_1/screenshots/returns-list-default-1440.png | 1440 | PASS:7, N/A:1 | a5f9974b6ef1474a0c496c7b2a585a4733a390b3b9ce41f05e3b17e9c3641cd9 |
| final_runs/run_1/screenshots/returns-list-default-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | f805daeae7600d07d4436ef0079a2ce87645bd085e986ac1fbb1fb3217d1f011 |
| final_runs/run_1/screenshots/receipt-create-default-1440.png | 1440 | PASS:7, N/A:1 | dad316e2f3a9af85fc65608ecad0fb83f1ed0a5c65566d073a6a5d3f1c70d89e |
| final_runs/run_1/screenshots/receipt-create-default-1280.png | 1280 | PASS:7, N/A:1 | a5f734a14deea68e6b8538a346368f9bb6ae0f692a57256d1646829348b144c1 |
| final_runs/run_1/screenshots/request-create-default-1440.png | 1440 | PASS:7, N/A:1 | ada4e88fbe48ee625def52403ef7d5c31c0f34a23527ab66e764500ecc0b1d3e |
| final_runs/run_1/screenshots/request-create-default-1280.png | 1280 | PASS:7, N/A:1 | c175ea782311110943428974d41b593bfa64656223411f106ba6c88dfa750358 |
| final_runs/run_1/screenshots/issue-create-default-1440.png | 1440 | PASS:6, FAIL:1, N/A:1 | 4c60dde48ff4994222e6d1a550b31378125945f3a82f8221300d2123378a0b7f |
| final_runs/run_1/screenshots/issue-create-default-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | 79d56174f8a7c73163b5ece83efec039db4e638a3c6c397a2090a470a4b7f824 |
| final_runs/run_1/screenshots/return-create-default-1440.png | 1440 | PASS:7, N/A:1 | c16518aa0658c8e10ec00726be5aeaa19efe272af1ed8479fe14f79097c2cd20 |
| final_runs/run_1/screenshots/return-create-default-1280.png | 1280 | PASS:7, N/A:1 | a12fa0111aaf971a70f4faf378652e2b1308a6626ba3e70a0b810e583c25cf8c |
| final_runs/run_1/screenshots/receipts-list-query-number-1440.png | 1440 | PASS:8 | 64d8c4d07169152c36b9262757a6d9808ba62e03f7075b51c6e90788f307646a |
| final_runs/run_1/screenshots/receipts-list-query-number-1280.png | 1280 | PASS:8 | b8c3ab90773f565401edb109d79afb868af12169744d67c99b10e326ce2970f9 |
| final_runs/run_1/screenshots/receipts-list-query-material-1440.png | 1440 | PASS:8 | a6eb13c61770335e5c752b3fecced46229369e489fecb66e5d297fb8271a4334 |
| final_runs/run_1/screenshots/receipts-list-query-material-1280.png | 1280 | PASS:8 | 7121d091e59d0e8f57058cf21c5a4484e73e7abffaf9a7d78d412f5fa75c8221 |
| final_runs/run_1/screenshots/receipts-list-query-lot-1440.png | 1440 | PASS:8 | 57dd28319cb01cb2f44edd3d04a32895b1304bdd04099ff4c06195fb5d79be1c |
| final_runs/run_1/screenshots/receipts-list-query-lot-1280.png | 1280 | PASS:8 | 569658e5949ac51d48a03830aa44985bfbeeaa2f3768dcc2a7f45d8a8b74e8e5 |
| final_runs/run_1/screenshots/receipts-list-reset-1440.png | 1440 | PASS:8 | bece43eb649a9634a5d90aee648235acd5fb6ff4761b95ffdb3dafd63539f649 |
| final_runs/run_1/screenshots/receipts-list-reset-1280.png | 1280 | PASS:8 | 59aa21be4874052af7c3c56c0ee3d9a506e055afed22ca97abcf9bd632b7d847 |
| final_runs/run_1/screenshots/receipts-list-scroll-right-1280.png | 1280 | PASS:8 | a40dcc4e0ddd77973c07dd0d4c3bdae28f15e5f053892e9226ea2f38459e838a |
| final_runs/run_1/screenshots/issues-list-scroll-right-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | 114bb4441333af5b975b150c7446adc521c5e69a4aca9d96956e24feab50edb9 |
| final_runs/run_1/screenshots/inventory-list-query-1440.png | 1440 | PASS:6, FAIL:1, N/A:1 | 4a5ef08682a723d9d38b80ff85f2af2d45e0ccfb21b42a33399470be39f44ff7 |
| final_runs/run_1/screenshots/inventory-list-query-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | 14a52aaf56fc3ea2b21f7f5bacacbe164ab3f4e34ef1101191b65e9e485c03db |
| final_runs/run_1/screenshots/inventory-list-reset-1440.png | 1440 | PASS:6, FAIL:1, N/A:1 | ee54fd1e9f8b6f1e328a85ceb7ec7460578de28431696fa6112621fd5fa9ddf8 |
| final_runs/run_1/screenshots/inventory-list-reset-1280.png | 1280 | PASS:3, FAIL:4, N/A:1 | dca9068d9ae0f08934aac0c5efbd3648679c09c90a732c39f55cf3ac80b137d0 |
| final_runs/run_1/screenshots/receipt-detail-confirmed-1440.png | 1440 | PASS:7, N/A:1 | 404f4d41f9b5f614af619308a2c64177064a6890b57cf0da16a843ffaa1b646f |
| final_runs/run_1/screenshots/receipt-detail-confirmed-1280.png | 1280 | PASS:7, N/A:1 | 6bb54991a1fe9ff22930cd5ef608a8bc4555bca3b8e8cc6d67aecc08b1b5fd66 |
| final_runs/run_1/screenshots/receipt-quality-modal-readonly-1440.png | 1440 | PASS:8 | cac489c2666c29b12bcc01c3153f003a780938d30529bb0db1eace5f2891350b |
| final_runs/run_1/screenshots/receipt-quality-modal-readonly-1280.png | 1280 | PASS:8 | 1c75e3aea8b5fbfd318d5637f36981fa613b2342c91f292cb0a924937558b6a2 |
| final_runs/run_1/screenshots/receipt-item-modal-default-1440.png | 1440 | PASS:7, N/A:1 | f3f69041b3548020b0ac1a9f62c4c48080ab042fd358fc346f41562317d498b1 |
| final_runs/run_1/screenshots/receipt-item-modal-default-1280.png | 1280 | PASS:7, N/A:1 | c5ca62d25c9ebcd9b89a25fb685d39006eb5df022fb80ef1e5abde49973d10db |
| final_runs/run_1/screenshots/receipt-item-modal-validation-1440.png | 1440 | PASS:8 | 4d6f66a00245624bfa8aa079a48a888d250b707321d4a297d34476ee568d985e |
| final_runs/run_1/screenshots/receipt-item-modal-validation-1280.png | 1280 | PASS:8 | 35b86ca82edeedfae09b6419222be311125c519e72049f52b58cfbd0f336046a |
| final_runs/run_1/screenshots/receipt-create-cancel-1440.png | 1440 | PASS:8 | 3a42935e2fcbb4fb5dafd2856c753c1b530e13633ada36097c62093a808b2a9a |
| final_runs/run_1/screenshots/receipt-create-cancel-1280.png | 1280 | PASS:8 | b4b9630b95f2f09d4f7057a2603dd34ce2e9ceeeed9df9da04aa85ae511da52f |
| final_runs/run_1/screenshots/lot-overview-default-1440.png | 1440 | PASS:7, N/A:1 | 6fb8bbeeda3e4cb8671bc8f20e775c906c0687757b826b0aac207f75b074c41c |
| final_runs/run_1/screenshots/lot-overview-default-1280.png | 1280 | PASS:7, N/A:1 | cf45201b5c965ade8bcc6925be3a4d2c21e1a2b918873ddb355a4869e4b0d3a3 |
| final_runs/run_1/screenshots/lot-receiving-readonly-1440.png | 1440 | PASS:7, N/A:1 | c5d7724ce5e454512c62e6173e56ba31340b21b35dd50b51df2f444a456cf16a |
| final_runs/run_1/screenshots/lot-receiving-readonly-1280.png | 1280 | PASS:7, N/A:1 | c1d6611a685c4cbe060d07e2d24887e19225910d0e0c7e20ff52836bcc4915b2 |
| final_runs/run_1/screenshots/lot-quality-readonly-1440.png | 1440 | PASS:5, FAIL:2, N/A:1 | 277892790b488b6489f0220ea43e12e7a1237574a119d582d0a393fbc50948db |
| final_runs/run_1/screenshots/lot-quality-readonly-1280.png | 1280 | PASS:5, FAIL:2, N/A:1 | d259d1e4864fe0074a9982d7cea2193f8731232686b70fe4c8717821fd156e3b |
| final_runs/run_1/screenshots/lot-inventory-readonly-1440.png | 1440 | PASS:7, N/A:1 | 8d6a9ea33b663ecb24156f385652a18d348570cbd644b410d9469749b2598935 |
| final_runs/run_1/screenshots/lot-inventory-readonly-1280.png | 1280 | PASS:7, N/A:1 | ef97b0e9646f3e942a0caf09377b9368c5a6195f10056d1bacf59fdcf0ef1bc4 |
| final_runs/run_1/screenshots/lot-production-readonly-1440.png | 1440 | PASS:7, N/A:1 | 09c8fb1fa04ba72b7f8b980e520870d96e8da980396bfd2011fae2d1cdf633ab |
| final_runs/run_1/screenshots/lot-production-readonly-1280.png | 1280 | PASS:7, N/A:1 | 1ee9ada313f77d89998a73e1750cd9aa5da8164aa123759fd2f3bb09f76ad119 |
| final_runs/run_1/screenshots/lot-related-production-readonly-1440.png | 1440 | PASS:7, N/A:1 | 6fbb2ed306f43772442ee90aeae0c772a7acad75ae39612b812f181aa370af94 |
| final_runs/run_1/screenshots/lot-related-production-readonly-1280.png | 1280 | PASS:7, N/A:1 | 96a483f35cbc847a057a09d50229e258445c619b8de55ca7c2b3ecc96adfaf59 |
| final_runs/run_1/screenshots/lot-documents-readonly-1440.png | 1440 | PASS:5, FAIL:2, N/A:1 | 28698b4b84009263f72bd7894569c2be09b1c2a535228453f65e2ec658dcb4c2 |
| final_runs/run_1/screenshots/lot-documents-readonly-1280.png | 1280 | PASS:5, FAIL:2, N/A:1 | e25318ebd0a2f72d1013356768156e2072a4aec0844119324cc1705fa6a47654 |
| final_runs/run_1/screenshots/lot-freeze-unsigned-1440.png | 1440 | PASS:5, N/A:3 | d32c6417c08c1f31629eb985e27a99ab2995313ff95a0712f691b1f71d8069c2 |
| final_runs/run_1/screenshots/lot-freeze-unsigned-1280.png | 1280 | PASS:5, N/A:3 | 9d693e58a707432185035eb6d1456c2079ff6a28ff25e7b3ade7fa596e9a559c |
| final_runs/run_1/screenshots/lot-freeze-cancel-1440.png | 1440 | PASS:5, N/A:3 | e141c2c9b05a84e35538fe98411c5d5b889abcbcf90cf62847bfd818f03f10aa |
| final_runs/run_1/screenshots/lot-freeze-cancel-1280.png | 1280 | PASS:5, N/A:3 | f10acbc6d7b7aeea381ae22920bece2da6f9417b071b55a07882f8f628eab230 |
| final_runs/run_1/screenshots/lot-overview-sampled-lot-1440.png | 1440 | PASS:7, N/A:1 | f26b9e717d425712e30827c15e8094b0782ee25bc07aa4cc3fbc3a886d10b5ed |
| final_runs/run_1/screenshots/lot-overview-sampled-lot-1280.png | 1280 | PASS:7, N/A:1 | a3ba56a06935a9d3de845386a3674d2d504f294aa61505a2fa1ee0c8caae4d3d |
| final_runs/run_1/screenshots/lot-move-unsaved-1440.png | 1440 | PASS:7, N/A:1 | e721843d83d7ea7d5a1717d2c78d082a6bbc20860459ae74150b877409b9ee20 |
| final_runs/run_1/screenshots/lot-move-unsaved-1280.png | 1280 | PASS:7, N/A:1 | 78f6189f8229e1e4e6e152d91b2a86e455298816a43033668d79800d2da406b0 |
| final_runs/run_1/screenshots/lot-move-cancel-1440.png | 1440 | PASS:7, N/A:1 | 89930160e233f213f6c5ea86e3d4cab0d9fdc71a3d1d27993db3993abe258f5a |
| final_runs/run_1/screenshots/lot-move-cancel-1280.png | 1280 | PASS:7, N/A:1 | 4ce99b9502e8613d3b55d19658791f73d3b1d7580199b5c151d33f76e505d73a |
| final_runs/run_1/screenshots/lot-adjust-unsaved-1440.png | 1440 | PASS:7, N/A:1 | f467e53942cdbffa7318607224a10959d1f6049b3f0790927585ebf4f8bca0ea |
| final_runs/run_1/screenshots/lot-adjust-unsaved-1280.png | 1280 | PASS:7, N/A:1 | 936ddd852421ba15ab0a8342be3f52937ae1312806edda9f6b607e4fb10d88c0 |
| final_runs/run_1/screenshots/lot-adjust-cancel-1440.png | 1440 | PASS:7, N/A:1 | 89930160e233f213f6c5ea86e3d4cab0d9fdc71a3d1d27993db3993abe258f5a |
| final_runs/run_1/screenshots/lot-adjust-cancel-1280.png | 1280 | PASS:7, N/A:1 | 4ce99b9502e8613d3b55d19658791f73d3b1d7580199b5c151d33f76e505d73a |
| final_runs/run_1/screenshots/issue-detail-confirmed-1440.png | 1440 | PASS:7, N/A:1 | fb09cb10d1086efc0d486487eb6bb0063b261baa8690e87b4d3cafdf3d95a479 |
| final_runs/run_1/screenshots/issue-detail-confirmed-1280.png | 1280 | PASS:7, N/A:1 | 156b0744a8f15b66cea6a05fe5fb811e17d5b485c0b3433011b29497bbb936c5 |
| final_runs/run_1/screenshots/return-create-source-selected-1440.png | 1440 | PASS:7, N/A:1 | 34b767d3da3496994d1ed0d0df2df74d346c0865f2bfcea59c73bb7cfa304d03 |
| final_runs/run_1/screenshots/return-create-source-selected-1280.png | 1280 | PASS:7, N/A:1 | 6f2ea2891026c20f1fb54696d4319c12e524aeba3129870a2fb90136b085d6ba |
| final_runs/run_1/screenshots/return-create-filled-unsaved-1440.png | 1440 | PASS:7, N/A:1 | f54826eb528323f1946321e705f5ecdceeb12871ee82e617679389fb39d35456 |
| final_runs/run_1/screenshots/return-create-filled-unsaved-1280.png | 1280 | PASS:7, N/A:1 | ffacbbd8577ed7e81c07966b2054de13f9b04086311191bb77d74450eae9eeba |
| final_runs/run_1/screenshots/returns-list-return-cancel-1440.png | 1440 | PASS:7, N/A:1 | 9410bb5ad456a1328746503546b3d63976d9b6ede7b81d7e045faf8bde4e20e3 |
| final_runs/run_1/screenshots/returns-list-return-cancel-1280.png | 1280 | PASS:7, N/A:1 | 6bf62adfd6252df4b36d873136143a0424282518a771a0ea70dd6a8915f7f4d6 |
| final_runs/run_1/screenshots/request-create-instruction-selected-1440.png | 1440 | PASS:7, N/A:1 | 976cc427078c6573596f7fe1e9a987e92a67dc62d2e59a55eb3bf18f0de0c958 |
| final_runs/run_1/screenshots/request-create-instruction-selected-1280.png | 1280 | PASS:7, N/A:1 | 0c2f83d00f41e0bf899d4c4f0ea6604535e1e2be531f70f8d8edb26f71ea2d04 |
| final_runs/run_1/screenshots/request-line-modal-filled-unsaved-1440.png | 1440 | PASS:7, N/A:1 | cea56c4381e7492342b966b096885a3365eaaae50c8800e04d1fd2d2c640059a |
| final_runs/run_1/screenshots/request-line-modal-filled-unsaved-1280.png | 1280 | PASS:7, N/A:1 | 8a9759a5b40abfe70cc25132c5dc0e78f3c2a6d9720097557cc4c87c86879011 |
| final_runs/run_1/screenshots/request-line-modal-validation-1440.png | 1440 | PASS:7, N/A:1 | faea29fd5f21621e163bb6380a7bcaf476c837d154bf7506bfb1a9f5c9da3729 |
| final_runs/run_1/screenshots/request-line-modal-validation-1280.png | 1280 | PASS:7, N/A:1 | b3462878703904212506d88288ab35fd9424587204d5b470674e62608f4068e3 |
| final_runs/run_1/screenshots/request-remove-modal-cancel-1440.png | 1440 | PASS:6, FAIL:1, N/A:1 | 7f266ad0b838cffe7b8981f99898c554706cf412443d8f3902021af2c04f4ae8 |
| final_runs/run_1/screenshots/request-remove-modal-cancel-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | ab06034fb10783faa1e597ddad679839a2650b86a37c60c21b97621a8de767e5 |
| final_runs/run_1/screenshots/requests-list-request-cancel-1440.png | 1440 | PASS:7, N/A:1 | d27c8021e741b785576de70bd34bd20ccfac9930075147fa262c418bbd181635 |
| final_runs/run_1/screenshots/requests-list-request-cancel-1280.png | 1280 | PASS:7, N/A:1 | 2accede03359bb981e29573a5ad94a36158bc838d85cf1f58b99ef63b1f90586 |
| final_runs/run_1/screenshots/sampling-outbound-entry-readonly-1440.png | 1440 | PASS:7, N/A:1 | 47f92849e354b6bd3cb3a98f48d7e61af1812a6872558b53e9e140784a3f61c9 |
| final_runs/run_1/screenshots/sampling-outbound-entry-readonly-1280.png | 1280 | PASS:7, N/A:1 | c29f5fae3146698c89adbc7a72c7530713c765784dd7fcbef87b32d0a8dfd743 |
| final_runs/run_1/screenshots/sampling-outbound-entry-status-filter-1440.png | 1440 | PASS:8 | e37b111fc7962cfe94477bddb8d9898fdc445a5c2146bc618525f6698ddac864 |
| final_runs/run_1/screenshots/sampling-outbound-entry-status-filter-1280.png | 1280 | PASS:8 | 90b2ecd5570566278ad5384a7e4784cfec84a5a5dbafb4892dfdfa3bc6cbb9f8 |
| final_runs/run_2/screenshots/recheck-lot-freeze-unsigned-1440.png | 1440 | PASS:7, N/A:1 | 7410c224068a46b6cc388329edf511ef69c95f8db12276239fd32caf7f1d0cdc |
| final_runs/run_2/screenshots/recheck-lot-freeze-unsigned-1280.png | 1280 | PASS:7, N/A:1 | 848f3dbdc35742ee3624d06b138919c4d72f63a6bb97dab7715581fa23b335f6 |
| final_runs/run_2/screenshots/recheck-lot-freeze-cancel-1440.png | 1440 | PASS:6, N/A:2 | 790fba58c3cdddd53b23392b85ed1887280ee512c1c72a17bef4b69cb8b0e545 |
| final_runs/run_2/screenshots/recheck-lot-freeze-cancel-1280.png | 1280 | PASS:6, N/A:2 | 524a588a54ecc9980992d3bf713a1cd0b9738e18939ffc86dc8a1fe26a2777a8 |
| final_runs/run_2/screenshots/recheck-return-create-source-selected-1440.png | 1440 | PASS:7, N/A:1 | d7a965cf428485dfeddd839cdce8fbecc3024b66d2577dd2660c7dc62dbbee23 |
| final_runs/run_2/screenshots/recheck-return-create-source-selected-1280.png | 1280 | PASS:7, N/A:1 | 7308376e3bad6e6ae33586b52057d09646a1b51777de847e84eb6d5524a9391b |
| final_runs/run_2/screenshots/recheck-return-create-filled-unsaved-1440.png | 1440 | PASS:7, N/A:1 | 1a887ce10233fb863e76fc17c1a03f43735eee4ef19c7172c6c584a4d6b0f828 |
| final_runs/run_2/screenshots/recheck-return-create-filled-unsaved-1280.png | 1280 | PASS:7, N/A:1 | 0967af60a45bea9ea30bddb81ade3b6124a1dfc123566ea5ae1f08a32b3c9b0a |
| final_runs/run_2/screenshots/recheck-returns-list-return-cancel-1440.png | 1440 | PASS:7, N/A:1 | 387a4acf39a387f421922833869da54bcf66b304098e83bba353f82136038bc7 |
| final_runs/run_2/screenshots/recheck-returns-list-return-cancel-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | f805daeae7600d07d4436ef0079a2ce87645bd085e986ac1fbb1fb3217d1f011 |
| final_runs/run_2/screenshots/recheck-request-create-instruction-selected-1440.png | 1440 | PASS:7, N/A:1 | 207dcb5b2ef7ccdaf24baf75f9f6563b4cdb4afc56186aad7cbc881617fbd573 |
| final_runs/run_2/screenshots/recheck-request-create-instruction-selected-1280.png | 1280 | PASS:7, N/A:1 | dddec41ccad9ea309e071b61bd87dfb53e9ec7a8e9fca7de2ba00d7e2876bd4a |
| final_runs/run_2/screenshots/recheck-request-line-modal-filled-unsaved-1440.png | 1440 | PASS:7, N/A:1 | 18b9209ab039dd961ffc88cbdd2d12fe78fac1435de2bee6e39aadc2ffafb602 |
| final_runs/run_2/screenshots/recheck-request-line-modal-filled-unsaved-1280.png | 1280 | PASS:7, N/A:1 | bb01fbe08f1928f2e893167d02e4c4c25de22ffa7e28afa4c30244fc57bcb71c |
| final_runs/run_2/screenshots/recheck-request-line-modal-validation-1440.png | 1440 | PASS:7, N/A:1 | 5d9289498ee38a578cd4a3988af3b21ea3c302eabfb834b240e12aa443483f79 |
| final_runs/run_2/screenshots/recheck-request-line-modal-validation-1280.png | 1280 | PASS:7, N/A:1 | ab7c2b07c2895173daff15308812aead7455664dcc167ae3b3f04cfdea6484c8 |
| final_runs/run_2/screenshots/recheck-request-remove-modal-cancel-1440.png | 1440 | PASS:6, FAIL:1, N/A:1 | 8f9215aab5eeee8c35e5f3d68ba7535b26f1b05226925258ebcd86e6e454fbde |
| final_runs/run_2/screenshots/recheck-request-remove-modal-cancel-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | 16371a0118f76e0cda5a20cca1b165a1a367a9eb012becf5609d9adeae54d446 |
| final_runs/run_2/screenshots/recheck-requests-list-request-cancel-1440.png | 1440 | PASS:7, N/A:1 | f7267e51ef69ab967635ee57a9a86970239a6b2b7c73d2475bd5347aa8ad9897 |
| final_runs/run_2/screenshots/recheck-requests-list-request-cancel-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | cb3bcbf32d8e41ca8e48fc4f297d627f25a825ce24d9fb49836d61a5d93dd998 |
| final_runs/run_2/screenshots/recheck-sampling-outbound-entry-readonly-1440.png | 1440 | PASS:7, N/A:1 | 92e375ec717394f6f3089dac15d100d5a06490fe4cd80e6f9b2afc72866973ac |
| final_runs/run_2/screenshots/recheck-sampling-outbound-entry-readonly-1280.png | 1280 | PASS:7, N/A:1 | 19d5ceb176547502ceb5bffa4794a42c6f86618a37a2cc6eee4f9a3e686ce864 |
| final_runs/run_2/screenshots/recheck-sampling-outbound-entry-status-filter-1440.png | 1440 | PASS:8 | 91e869be4bb5b00961efbc66ab3f91b8c9437b66df45cc91a806fddaa0dc18cd |
| final_runs/run_2/screenshots/recheck-sampling-outbound-entry-status-filter-1280.png | 1280 | PASS:8 | 131218fd1bf64801459cc797b820c1cfcd720af35357faf05db49925e5fc4698 |
| final_runs/run_3/screenshots/r6-inventory-list-default-1440.png | 1440 | PASS:8 | 5c0e4082cef953ce481196423051a8739f99aa02ed8dbc05305cbcd651ebefec |
| final_runs/run_3/screenshots/r6-inventory-list-default-1280.png | 1280 | PASS:8 | 053bca5b950213a0512f404a4fde78451496d3c836062e76041b19ba04a057a7 |
| final_runs/run_3/screenshots/r6-inventory-list-keyboard-scroll-1280.png | 1280 | PASS:7, N/A:1 | 0f6bdb3cb157be01e256e9dcb5cc5c31d210c7fe9775c787c9e192c2da89c3ca |
| final_runs/run_3/screenshots/r6-inventory-list-scroll-right-1280.png | 1280 | PASS:7, N/A:1 | 6cc7befec95712e35a12988b70af5e1ca05971c55ec1cdeeebfaec26266d77f5 |
| final_runs/run_3/screenshots/r6-inventory-list-query-1440.png | 1440 | PASS:8 | c35c506ea820d833dec41b489fcc1541736222607b18458062e14ce59283c41c |
| final_runs/run_3/screenshots/r6-inventory-list-query-1280.png | 1280 | PASS:8 | f3bef78b1d3bf96711e3a92bcb40b45f7d56c1166d9b4e0b498e3953c21303b0 |
| final_runs/run_3/screenshots/r6-inventory-list-reset-1440.png | 1440 | PASS:8 | 89049f0216c48626b618d00b7231f0714415988264c7d9975ad6dee9109f73ef |
| final_runs/run_3/screenshots/r6-inventory-list-reset-1280.png | 1280 | PASS:8 | 8029e052bd536e575de073bfa37832a76a8bed337a75dd4fb2ea8e3f0daef6ab |
| final_runs/run_3/screenshots/r6-issues-list-default-1440.png | 1440 | PASS:7, N/A:1 | 637f676db24d36f6fcd3370e09b33e49782d3e70b1dd8a760d280de1a51be309 |
| final_runs/run_3/screenshots/r6-issues-list-default-1280.png | 1280 | PASS:7, N/A:1 | 9ef32495e08604dbdc89011c5e9b5de6f5b432af6e2b839a0af7120cb6063552 |
| final_runs/run_3/screenshots/r6-issues-list-keyboard-scroll-1280.png | 1280 | PASS:8 | f7ffdf401afcb9516b60e0fd2b949a2e5bc5bef5e6f5b5b6c26335872dcde5aa |
| final_runs/run_3/screenshots/r6-issues-list-scroll-right-1280.png | 1280 | PASS:7, N/A:1 | 8feac0a47c924dfde80e58d12fac5aac1af5c1901eeda46114e27c8dc6f599c5 |
| final_runs/run_3/screenshots/r6-issues-list-query-1440.png | 1440 | PASS:7, N/A:1 | f32ed7d5df72c71b66a9d5a16297ffae7e528f750eb5c0049cbc12b4bc6842b3 |
| final_runs/run_3/screenshots/r6-issues-list-query-1280.png | 1280 | PASS:7, N/A:1 | cc011279f84c1b386dc875a69d87c29bbd42405562454ea1fafda900fea9b0b2 |
| final_runs/run_3/screenshots/r6-issues-list-reset-1440.png | 1440 | PASS:7, N/A:1 | 7437579bd31ce2dd5ca82b88b6cfe002ab9bfdeeb7a5730118e88fd2a46d54cf |
| final_runs/run_3/screenshots/r6-issues-list-reset-1280.png | 1280 | PASS:7, N/A:1 | 9ef32495e08604dbdc89011c5e9b5de6f5b432af6e2b839a0af7120cb6063552 |
| final_runs/run_3/screenshots/r6-requests-list-default-1440.png | 1440 | PASS:7, N/A:1 | 0eaaf23a3bc06378ea9995410def4dff3e814d72815b9fed677bf7b3da81eca7 |
| final_runs/run_3/screenshots/r6-requests-list-default-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | a6e2b6f8a61242dbdd15bf11ca61301734f265fca2915fa4e73595b538701550 |
| final_runs/run_3/screenshots/r6-returns-list-default-1440.png | 1440 | PASS:7, N/A:1 | eea965b71d13b10f5101c51c13794b1bd1fdc47a8a38b33fe8c337d3f1359517 |
| final_runs/run_3/screenshots/r6-returns-list-default-1280.png | 1280 | PASS:6, FAIL:1, N/A:1 | 5313f485df9fa079db35f1a4667e4e3cc7099be464b11e8ff8423029a7d1d5a2 |
| final_runs/run_3/screenshots/r6-lot-quality-readonly-1440.png | 1440 | PASS:7, N/A:1 | 6b42f3a0e9e53a45290f8d4567477e591c60eb99de1b880ae1e7e6094eb7d092 |
| final_runs/run_3/screenshots/r6-lot-quality-readonly-1280.png | 1280 | PASS:7, N/A:1 | 5df04152b78a9db29b60f9fa29156dde8772ca2a93ba486c2aa9254c011dc6e2 |
| final_runs/run_3/screenshots/r6-lot-documents-readonly-1440.png | 1440 | PASS:7, N/A:1 | 2d8300a0fd5d4eaba4199f720957eeb96ed35ddbe7e55b7b6b2c120f0b0ee52c |
| final_runs/run_3/screenshots/r6-lot-documents-readonly-1280.png | 1280 | PASS:7, N/A:1 | a24dd836c4160cbf999fe3031d2aaeb1f57ff66087c6586bd725638fa630064f |
| final_runs/run_3/screenshots/r6-issue-create-default-1440.png | 1440 | PASS:7, N/A:1 | 86cf1038eea93b43aaa02c0007cdc75782947a4dedaa487fbd88181037e05140 |
| final_runs/run_3/screenshots/r6-issue-create-default-1280.png | 1280 | PASS:7, N/A:1 | 862a27efc8aa46d846206a535d33885bb98043cbc0e5a2819330830569b80287 |
| final_runs/run_3/screenshots/r6-request-remove-modal-cancel-1440.png | 1440 | PASS:7, N/A:1 | 522ee0d571e9253aa5db557b8a60fe76bf3836f4f6c930cfd68e96868652a281 |
| final_runs/run_3/screenshots/r6-request-remove-modal-cancel-1280.png | 1280 | PASS:7, N/A:1 | dbceb91327afb91ca2a52edb614144369691b7a624f21e6032f0cdab4478e4cb |
| final_runs/run_3/screenshots/r6-sampling-outbound-entry-scroll-right-1280.png | 1280 | PASS:7, N/A:1 | f68a452a3b0f778197249d0d4e85feafdb6e05426a83a22d6a375d6e984a73cf |
| final_runs/run_3/screenshots/r6-receipt-detail-scroll-right-1280.png | 1280 | PASS:7, N/A:1 | 254831b7a7dea0ce6c54c7af7db142781624d8311266daf32a6ba9376248d5d5 |
| final_runs/run_4/screenshots/entry-issue-detail-confirmed-1440.png | 1440 | PASS:7, N/A:1 | d324e5d64a7c1350c1210f87989ea9e060b3f5b5699b12ea70bb7247b213da82 |
| final_runs/run_4/screenshots/entry-issue-detail-confirmed-1280.png | 1280 | PASS:7, N/A:1 | 5b45134f3c4ecb340982151208273ac660c19087c0b1838ced00a4e644e21bc3 |
| final_runs/run_4/screenshots/entry-return-create-from-issue-detail-1440.png | 1440 | PASS:7, N/A:1 | 8a80bef7107edaaa66c4a85c5c3264ad1fe337360744e409499c2060e2c6bbdc |
| final_runs/run_4/screenshots/entry-return-create-from-issue-detail-1280.png | 1280 | PASS:7, N/A:1 | 7308376e3bad6e6ae33586b52057d09646a1b51777de847e84eb6d5524a9391b |
| final_runs/run_5/screenshots/r7-requests-list-default-1440.png | 1440 | PASS:7, N/A:1 | 866639ce673748cdbd5b49ecfd368a79cf3c403295eb41c7a53842906dfbf23b |
| final_runs/run_5/screenshots/r7-requests-list-default-1280.png | 1280 | PASS:7, N/A:1 | 2140e0d4abe7d5852ac4dea78c32a5dc45c4d07cce2c43dd7728b5bb22ec1522 |
| final_runs/run_5/screenshots/r7-requests-list-keyboard-scroll-1280.png | 1280 | PASS:8 | a62c1dfd0366d09bf47770da4a6810d2b3213854409ff59654401fce0da06f27 |
| final_runs/run_5/screenshots/r7-requests-list-scroll-right-1280.png | 1280 | PASS:7, N/A:1 | 3ebbb69674b4ed971dec6e9a584d779b0606a2862c49e7235964fa1666a02cf0 |
| final_runs/run_5/screenshots/r7-returns-list-default-1440.png | 1440 | PASS:7, N/A:1 | eea965b71d13b10f5101c51c13794b1bd1fdc47a8a38b33fe8c337d3f1359517 |
| final_runs/run_5/screenshots/r7-returns-list-default-1280.png | 1280 | PASS:7, N/A:1 | a4fef83d2010558976b1aa8fd4276ae5d0cee0709a3093298d54c9b44328e4a7 |
| final_runs/run_5/screenshots/r7-returns-list-keyboard-scroll-1280.png | 1280 | PASS:8 | 0531e264813ccd6d9ffc971382c348eddab1d5cc8fc1b2b3da68d828dc185ba9 |
| final_runs/run_5/screenshots/r7-returns-list-scroll-right-1280.png | 1280 | PASS:7, N/A:1 | aeaaa4fe5dc9eadc3fd878ab806886cb8d7526c3454fde22c388efffbbd8cdfa |
| final_runs/run_5/screenshots/r7-requests-list-request-cancel-1440.png | 1440 | PASS:7, N/A:1 | d47681ba8e5ad78393c1175ef23f09fce73958a01880516f1d7692f38d117189 |
| final_runs/run_5/screenshots/r7-requests-list-request-cancel-1280.png | 1280 | PASS:7, N/A:1 | cc2e820602eec176f934597e56ccea55806cf8f3806cfef042fb0baa48998717 |
| final_runs/run_5/screenshots/r7-returns-list-return-cancel-1440.png | 1440 | PASS:7, N/A:1 | 2cdae59690914b8a84dec1324d4f218a3c93760617781141b46911023589f58e |
| final_runs/run_5/screenshots/r7-returns-list-return-cancel-1280.png | 1280 | PASS:7, N/A:1 | a4fef83d2010558976b1aa8fd4276ae5d0cee0709a3093298d54c9b44328e4a7 |

| 范围 | 行为用例 | 结果 |
| --- | --- | --- |
| 新增 | a fresh adjustment cannot inherit a cancelled move destination or reason | PASS |
| 新增 | reloading the same material lot retains the received quantity until its source is reread | PASS |
| 新增 | without trace permission the source limitation is explicit and inventory reads still work | PASS |
| 新增 | frozen base-unit labels remain visible without master unit permission | PASS |
| 新增 | a failed new inventory query identifies the retained results as the previous successful scope | PASS |
| 新增 | a source receipt record status is reused by its lineage row | PASS |
| 新增 | a signature source link follows its actual existing trace edge | PASS |
| 新增 | WMS outbound workflow remediation keeps the same saved request and line identities after submit fails | PASS |
| 新增 | WMS outbound workflow remediation recognizes a completed submit after a lost response before any further mutation | PASS |
| 新增 | WMS outbound workflow remediation resolves a new frozen prescription identity when the legacy field is null | PASS |
| 新增 | WMS outbound workflow remediation does not add a split row before its modal is confirmed | PASS |
| 新增 | WMS outbound workflow remediation rejects cumulative allocation over the request even when each split is individually below it | PASS |
| 新增 | WMS outbound workflow remediation compares allocation in the request unit using registered exact conversion | PASS |
| 新增 | WMS outbound workflow remediation reloads linked demand for a saved draft without dropping its saved allocation | PASS |
| 新增 | WMS outbound workflow remediation keeps candidates empty and exposes load failure instead of offering unrestricted batch entry | PASS |
| 新增 | WMS outbound workflow remediation loads every page and orders by expiry before reservation preference | PASS |
| 新增 | WMS outbound workflow remediation keeps the selected request when its owner declines switching an allocated draft | PASS |
| 新增 | WMS outbound workflow remediation preserves return input through a 409 reload until explicit acknowledgement | PASS |
| 新增 | WMS outbound workflow remediation blocks an inactive production source before creating a request | PASS |
| 新增 | WMS outbound workflow remediation keeps a locally detected saved-request version conflict until read and acknowledgement | PASS |
| 新增 | WMS outbound workflow remediation recovers an uncertain create with its original payload and idempotency key even if input is changed | PASS |
| 新增 | WMS outbound workflow remediation allows a corrected create intent after an explicit validation rejection | PASS |
| 新增 | WMS outbound workflow remediation reconciles server row identities and keeps both local quantities and server-added lines on conflict reload | PASS |
| 新增 | WMS outbound workflow remediation ignores a request response from a route that is no longer current | PASS |
| 新增 | WMS outbound workflow remediation does not commit an old modal draft after delayed conversion loading and another line is opened | PASS |
| 新增 | WMS outbound workflow remediation does not mutate another issue route when a prior save resumes after unit lookup | PASS |
| 新增 | WMS outbound workflow remediation requires the existing server eligibility verdict and exposes qualification read failures | PASS |
| 新增 | WMS outbound workflow remediation does not post a return after leaving while the unit conversion is pending | PASS |
| 新增 | WMS outbound workflow remediation does not resume request submission after leaving during recovery status lookup | PASS |
| 新增 | WMS outbound workflow remediation preserves the draft reason and quantities when a conflict refresh fails | PASS |
| 新增 | WMS exact quantity presentation and comparisons preserves all stored digits without floating point or six-place display rounding | PASS |
| 新增 | WMS exact quantity presentation and comparisons compares and sums exact decimal values at ledger boundaries | PASS |
| 新增 | WMS exact quantity presentation and comparisons converts both units only through their registered direct factors | PASS |
| 新增 | WMS exact quantity presentation and comparisons uses the material conversion before the general conversion and rejects loss of precision | PASS |
| 新增 | receipt recovery and contract boundaries accepts a selected active location outside the first 100 and rejects another warehouse | PASS |
| 新增 | receipt recovery and contract boundaries shows a recoverable location lookup failure while retaining the selected location and quantity | PASS |
| 新增 | receipt recovery and contract boundaries saves an existing legacy draft without upgrading its contract or inventing production lot and arrival facts | PASS |
| 新增 | receipt recovery and contract boundaries continues to require source-contract arrival date and production lot | PASS |
| 新增 | receipt recovery and contract boundaries keeps an association read failure distinct from a successful empty association and supports retry | PASS |
| 新增 | receipt recovery and contract boundaries retries a failed source step with the same line intention and retained physical input | PASS |
| 新增 | receipt recovery and contract boundaries retries a failed number step with the same line intention and retained physical input | PASS |
| 新增 | receipt recovery and contract boundaries refreshes the server lot state after one-click inspection without clearing pending attachment input | PASS |
| 新增 | receipt recovery and contract boundaries retains uploaded attachment, purpose and reason across 409 refresh and retries only the same attachment link | PASS |
| 新增 | receipt recovery and contract boundaries does not let an older supplier switch clear facts entered after the latest supplier has loaded | PASS |
| 新增 | receipt recovery and contract boundaries blocks editing a line during source loading and allows a fresh editable draft after loading completes | PASS |
| 新增 | receipt recovery and contract boundaries sends no write after leaving the edit page while selected-location validation is pending | PASS |
| 新增 | receipt recovery and contract boundaries offers the existing pending-warehouse status and sends that exact filter to the existing sampling list | PASS |
| 新增 | stock status and role permission cannot create an action omitted by allowedActions | PASS |
| 新增 | lot conflict reload preserves the reason, clears credentials and requires explicit review | PASS |
| 新增 | a failed lot reload cannot acknowledge an unknown current version | PASS |
| 新增 | cancel and reopen cannot bypass an unresolved lot version conflict | PASS |
| 新增 | a newly disallowed action remains blocked after current-version acknowledgement | PASS |
| 新增 | changing lot identity cannot reuse the previous lot reason or signing credentials | PASS |
| 新增 | fresh credentials cannot authorize an action removed by the latest lot response | PASS |
| 既有选中 | request picker reads the same frozen prescription | PASS |
| 既有选中 | direct issue picker reads the same frozen prescription | PASS |
| 既有选中 | clearance command switch preserves reason when discard is declined | PASS |
| 既有选中 | WMS conflict reload retains requested quantities and requires explicit acknowledgement | PASS |
| 既有选中 | failed WMS reload preserves draft and keeps submission blocked | PASS |
| 既有选中 | actual quality child prevents operation switch and parent departure with unfinished input | PASS |
| 既有选中 | clearance reload keeps reason but clears signing credentials and waits for review | PASS |
| 既有选中 | WMS source ownership clears old prescription, quantity and unit when changing batch | PASS |
| 既有选中 | WMS source ownership keeps the old batch and lines when draft discard is cancelled | PASS |
| 既有选中 | WMS source ownership blocks save before the current batch has loaded | PASS |
| 既有选中 | WMS source ownership keeps B selected when A returns later, and ignores errors from A | PASS |
| 既有选中 | WMS source ownership does not restore a pending selection after clear | PASS |
| 既有选中 | WMS source ownership clears the batch and issue lines tied to the cleared request | PASS |


## validator实际输出

```text
FAIL
- missing screenshot coverage: [('inventory-list', 'empty', 1280), ('inventory-list', 'empty', 1440), ('inventory-list', 'keyboard-scroll', 1440), ('inventory-list', 'scroll-right', 1440), ('issue-allocation-modal', 'default', 1280), ('issue-allocation-modal', 'default', 1440), ('issue-allocation-modal', 'keyboard-close', 1280), ('issue-allocation-modal', 'keyboard-close', 1440), ('issue-allocation-modal', 'mixed-unit', 1280), ('issue-allocation-modal', 'mixed-unit', 1440), ('issue-allocation-modal', 'split', 1280), ('issue-allocation-modal', 'split', 1440), ('issue-allocation-modal', 'validation', 1280), ('issue-allocation-modal', 'validation', 1440), ('issue-create', 'cancel', 1280), ('issue-create', 'cancel', 1440), ('issue-create', 'filled-unsaved', 1280), ('issue-create', 'filled-unsaved', 1440), ('issue-create', 'request-selected', 1280), ('issue-create', 'request-selected', 1440), ('issue-detail', 'draft', 1280), ('issue-detail', 'draft', 1440), ('issue-edit', 'draft-readonly-observation', 1280), ('issue-edit', 'draft-readonly-observation', 1440), ('issues-list', 'empty', 1280), ('issues-list', 'empty', 1440), ('issues-list', 'keyboard-scroll', 1440), ('issues-list', 'scroll-right', 1440), ('lot-inventory', 'default', 1280), ('lot-inventory', 'default', 1440), ('lot-reservations', 'readonly', 1280), ('lot-reservations', 'readonly', 1440), ('receipt-create', 'filled-unsaved', 1280), ('receipt-create', 'filled-unsaved', 1440), ('receipt-create', 'validation', 1280), ('receipt-create', 'validation', 1440), ('receipt-detail', 'attachments', 1280), ('receipt-detail', 'attachments', 1440), ('receipt-detail', 'draft', 1280), ('receipt-detail', 'draft', 1440), ('receipt-detail', 'quality-links', 1280), ('receipt-detail', 'quality-links', 1440), ('receipt-detail', 'scroll-right', 1440), ('receipt-edit', 'draft-readonly-observation', 1280), ('receipt-edit', 'draft-readonly-observation', 1440), ('receipt-item-modal', 'filled-unsaved', 1280), ('receipt-item-modal', 'filled-unsaved', 1440), ('receipt-item-modal', 'keyboard-close', 1280), ('receipt-item-modal', 'keyboard-close', 1440), ('receipts-list', 'empty', 1280), ('receipts-list', 'empty', 1440), ('receipts-list', 'scroll-right', 1440), ('request-create', 'cancel', 1280), ('request-create', 'cancel', 1440), ('request-create', 'filled-unsaved', 1280), ('request-create', 'filled-unsaved', 1440), ('request-detail', 'draft', 1280), ('request-detail', 'draft', 1440), ('request-detail', 'fulfilled', 1280), ('request-detail', 'fulfilled', 1440), ('request-detail', 'submitted', 1280), ('request-detail', 'submitted', 1440), ('request-edit', 'draft-readonly-observation', 1280), ('request-edit', 'draft-readonly-observation', 1440), ('request-line-modal', 'keyboard-close', 1280), ('request-line-modal', 'keyboard-close', 1440), ('requests-list', 'empty', 1280), ('requests-list', 'empty', 1440), ('requests-list', 'keyboard-scroll', 1440), ('requests-list', 'query', 1280), ('requests-list', 'query', 1440), ('requests-list', 'reset', 1280), ('requests-list', 'reset', 1440), ('requests-list', 'scroll-right', 1440), ('return-create', 'cancel', 1280), ('return-create', 'cancel', 1440), ('returns-list', 'empty', 1280), ('returns-list', 'empty', 1440), ('returns-list', 'keyboard-scroll', 1440), ('returns-list', 'query', 1280), ('returns-list', 'query', 1440), ('returns-list', 'reset', 1280), ('returns-list', 'reset', 1440), ('returns-list', 'scroll-right', 1440), ('roles', 'NOT RUN: admin readonly review only', 1280), ('roles', 'NOT RUN: admin readonly review only', 1440), ('sampling-outbound-entry', 'scroll-right', 1440), ('server-recovery', 'NOT RUN: no business write or forced responses', 1280), ('server-recovery', 'NOT RUN: no business write or forced responses', 1440), ('stock-controlled-confirmation', 'NOT RUN: mutation not part of readonly review', 1280), ('stock-controlled-confirmation', 'NOT RUN: mutation not part of readonly review', 1440)]
- interaction_checks[6] must PASS
- interaction_checks[7] must PASS
- interaction_checks[8] must PASS
- geometry_checks[5] must PASS

```

本报告没有标记用户ACCEPTED、完整合规或正式上线。当前修复落于本机main工作区；上一轮审查和历史失败记录保持，其他无关文件及用户本地配置未纳入修改。
