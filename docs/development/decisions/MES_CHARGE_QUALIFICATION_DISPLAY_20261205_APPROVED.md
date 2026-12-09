# 投料人员资格显示调整

用户2026-12-05明确要求“生产投料人员资格删除，不要人员资格显示”。按其显示限定处理：投料工作台记录和执行工作台投料详情不再展示人员资格标题及qualifications明细。保留人员姓名、投料数量/单位、时间和其余记录。后台资格门禁、权限、API返回及已冻结证据不变；不删除数据库资格或签名历史。本记录只批准显示范围，不取消人员资格业务控制。

复用IncomingFacts递归渲染，新增可选hiddenFields属性逐层传递，默认为空；ProductionFacts提供投料专用隐藏开关，仅投料卡及投料详情使用，不影响其他模块。白名单：IncomingFacts.vue、production/ProductionFacts.vue、ExecutionWorkbench.vue、ExecutionOverview.vue、投料显示定向测试；报告/MES_TASKS及private-data-audit/production-instruction-name-20261205。保持现有T5及居中详情，不重新排版。与本轮命名修改共同验证，预算16:57–17:27内，历史计数不重置。

测试以内存中的既有DEV投料记录最小投影（628/163、威灵仙96kg、unit2、chargedBy11572）检查显示，资格列表用空数组，只证明字段过滤不产生资格证据；原对象不改写。真实628投料只读，不保存/签署/冲销。每次测试前完整实读数据规范与§9/9A；不作为现实生产质量事实。
