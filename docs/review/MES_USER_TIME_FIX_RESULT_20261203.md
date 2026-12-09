# R11 / UC02 用户时间显示修正结果

## 1. 基线依据

用户2026-12-03要求在一致性审查后继续任务；[本轮执行锁](../development/decisions/MES_USER_TIME_FIX_20261203.md)限定UC02。实读AGENTS、MES_DEV_RULES、MES_TEST_DATA_RULES、MES_TASKS、PROJECT_BASELINE、Global UI V2、T1–T6及[前轮审查](MES_UI_CONSISTENCY_REVIEW_20261203.md)。业务基线v1.0.23及批准补充，用户管理继续T1。本项首次实施，失败后修补0轮；既有UI累计8、R10累计2及其他历史计数不变。

## 2. 差异与根因

SystemIdentityDirectory把安全事件时间按UTC写入，SysUserMapper的用户更新时间则使用数据库CURRENT_TIMESTAMP。IamContractService都输出无偏移LocalDateTime字符串；原UsersView给两字段统一追加Z，将本地更新时间再次转换，发生+8小时及跨日。

现在分别解析登录UTC时间和用户更新时间：登录仍从UTC转显示时区；无偏移更新时间保留数据库日历时间；显式Z/时区偏移不再重复追加Z。沿用现有zh-CN呈现、无登录文案、查询排序/分页、权限、路由和布局。不更改API或历史时间，不推测跨部署数据库时区。

## 3. 修改范围与数据

产品文件为UsersView.vue及新userTime.ts；追加UsersView.time.test.ts 5项定向测试，旧测试/断言未改。路径均在`frontend/mes-web/src/views/admin/`。其他改动仅本轮锁定/报告、MES_TASKS、Planning和`private-data-audit/user-time-fix-20261203/`证据。

无迁移、后台部署/重启、数据库业务写入、账号修改、删除、签署或Git提交。实际登录照常产生技术会话/审计和登录计数更新时间。7条工艺缺名保持待确认；旧焦点/44px停止项未恢复。

单元内存仅投影既有admin技术ID11556和前轮原始时间；偏移编码与跨年值是时间算法边界，不是虚构业务活动。无业务名称、编号、物料、数量、单位、资质或检验载荷。浏览器只读现有账号时间，页面中既有demo前缀账号继续是R10债务，不作为合格验收输入。每次测试及校验前完整读数据规范并保存SHA/时间/场景/无写入清理依据。

## 4. 验证与审查证据

证据目录：[user-time-fix-20261203](../../private-data-audit/user-time-fix-20261203/)。

| 检查 | 结果 | 证据与限制 |
|---|---|---|
| 原实现复现 | 5项中4失败、1通过，5.15秒 | unit-red.log；混合时源、显式偏移、更新时间及跨年均暴露错误。日志已保存后控制台GBK打印异常，不影响Vitest原失败事实。 |
| 同一断言复验 | 5/5，exit0，1.63秒 | unit-green.log；TZ=Asia/Shanghai，未修改新旧断言。仅单元技术投影，不冒充真实API验收。 |
| typecheck及build | exit0，Vite构建30.50秒 | npm run build包含vue-tsc -b；build.log。保留大于500kB chunk警告，未调整阈值。 |
| 真实5173/8080 | UC02单点核对通过 | browser-result.json：原始lastLoginAt=2026-12-03T09:00:45.807711、updatedAt=2026-12-03T17:00:46.046791；四宽度DOM均显示17:00:45/17:00:46，不再次日；无pageerror、无业务变更请求。 |
| 视觉SELF-REVIEW | 4张原图已目视，完整UI仍FAIL | 1440/1280/900/375；1440正常呈现，900更新时间部分裁切、375时间列不在初始视区。四宽度DOM值一致不等于四宽度视觉可见。展开侧栏时1280编辑按钮也部分裁切，补充UC03证据。 |
| 完整ui-ux-audit / G5 | 未通过 | 新audit-manifest.json继承旧覆盖和八组知识证据，追加4图与UC02结果，保留其他7项、完整角色/键盘/恢复/九维WCAG及全局对抗缺口。机器完整性校验结果见manifest-validation-result.json；不是正式READY报告。 |

执行人为 **Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max**。先看原图，再核对接口/DOM；二遍针对操作发现性确认了上述裁切，未以单元或几何通过抵消。CUAWright常规工具缺接口字段与DOM同步比对能力，复用其本机Playwright环境并关闭业务变更请求，没有新增环境或服务。

## 5. 结论与后续

UC02显示错误已实现并经定向验证；R11及整体仍IN PROGRESS / NOT READY。未宣布全系统时间语义统一、全部数据合规或完整G5通过。原审查历史保持不变，最新证据清单标记UC02已解决，其他7项继续开放。

后续顺序仍为内部订单显示合同/来源核查、共享控件和窄屏操作入口，再收货原型及确切版本批准。旧停止范围须沿原约束处理。数据库跨时区部署或统一带偏移API属于更广的合同议题，不在本修复中暗改。
