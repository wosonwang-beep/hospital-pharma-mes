# 正式列表接入：实施与复核工作记录

最终结论（2026-10-19）：**READY FOR ACCEPTANCE，等待用户最终验收；不是ACCEPTED，不宣称产品经理人工验收通过。** 已从批准的G2 Vue接入正式5173/8080，不再停留在5174原型。下列IN PROGRESS段落为当时过程记录，现由本结论及末尾复验结果替代。

历史过程IN PROGRESS，不是当时最终验收结论。基线v1.0.23 + 已批准有界合同 INSPECTION_T1_G2_20261019_APPROVED.md；G3.5精确源与九类合同校验READY。修复当时累计：1轮（MariaDB JSON文本排序规则冲突1267已修复、定向9/9通过）。首次前端适配器桩2项行为失败后实现，正式全套208/208与build通过；首次backend package失败是运行jar被Windows锁定，核实PID23684后仅停止旧8080、重建并启动当前源PID33816，数据库与Redis未重启，Flyway66/V066验证无新增迁移。

## 接收代码复核
按 requesting-code-review 技能，由inspection_review进行只读复核，不冒充人工产品经理验收。Critical 0；Important 1：查看→进入执行未带query，导致返回列表丢失筛选位置；Minor 1：多报告及同请验其他任务隔离直接测试需补。

## 范围补齐（实施前）
为满足已冻结合同的“返回保留查询”，允许只改 IncomingDetailView.vue 既有进入执行跳转，传递route.query；不改详情结构、受控命令、签名或权限。这是列表接入所必需的路由上下文适配，不更改冻结设计。将该单行文件纳入本轮白名单，补实际组件路由测试后修复。

## G5覆盖预登记

视觉复核新增发现：关联详情身份区的请验单/样品长编号按钮超出各自分栏约89/94px（真实DOM已复现），不是新列表字段错误；为保证从列表进入后正确认样，白名单只补 `InspectionRecordOverview.vue` 的链接换行CSS，不改字段、布局分栏、详情业务或签名。修复后重测同样几何断言，不放宽8px阈值。
正式T1列表：默认/只读/真实长标识合并态、填写查询且焦点、空结果、网络失败、加载、恢复成功，各1440/1280/900/375；既有T3详情入口及返回各四视口。无新增/编辑保存/删除/重复提交接口，逐项核对为无此控件而非未执行。已有填写与复核详情只核对真实身份、入口、权限及查询保持，不将本次列表验收当成重新验收签名业务链。

CUAWright MCP先完成真实登录、真实列表、标签同行及截图；补充相同本机Playwright运行时脚本验证MCP未暴露的键盘、focus、内部横滚及受控GET网络失败；不换服务/端口、不使用成功Mock冒充真实API。所有业务写请求阻断，只有登录/刷新允许POST；截图日志不保存令牌或凭据。

## 最终业务核对

1. 先按样品认任务：前两列为样品名称、物料批号，第三为样品编号。真实纯化水任务17→样品41→物料批25与详情/API逐项核对；名称不是虚构的qms_sample.sample_name，而是已冻结来料样品受控来源的业务映射：sample.material_lot_id→material_snapshot_json.materialName。缺失返回null，不另造一个同义物料名称字段。
2. 找自己的任务：关键字以及任务状态、检验人、检验单类型由正式服务端联合筛选；页码、总数、查询/重置均真实，不是加载当页后假筛。1440/1280标签和控件及重置/查询同排，900/375按条件对折行，重置查询仍成组。
3. 选正确记录：样品号、批号/名称、请验及取样日期、指派人、状态和原始综合判定均有受控来源。实际查看打开相同ID，详情再进入执行传递同一query，返回保留条件和页码。
4. 检验单号就是报告号：report_item→inspection_item→当前task，并同时限制同组织/同请验；不是只按批号找报告。多报告全部展示、无报告显示未生成，任务号仍仅为任务号。回滚集成测试覆盖多个报告及同请验其他任务不得串号。
5. 不越权填写/复核：服务端沿用资格、指派、独立性及已有动作策略，前端再按现有权限收窄；实际当前账号对这9条任务只有查看，不硬做一个无权填写按钮。DB回滚测试验证执行能力和无权限能力；现有受控填写/复核/电子签名命令没有更改。本次不冒充签名整链重新验收。

