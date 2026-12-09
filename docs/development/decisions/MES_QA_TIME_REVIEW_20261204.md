# QA时间显示定向审查执行锁

用户继续审查、测试和修复。范围为现有G5-FLOW/FLOW-03，不启动新MES功能；本阶段2026-12-04T21:48:04.769400+08:00至2026-12-04T22:18:04.769400+08:00，首次实施不计失败后修复轮，历史UI8/R10=2及其他累计保持。旧R10停止不由本锁解除，不执行编号验证/V078/重启或旧停止弹窗测试。

实读AGENTS.md、MES_DEV_RULES.md、MES_TEST_DATA_RULES.md、MES_TASKS.md当前入口、PROJECT_BASELINE、MES_BUSINESS_FLOW_REVIEW_20261204，以及FinishedReleaseView、finishedReleaseModel、FinishedDecisionQuery、IncomingStore.view、EbrArchiveService.bean/manifestView。业务v1.0.23，UI V2/T6现有结构。仅修复两处时间投影，不改页面设计、字段、接口、状态、签名、审计或历史时间。无需新原型，不宣称整页验收。

根因假设：decisionLabel和generatedAt单元格直接replace/slice截掉UTC后缀，未按页面已有businessTime转换；服务端IncomingStore.view与EbrArchiveService.bean都将UTC LocalDateTime输出为Instant字符串。复用同组件businessTime，不引用语义不同的sys_user数据库本地更新时间函数，不更改后端。

白名单：FinishedReleaseView.vue两处投影、相邻新FinishedReleaseView.time.test.ts、本锁/结果报告/MES_TASKS、private-data-audit/qa-time-review-20261204。保留已有改动；不改旧断言、迁移、环境、业务记录或技能门禁。

定向数据为技术时间戳投影片段：北京时间日界/年界/闰日、显式正负偏移和空缺。字段映射根据实际API序列化代码；片段不是完整业务记录，不含实验读数、签名、资质、质量结论事实、业务名称/编号/数量/单位。仅枚举值用于已有展示分支，技术ID只关联内存片段。无HTTP/DB写入，无编号生成，卸载组件即可清理。先运行新增用例复现，再最小修复；每命令重新完整实读数据规则及§9/9A，写入独立gate记录。纯组件验证不替代真实5173/8086/G5。

审查为Codex SELF-REVIEW。正式视觉矩阵、八组知识查询、1440/1280截图/锚点/键盘/角色/恢复和完整ui-ux-audit仍需服务可运行后完成；本轮先独立完成时间逻辑验证，不写READY。
