# 生产任务定向审查执行锁

用户要求审查生产任务，沿用此前发现问题后修复的授权。归属现有G5-FLOW，既有MES-009/010历史ACCEPTED不重开。本批30分钟开始/截止记录于private-data-audit/production-task-review-20261205/scope.json；首次实施外最多20轮，同根因修复后复发停止；旧UI8/R10=2等累计保持。

实读AGENTS、MES_DEV_RULES、MES_TASKS当前入口、PROJECT_BASELINE、MES-009-R2任务卡、MES_REVIEW_REMEDIATION_20261203、PRODUCT_FINISHED_CONTRACT和PRODUCT_FINISHED_DESIGN_LOCK、生产路由/三个组件及controlled请求封装。业务权威v1.0.23及方案B补充，UI V2，原列表T1/创建编辑T2/详情及工作台既有模板保持。只修请求结果归属，不改页面结构或合同，无新原型集成。

已定位PRDREAD-01：列表无请求序号且失败不清旧行；PRDREAD-02：详情主记录先赋值，后续请求动态读取route.params.id，切换后可能混合不同批次与子记录，旧按钮仍可见；PRDREAD-03：执行工作台同样缺少过时响应保护及旧数据清空。写范围为ProductionListView.vue、ProductionDetailView.vue、ExecutionWorkbench.vue读取控制流、新ProductionReadRecovery.test.ts、执行锁/结果/MES_TASKS和本批私有证据。复用已有generation模式及原API、错误处理、权限检查。不改保存/签名/状态转换/编号/后端/DB/迁移。未保存草稿和完整操作闭环单独记录，不由本批测试推定通过。

验证先红后绿。只用内存技术响应片段区分请求归属，技术ID98/99/100/198/199不读取DEV记录；DRAFT/READY为既有状态，空关联数组不构造业务生产/质量事实；关键词为金银花/甘草，无保存、业务编号、数量单位、实验值或资质签名。不把片段称为有效业务样本。每命令重读MES_TEST_DATA_RULES全篇和§9/9A并记录SHA/时间/场景/所有权，组件卸载后清理内存，无DB清理。现存业务夹具未经准入不得运行。

同批补查PRDDRAFT-01/02：详情编辑重新加载直接覆盖form，与现有“输入已保留”提示冲突；详情缺同组件更新保护，执行工作台缺离开/更新保护。沿用已批准全局未保存输入保护，仅扩展上述两组件的输入保留和路由守卫及同一测试文件；不改保存载荷、签名或新增交互样式。测试草稿仅计划日期2026-12-05→2026-12-06的字段片段，无提交；保护被拒绝时字段保留，接受时沿原路径加载。先红再改，不扩大时间窗口。

最后对抗源码复查补充同一草稿问题：一次命令成功后saved一直为true，再打开新命令会跳过原有离开保护。新增连续操作用例先红，open新命令时仅重置saved；仍不调用保存接口。作为本批应用追加修复1记录，不重置其他计数。

Codex SELF-REVIEW。实际5173/8086仍依赖此前后端恢复，R10/V078停止不解除。桌面1440/1280、真实角色、完整流程、截图/九维/锚点/知识检索/manifest为NOT RUN，不能称UI/G5 READY。没有执行迁移、服务启动或Git发布。
