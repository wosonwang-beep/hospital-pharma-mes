-- MES_QUALITY_INBOUND_REMEDIATION_20261208_APPROVED (user approved 2026-12-08).
-- Additive migration only: preserves all existing rows, signatures, and V001..V078 history.
-- 1. Freeze QC standard snapshot JSON on incoming inspection requests so later basic-library
--    edits/inactivation never break in-flight inspections or already-released lots.
-- 2. Record dedicated investigated_by on qms_deviation so Four-Eyes investigator/decider
--    separation cannot be bypassed by subsequent record updates.

ALTER TABLE qms_inspection_request
 ADD COLUMN specification_snapshot_json LONGTEXT NULL
  CHECK (specification_snapshot_json IS NULL OR JSON_VALID(specification_snapshot_json));

ALTER TABLE qms_deviation
 ADD COLUMN investigated_by BIGINT NULL,
 ADD CONSTRAINT fk_qms_deviation_investigated_by FOREIGN KEY (investigated_by) REFERENCES sys_user(id);
