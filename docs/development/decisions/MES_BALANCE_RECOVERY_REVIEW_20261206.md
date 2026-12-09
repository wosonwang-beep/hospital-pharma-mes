# 物料平衡读取、输入保护与冲突恢复执行锁

用户2026-12-06要求继续审查、继续修复。承接生产G5-FLOW/PI-08，新增检查MaterialBalanceView当前读取与命令装配；不是重开旧质量计划布局修复预算。旧正式追加1/原型细化1+类型修复1、PI追加3/R10=2等累计和所有停止保持。当前子项首次实施，30分钟从16:26到16:56；最多20轮，同失败针对修复后复发立即停。禁止从此锁解除R10数据准入/真实生产写入停止。

实读AGENTS、MES_DEV_RULES、MES_TASKS、docs/PROJECT_BASELINE，直接production-quality-contract、MaterialBalanceController/Service及NavigationQueryService、QualityCommandForm/ProductionQualityDetail现有保护和冲突回调、Global UI V2及T3规范。依据v1.0.23生产成品入口合同§API中balance范围GET，BatchEntry包含versionNo；recalculate/create-investigation使用batch版本，investigate/approve使用调查版本；后端allowedActions/权限与独立签名保持。不存在新合同需求。

依赖/复用：现有navigation批摘要GET、material-balance GET；useControlledRequest错误；QualityCommandForm.confirmDiscard/reload/allowed机制；原T3区域/字段/按钮/表格/样式完全保持，不重设计、不动待确认mes-demo。修改白名单仅MaterialBalanceView.vue、独立BalanceRecovery.test.ts、本锁/审查报告/MES_TASKS与private-data-audit/balance-recovery-20261206。修改前保存当前工作树及hash，不回滚他人代码。没有数据库/迁移/后端/API/权限/状态/电子签名控制变更。

待复现：换route未清旧数据且缺序号保护；旧失败覆盖新成功；卸载仍回写；切换平衡结果/命令绕过子form保护；同一命令重复点击不应替换draft；冲突未装reload/allowed导致无法复核最新版本。若权限/状态/源记录已变化，禁用失效命令并保留输入核对，不自动改绑别的结果或调查。

测试：先红后绿，使用已有喉咽茶合剂100ml/瓶400000mL业务上下文、实际只读平衡定义/结果；组件调查输入为“核对喉咽茶合剂出库与投料数量记录”，仅版本/动作投影内存分支，无实测、合格判定、批准/签名/资质证据，不创建真实调查。不以技术ID声称真实DEV有相同调查。旧回归威灵仙96kg/48kg语义不变。每次测试前全文读取数据规范及§9/9A，输出来源/精确归属/编号/清理；所有组件卸载清理，实际浏览器只读现有655，无业务保存/重算/调查或签署。不生成业务号，不运行夹具/迁移。

完整49面、全部状态/角色/键盘及九维/WCAG矩阵保留，不缩表宣称通过。双桌面1440/1280，Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max；定向测试与截图不能替代G5。

16:31实际582 GET仅QUALITY_PLAN_REQUIRED/0结果/0允许动作，但旧统一提示建议调查或重新计算；扩展同文件既有alert的文字映射，准确解释既有4种阻断码，不新增业务状态/导航/字段。未知码保留通用阻断说明。模板按钮复用同一canCommand门禁，避免显示无效/过期动作；位置/样式不变。实际655两条结果405/406均原有PASS、239.4kg，582空态均仅只读复核；组件allowedActions及版本分支是内存响应，不代表DEV已获得新允许动作。

16:33返回物料平衡入口时实际582状态RELEASED又显示“已放行”，与既有PI-11批准的生产域“已下达”不一致。直接入口依赖NavigationEntryList.vue加入白名单，仅balance context的RELEASED行/筛选标签恢复已下达，QA_RELEASED及质量/成品领域通用RELEASED含义保持；不改状态码/筛选值/权限/接口/路由。新增同测试文件的入口渲染断言。列表同时读到既有历史不合规编号，未使用该记录作有效业务样本、不改旧号，不解除R10来源治理停止。

16:35原图发现选择结果406后右侧只显“合格/尚未建立调查”，没有当前计算次数/时间，405与406上下文易混淆。只在现有调查区重用ruleName/ruleContext显示已在左表存在的冻结规则、次数和时间，不新增字段或表单结构，不改历史证据。此为PI-13现有字段可读性补齐，仍在同一时间预算。
