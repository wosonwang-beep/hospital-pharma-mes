# MES 基础页面定向修复结果 — 2026-12-11

## 1. 结论与基线

用户授权原文：“组织/设备类型的中文显示一致性 → 1280 下编码断字 → 已登记的历史命名欠账。”“修复发现的问题。”

本批三项指定问题及同批发现的供应商表头、物料子表焦点问题已修复并完成定向复验。最终补查发现的维护时间戳偏移也已关闭。本结果不是全系统上线验收，也不新增用户 ACCEPTED 状态；总体维持 IN PROGRESS / NOT READY。此前 BASIC-001–012 的历史 ACCEPTED 保留。

本机唯一开发目录：D:\codex\_project\gmp\hospital-pharma-mes；main HEAD c2be4a1b8e722368504af71b57c73d81e68e7150。沿用 FINAL BASELINE v1.0.23、BASIC_CURRENT_DEFINITION_CONTRACT、Global UI V2 和 T1–T6。审查身份为 ChatGPT SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max；子代理协助逐图检查属于同一自审，不冒称独立外部审计。

执行卡：docs/development/decisions/MES_BASIC_VISUAL_FIX_20261211.md。
证据根：private-data-audit/cuawright-visual-recheck-20261211/。
应用源码修改在既定30分钟UI预算内完成；资格配置与时间戳属于既定60分钟复杂数据依赖处理，未扩展UI开发。保守累计7/20；原失败和旧停止保留。

## 2. 设计与实际行为差异

| 问题 | 修复与当前结果 | 验证依据 |
|---|---|---|
| 组织/设备类型不一致 | 列表、查看、编辑共用现有字典options API，含selectedValue，补齐中文标签；当前值即使不在活动集合也可解析；对重复类型去重请求 | 两种桌面宽度，组织id26显示“车间”，设备id77显示“电子秤”；3项新增字典回归 |
| 1280编码断字 | 仅设备、组织、人员资格表按内容配置宽度和横向滚动，编码完整单行，右侧操作固定；保留滚动提示 | 真实DOM行数/宽度和原始截图；整页横向溢出0，抽屉0 |
| 历史当前命名欠账 | 精确补7条工艺空名称；17条当前资格去除MES_DEMO_前缀，同时同步10处运行绑定 | 完整行前后比较；两页25条真实API记录；历史证据哈希相同 |
| 供应商表头 | 查询标签与表头均为“资格状态” | 1440/1280截图 |
| 物料子表弹窗焦点 | after-close回调统一恢复焦点，移除450ms重复定时恢复，另一个弹窗已打开时不抢焦点 | 修复前200ms复现；修复后50/200/500ms及补充观察焦点留在当前弹窗，普通关闭回到原触发按钮 |
| 本批维护时间领先8小时 | 17条资格和7条工艺updated_at按既有UTC约定恢复原维护瞬间 | 24条API时间逐项相等，加页面北京时间检查共25/25；资格页面显示2026/12/11 23:15 |

1280下表格实际可视宽度均934px，设备内容1068px、组织1030px、人员资格946px；表内滚动用于完整查看信息。设备五行表格高度从453px降至306px。滚动范围限定在表格，整页没有横向溢出。工艺编码原有按分隔符换行不属于本次三类编码单行样式范围。

## 3. 数据与配置范围

### 字典、组织和设备

纠正4个既有字典标签：PRODUCTION_SCALE → 生产称量设备；ENTERPRISE → 企业；FACTORY → 工厂；WORKSHOP → 车间。补入缺失的 ELECTRONIC_SCALE → 电子秤 选项。原 DEMO_SCALE 类型身份保留，界面显示既有中文“称量设备”。

### 当前工艺名称

| 工艺ID | 当前名称 |
|---|---|
| 1 | 氯化钾溶液制备工艺 |
| 2 | 喉咽茶合剂制备工艺 |
| 8、9、11、577 | 氯化钾溶液配制与过滤灌装工艺 |
| 12 | 氯化钾溶液配制混合工艺 |

名称依据现有产品及工序序列填写。九条工艺现均有具体名称；已有764、829名称保持。ID、产品关联、原编码、状态、版本、工序及历史快照保持原事实。

### 当前资格及运行绑定

