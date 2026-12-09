# 检验报告参考原型与正式字段接入说明

依据：[用户附件与简化决定](decisions/MES_INSPECTION_SIMPLIFICATION_20261204.md)。这是设计交付说明，不是新的业务数据库/API标准。2026-12-04接续调查已解除键盘专项阻断并修复V2主题继承；用户已[批准当前精确源码的简洁视觉样式](decisions/MES_INSPECTION_REPORT_SIMPLE_STYLE_20261204_APPROVED.md)；完整原型审查及正式集成仍未完成。下文上一批停止记录保留为历史，最新证据见文末。

## 原型地址和源码

- 本机：`http://127.0.0.1:5174/#/quality/inspection-report-reference`
- 组件：`D:/codex/_project/gmp/mes-demo/src/features/quality/InspectionReportPrototype.vue`
- 样张转录：同目录`inspectionReportReference.json`。
- 原型路由分发：`mes-demo/src/PrototypeRoot.vue`只追加独立入口，已批准旧页面未改。
- 精确源码hash、原型截图来源hash与历史原件hash统一记录在`private-data-audit/inspection-review-batch2-20261204/source-hashes.json`。

## 页面与交互

T3只读单据。工具栏为原型查看工具，不是新增业务菜单、权限或命令。用户可切换成品/半成品、阅读/纸张版式；不提供编辑测量值、签名、批准、保存或生成报告按钮。不调用正式API、不使用LocalStorage或数据库。

阅读版：居中白色文档，最大960px，内部左右48px/上下32px；标题22px，机构16px，正文14px。基本信息为标签/值/标签/值四格，行内12px左右间距；“检验依据”跨三格。正文为三列21%/42%/37%，按性状/鉴别/检查分组。结论在主表后32px，检验者/复核者在结论后24px。空签字按原件保留，不填假人名。工具栏使用UI V2的32px控件与明确键盘焦点。

纸张版：参考A4宽794px、最小高1123px，左右56px/上下48px，正文宋体。仅用于浏览样张版式；尚未完成正式PDF分页/打印服务接入，不能宣称可用的受控打印模板。阅读版不复制纸张大量留白，原件内容完整保留。

原始检验记录里的方法长文、色谱图、微生物观察过程不嵌入报告主表。正式报告只展示对应报告选定的结果，不能用方法描述替代实际结果。

## 与真实合同的映射及缺口

| 样张内容 | 已知现有来源 | 集成约束 |
|---|---|---|
| 报告编号 | 原料record.reportNo；成品record.reportNo | 不重写历史号，新自动号走现有服务规则 |
| 制剂/物料名称与批号 | 原料lot.materialSnapshot/lot.lotNo；成品batch/product或对应快照 | 只用真实可读业务名/批号；缺来源不能回退内部ID |
| 项目与标准 | 原料inspectionItemId对应记录的标准；成品summary.items[].standard | 保留冻结/对应标准语义；单边限度使用≤/≥，不显示空区间 |
| 结果 | 原料report.items[].result；成品summary.items[].effectiveResult | 按报告选定来源，带实际单位；不得把样张数值复制到当前批次 |
| 结论 | 原料overallResult；成品overallConclusion及现有报告正文来源 | 未检验/无结论不得自动生成“符合规定” |
| 检验者、复核者 | 原料检验执行performedBy和reviewedBy；成品实际执行与reviews | generatedBy不是检验者，approvedBy不自动等于复核者；以真实动作含义绑定 |
| 规格、包装、生产车间、机构 | 样张明确，当前报告投影尚未逐字段确认 | 由代理继续核对现有主数据/快照/API；不得硬编码样张值或新增冻结字段 |
| 收样/取样/报告日期 | 样张区分成品收样日期与半成品取样日期；系统有相关事件时间 | 不以创建时间替代，不从生成时间猜收样日期；日期与UTC事件分别处理 |
| 性状/鉴别/检查组 | 样张明确，但当前标准中分组字段尚未确认 | 不依靠项目名字符串猜组；核对现有字段后接入 |

