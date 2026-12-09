# 生产菜单层级显示修复锁

来源：用户指出生产管理菜单顺序混乱；2026-12-05核查现有共享导航、数据库菜单和EBR目录批准。已读AGENTS、MES_DEV_RULES、MES_TASKS、PROJECT_BASELINE及DCP-GLOBAL-NAVIGATION-001、DCP-PRODUCTION-FINISHED-ENTRY-001、DCP-DATABASE-MENU-AND-USABILITY-001、DCP-EBR-DIRECTORY-NAVIGATION-001。

已确认缺陷：dashboard-shell.css把所有子菜单标题强制18px左内距，而普通二级叶子46px；三级叶子也46px，导致电子批记录标题呈现为一级、内部三项与父项同级。这违反已批准“生产管理→电子批记录→三个入口”层级。最小修复复用当前46px二级缩进，三级按既有Ant默认层级步长24px；仅恢复现有树的可见层级，不改菜单节点/顺序/权限/API/业务页面。所有桌面壳复用此样式。

写白名单：frontend/mes-web/src/layouts/dashboard-shell.css、本锁、审查记录、MES_TASKS、private-data-audit/production-menu-review-20261205。当前布局文件git无未提交修改；仍备份修改前源码。不改静态历史navigationConfiguration来冒充数据库菜单修复，不修改Flyway或业务数据。实际树若与已批准顺序冲突，单独登记，不在CSS改顺序。

验证：1440/1280实际普通壳/批概览壳/执行壳的折叠与展开菜单；原图检查标题和叶子层级、当前高亮与滚动可达。最小构建；每次前读数据规范和§9/9A。纯导航不生成业务载荷，不操作保存/签名，数据库只读。已有完整业务G5缺口及累计不重置。本次是用户新指出的独立共享导航缺陷，自动实施至验证预算16:35–17:05，最多20轮，重复失败即停。