| 原编码 | 当前编码 | 条数 |
|---|---|---:|
| MES_DEMO_GMP | GMP | 7 |
| MES_DEMO_SAMPLING | SAMPLING | 2 |
| MES_DEMO_QC_EXECUTION | QC_EXECUTION | 2 |
| MES_DEMO_QC_REVIEW | QC_REVIEW | 2 |
| MES_DEMO_QA_RELEASE | QA_RELEASE | 2 |
| MES_DEMO_PRODUCTION | PRODUCTION | 1 |
| MES_DEMO_WEIGH_REVIEW | WEIGH_REVIEW | 1 |

精确既有资格ID：7、8、9、10、11、12、15、96、97、98、99、100、101、2767、2768、2771、2772。当前表共25条，旧前缀计数0。没有新增、删除或补授资格，人员、组织、有效期、状态、版本和创建字段均保持原值。

运行required-codes共11个键，其中10处旧编码同步：sample-execute=SAMPLING、test-execute=QC_EXECUTION、test-review=QC_REVIEW、qa-release=QA_RELEASE、operation-start/operation-resume/weigh-create/charge-create/charge-reverse=PRODUCTION、weigh-verify=WEIGH_REVIEW；原warehouse-sample-out=WAREHOUSE_SAMPLE_OUT保持。

四个历史证据列（mes_material_charge.gate_evidence_json、mes_operation_execution.gate_evidence_json、mes_weighing_record.gate_evidence_json及signature_evidence_json）逐行SHA-256前后比较一致，聚合哈希：
87c1132df9e7008d70c4c2606a96baed782e8ad8f45240b5114d2719ddb92bd8。
原历史证据中26个单元格仍含旧编码，按历史事实保留，未重写签名或冻结数据。

源local配置同步，另建立无凭证config/application-local.yml运行覆盖。保持原JAR、原local profile，显式绝对路径加载覆盖文件。8086单实例重启后健康检查UP，81个Flyway迁移验证通过，schema 081，没有新增或修改迁移。JAR SHA-256：
30c8b42751f3c0bba893abe6199467e8a4026b44792cbd15535a8a5dba8be3db。

时间戳补查：ScopedStore正常写UTC LocalDateTime，MasterMutation输出Z，页面转Asia/Shanghai。本批SQL在+08会话写CURRENT_TIMESTAMP引起重复偏移，已仅对24条updated_at减8小时恢复原维护时刻，完整行事务守卫和后验均通过。sys_dict_item自身Controller使用CURRENT_TIMESTAMP且DTO不返回时间，本次未对字典时间进行全局转换。

## 4. 源码白名单

本次5个前端应用文件、1个新测试文件和2个本地配置文件；0 Java应用源码、0迁移、0既有断言改动。未提交或推送，保留开始时448项既有工作区改动。

| 文件（相对仓库） | SHA-256 |
|---|---|
| frontend/mes-web/src/views/admin/dictionaryModel.ts | 0bd41fec0923987c877e3998ebb530cb7e2265b318fe88135ec53fdcc8de733d |
| frontend/mes-web/src/views/master/MasterListView.vue | b017521980ca7327d1d42baad33f3b2263d92eb61317adb54b07faa9a63d79bf |
| frontend/mes-web/src/views/master/MasterDetailView.vue | d019538d4cc06fa93bf0cef34a2fc4360d3c9c88982fe7365e544b58ba4e3b29 |
| frontend/mes-web/src/views/master/MaterialConversions.vue | 9a6b074ff13c70658916df4d0ce4f87d65bd6aa014ff90589c1c2c8383e12d26 |
| frontend/mes-web/src/views/master/MaterialSuppliers.vue | 684e3c33a8db09ab374b61777977d574861ea6bb714836a4250b8c191fce226c |
| frontend/mes-web/src/views/admin/dictionaryLabels.test.ts | 49c800f48f00600c683eafae31ad0880f89c8f2892410b16c7ad42b3f92b6070 |
| backend/mes-boot/src/main/resources/application-local.yml | 110748f81bda792269ff94e8254d5f433c9c227ca8622ea92299f23fdc283604 |
| config/application-local.yml | ede61478053d4d96c8ff59f544ac845ec0153b1fbb529f0731868305bf253285 |

backend源application-local.yml含私有连接配置，禁止上传、暂存或提交。报告及展示截图不包含凭证和人员资格截图；完整私有证据留本机。

## 5. 验证证据与真实边界

