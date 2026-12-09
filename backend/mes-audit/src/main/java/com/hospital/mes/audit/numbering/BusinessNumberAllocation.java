package com.hospital.mes.audit.numbering;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;

@TableName("platform_business_number_allocation")
public class BusinessNumberAllocation {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long orgId;
    private String documentType;
    private String businessDate;
    private Integer sequenceNo;
    private Long createdBy;
    private LocalDateTime createdAt;

    public Long getId() { return id; }
    public void setId(Long value) { id = value; }
    public Long getOrgId() { return orgId; }
    public void setOrgId(Long value) { orgId = value; }
    public String getDocumentType() { return documentType; }
    public void setDocumentType(String value) { documentType = value; }
    public String getBusinessDate() { return businessDate; }
    public void setBusinessDate(String value) { businessDate = value; }
    public Integer getSequenceNo() { return sequenceNo; }
    public void setSequenceNo(Integer value) { sequenceNo = value; }
    public Long getCreatedBy() { return createdBy; }
    public void setCreatedBy(Long value) { createdBy = value; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime value) { createdAt = value; }
}
