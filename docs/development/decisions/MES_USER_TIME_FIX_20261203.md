# R11 / UC02 用户时间显示修正范围

用户2026-12-03在一致性审查报告后要求继续任务。沿用R11，单项UC02实现错误修正；预算16:56–17:26，最多20轮，重复签名提前停止。旧UI累计8及R10累计2不重置，本项首次实现另记，未恢复旧焦点/44px修复。

实读AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md、MES_TEST_DATA_RULES.md、Global UI V2、Page Template V2及MES_UI_CONSISTENCY_REVIEW_20261203.md。沿用用户管理现有T1标题、查询条件、字段、按钮、布局、权限和接口；不是新页面或实质重设计，无需新原型。此次设计锁只固定字段解析的纠错边界，不批准新时区API。

根因：SystemIdentityDirectory.appendSecurityEvent将Instant按UTC写入occurred_at；SysUserMapper.lastSuccessfulLoginAt读取该值。SysUserMapper维护updated_at使用CURRENT_TIMESTAMP(6)，为数据库本地墙钟。IamContractService将两者按LocalDateTime.toString输出；UsersView却都追加Z。真实只读证据：2026-12-03响应的08:25:59.350022登录与16:25:59.585586更新，被显示为16:25:59及次日00:25:59。

复用现有zh-CN显示习惯和User DTO。分别处理登录UTC时间、数据库本地墙钟；已有显式Z/偏移不能再追加Z。无时区的updatedAt保留原日历日期和时分秒，不推测其他部署时区，不更改数据。为空的最后登录仍“从未登录”。

白名单：frontend/mes-web/src/views/admin/UsersView.vue、同目录userTime.ts和UsersView.time.test.ts；本执行记录、对应结果报告、MES_TASKS、Planning及private-data-audit/user-time-fix-20261203证据。禁止改后端/API/数据库/迁移/历史时间/角色权限/页面结构/既有断言。测试先复现，再最小修正；新断言固定，若误写仍按规范申请更正。

验证使用只含技术用户ID和时间字段的内存投影（源自前轮真实响应），无业务名称/编号/单位/数量/资质/质量证据，不写库；边界日期和带偏移编码仅验证时间算法，不虚构业务活动。浏览器仅观察现有admin记录的GET和时间单元格；会话登录遵循原技术审计。每次执行前实读数据规范并记录SHA、场景、所有权和无业务写入依据。

定向单元、typecheck/build及实际5173/8080四宽度观察只证明UC02；完整R11审查/G5继续沿用原manifest缺口，不能因此READY。SELF-REVIEW使用mes-ui-ux-audit/ui-ux-pro-max，已有八组知识结果作为同日同范围依据，缺失完整状态/角色审查仍NOT RUN。