原料请验详情和成品请验详情的完整重排仍需各自的数据投影与操作对应，不能拿本报告原型当作请验单设计。其本批读取顺序和失败显示修复已独立完成，不改变请验→取样→检验→报告→放行流程。

## 审查与停止

8张整页截图：1440/1280×成品/半成品×阅读/纸张，已逐图SELF-REVIEW。正文、单位、结论及签字空白完整；桌面未见肉眼裁切。纸张高度/正式分页、正式权限/恢复仍未验证完成。图中工具栏展示原型身份，不写进业务字段。

键盘首轮Tab进入radio，后续Tab未到预览按钮。针对radio组名补`name`后，复验首次Tab停在BODY。归并为同一键盘焦点类失败，按MES_DEV_RULES §6A停止继续修补/重跑；不能将该版本作为可集成的通过原型。来源可能还涉及初始焦点与观察时序，尚未证明根因，不能宣称补name已修复。全部断言原封保留。

## 2026-12-04接续：源码级来源核对与限定修复

执行依据为MES_INSPECTION_REVIEW_CONTINUATION_20261204。测试准备根因：相同hash的二次goto保持同一个performance.timeOrigin及上一按钮焦点；显式reload产生新文档并恢复首Tab进入radio。新证据脚本仅补每视口新文档准备，旧脚本保留，11处assert AST逐字结构一致。原型业务内容与单选交互未改；仅局部ConfigProvider接入批准V2主色1668dc/0958d9/003eb3、既有控件边框8895a5及焦点环。默认文字对白对比4.104→5.188；最终12项流程记录、8组正文几何及原型构建通过。18张最终桌面图已原尺寸SELF-REVIEW；完整缩放等检查仍未完成。

| 字段/语义 | 本轮核查到的实际源码 | 可接入结论 |
|---|---|---|
| 成品事件时间 | FinishedInspectionService.now为UTC；view委托SignedRecordSupport.publicView，把LocalDateTime转换为带Z的Instant；ScopedStore.insert也写UTC | 正常接口无“裸时间被当本地”问题。保留原事件与签名；原料UTC/成品北京时间的显示口径差异仍单独待统一，不能更改历史时间 |
| 原料事件时间 | IncomingStore.now为UTC，view同样输出Instant Z | 检验完成/复核/批准必须各用原字段，不使用报告创建时间代替收样/取样 |
| 产品规格 | md_product/ProductEntity.specification存在；批次batchFact提供processSnapshot | 字段存在不证明报告摘要已冻结该值；须核实对应批次快照中的精确路径，不能读取当前主数据就冒称历史规格 |
| 原料规格与包装 | MaterialEntity.specification、packSpec、packUnitId存在 | 应优先对应物料批快照；packSpec不等于成品包装材质，不把“药用高密度聚乙烯瓶”硬编码给所有产品 |
| 收样/取样日期 | SampleRow.receivedAt与sampledAt分别存在；成品samplingRecords连接sampleId，报告summary中含选定结果的sampleId | 以报告选定样品关系读取；多个样品必须保留各事件，不任意选最新/最早，不以生成日期代替 |
| 原料检验人 | TestExecutionRow.performedBy，经report.items[].result.testExecutionId解析 | 现有Overview对应关系可复用；缺读取授权时保持明确未知 |
| 成品检验人/复核人 | TestResultRevisionRow.recordedBy；ProductionTestReviewRow.resultRevisionId/reviewedBy；报告汇总有effectiveResult及review | 使用选定结果对应人员；FinishedReportReviewEntity的APPROVE是报告审批，不可替代逐结果复核者。不得用generatedBy自动填检验者 |
| 机构/车间/性状鉴别检查分组 | 本轮报告DTO、ProductEntity及已查标准投影未建立确切路径 | 仍为接入缺口，不作“整个系统不存在该字段”的推断；不能从orgId、项目名称或样张文本猜值 |

此核对只读源码，没有运行真实8080、查询/修改DEV、生成新报告或签名。当前原型精确版本已获视觉批准并冻结；正式来源映射及完整原型门禁仍未齐，整页正式迁入尚未开始。
