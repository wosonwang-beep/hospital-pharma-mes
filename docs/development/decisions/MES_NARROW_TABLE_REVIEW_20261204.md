# R11 / UC03 窄屏表格继续审查执行锁

用户2026-12-04要求“继续审查”。范围为现有T1请验单、成品入库申请、生产订单历史查询、用户管理、生产质量计划五个列表。沿用FINAL v1.0.23及Global UI V2/T1；只核查现有显示、操作发现性、查询布局、键盘可达与查看返回，不实施页面改版或恢复旧焦点/44px修复。

已实读AGENTS.md、MES_DEV_RULES.md、MES_TEST_DATA_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md、MES_REVIEW_REMEDIATION_20261203.md、Global UI V2 §8–11/T1规范；读取mes-ui-ux-audit、ui-ux-pro-max、cuawright-mes及审查矩阵。Planning revision48为起点。权限、API、业务编号、状态及历史证据保持原合同。

本批白名单：本执行锁、docs/review/MES_NARROW_TABLE_REVIEW_20261204.md、MES_TASKS.md、Planning和private-data-audit/narrow-table-review-20261204/。只读应用源码和既有5173/8080页面；不改应用/测试断言/迁移/配置，不重启服务、不提交Git。不创建业务数据；正常认证技术会话除外。当前工作区既有未提交修改全部保留。

覆盖预登记：五列表×1440/1280/900/375，默认态；375键盘从查询区至首条查看入口、Enter查看与浏览器返回。完整九维、WCAG及新增/修改/保存/异常/空态/角色矩阵仍按原审查清单保留，未执行一律NOT RUN，不缩减为完整PASS。数据仅作为显示缺陷诊断对象；未知来源/随机编号记录不作合格业务验收样本。不改变、不遮蔽、不清理历史值。

每次浏览器/校验命令前完整物理读取MES_TEST_DATA_RULES及MES_DEV_RULES §9/9A，保存时间/哈希、只读诊断场景、精确观察ID、所有权和清理边界。无输入业务载荷、无编号生成/数量单位计算；流水规则YYYYMMDD0001及其生成源本批不执行，不宣称验证。业务变更请求显式关闭。优先CUAWright；MCP当前全局允许mutation且缺本批统一多视口/键盘测量接口，复用其Python适配器，显式ALLOW_MUTATIONS=False。

本批05:23起、05:53北京时间前收尾；不新增自动修复轮数，旧UI8/R10=2/定位修正1等累计保留。7条工艺缺名待确认，旧停止项继续停止。审查身份Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max；只追加新证据，不改历史报告。