## 定向修复与用户续修授权

代码只读复核Critical 0；Important query丢失已通过真实组件路由RED/GREEN修复，多报告/同请验他任务测试已补并通过。实测发现并修复1280查询样式覆盖和详情长身份链接越栏。颜色首次定向覆盖后仍4.104:1，按MES_DEV_RULES 6A暂停，用户实际批准“批准，仅修该项并完成复验”。批准记录见 `docs/development/inspection-t1/color-repair-authorization.md`；只在正式列表适配根覆盖继承主色及hover，不修改全局CSS或批准源组件。累计修复6轮，未清零，未重启60分钟预算。

修后查询默认/悬停/键盘focus均5.7199:1，focus-visible=true，2px实线焦点框；标签4.9627:1、横滚提示5.4103:1、输入框非文字边界约3.05:1。实际query目标61.86×34、查看28×32。颜色复验见 `access-probe.json`、`query-hover-1280.png`、`query-keyboard-focus-1280.png`，均在本报告对应证据目录。

## 交付五项核对

| 项目 | 最终证据与边界 |
| --- | --- |
| 基线 | v1.0.23 + 精确G2-20261019批准锁；G3.5 validator READY，锁SHA256 8e29f99cb8caafe24ceb91c49d0e38d094916a906e6bd666e82220e94686b7e2 |
| 差异与保真 | 仅列表只读投影/适配、该列表路由、query传递和长关联编号换行。批准Vue SHA256 9CBDB85F8BFB0B1D6AC77BCFCE8752AC8CDEEB78797D8FB9CC883FF4FAF0576D，控制器71AA26DB274724190B7A6CCB745A8CF1AFAACCC659C407D75495A28DAA068D63，正式副本相同；正式外壳差异是批准的适配范围 |
| 数据/迁移 | 零新增表列、零新增迁移，Flyway66/current066；浏览器business_writes=[]，只登录刷新写认证；测试自己fixture事务回滚，未修改既有业务数据/角色/权限/签名 |
| 验证 | 后端InspectionTaskListIT 3+IncomingQualityIT 6=9/9；最终前端48文件209/209，最后颜色修复后重跑vue-tsc+Vite构建exit0。真实浏览器17项、page_errors=[]；四尺寸29状态截图加hover/focus两图全部原图目视；31/31清单完整性校验PASS，九维+19适用条目。脚本保留早次失败，不把工具断言/账号假设修正当生产修复成功 |
| 结论 | READY FOR ACCEPTANCE/人工最终验收PENDING。没有提交/推送，不自动标ACCEPTED。其他跨岗位CR候选保持未授权；既有详情只测入口身份/返回，不重验全签名链 |

## 非阻断问题与未声称事项

- UX-005/MEDIUM：等待查询时顶部正在查询和忙碌反馈明确，但表格内部短暂沿用通用空态说明。恢复结果及身份均正确；最后授权只修颜色，因此记录待改进，不擅自改已确认组件。
- UX-006/LOW：200%文字下紧凑选择框的当前值有省略，完整选项可展开查看，控制器及查询仍可操作。非完整无障碍认证。
- 正式构建已有大于500kB的chunk提示、测试已有jsdom伪元素getComputedStyle提示，不调整警告阈值、不冒称本次消除。
- 31图和清单由Codex SELF-REVIEW执行，不冒称独立QA或人工产品经理。validator只验证证据完整性，不认证人工批准。

统一正式UIUX证据：`docs/review/evidence/INSPECTION_T1_FORMAL_20261019/audit-manifest.json`。最终集成结论 `INSPECTION_T1_FORMAL_ACCEPTANCE_20261019.json` 中 `product_experience_review.audit_manifest` 与 `integration_acceptance.ui_ux_audit.audit_manifest` 指向该同一文件，无原型清单替代。逐条正式RTM：`docs/development/inspection-t1/formal-acceptance-rtm.csv`。可重跑只读工具：`tools/inspection_t1_g5.py` 和 `tools/inspection_t1_access_probe.py`。
