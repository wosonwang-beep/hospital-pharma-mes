package com.hospital.mes.ebr.infrastructure;
@com.baomidou.mybatisplus.annotation.TableName("ebr_form_instance")
public class RuntimeFormEntity extends com.hospital.mes.masterdata.infrastructure.ScopedEntity {
 private Long sharedMainBatchId; public Long getSharedMainBatchId(){return sharedMainBatchId;} public void setSharedMainBatchId(Long v){sharedMainBatchId=v;}
 private Long operationExecutionId; public Long getOperationExecutionId(){return operationExecutionId;} public void setOperationExecutionId(Long v){operationExecutionId=v;}
 private Long formDefId; public Long getFormDefId(){return formDefId;} public void setFormDefId(Long v){formDefId=v;}
 private String status; public String getStatus(){return status;} public void setStatus(String v){status=v;}
 private java.time.LocalDateTime submittedAt; public java.time.LocalDateTime getSubmittedAt(){return submittedAt;} public void setSubmittedAt(java.time.LocalDateTime v){submittedAt=v;}
 private Integer occurrenceNo; public Integer getOccurrenceNo(){return occurrenceNo;} public void setOccurrenceNo(Integer v){occurrenceNo=v;}
 private Integer revision; public Integer getRevision(){return revision;} public void setRevision(Integer v){revision=v;}
 private Long submittedBy; public Long getSubmittedBy(){return submittedBy;} public void setSubmittedBy(Long v){submittedBy=v;}
 private String subBatchLabel; public String getSubBatchLabel(){return subBatchLabel;} public void setSubBatchLabel(String v){subBatchLabel=v;}
 private java.math.BigDecimal subBatchQty; public java.math.BigDecimal getSubBatchQty(){return subBatchQty;} public void setSubBatchQty(java.math.BigDecimal v){subBatchQty=v;}
 private Long equipmentId; public Long getEquipmentId(){return equipmentId;} public void setEquipmentId(Long v){equipmentId=v;}
 private java.time.LocalDateTime voidedAt; public java.time.LocalDateTime getVoidedAt(){return voidedAt;} public void setVoidedAt(java.time.LocalDateTime v){voidedAt=v;}
 private Long voidedBy; public Long getVoidedBy(){return voidedBy;} public void setVoidedBy(Long v){voidedBy=v;}
 private String voidReason; public String getVoidReason(){return voidReason;} public void setVoidReason(String v){voidReason=v;}
}
