# 生产指令质量输入保护接续锁

承接用户“继续审查任务”及持续授权先审查、复现、修复。已实读AGENTS/MES_DEV_RULES、MES_TASKS/PROJECT_BASELINE入口和生产PI修复/名称与投料显示报告；沿v1.0.23及已批准补充、Global UI V2/T1–T6。继续现有G5-FLOW/PI-04/08，非新MES任务。PI-06/07/09整页改造仍需准确原型，不本轮隐式实施。

源码发现：QualityCommandForm只有leave守卫，无同组件route-update保护；leave守卫未检查busy/签名凭据。ProductionQualityDetail头部直接selected=action，可在结果/修订/复核切换时销毁已有输入。复用既有确认交互与子组件ref；T2/T3/居中签名结构不变。没有新增页面/字段/业务规则，无需新原型。

白名单：frontend/mes-web/src/views/quality/{QualityCommandForm,ProductionQualityDetail}.vue；新增QualityDraftProtection.test.ts；本锁/结果报告/MES_TASKS/private-data-audit/quality-draft-continuation-20261206。修改前副本留存，保护既有脏树。禁止后端、数据库、迁移、配置、原测试断言、生产/质量保存/签名，R10停止保持。真浏览器只读。

预算11:44–12:14（首次候选实施11:44，按实际提前起算）；本轮首次实现，既往PI追加3/R10=2等历史计数保留。最多20次追加修复，同根因重复失败即停。测试仅组件内存：喉咽茶合剂生产指令582，400000mL，草稿原因“核对喉咽茶合剂计划数量”；签名密码技术占位仅验证清空/离开判断，不发送认证；质量计划切换用现有组件拒绝离开回调，不制造质量结果、资格或批准事实。无新业务号或持久记录，不需清理。每次测试实读数据规范及§9/9A，保存SHA/time/实际场景。
