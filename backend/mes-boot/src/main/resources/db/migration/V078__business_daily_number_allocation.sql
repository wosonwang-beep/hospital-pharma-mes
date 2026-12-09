-- DCP-BUSINESS-DAILY-NUMBER-001, user approved 2026-12-03.
-- New numbers only; preserve all business records, signatures and original identifiers.
CREATE TABLE platform_business_number_allocation (
 id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
 org_id BIGINT NOT NULL,
 document_type VARCHAR(32) NOT NULL,
 business_date CHAR(8) NOT NULL,
 sequence_no INT NOT NULL,
 created_by BIGINT NOT NULL,
 created_at DATETIME(3) NOT NULL,
 UNIQUE KEY uk_business_daily_number (org_id, document_type, business_date, sequence_no),
 CHECK (sequence_no BETWEEN 1 AND 9999),
 CHECK (business_date REGEXP '^[0-9]{8}$'),
 CHECK (document_type IN ('INSPECTION_REQUEST','SAMPLING_TASK','INSPECTION_TASK','SAMPLE','INSPECTION_REPORT','DEVIATION','EQUIPMENT_RUN'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Durable daily business number allocations; never recycle';

-- Preserve the highest pre-existing date number in each bucket without renumbering history.

INSERT INTO platform_business_number_allocation
 (org_id, document_type, business_date, sequence_no, created_by, created_at)
 SELECT org_id, 'INSPECTION_REQUEST', LEFT(request_no,8), MAX(CAST(RIGHT(request_no,4) AS UNSIGNED)), MIN(created_by), UTC_TIMESTAMP(3)
 FROM qms_inspection_request
 WHERE request_no REGEXP '^[0-9]{12}$' AND RIGHT(request_no,4) <> '0000'
 GROUP BY org_id, LEFT(request_no,8);

INSERT INTO platform_business_number_allocation
 (org_id, document_type, business_date, sequence_no, created_by, created_at)
 SELECT org_id, 'SAMPLING_TASK', LEFT(sampling_task_no,8), MAX(CAST(RIGHT(sampling_task_no,4) AS UNSIGNED)), MIN(created_by), UTC_TIMESTAMP(3)
 FROM qms_sampling_task
 WHERE sampling_task_no REGEXP '^[0-9]{12}$' AND RIGHT(sampling_task_no,4) <> '0000'
 GROUP BY org_id, LEFT(sampling_task_no,8);

INSERT INTO platform_business_number_allocation
 (org_id, document_type, business_date, sequence_no, created_by, created_at)
 SELECT org_id, 'INSPECTION_TASK', LEFT(inspection_task_no,8), MAX(CAST(RIGHT(inspection_task_no,4) AS UNSIGNED)), MIN(created_by), UTC_TIMESTAMP(3)
 FROM qms_inspection_task
 WHERE inspection_task_no REGEXP '^[0-9]{12}$' AND RIGHT(inspection_task_no,4) <> '0000'
 GROUP BY org_id, LEFT(inspection_task_no,8);

INSERT INTO platform_business_number_allocation
 (org_id, document_type, business_date, sequence_no, created_by, created_at)
 SELECT org_id, 'SAMPLE', LEFT(sample_no,8), MAX(CAST(RIGHT(sample_no,4) AS UNSIGNED)), MIN(created_by), UTC_TIMESTAMP(3)
 FROM qms_sample
 WHERE sample_no REGEXP '^[0-9]{12}$' AND RIGHT(sample_no,4) <> '0000'
 GROUP BY org_id, LEFT(sample_no,8);

INSERT INTO platform_business_number_allocation
 (org_id, document_type, business_date, sequence_no, created_by, created_at)
 SELECT org_id, 'INSPECTION_REPORT', LEFT(report_no,8), MAX(CAST(RIGHT(report_no,4) AS UNSIGNED)), MIN(created_by), UTC_TIMESTAMP(3)
 FROM qms_inspection_report
 WHERE report_no REGEXP '^[0-9]{12}$' AND RIGHT(report_no,4) <> '0000'
 GROUP BY org_id, LEFT(report_no,8);

INSERT INTO platform_business_number_allocation
 (org_id, document_type, business_date, sequence_no, created_by, created_at)
 SELECT org_id, 'DEVIATION', LEFT(deviation_no,8), MAX(CAST(RIGHT(deviation_no,4) AS UNSIGNED)), MIN(created_by), UTC_TIMESTAMP(3)
 FROM qms_deviation
 WHERE deviation_no REGEXP '^[0-9]{12}$' AND RIGHT(deviation_no,4) <> '0000'
 GROUP BY org_id, LEFT(deviation_no,8);

INSERT INTO platform_business_number_allocation
 (org_id, document_type, business_date, sequence_no, created_by, created_at)
 SELECT org_id, 'EQUIPMENT_RUN', LEFT(run_no,8), MAX(CAST(RIGHT(run_no,4) AS UNSIGNED)), MIN(created_by), UTC_TIMESTAMP(3)
 FROM mes_equipment_run
 WHERE run_no REGEXP '^[0-9]{12}$' AND RIGHT(run_no,4) <> '0000'
 GROUP BY org_id, LEFT(run_no,8);
