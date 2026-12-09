# MES-GMP本地后端端口8086 — 用户批准

2026-12-04用户明确“能不能换一个端口，不用8080”，随后指定“mes-gmp用8086”。批准本机MES后端唯一端口从8080改为8086，前端5173/原型5174、MariaDB3306/hospital_pharma_mes_dev、Redis6379、现有main源码和根.env保持。不是并行启动第二MES环境。

有界修改：application-local.yml的server.port=8086；vite.config.ts的/api代理目标127.0.0.1:8086；AGENTS、MES_DEV_RULES、PROJECT_BASELINE、database-and-validation-strategy、README以及当前审查技能的端口指针。application-ci.yml继续导入local，托管CI环境注入机制保持；不修改PROD配置。现有本地数据库配置仍不stage/commit/push，不暴露或更改凭据。

本决定替代上述当前规范中固定8080的本机约束。历史测试、旧报告、旧执行锁及旧失败保持原文，不批量替换。后续真实验收使用5173前端→8086真实MES后端，不能把端口空闲当服务已启动。

用户已先授权停止ruoyi-admin释放8080，本轮实际停止PID20772；改用8086后8080可由其他项目使用，不自动重启被停止项目。未获得用户批准不得停另一个新进程以抢占8086。

不新增或变更业务API路径、数据模型、权限、签名/质量事实。V078待迁移及R10停止范围是独立启动前置，不因端口批准自动解除。不禁用Flyway、改用旧jar或mock代替真实MES。运行状态仅MES_TASKS。
