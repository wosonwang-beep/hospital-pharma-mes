# 共享业务入口查询恢复执行锁

用户继续开工；归属现有REV-20261203-R05-R06/G5-FLOW错误恢复，不启动新MES功能。阶段2026-12-05T00:37:06.427517+08:00至2026-12-05T01:07:06.427517+08:00；首次实现后最多20轮，重复根因停；全部原UI8/R10=2/历史修复及停测保留，不重跑旧焦点或编号场景。

实读AGENTS.md、MES_DEV_RULES.md、MES_TASKS.md当前入口、PROJECT_BASELINE、MES_REVIEW_REMEDIATION_20261203、DCP-PRODUCTION-FINISHED-ENTRY-001-APPROVED和NavigationEntryList.vue及直接显示回归测试。沿用v1.0.23、UI V2/T1，五类既有navigationContext及API/路由/权限不变。按照当前标准查询应对应实际条件，错误恢复不能让旧结果冒充新查询结果。

NAVREC-01：load更新URL/请求条件但不清除旧rows；失败只设error。新筛选/翻页失败仍显示旧记录、总数及可打开的旧入口。预先测试后最小修复：每次开始load清空旧rows，保留请求页和20页大小；保留现有generation只接收最新响应的保护及原错误提示。失败保留筛选输入，用户原查询即可重试。无需新控件/布局/原型，不增加业务模型/状态/接口。

白名单：NavigationEntryList.vue加载状态；新NavigationEntryList.recovery.test.ts；本锁/报告、MES_TASKS和private-data-audit/navigation-recovery-20261205。前批中文状态更改和所有既有未提交内容保留。不可改合同/断言/阈值、后端、DB、迁移或签署。

数据为分页请求/返回次序的技术片段：98/99/100只作为不读取DEV的技术记录标识，不能当作有效业务记录；状态READY来自冻结枚举；关键词仅筛选输入，不写业务字段。无业务名称/单号/批号/单位数量/实验读数/资质/签名或质量结论。测试mock网络边界以验证真实Vue加载、清空和错误恢复行为，不等于真实业务数据或页面验收。直接回归沿用已审准的状态枚举片段。每命令重读数据规范和§9/9A，记录SHA/时间/场景/所有权/清理；卸载组件/清理内存，无数据库清理。

Codex SELF-REVIEW；真实5173/8086、1440/1280全UI/权限/键盘/恢复/锚点/截图/完整知识查询及manifest仍待后端恢复，全部NOT RUN，不称G5/READY。R10/V078停止保持，无启动或迁移。
