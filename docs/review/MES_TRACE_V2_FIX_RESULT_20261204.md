# FLOW-01 追溯来源兼容与同页业务复审

## 1. 基线依据

实读仓库 AGENTS.md、MES_DEV_RULES.md、MES_TEST_DATA_RULES.md、MES_TASKS.md、PROJECT_BASELINE.md、PRODUCT_FINISHED_CONTRACT.md 的批准方案B、Global UI V2/T4，以及 mes-ui-ux-audit、ui-ux-pro-max、cuawright-mes。执行锁：[MES_TRACE_V2_FIX_20261204](../development/decisions/MES_TRACE_V2_FIX_20261204.md)。继承 v1.0.23 与方案B的直接 MainBatch 成品主体，当前仅桌面1440/1280。未增加业务、API、数据库、权限或页面设计合同。

## 2. 设计差异与修复

| 问题 | 原表现 | 当前实现及证据 |
|---|---|---|
| FLOW-01 / QA | MainBatch直接关联的QA决定被归到来料，来源按钮消失 | 与旧物料批链共用解析；QA归入“QA放行与库存”，原qa:batch-review权限下打开原QA页面 |
| FLOW-01 / 库存 | FINISHED_INVENTORY_LEDGER无分组、无中文类型和来源入口 | 归入QA/库存，显示“成品库存流水”，沿PHYSICAL_STOCK_MOVEMENT实际边打开原成品库存链，检查wms:inventory:view |
| FLOW-01 / 共享类型 | 来料SAMPLE和RESULT_REVISION被静态计入成品 | 识别SAMPLING_DETAIL、TEST_EXECUTION、REPORT的实际来源边，归回来料；成品来源保留 |

只读批655最终263节点/375关系：来料139、领投料19、生产4、成品检验30、QA/库存2、发货0，合计194业务节点，另69签名。改前来料109、成品61、QA/库存0；共享类型误计31条、QA误计1条、库存漏计1条，已核对。仅是对既有DEV返回图的分组检查，不认证历史质量或生产事实。

## 3. 修改范围与数据

应用仅 TraceView.vue、tracePresentation.ts 及 tracePresentation.test.ts。保留先前TraceView的master-select-control修改；原2个导航用例、2个关系标签用例及断言不变，追加7个图投影用例。技术测试只含实体类型、主键和关系码，无业务名称、编号、数量、读数或签名载荷。

无新增/执行迁移，无数据库业务写入/清理，无后端或服务重启，未提交推送。现存批655、决定690、流水3为R10已识别的构造来源DEV数据，仅只读诊断；禁止用作真实质量证据。每次测试/构建/清单校验均由run_check.py或probe.py重新完整读取测试数据规范及§9/9A、记录SHA/时间/命令/来源/所有权/编号路径与清理边界。没有调用业务编号生成器，V078与日流水实际验证仍未完成。7条工艺缺名继续待确认。

## 4. 验收证据

证据目录：`private-data-audit/trace-v2-fix-20261204/`。`source-hashes.json`固定治理文件和最终实现哈希。执行者为 **Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max**。

| 门禁 | 执行和结果 |
|---|---|
| 定向单元 | `npm exec -- vitest run src/views/production/tracePresentation.test.ts src/views/production/traceRelationLabels.test.ts`，最终2文件11/11通过，0失败/跳过，1.43秒；unit.log |
| 类型检查与构建 | `npm run build`，vue-tsc与Vite exit0；保留既有大分包警告，build.log |
| 真实桌面来源操作 | `probe.py after`，1440/1280各QA和库存两次跳转共4/4；最终8截图、92响应（86个200、6个认证401）、0页面异常、0业务写入 |
| 视觉/几何定向检查 | 修复前3图、第一阶段8图、最终8图均原尺寸查看；双尺寸8对查询标签控件中心差0px、无页面横向溢出，480px来源弹窗与按钮可见；非完整UI验收 |
| 权限 | 纯单元覆盖QA/库存不同权限、拒绝、缺边、同ID不同类型；真实受限角色未运行 |
| required ui-ux-audit | 八组知识查询已执行；manifest校验最终exit1，缺12个状态截图、真实角色/键盘/恢复、完整锚点及对抗复查；不进入READY |

首次修复前脚本exit1：关键字3命中大量节点，库存节点不在前18条中。原响应证明库存ID3存在；一次工具修正为库存类型过滤并等待动画稳定后通过。失败脚本/结果保留，无改写。随后同页分类再修1轮，原断言复验11/11及最终浏览器通过。既有UI累计8、R10累计2、导航工具累计2保留；本批应用修正1、浏览器工具修正1。另一次清单元数据纠正（知识组名/状态枚举）保留attempt1，未改validator/阈值；重验仍真实FAIL，不再重复校验。

## 5. 审查结论与剩余项

FLOW-01上述功能缺陷已修复并完成定向验证；最终源版本、前后截图和实际路由一致。整个G5-FLOW仍 **IN PROGRESS / NOT READY**，当前任务状态只见MES_TASKS.md；技术验证不代替完整业务或UI验收。

新增同页文字发现并入FLOW-06：入库节点仍显示英文CONFIRMED。下一优先项仍为FLOW-02/UC03桌面报告判定/单位裁切，其次FLOW-03时间、FLOW-04数量单位和其余既有债务。真实受限角色、键盘/恢复、完整九维/WCAG/G5仍待补齐；旧停止导航和焦点项目未恢复。全写入业务闭环继续受可信来源与V078准入限制，不重跑655签名。未自动启动下一MES任务。
