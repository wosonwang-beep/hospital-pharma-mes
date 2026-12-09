# R11 / UC04 下拉框边界样式纠错

用户2026-12-03要求继续修复。预算17:46–18:16，首次实施，最多20轮且同签名修后复现即停止；旧UI累计8、R10累计2及UC02事实保留，不恢复焦点/44px停止项。

已实读AGENTS、MES_DEV_RULES、MES_TEST_DATA_RULES、MES_TASKS、PROJECT_BASELINE、Global UI V2§6、T1–T6及一致性审查。复用现有Ant Select和全局34px控件基准；不重做页面、不变字段、状态、权限、接口或历史证据。根因是Ant容器错误套用master-native-input，styles.css和list-edit.css给外层增加边框和padding，与内部selector重叠。

白名单：frontend/mes-web/src/global-ui-v2.css新增仅负责宽度的master-select-control；IncomingListView.vue两处、ProductionQualityList.vue一处、TraceView.vue一处、ProcessVersionPicker.vue一处，仅替换Ant Select外层样式类。原生input/select/textarea维持原样。其余允许本记录、结果报告、MES_TASKS、Planning和private-data-audit/select-style-fix-20261203证据。没有原型/页面结构变化，不需新页面原型。CSS纠错不会授权受控字段或交互改造。

实际验证：来料请验、样品（质量范围/状态）、生产质量计划、生产检验及只读追溯记录类型，1440/1280/900/375；原生输入框做直接回归。先记录修改前外/内边框、高度和截图，再用同一测量复核。状态枚举只作GET筛选，不创建单据/检验/签名，不使用违规历史业务号作为合格业务输入。追溯655沿既有只读证据对象，仅检查控件，不认证其现实生产/检验真实性。旧ProcessVersionPicker只被未路由BookTemplateView引用，构建和静态绑定检查，不冒称真实页面验收。

每次浏览器或校验前完整读测试数据规范及§9/9A，记录SHA、时间、场景、无业务载荷、无新记录及无需清理。CUAWright常规工具不能批量读取计算样式/网络参数，复用其本机Playwright环境并关闭业务变更请求。SELF-REVIEW使用mes-ui-ux-audit/ui-ux-pro-max；完整状态/角色/G5缺口不因本项通过关闭。

UC07契约核查：PRODUCT_FINISHED_CONTRACT明确INTERNAL摘要仅内部兼容且历史GET不改，当前历史列表直接显示orderNo。七类日编号批准未覆盖该键；不能删除兼容键、替换历史编号或靠隐藏缩略宣称合规。进一步显示投影方案需明确兼容历史1:N与V2的1:1关系，保留原API和历史证据；本批不改生产订单。
