# 生产指令质量输入保护接续审查

## 基线依据

用户要求继续审查，承接G5-FLOW/PI-04/08。[本轮执行锁](../development/decisions/MES_QUALITY_DRAFT_CONTINUATION_20261206.md)记录实读AGENTS/MES_DEV_RULES、MES_TASKS/PROJECT_BASELINE及前轮PI/命名投料显示报告。v1.0.23及有界补充、Global UI V2和现有T2/T3不变；复用既有确认逻辑，非页面重设计。Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max，非独立审查。PI-06/07/09原型前置及R10数据准入停止仍有效。

## 设计差异和修复

| 问题 | 源码证据/影响 | 本轮实施 |
|---|---|---|
| QD-01 同组件换记录缺保护 | QualityCommandForm仅有leave守卫，路由复用组件时输入可能重置 | 新增onBeforeRouteUpdate，复用同一confirmDiscard；拒绝离开时保留当前输入 |
| QD-02 提交中与签名输入未参与离开判断 | 原leave只比较form JSON或saved，busy未检查；仅密码/签名窗口变化时可直接离开 | busy时禁止离开；密码及签名窗口属于待处理输入；干净且非busy时正常离开 |
| QD-03 父页切换命令直接替换子表单 | ProductionQualityDetail头部selected=action，切换schema时销毁当前组件 | 子组件暴露confirmDiscard，父页ref调用后才允许选择当前可用动作。原权限/allowedActions仍检查 |

仅修改QualityCommandForm.vue、ProductionQualityDetail.vue，新增QualityDraftProtection.test.ts。未更改界面结构、字段/API/权限/状态、原回归断言、后端、数据库或迁移；无重启、业务保存/签名/库存操作或Git发布。前轮未提交修改完整保留，修改前副本和SHA在`private-data-audit/quality-draft-continuation-20261206/`。

## 测试与数据

每次命令前完整实读MES_TEST_DATA_RULES和DEV §9/9A，时间/hash/来源见各gate。内存样本为生产指令582喉咽茶合剂计划400000mL；技术schema BatchEdit及草稿原因用来验证离开保护，不调用生产保存。父组件计划ID582是内存回调接线投影，不声称DEV中存在同ID质量计划；批准/结果动作名称只用于选中态与拒绝回调，没有录入质量读数或批准事实。既有PI回归仍用冻结处方威灵仙96kg及分批领取48kg。密码为技术输入，不请求认证；无新业务号和持久记录，卸载即清理。

新测试最初遗漏生产schema注册import，导致5项初始化异常；首次候选实施后错误仍在。已判定为测试装配问题，回退本轮两个应用文件到已保存的当前工作树副本，补正确import，再在原应用上重跑：**4失败/2通过**，错误分别为busy离开、缺update守卫、密码离开、父页无保护接线。随后重新应用同一最小补丁，**3文件46/46，0跳过，4.14秒**。旧断言未改，所有失败/回退/重跑留存；没有把初始化失败当缺陷有效复现。

构建vue-tsc/Vite退出0，Vite21.73秒，原大chunk警告保留。新6项包含busy/route-update/密码/干净离开/父子接线/取消拒绝；原PI23与读取恢复17项通过。这些是组件模拟与守卫回调验证，不是实际多角色签名或完整业务操作证明。候选回退重应用不引入第二种应用补丁，额外应用修复0；新测试装配修正1。历史PI追加3/R10=2及其他累计保持。按首次实际实施11:44起算30分钟。

## 真实页面观察与剩余问题

复用当前8086/5173源服务；正常管理员登录，实际访问`/quality/production-plans/create?mainBatchId=582`。只读双桌面1440/1280原图逐张查看，未填写、保存、批准或签署；产品读取为喉咽茶合剂。没有运行新DEV业务数据生产夹具或数据库清理。

仍需处理的真实页面问题：

- QD-UI-01：普通T2仍有头部“返回列表”，物料平衡子表仍直接内联，承接PI-09；未在本逻辑修复中擅自重做。
- QD-UI-02：`dslVersion`技术字段直接显示、嵌套规则占用很长页面，核对困难；应匹配现有规则编辑合同与准确原型。
- QD-UI-03：生产指令引用只显示“已绑定记录582”，同时控制台存在403；未定位其具体请求，不能将两者直接认定同一根因。另有认证401历史输出。未宣称整条页面无错误。

截图只证明页面呈现；原生确认框的实际键盘、真实路由拦截/忙碌提交、多角色恢复未在浏览器执行，保持NOT RUN。完整表单锚点、全部状态、九维、WCAG和全量对抗二遍未齐。八组知识查询留存；新manifest继承49面矩阵且保留缺失格，required ui-ux-audit校验失败如实留存，不能凭46项或构建宣布READY。

## 结论

QD-01–03已实施并完成定向组件验证，实际页面审查新增三项可读性/一致性观察。完整生产业务/G5仍IN PROGRESS / NOT READY；当前状态仅MES_TASKS.md。没有自动启动新MES任务。

最终required ui-ux-audit退出1：缺截图覆盖、真实交互/几何未PASS、完整对抗二遍未完成；日志原样保留。integration-acceptance.json和product_experience_review引用同一manifest，整体FAIL。
