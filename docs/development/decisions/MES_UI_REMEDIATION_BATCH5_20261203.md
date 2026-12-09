# 第五批快速弹窗焦点与移动编号目标修复执行锁

2026-12-03用户明确要求修复B4-KEY-01与B4-UX-02，保留原断言验证，7条工艺缺名继续待确认。承接REV-R02/R04，非新页或实质重设计；既有T3详情、居中只读Modal、V2及v1.0.23业务合同不变。

已实读AGENTS.md、MES_DEV_RULES.md、MES_TASKS当前索引、PROJECT_BASELINE、V2表单/响应式、T3、NO_DRAWER批准记录、第三/四批执行锁及第四批报告、mes-ui-ux-audit/ui-ux-pro-max与systematic-debugging。无设计冲突；用户本轮明确授权这两项局部缺陷修复。

根因：Ant vc-dialog到after-enter才移入焦点并记录返回目标，动画期快速Tab可先进入背景；after-leave恢复的目标因此错误。已有表单弹窗的延时focus方式不能消除此窗口，不复制其定时器。复用现有Ant Modal与Tab哨兵，在打开状态变更时记录原触发点，DOM首次可用立即移入焦点，动画期间阻止焦点进入背景；关闭回调恢复原触发点。支持同页嵌套证据弹窗的顶部优先和卸载清理，保留原动画/宽度/位置/关闭操作/只读内容。

手机端ReferenceIdentifier已有链接高度32px；仅<=767px设置最小高度44px，保留原编号前14/后6摘要、完整值、原生details、链接名称、路由及权限。PC不改，增大按钮自身点击区域而非覆盖相邻控件。

白名单：IncomingDocument.vue、ReferenceIdentifier.vue；局部useImmediateModalFocus.ts及新增行为测试；执行锁/报告/MES_TASKS/Planning和private-data-audit/mes-ui-batch5-20261203。原有测试、第四批脚本及失败证据不可改写；所有业务数据/权限/API/DB/迁移/签名/工艺名不改。保留用户已有未提交变动。

验证：编译/原ReferenceIdentifier、来源恢复及noDrawer受影响合同；原第四批60项脚本逐字不变执行，输出另存；不增加Tab前等待、不改8项失败断言。新增嵌套/关闭重开/卸载焦点行为，手机44px DOM及真实点击导航。1440/1280/900/375真实5173/8080，原业务只读复用，除正常认证外阻断写请求。CUAWright无键盘/网络接口，继续采用原Python Playwright方式。

截图范围：原第四批32格回归，另四宽度稳定弹窗及手机链接目标/点击导航；完整G5旧缺格与二遍/WCAG债务不删除，缺证据NOT RUN。8组知识查询、原尺寸视觉首遍和对抗复看、焦点与目标几何、manifest验证绑定均记录。

实施预算从2026-12-03 14:16北京时间开始，至14:46止；最多20自动修复，修复后同签名复发按6A停止。既有UI累计6、首批R01/02/03的1/3/1和旧工艺累计均保留；本次是第四批失败后的定向修复，计UI第7轮，不因换批清零。无Git发布。
