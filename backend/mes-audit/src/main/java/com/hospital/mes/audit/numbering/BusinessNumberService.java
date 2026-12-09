package com.hospital.mes.audit.numbering;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.hospital.mes.audit.application.CurrentPlatformContext;
import com.hospital.mes.common.exception.ComplianceException;
import com.hospital.mes.common.exception.ResourceConflictException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Objects;

@Service
@ConditionalOnProperty(prefix = "spring.datasource", name = "url")
public class BusinessNumberService {
    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Shanghai");
    private static final int MAX_CONTENTION_ATTEMPTS = 20;
    private final BusinessNumberAllocationMapper allocations;
    private final TransactionTemplate reservation;

    public BusinessNumberService(BusinessNumberAllocationMapper allocations,
                                 PlatformTransactionManager transactionManager) {
        this.allocations = allocations;
        reservation = new TransactionTemplate(transactionManager);
        reservation.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        reservation.setIsolationLevel(TransactionDefinition.ISOLATION_READ_COMMITTED);
        reservation.setTimeout(10);
    }

    public String next(CurrentPlatformContext context, BusinessDocumentType type) {
        Objects.requireNonNull(context);
        Objects.requireNonNull(type);
        if (context.organizationId() <= 0 || context.actorId() <= 0) {
            throw new IllegalArgumentException("Organization and actor are required for number allocation");
        }
        for (int attempt = 0; attempt < MAX_CONTENTION_ATTEMPTS; attempt++) {
            try {
                // Commit separately: a failed/cancelled outer command must not recycle its number.
                return Objects.requireNonNull(reservation.execute(status -> {
                    Instant at = Instant.now();
                    String date = DateTimeFormatter.BASIC_ISO_DATE.format(at.atZone(BUSINESS_ZONE).toLocalDate());
                    var previous = allocations.selectOne(new QueryWrapper<BusinessNumberAllocation>()
                            .eq("org_id", context.organizationId()).eq("document_type", type.name())
                            .eq("business_date", date).orderByDesc("sequence_no").last("LIMIT 1"));
                    int sequence = previous == null ? 1 : previous.getSequenceNo() + 1;
                    if (sequence > 9999) {
                        throw new ComplianceException("BUSINESS_NUMBER_DAY_EXHAUSTED", "该组织此类单据当日编号已达9999，不能继续分配");
                    }
                    var allocation = new BusinessNumberAllocation();
                    allocation.setOrgId(context.organizationId());
                    allocation.setDocumentType(type.name());
                    allocation.setBusinessDate(date);
                    allocation.setSequenceNo(sequence);
                    allocation.setCreatedBy(context.actorId());
                    allocation.setCreatedAt(LocalDateTime.ofInstant(at, ZoneOffset.UTC));
                    allocations.insert(allocation);
                    return date + String.format(Locale.ROOT, "%04d", sequence);
                }));
            } catch (DuplicateKeyException | PessimisticLockingFailureException contention) {
                // Retry only after the failed transaction has rolled back, with a fresh read.
                if (attempt == MAX_CONTENTION_ATTEMPTS - 1) {
                    throw new ResourceConflictException("BUSINESS_NUMBER_BUSY", "业务编号分配繁忙，请重试当前操作");
                }
            }
        }
        throw new IllegalStateException("Number allocation attempt limit reached");
    }
}
