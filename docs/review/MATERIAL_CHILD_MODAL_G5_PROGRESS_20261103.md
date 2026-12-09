# 物料主数据两个子列表弹窗 — G5 续验记录（2026-11-03）

**当前总状态：G5 IN PROGRESS / NOT READY FOR ACCEPTANCE。** 本轮是真实 5173 Vue、隔离前端接口形状回归 + MariaDB 事务性后端集成测试；没有完成真实 8080 已认证 HTTP 写入链路和全量九维 UI/UX / WCAG 2.2 全覆盖，不能声称产品交付或最终验收 PASS。

## 基线/范围
- 已按仓库 READ GATE 读取：`AGENTS.md`、`docs/development/MES_DEV_RULES.md`、`MES_TASKS.md`、`docs/PROJECT_BASELINE.md`、`docs/development/decisions/MATERIAL_CHILD_LIST_MODAL_DESIGN_LOCK_20261103.md`、`docs/review/MATERIAL_CHILD_MODAL_FORMAL_INTEGRATION_20261103.md`、`mes-ui-ux-audit/SKILL.md`。
- 正式设计源：人工批准 SHA `4B25E76B653B57039EF821B44EC865AC3EFB37276C12B2532239821C43717E8C`，Global UI V2/T2。
- 修改白名单：仅 `frontend/mes-web/src/views/master/MaterialConversions.vue`、`MaterialSuppliers.vue`，本任务审查脚本、截图和任务记录。已存在 `MaterialDetailView.vue` 的未提交内容原样保留；没有 worktree、后端/API/迁移/权限/DB 设计变更。

## 本轮真实后端与隔离边界
| 验证 | 可核事实 | 结论 |
|---|---|---|
| 8080 `GET /actuator/health` | HTTP 200，8080 监听中 | PASS（服务存活） |
| 8080 未授权 `GET /api/v1/materials`, `GET /api/v1/unit-conversions`, `GET /api/v1/auth/me` | 均返回 HTTP 401 | PASS（未授权拒绝） |
| Maven `-pl mes-masterdata -am -Dtest=MaterialSupplierRulesTest` | exit 0，纯领域测试 | PASS |
| Maven `-pl mes-boot -am -Dtest=MaterialSupplierIT#tcSup001MultipleSwitchPreferredAndRetainRevocation+sameOrgAndMaterialSpecificConversion+relationReplayStaleAndPermissionBeforeReplay+manufacturerBelongsToMaterialSupplierRelationship` | Surefire: **4 run / 0 failure / 0 error / 0 skip**，exit 0；`@SpringBootTest @ActiveProfiles(ci) @Transactional`，连接 MariaDB 13.0 `hospital_pharma_mes_dev`。幂等服务采用 `Propagation.MANDATORY`；Flyway 验证 74 个迁移，当前 V074，未迁移。 | PASS（测试事务链）；不等于 8080 实际写入通过 |
| 8080 已认证的正式物料创建/保存、供应商整份 PUT、并发/权限及 DB 回读 | 没有可证明的专用隔离数据与登录态，不在现有业务记录上试写 | **NOT RUN** |

注：`ci` 配置导入 `application-local.yml`，本机并无独立测试数据库。上述定向集成测试仅选用不需独立提交清理、默认加入回滚事务的四个方法；不宣称所有真实业务数据的隔离证据完整。

## 本轮正式 Vue 交互、键盘及布局复测
- `frontend/mes-web/src/views/master/MaterialConversions.vue` 与 `MaterialSuppliers.vue` 保存原有接口与业务字段；为达成批准的键盘 UX 新增：弹窗开启将焦点移入第一个字段、Esc 关闭未修改弹窗、修改后 Esc 显示“放弃/继续编辑”、关闭后恢复触发按钮焦点（使用 Vue watch + 关闭后恢复，保留 Ant Design Vue 动画）。
- 真实 5173 Vue + `/api/v1/**` **明确隔离夹具**：旧 `material-modal-regression.cjs` 复测 exit0，涵盖两子表增改、供应商唯一首选/撤销留历史、主表未保存数据保护、409 与新幂等键、权限负例、4 个宽度和窄屏弹窗边界；所有 HTTP 改写是浏览器 mock，无真实业务写入。
- 新 `material-modal-keyboard-audit.cjs` 实际 Chrome 执行 exit0，共记录 27 项定向观察：1440/1280/900/375 页面、单位新增及供应商新增弹窗 12 个视口/界面组合；单位/供应商表单标签与控件中心差不超过 8px，主表无横向超出；四宽初始焦点进入弹窗，Esc 可关闭，修改后 Esc 出现放弃确认，关闭后焦点恢复至触发按钮；JavaScript pageerror=0。保存 `g5-partial/observations.json` 及同版截图。
- 自审性质：**ChatGPT SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max**；此前八组 UI UX Pro Max 检索保留于 `docs/review/evidence/material-child-modal-g2-20261103/`，知识参考不替代 Global UI V2 冻结规范。
- 最终本机 `npm run typecheck` exit0；`vitest src/master/material.test.ts src/master/resources.test.ts` 2 套件 12/12；`npm run build` exit0，已有大 chunk 建议不涉及本任务的功能失败；`git diff --check` exit0。

## 受控源码版本（最终）
- `MaterialConversions.vue` SHA256：`88514D903173B971F1B6B6125B6F89D4A824B12EE4B962649872A5517AAE2CA8`
- `MaterialSuppliers.vue` SHA256：`D55E91671DCCC9E7D1428AD4E7B06CCCA8A31E63FE63254D74146A0B4B99A1EB`

## 尚缺的 G5 项目与后续门禁
1. 真正的 5173→8080→MariaDB **已认证**新增/编辑/撤销与回读；需要明确隔离专用环境与可回滚数据，不能把浏览器接口夹具描述成此项已通过。
2. 完整覆盖矩阵与 G5 manifest-validator：默认/填写/聚焦/校验失败/后端错误/空态/长内容/权限/加载/只读、四个视口、编辑与撤销确认独立 surface，逐图九维和 19 项 WCAG 2.2、键盘边界及二次对抗审查。缺项为 NOT RUN，**G5 verdict 不得 PASS**。
3. 用户最终验收确认仍未取得；不提交/推送/部署，不更改任何冻结合同或为过验收调低检查要求。

**本轮结果：安全完成定向真实后端事务验证与键盘问题修复，但完整 G5 仍未满足。**
