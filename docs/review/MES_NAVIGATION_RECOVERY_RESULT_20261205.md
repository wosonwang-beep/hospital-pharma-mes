# NAVREC-01 共享入口查询恢复审查结果

## 基线与范围

用户继续开工；沿用现有REV-20261203-R05-R06/G5-FLOW，不启动新MES功能。执行前实读AGENTS、MES_DEV_RULES及当前任务入口，依照v1.0.23、UI V2/T1和DCP-PRODUCTION-FINISHED-ENTRY-001。白名单与30分钟窗口见[执行锁](../development/decisions/MES_NAVIGATION_RECOVERY_20261205.md)。Codex SELF-REVIEW，不作为独立QA。

## 问题与修改

共享入口更改筛选或翻页时，load更新URL和请求参数，却保留上一查询的rows。新请求失败后只显示错误，旧记录、总数和打开按钮仍存在，容易被误认为符合新条件。

仅在NavigationEntryList.vue开始load时清空旧结果与总数，保留请求页及原20条页大小。现有generation防乱序、筛选条件、错误提示及查询重试均保留；五类入口共用修复。没有更改布局、字段、状态、接口、权限或路由。

## 数据与修改清单

应用代码仅NavigationEntryList.vue增加一行；新增NavigationEntryList.recovery.test.ts及本轮执行锁、报告、任务索引和私有证据。相对开工备份的独立diff和文件SHA保存在private-data-audit/navigation-recovery-20261205。

测试使用网络替身和实际Vue组件逻辑，98/99/100只区分内存响应，不指代读取的DEV记录。筛选关键词为金银花；execution/finished-tests使用COMPLETED，balance使用IN_PROGRESS，qa-review/release使用PENDING_QA，重试使用READY，均对应既有入口枚举。技术分页片段不是完整业务记录，没有业务编号、数量单位、资质、检验读数或签署/放行事实。卸载组件并清理内存，无业务载荷生成、真实HTTP、DB写入或持久清理。每次执行的gate.json记录规范读取时间/SHA、场景、来源、所有权及清理；状态补查详情保留于data-review-correction.md。

无新增或执行迁移，无服务启动、Git提交或发布；R10/V078停止保持。

## 验证记录

| 检查 | 实际结果 |
|---|---|
| 首次红用例 | 10项中8失败/2通过；发现三入口沿用不适用的COMPLETED输入，原日志保留，不作为这三项的合规筛选证据 |
| 修正输入后、应用修复前 | 8失败/2通过，1.70秒；旧记录/旧入口残留问题仍复现 |
| 首次修复后组件与回归 | 3文件21/21，3.76秒 |
| 首次编译 | exit1；新增测试三处get(...).exists()触发TS2339，改为同选择器find(...).exists()，true断言和覆盖范围保持 |
| 最终组件与直接回归 | 3文件21/21，4.03秒，exit0；新增10项，既有状态显示11项 |
| 最终vue-tsc/Vite构建 | exit0，Vite16.76秒；大chunk警告仍存在 |
| 静态SELF-REVIEW | 相对本轮备份仅一行应用变更，原中文显示、乱序保护、筛选值、API及权限保持 |
| 实际5173/8086、桌面1440/1280与完整G5 | NOT RUN；无真实截图/角色/键盘/锚点/对抗审查/有效manifest通过证据 |

新增用例覆盖五入口失败清空、翻页等待期间不可打开旧结果、保留条件重试、旧响应不得复活结果、旧失败不得覆盖新成功以及URL更新失败。表格使用槽测试桩，不能证明实际Ant布局和分页控件表现。

## 结论与剩余项

NAVREC-01已完成源码修复和组件层验证。首次应用修复后无追加应用修复；本批数据准备/工具修正共2次，历史UI8、R10=2及其他累计不重置。现有任务仍IN PROGRESS / NOT READY；未宣布UI、G5或整系统验收通过。剩余项为恢复已提出方案所涉及的后端环境后，验证实际页面和完整G5；构建大包警告作为非阻断技术债保留。
