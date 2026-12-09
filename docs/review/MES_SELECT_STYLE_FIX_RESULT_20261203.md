# R11 / UC04 下拉框样式修正结果

## 1. 基线依据

用户2026-12-03要求继续修复；本批依据[执行锁](../development/decisions/MES_SELECT_STYLE_FIX_20261203.md)，实读AGENTS、MES_DEV_RULES、MES_TEST_DATA_RULES、MES_TASKS、PROJECT_BASELINE及Global UI V2控件/T1–T6规范。v1.0.23及批准补充不变。沿用mes-ui-ux-audit、ui-ux-pro-max和CUAWright，执行人为Codex SELF-REVIEW。

## 2. 差异与修正

Ant Select错误使用master-native-input，styles.css/list-edit.css的原生控件边框和padding作用在外容器，导致外框46px、内框34px。新增只负责宽度的master-select-control，替换4组件共5处误用；边框、内边距、焦点及禁用表现交回既有Ant Select/全局主题。未改原生输入框、控件类型、字段、筛选语义或页面结构。

内部订单UC07已核对PRODUCT_FINISHED_CONTRACT：INTERNAL摘要只作内部兼容，历史GET及旧分配关系保留；七类日流水批准不覆盖该键。本批没有换号、隐藏编号、删除订单或改写历史。后续投影设计须同时处理历史1:N与V2的1:1，不凭截断显示宣称合规。

## 3. 修改范围与数据保护

产品5文件均在frontend/mes-web/src下：global-ui-v2.css、views/quality/IncomingListView.vue（2处）、views/quality/ProductionQualityList.vue、views/production/TraceView.vue、views/ebr/ProcessVersionPicker.vue。精确源哈希保存在证据目录；其余仅执行锁/本报告/MES_TASKS/Planning/证据。无业务代码、API、权限、迁移、数据清理、服务重启或Git提交。

每次浏览器和校验前完整读取数据规范并保存SHA及场景记录。仅现有页面、状态枚举GET筛选和既有655追溯诊断；无业务载荷、编号生成、数量/单位输入或新记录，不需要清理。既有异常编号/构造质量链仍是审查对象，不认定为真实检验或合格验收输入。技术登录审计照常，业务变更请求关闭。

## 4. 验证证据

证据：[select-style-fix-20261203](../../private-data-audit/select-style-fix-20261203/)。

| 项目 | 结果与限制 |
|---|---|
| 修改前实证 | 请验单、样品、生产质量计划、生产检验4图，5个控件均46px外框/34px内框。见before-result.json。 |
| 修改后四宽度 | 1440/1280/900/375，4页16图，共20处测量全部34px；外框border/padding为0、内部1px边框，单一边界。原生输入框保持34px/1px。见after-result.json。 |
| 交互 | 请验单ArrowDown展开、Escape关闭正常；选择草稿后GET包含status=DRAFT，重置后去除status并回到“全部状态”，两次HTTP200。未修改业务状态。 |
| 自动化失败与处理 | 首次在get_by_title(草稿)超时，实际Ant option的title=null。诊断确认选项文字和展开状态，保留原脚本/4图/失败签名；仅改为按可见选项文字定位，原筛选、HTTP、重置及键盘判断不变。此为1次自动化定位修正，无产品代码重试。 |
| 构建 | npm run build包含vue-tsc -b，exit0；Vite22.22秒。原大于500kB chunk警告保留，未改阈值。CSS轻量修复未追加镜像实现的单元断言，也未运行含业务载荷的旧测试。 |
| 浏览器限制 | 最后脚本exit0、0pageerror、0业务变更请求；仍出现异步Response.finished的Target closed工具警告，保存说明，不能称整套无警告通过。 |
| 两处覆盖缺口 | Trace655 GET200但未出现目标Select，修改前后均NOT RUN，不能仅凭HTTP200通过；旧ProcessVersionPicker仅被未路由BookTemplateView引用，只有静态及编译核查，无真实页面验收。 |
| 完整审查 | 新audit-manifest继承旧44图并追加25图，保持原状态矩阵、九维/WCAG/角色/恢复缺口。完整validator结果见manifest-validation-result.json，仍不具备G5 READY条件。 |

25张新原图均已目视（4修改前、16修改后、1下拉诊断、4首次失败前截图）。标签/控件可见部分保持同行，按钮查询在重置前；未把此观察冒称完整锚点和无障碍验证。二遍仍发现窄屏操作区在横向视区外、移动命中区域小及既有数据问题，原UC03/UC08/R10保留。

新增 **UC09 MEDIUM**：生产质量计划表头直接显示`productId`，值为数字ID1/2，没有有意义的产品名称引用。修改前后截图均存在，非本批引入。需沿既有产品引用合同修正列标签和只读显示，不能发明产品或变更历史关联。

## 5. 结论与后续

四个实际列表的UC04双边框问题已修复并定向验证；追溯与旧选择器运行覆盖缺口保留，UC04暂不整体关闭。R11/总体IN PROGRESS / NOT READY。UC02此前关闭事实保留，其余审查问题及新增UC09继续在MES_TASKS跟踪。

本批17:46起，18:16为上限；首次实施，产品失败后修补0、自动化定位修正1。旧UI累计8、R10累计2及其他历史计数均不重置。7条工艺缺名待确认，旧焦点/44px停止项未恢复。后续优先产品引用UC09和窄屏入口，再明确内部订单展示投影；收货交互仍须确切原型批准。
