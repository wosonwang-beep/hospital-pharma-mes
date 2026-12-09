# 生产处方配料原型：第21–25轮定向修复记录

## 1. 实现及授权

用户在[20轮停止报告](MES_PRESCRIPTION_MODAL_CONTINUATION_RESULT_20261207.md)后回复“继续”，批准[有界接续](../development/decisions/MES_PRESCRIPTION_MODAL_ROUNDS21_25_20261207_APPROVED.md)：累计21–25、最多5轮/20分钟，2026-12-07 23:23–23:43（北京时间）。前20轮事实和失败证据保持，不重置。执行到25轮后停止自动修复；本轮三项定向问题已复验，未开始下一菜单。

本阶段应用仅改mes-demo的`PrescriptionIngredientPrototype.vue`局部样式：品牌14px及容器间距，完整名称单行、不截字，V2侧栏232/顶栏56保持；活跃蓝/红色规则排除原生disabled，保留Ant禁用外观。Root、App、模型和正式MES未改。截图脚本改为等待实际有限动画结束，未关闭业务动画、增加任意固定等待、延长800ms业务忙碌时间或放宽断言。

当前8文件候选聚合SHA256：`16ad380b6110c4c7e5a6f29a20a28a983d11e7c5481b511e0ad75d52dc4402ea`。单文件及聚合算法见[source-assets](../../private-data-audit/prescription-modal-round21-20261207/source-assets.json)，原源码归档仅供证据，不从副本运行。准确候选版本尚未获人工批准，不能正式集成。

## 2. 数据与迁移

每次命令由gate重新完整读取MES_TEST_DATA_RULES与MES_DEV_RULES §9/9A并记录时间、哈希、准入和命令。有效样本为上午只读核查后的历史迁移处方1快照：氯化钾溶液30ml:3g/瓶，标准批量120000ml；氯化钾12000g、羟苯乙酯60g、95%酒精600ml、甘油600ml。编号RX-KCL30-制备工艺，工艺KCL30-制备工艺，物料YL-0001/FL-0001–0003，ID/关系/单位保持。12000.000g与12000g等量；0用量、错配g/ml、空原因/配料只作负例，不作有效处方。

这是内存软件场景，既有历史快照不等于批准原处方、实际生产或检验凭证。载荷检查退出0，语义核对及所有权见[data-admission](../../private-data-audit/prescription-modal-round21-20261207/data-admission.json)。浏览器仅访问5174 GET/HEAD，未装入正式账号会话；真实业务写入、清理、迁移、签署、启停、重启和发布均0，无需回滚持久记录。R10/655/WMS等旧停止保持。

## 3. 轮次、失败和定向验证

| 累计轮次 | 根因及处理 | 结果 |
|---|---|---|
| 21 | 品牌文字超可用宽、活跃色匹配disabled；修组件样式及modal稳定取图 | 原探针4失败；改后品牌2通过，直接读取的2个颜色仍处于原生过渡 |
| 22 | 诊断证实约300ms原生颜色过渡，结束后为中性灰且仍busy；探针等待实际transition | 定向4检查0失败；完整run_2为40状态/1119检查0失败 |
| 23 | 原图run_2第11张被退出中的下拉层遮挡；纳入dropdown有限动画 | run_3为40状态/1119检查0失败；原图仍发现成功态按钮恢复中间色 |
| 24 | 将页面控件有限过渡纳入等待，过宽范围耗尽800ms忙碌窗口 | run_4共473检查、1失败，仅16图；保留原图/日志，不计完成证据 |
| 25 | busy只等行按钮颜色，其他状态等全部页面有限控件过渡；原断言不变 | 最终run_5为40状态、1119检查0失败、控制台错误0、被阻请求0 |

补充对比/Enter/Escape共12观察0失败；品牌/禁用专项4检查0失败。TS/Vite构建退出0，Vite3.06秒，保留已有包体积警告。正式5个相关文件哈希逐一与本阶段前证据一致；本阶段不重复未变化正式模块测试，不运行未准入的ProductionPrescriptionIT。

## 4. 视觉复查及审查结果

执行者 **Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max**，非独立QA。8组知识查询已执行并留存；1440×1000/1280×900、5面40单元最终截图逐张原尺寸查看，再作对齐、留白、层级、动作可发现性、恢复的对抗复查。表单112标签/12间距、两列/跨列锚点、弹窗边界和横向溢出均有实际DOM记录。原图中的纵向滚动保留，不掩盖截断。

三项原问题关闭：RX-PROTOTYPE-BRAND-01全称单行（内容宽和可用宽140px）；RX-PROTOTYPE-DISABLED-01双桌面忙碌行按钮为rgba(0,0,0,0.25)、原生禁用仍有效；RX-EVIDENCE-MOTION-01最终图无modal缩放模糊、下拉遮挡或恢复中间色。旧图/失败日志保留在各唯一run目录。

完整可访问性仍未验齐。9维×5面、19项WCAG逐项登记，完整键盘选料、原生缩放、全部目标尺寸/非文本对比/状态播报和真实角色证据缺失，保持NOT RUN。required原型`ui-ux-audit`本阶段只运行1次、退出1：interaction_checks[1]和geometry_checks[1]未PASS；未弱化校验或反复修改结论求通过。当前[audit-manifest](../../private-data-audit/prescription-modal-round21-20261207/audit-manifest.json)结论 **IN PROGRESS**，不能称G2或G5通过。

## 5. 技术债和就绪状态

三项有界整改已完成，累计25，不自动26轮。生产处方整体仍 **IN PROGRESS / NOT READY**：完整基础可访问性、准确源版本人工批准、G3.5及正式集成/104状态矩阵未闭环；正式页内联配料RX-UX-01尚未被原型修复替代。唯一状态索引为[MES_TASKS.md](../../MES_TASKS.md)，未标ACCEPTED。

[原型预览](http://127.0.0.1:5174/#/production/prescription-layout) · [最终浏览器证据](../../private-data-audit/prescription-modal-round21-20261207/final_runs/run_5/observations.json) · [轮次](../../private-data-audit/prescription-modal-round21-20261207/rounds.json) · [归属及准入](../../private-data-audit/prescription-modal-round21-20261207/ownership-ledger.json)
