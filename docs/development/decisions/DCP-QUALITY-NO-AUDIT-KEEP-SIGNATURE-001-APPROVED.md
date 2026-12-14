# DCP-QUALITY-NO-AUDIT-KEEP-SIGNATURE-001 — APPROVED

- **Approval date**: 2026-12-14 (Asia/Shanghai)
- **Approved by**: User (explicit answers to scope clarification on 2026-12-14)
- **Parent authoritative baseline**: `FINAL BASELINE COMPLETE v1.0.23` + prior approved bounded DCPs (immutable history preserved)

## Bounded Approved Scope

1. **Module scope (A1)**: Quality Inspection & Release workflow only:
   - Incoming quality: inspection requests, sampling tasks, samples, inspection tasks/results, inspection reports, incoming deviations, material release (`mes-qms` `IncomingQualityService`)
   - Production quality: production quality plans, IPC, production samples/tests/deviations/CAPA, material balance (`mes-qms` `ProductionQualityPlanService`, `IpcService`, `ProductionQualityService`, `MaterialBalanceService`)
   - Finished quality & QA batch release: finished inspection requests, finished sampling, finished inspection reports, finished QA release decisions (`mes-qms` `FinishedInspectionService`, `mes-release` `FinishedReleaseService`)
2. **Audit removed, Electronic Signature preserved (A2 & A3)**:
   - **Backend audit logging**: Disable/remove `mutations.auditSnapshot(...)` writes inside the 7 quality/release services above. Do **not** alter `mes-audit` shared infrastructure, database schema/tables, or audit logging in WMS/Production/Masterdata/IAM modules.
   - **Electronic signatures retained**: Keep all `signing.sign(...)` / `signatures.sign(...)` calls, signature verification (`signing.valid` / `validSignature`), signature envelopes, and frontend electronic-signature password confirmation modals intact.
   - **Frontend audit & signature-evidence UI removed**: Remove collapsible audit/signature-evidence blocks (`更多记录与签名信息`, `电子签名记录`, `查看签名证据` modal, `归档校验与引用证据`, `查看原始数量与规则证据`, and the `电子签名证据` directory tab) from the quality & finished inspection/release pages. Retain business-facing report signers (`检验者`/`复核者`/`批准人`), workflow history, linked business documents, and electronic signature confirmation dialogs.
   - **Non-essential `reason` made optional**: Remove mandatory `reason` validation from quality/release backend schemas/services and frontend forms (`incoming-command-schemas.json`, `incoming-contract.json`, `production-quality-contract.json`, `finished/model.ts`, `finishedReleaseModel.ts`, `FinishedDetailView.vue`, `FinishedReleaseView.vue`, `FunctionalQualityActions.vue`). Persist `""` when blank on `NOT NULL` columns with **zero database migrations**. Preserve explicit business-content fields (e.g., deviation description, sampling method, `otherSampleReason`, max-length `<=1000`).

## Out of Scope / Unchanged Contracts

- Database schema & Flyway migrations (`V001–V081`): zero migrations added or modified.
- Electronic signatures, signature verification, permissions, roles, SoD, and non-quality modules: unchanged.
- Existing accepted baseline documents and historical evidence remain immutable.