| 验证 | 结果 | 证据位置（相对证据根） |
|---|---|---|
| npm run build（vue-tsc -b + vite build） | exit 0；Vite 16.96秒；既有大chunk警告保留 | validation-results.json、validation日志 |
| 定向Vitest与无抽屉契约 | 2文件4/4 PASS、0跳过；原断言不改 | validation-unit-recheck-result.json及日志 |
| 主修复后CUAWright | 1440/1280，28张原图；107项中106通过，1次查询取值过早后续单独闭环 | fixed-visual/final_runs/run_2/ |
| 查询关联复核 | 等待对应请求和DOM后，搜索4条、重置5条正确 | query-recheck/final_runs/run_1/；post-cutover/final_runs/run_1/ |
| 资格切换复验 | 4图、5项通过；真实两页共25条；既有id7详情GMP | post-cutover/final_runs/run_1/ |
| 时间戳最终复验 | 3图、25/25通过；24条API逐项等值 | timestamp-proof/final_runs/run_1/ |
| 焦点竞争 | 普通关闭返回触发按钮；跨弹窗50/200/500ms保持焦点在新弹窗 | focus-before/及focus-after/ |
| 定向diff检查 | exit 0 | final-source-check.json、final-source-hashes.json |
| 最终服务 | 8086健康UP；真实登录、页面读取成功 | backend-restart日志、timestamp-proof/final_runs/run_1/ |

合计35张主修复后截图（28+4+3），另有焦点和查询补充图。每张主图已按实际原图检查；设备/组织列表、详情、编辑和当前命名都覆盖。原90图复核、历史72图验收及本次35图分别保留，不拼成一次全覆盖结果。

真实浏览器记录中pageErrors=0、非401 HTTP errors=0、blockedWrites=0、整页overflowX=0、drawers=0。控制台记录3条登录前auth/refresh、auth/me的401，未声称consoleErrors=0。主run_2原equipment-search失败保留；后续等待匹配响应及DOM的两次复核均通过，未改原失败记录。

保留的失败/修正：GBK包装器打印Vite字符失败后按UTF-8重跑；新增Vitest钩子误返回mock后只改为void；取图main定位歧义改为业务main；查询过早取值独立复核；Windows旧Java已终止但psutil.wait缺SYNCHRONIZE权限，SQL前停止并确认无写入，随后以只读PID/端口确认续接；覆盖配置未就绪的一次启动退出保留；时间戳最终视觉发现后精确修正；一次脚本封装语法错误未进入远端。没有降低断言或用最终通过覆盖原始失败。

## 6. 未扩大的范围与保留事项

本次未重跑非admin角色、完整写入/保存/409冲突、生产与QA签署等全套G5，不以基础页面修复替代业务闭环验收。

保留低优先级建议：单位量纲的中文辅助说明、单位换算直观算式、参数列表单位/采集说明、到期资格的提示改善；其中资格状态启用不等于证明后端放行已到期资格。物料1440列表存储说明末字单独换行仍可读，留LOW观察。原DEMO_SCALE身份和受守卫保护的旧种子生成器未全局重命名。

BASIC-013本次已指定的当前字典/缺失类型/7工艺名称/17资格前缀问题已完成；历史证据旧码及种子技术标识属于单独保留范围。R10、批655、Q01原型等旧停止和未验收事项继续保留。

最终状态：本批定向修复完成并已复验；未追加用户ACCEPTED，整库仍IN PROGRESS / NOT READY。


## 7. 后续提交交付授权
交付同步：2026-12-11 23:47（北京时间）。用户明确授权「提交推送合并代码」。本批按9文件白名单归入main：5前端应用文件、1新定向测试、执行卡、修复报告及本任务索引；本机local配置、.env、数据库维护备份、截图及无关历史文件保留本机。已重新读取仓库治理，fetch确认本机main与origin/main在c2be4a1一致；本批6源文件hash与通过复验版本完全相同，分工代码复查无阻断，定向diff及凭证模式检查通过。复用本批build/4单测/35图及时间戳证据，不重跑无关业务写入。远端原基线CI #70已有前端UsersView.time/printAuthAcceptance失败和后端Mes002MigrationContractTest迁移清单77与当前81不一致，仓库契约通过；这些失败在本次提交前已存在，保留事实，未改旧断言/迁移/CI，不宣称全套CI或全系统READY。本次远端结果以对应Git提交与Actions为准。

源码审查覆盖全部6个前端文件，无阻断。仓库main已含此前基础、质量、WMS和eBR提交，本批不重复合并已在main的历史分支。远端原基线CI见 https://github.com/wosonwang-beep/hospital-pharma-mes/actions/runs/48752431382 。本报告前述“未提交推送”为23:37修复完成时事实，随后用户授权本批提交交付。
