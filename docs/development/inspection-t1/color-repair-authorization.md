# 查询按钮颜色定向续修批准（2026-10-19）

用户实际回复：“批准，仅修该项并完成复验”。对应问题：正式列表已接入，query主按钮在首次局部修复后仍为4.104:1（要求4.5:1），按MES_DEV_RULES 6A暂停后获得本批准。

续修只覆盖 InspectionTaskListView.vue 局部主色变量/按钮交互状态的CSS覆盖，以及颜色、截图和构建复验；不改全局Token、批准组件源码、业务字段/状态/API/DB/角色/签名。既有累计修复5轮，续修为第6轮，累计不清零，仍最多20轮；首次实现预算60分钟不重启。

根因读证：global-ui-v2.css:96 选择器 `#app .ant-btn-primary:not(:disabled):not(.ant-btn-dangerous)` 比局部 `#app .formal-inspection-adapter .ant-btn-primary` 多一个类级权重；不是数据库/运行包问题。最小修复是在该列表根继承上下文覆盖同名主色变量为批准源已有#2c5cdc，并为同样受全局覆盖的悬停状态维持批准主色。没有更换共享设计系统。
