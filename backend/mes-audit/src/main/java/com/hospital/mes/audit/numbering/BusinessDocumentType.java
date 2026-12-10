package com.hospital.mes.audit.numbering;

/** Separate daily sequences; deviation kinds deliberately share one document type. */
public enum BusinessDocumentType {
    INSPECTION_REQUEST, SAMPLING_TASK, INSPECTION_TASK, SAMPLE,
    INSPECTION_REPORT, DEVIATION, EQUIPMENT_RUN,
    MATERIAL_REQUEST, MATERIAL_ISSUE
}
