# R11 / UC09 生产质量计划产品引用纠错

用户2026-12-03要求继续下一任务，按台账选择UC09。预算19:14–19:44，首次实施；旧UI累计8、R10累计2、UC02/UC04事实及自动化定位修正记录保留，重复签名修后复现仍停止。本批不恢复焦点/44px停止项，7条工艺缺名待确认。

已实读AGENTS.md、MES_DEV_RULES.md、MES_TEST_DATA_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md、PRODUCT_FINISHED_CONTRACT.md及V2控件/T1规范。现有生产质量计划T1的productId来自原GET，产品关联不变。当前label缺映射导致productId表头；列表引用字段遗漏productId导致裸数字。现成ReadReference支持productId→GET/products/{id}→productName/productCode，并检查master:product:view及会话缓存隔离，失败回退“来源引用 ID”，空值“—”。复用该契约，不新增组件/API/权限或改历史数据。

白名单：frontend/mes-web/src/views/quality/ProductionQualityList.vue（仅本列中文标题与只读引用接入，保留上批master-select-control）、新增ProductionQualityList.product.test.ts；本记录/结果/MES_TASKS/Planning及private-data-audit/plan-product-reference-20261203证据。禁止改共享ReadReference、后端、DTO、模型、字典、权限、路由、迁移、业务状态或原测试。沿现有T1，不重做页面，无新原型要求。

验证先只读复核现有计划→产品ID1/2→名称来源。单元使用只含该引用所需字段的内存投影，标明现有DEV引用快照而非生产/批准事实；权限拒绝/接口失败/空引用作为技术边界，不创造业务记录。不填产品编码、数量、单位、检验、资质、签名或编号。每次测试前完整读规范及§9/9A并留SHA与准入记录。浏览器登录仅原技术审计，业务变更请求关闭；无新记录和清理。

验收覆盖中文表头、已有产品名称、同ID缓存复用、无权限不查产品、读取失败回退及空引用；真实5173/8080四宽度检查，保留窄屏横向操作问题。单项验证不替代完整ui-ux-audit/G5；沿用八组知识证据、维度和状态矩阵，SELF-REVIEW，不能伪称独立审批。
