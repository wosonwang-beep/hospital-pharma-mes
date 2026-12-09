# MES CUAWright Single-Session SPA Test Harness (`tools/cuawright/`)

轻量级 `cuawright-web` 单会话 SPA 验证底座，零外部插件依赖、零 `OPENAI_API_KEY` 依赖，直接复用本机 Playwright Chromium headless 与 `C:\Users\Administrator\.codex\tools\cuawright-mcp\mes_credential.py`。

## 快速运行

> **执行前必读门禁**：按 `AGENTS.md` 与 `docs/development/MES_TEST_DATA_RULES.md`，每次启动命令或重测前必须先实读 `MES_TEST_DATA_RULES.md`（全文）和 `MES_DEV_RULES.md §9/9A`。

```powershell
# 运行单个模块只读回归（~5-9 秒）
python tools/cuawright/run_suite.py --suite quality
python tools/cuawright/run_suite.py --suite inbound
python tools/cuawright/run_suite.py --suite finished
python tools/cuawright/run_suite.py --suite production

# 一次登录跑完 4 大模块全量只读回归（~12-16 秒），并生成 mes-ui-ux-audit 清单草稿
python tools/cuawright/run_suite.py --suite all --emit-manifest
```

## 内置能力与治理红线

1. **单会话无刷新 SPA 切换**：仅登录一次，之后用 `history.pushState` + `popstate` 切换路由并原地切换 `1440x1000` / `1280x900` 视口，消除重复登录和整页重载 401。
2. **默认严格只读路由守卫**：自动拦截除 `/api/v1/auth/login` 与 `/api/v1/auth/refresh` 外的全部 `POST/PUT/PATCH/DELETE` 请求，绝不污染单一本机 DEV 库；所有内置用例严格避开批 `655` 与 R10 停止样本。
3. **自动硬门禁探针**：对每张截图自动检查 `overflowX == 0`、`tableOverflow == 0`、`drawers == 0`、表单/弹窗标签同行对齐（`pairing.violations == 0`）、居中弹窗 `Escape` 关闭以及 `0` 非 401 API 错误。
4. **不可绕过视觉审查**：`--emit-manifest` 生成的 `audit-manifest.draft.json` 刻意将 `original_resolution_viewed` 设为 `false`、`verdict` 设为 `PENDING VISUAL REVIEW`，必须经只读视觉审查子代理逐张核验原图并补全后，再由 `validate_audit_manifest.py` 校验通过方可宣称 `READY FOR ACCEPTANCE`。
5. **输出目录契约**：所有产物增量归档在 `private-data-audit/cuawright-regression/<suite>/final_runs/run_<N>/`（含 `screenshots/`、`metrics.json`、`final_script_log.txt`、`data-admission-gate.json`），绝不覆盖历史运行记录。
