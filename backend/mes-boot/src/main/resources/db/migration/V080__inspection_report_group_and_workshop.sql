-- DCP-INSPECTION-REPORT-GROUP-WORKSHOP-001 (user approved Option B 2026-12-09).
-- Additive nullable columns only: preserves all existing rows, signatures, and V001..V079 history.
-- 1. Optional inspection item group (e.g. 性状 / 鉴别 / 检查) on QC specification items.
-- 2. Optional production workshop on production orders and main batches for inspection report projection.

ALTER TABLE qc_specification_item
 ADD COLUMN item_group VARCHAR(50) NULL AFTER item_name;

ALTER TABLE prd_production_order
 ADD COLUMN workshop VARCHAR(100) NULL AFTER planned_date;

ALTER TABLE prd_main_batch
 ADD COLUMN workshop VARCHAR(100) NULL AFTER planned_date;
