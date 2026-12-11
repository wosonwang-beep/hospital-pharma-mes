-- DCP-EBR-SUBBATCH-USABILITY-20261211: additive step-level sub-batch (pot/cabinet/batch occurrence) metadata and soft-void for empty extra draft forms.
ALTER TABLE ebr_form_instance
 ADD COLUMN sub_batch_label VARCHAR(100) NULL AFTER occurrence_no,
 ADD COLUMN sub_batch_qty DECIMAL(18,6) NULL AFTER sub_batch_label,
 ADD COLUMN equipment_id BIGINT NULL AFTER sub_batch_qty,
 ADD COLUMN voided_at DATETIME(3) NULL AFTER submitted_by,
 ADD COLUMN voided_by BIGINT NULL AFTER voided_at,
 ADD COLUMN void_reason VARCHAR(500) NULL AFTER voided_by;
