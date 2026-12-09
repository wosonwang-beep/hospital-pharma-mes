# 第四批角色、异常恢复与键盘验证执行锁

2026-12-03用户明确要求继续Planning/台账，补齐角色权限、异常恢复和键盘操作验证；7条工艺缺名保留待确认。承接前3批R01–R06的验证债，R07不写入。

已读取AGENTS、MES_DEV_RULES、MES_TASKS、PROJECT_BASELINE相关指针、第三批执行锁/报告、V2表格/表单/响应式及T1/T3、mes-ui-ux-audit、ui-ux-pro-max、既有inspection_t1_g5.py的只读浏览器方案。基线v1.0.23+批准补充，V2/T1/T3及原页面结构不变。执行者Codex SELF-REVIEW。

## 验证边界

使用唯一5173/8080真实应用与既有业务记录：检验859、请验914、样品1638、成品主批655、现有物料与工艺列表。正常UI登录既有管理员及既有受限验收账号；读auth/me的真实权限/角色，以实际权限与SecurityConfiguration匹配的GET200/403判断，不伪造角色/identity/业务响应。匿名GET预期401。不得创建账号、修改权限或密码、提交业务、签名、回填工艺名。

CUAWright MCP无键盘、网络控制、多角色接口，沿用仓库已有Python Playwright方式补充；直接打开同一5173，不另启应用/数据库/代理。浏览器拦截所有非GET/HEAD/OPTIONS请求，唯一例外正常登录/refresh POST；不得持久化凭据、Token或storage_state。

异常验证用浏览器网络层abort实际GET，区分受控传输中断与服务端500；恢复后解除故障，让真实8080重新返回，不伪造成功响应。检验关联信息失败→重试、物料/工艺查询失败→重新查询、成品链失败→刷新重开；记录原始对象前后摘要。

键盘验证：1440/1280/900/375检验引用Tab顺序、Enter/Space展开收起、完整值可见、焦点轮廓/位置；详情按钮Enter、模态Tab约束、Escape关闭及焦点返回；原引用Enter导航。物料窄视口表格焦点和ArrowRight滚动。工艺仅1440/1280/900适用范围，不改旧PC批准。

截图枚举：检验各宽度keyboard-focus、expanded、modal、network-error、recovered；物料/工艺失败与恢复、窄表键盘滚动；受限账号各页面permission表现。缺格/未执行明确NOT RUN，完整G5不因此自动PASS。8组知识查询、原尺寸逐图、锚点/焦点几何和对抗复查、manifest校验及集成报告绑定继续要求。

## 写范围与计数

仅新执行脚本/证据`private-data-audit/mes-verification-batch4-20261203/`、本执行锁、审查报告、MES_TASKS与Planning。发现实现问题先记录精确证据和影响，不擅自扩权限/改设计/改验收断言。当前不改应用源码。验证执行开始记录30分钟窗口；已有UI修复累计6、R01/02/03的1/3/1及旧工艺累计不变。新发现失败不得当作已关闭，自动修复仍受20轮/同根因复发停止约束。无DB业务写/迁移/发布。
