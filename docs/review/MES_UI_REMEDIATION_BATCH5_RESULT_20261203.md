# 第五批焦点与移动点击区域修复记录

执行者：Codex SELF-REVIEW using mes-ui-ux-audit and ui-ux-pro-max。当前为 **STOP: BLOCKED / 用户要求停止测试**，未完成，不是READY/ACCEPTED。用户未批准两处续修，之后未追加实现修改或重测。7条工艺缺名继续待确认，未回填。

用户再次要求测试数据真实可靠：实际业务样本须有可核查来源、真实且一致的关联/单位/数量，不虚构检验值、签名、资格或放行证据；既有记录也不能仅凭HTTP200判为来源可靠。单元fixture与真实浏览器证据明确分开。当前不启动任何新测试。Planning本批checkpoint遭传输错误，远端是否保存未知，不能宣称已同步；本机台账与本记录已保存。

## 基线与修改范围

已读取AGENTS、MES_DEV_RULES、MES_TASKS、PROJECT_BASELINE、Global UI V2表单/响应式、T3、NO_DRAWER批准记录、第三/四批执行锁与第四批报告。用户本轮明确授权B4-KEY-01和B4-UX-02修复；[本批执行锁](../development/decisions/MES_UI_REMEDIATION_BATCH5_20261203.md)记录14:16–14:46预算及边界。无页面重设计、业务/API/权限/数据库/迁移/签名变化。

本批源码：IncomingDocument.vue两处Modal接入；ReferenceIdentifier.vue手机最小高度；新增useImmediateModalFocus.ts与3项行为测试。复用原Ant Modal与Tab哨兵，不删除动画、不改测试等待或断言。已有用户改动保留。

## 尝试与结果

1. UI累计第7轮：立即捕获触发元素、DOM可用时移入焦点、打开/关闭动画期限制背景焦点、嵌套弹窗顶部优先和卸载清理；手机增加min-height44px。
2. 构建检出TS2550：项目目标不支持Array.at。累计第8轮只改普通数组索引，不升级依赖/编译目标。构建最终退出0（Vite19.67秒），原有大chunk提示保留。
3. 4个Vitest文件9/9通过：原ReferenceIdentifier、来源恢复、noDrawer及新增焦点helper3项（早期Tab、嵌套恢复、重开/卸载）。测试不能覆盖真实Ant回调接线，不能据此宣称真实闭环成功。
4. 原第四批final_script.py逐字不变执行，仅由新run_original.py在调用main之前改变证据目录；SHA256记录在original-script-sha256.txt。原60项为 **56通过/4失败**；四宽度快速Tab约束已通过，原“Escape restores detail trigger 1440/1280/900/375”仍失败。没有增加Tab前等待或改原断言；原脚本、第四批52/8历史及本次56/4均保留。
5. 同签名复发后按MES_DEV_RULES §6A停止追加代码修改/新测试。后续仅核对已安装依赖源码及已有截图：`ant-design-vue/es/modal/Modal.js:70`声明`afterClose`函数属性，实际只emit cancel/change等，没有after-close事件；本轮误用`@after-close`，导致helper恢复与释放未被调用。已准备改为`:after-close`的精确差异，尚未实施。
6. 手机样式仍被`global-ui-v2.css:97`的`#app :is(.ant-btn,...) {min-height:32px}`压过；候选只给组件移动规则加`#app`作用域优先级，不改全局CSS。原图主体与第四批一致，不能把写入44px源码当作达到44px；最终目标几何/点击导航尚未执行。

## 证据与审查

证据目录`private-data-audit/mes-ui-batch5-20261203/`。原真实浏览器回归发生14:16–14:17，使用既有5173/8080和管理员/QC复核/匿名；正常登录/refresh以外阻断业务写，业务写尝试0，pageerror0，四个GET对象摘要前后相同。无造数/签署/DB迁移/提交发布。

8组知识查询已执行；32张原尺寸图完成首遍检查。4张Modal打开截图为动画中间态，不能当稳定页面证据；原图保留。其他原图可见的既有警告冗长、未记录歧义、详情格式及成品链无直接重试仍在。全部对抗二遍、稳定Modal/移动点击新增证据和完整G5矩阵尚未完成，不伪造PASS。

单元/构建通过只对应上述未验收候选，真实焦点关闭4项仍FAIL。当前应用候选尚未完成；焦点guard在缺少afterClose时可能保留，禁止作为已交付版本。须经指定续修批准完成回调接线，或撤回本轮未验证接入；不自动修改其它业务功能。

## 下一阶段候选与停止依据

精确差异已保存`private-data-audit/mes-ui-batch5-20261203/next-stage.patch`，仅两类修改：两个Modal回调事件→函数属性；手机44px选择器增加#app。建议获批后计第9轮，原14:46截止不延长，原60项和新增目标几何/点击、稳定/嵌套焦点复验；再次失败继续按规则停止。

暂停依据：[MES_DEV_RULES.md §6A](../development/MES_DEV_RULES.md)：“相同签名在一次针对性修复与重测后仍出现，立即 STOP: BLOCKED”。已向用户请求这两处具体修正及原窗口内复验的批准，未把等待视为同意。原UI累计6→8；首批1/3/1与旧工艺累计不变。无第9轮实施。
