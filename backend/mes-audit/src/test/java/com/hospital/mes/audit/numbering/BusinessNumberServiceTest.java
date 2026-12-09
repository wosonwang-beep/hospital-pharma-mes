package com.hospital.mes.audit.numbering;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.hospital.mes.audit.application.CurrentPlatformContext;
import com.hospital.mes.common.exception.ComplianceException;
import com.hospital.mes.common.exception.ResourceConflictException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import java.time.Instant;
import java.util.Set;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/** In-memory allocation contract only: no business document, DEV row or quality evidence. */
class BusinessNumberServiceTest {
    private BusinessNumberAllocationMapper mapper;
    private PlatformTransactionManager transactions;
    private BusinessNumberService service;
    private final CurrentPlatformContext context = new CurrentPlatformContext(1, 2, Set.of(), Set.of(), "numbering-session", "numbering-request");

    @BeforeEach void setup() {
        mapper = mock(BusinessNumberAllocationMapper.class);
        transactions = mock(PlatformTransactionManager.class);
        when(transactions.getTransaction(any())).thenAnswer(call -> mock(TransactionStatus.class));
        service = new BusinessNumberService(mapper, transactions);
    }

    @Test void usesShanghaiDateAtUtcDayBoundaryAndIndependentTransaction() {
        Instant boundary = Instant.parse("2026-12-04T16:00:00Z");
        try (var clock = mockStatic(Instant.class, CALLS_REAL_METHODS)) {
            clock.when(Instant::now).thenReturn(boundary);
            assertEquals("202612050001", service.next(context, BusinessDocumentType.INSPECTION_REQUEST));
        }
        var allocation = ArgumentCaptor.forClass(BusinessNumberAllocation.class);
        verify(mapper).insert(allocation.capture());
        assertEquals(1L, allocation.getValue().getOrgId());
        assertEquals(2L, allocation.getValue().getCreatedBy());
        assertEquals("INSPECTION_REQUEST", allocation.getValue().getDocumentType());
        assertEquals("20261205", allocation.getValue().getBusinessDate());
        var definition = ArgumentCaptor.forClass(TransactionDefinition.class);
        verify(transactions).getTransaction(definition.capture());
        assertEquals(TransactionDefinition.PROPAGATION_REQUIRES_NEW, definition.getValue().getPropagationBehavior());
        assertEquals(TransactionDefinition.ISOLATION_READ_COMMITTED, definition.getValue().getIsolationLevel());
        verify(transactions).commit(any());
        verify(transactions, never()).rollback(any());
    }

    @Test void continuesExistingWatermarkWithinExactOrganizationTypeDateBucket() {
        BusinessNumberAllocation watermark = new BusinessNumberAllocation();
        watermark.setSequenceNo(43);
        when(mapper.selectOne(any(QueryWrapper.class))).thenAnswer(call -> {
            QueryWrapper<?> query = call.getArgument(0);
            String sql = query.getSqlSegment();
            assertTrue(sql.contains("org_id"));
            assertTrue(sql.contains("document_type"));
            assertTrue(sql.contains("business_date"));
            assertTrue(sql.contains("sequence_no DESC LIMIT 1"));
            assertTrue(query.getParamNameValuePairs().containsValue(1L));
            assertTrue(query.getParamNameValuePairs().containsValue("SAMPLING_TASK"));
            return watermark;
        });
        assertTrue(service.next(context, BusinessDocumentType.SAMPLING_TASK).matches("[0-9]{8}0044"));
    }

    @Test void rejectsExhaustedDayWithoutInsertingOrCommitting() {
        var watermark = new BusinessNumberAllocation();
        watermark.setSequenceNo(9999);
        when(mapper.selectOne(any(QueryWrapper.class))).thenReturn(watermark);
        assertThrows(ComplianceException.class, () -> service.next(context, BusinessDocumentType.SAMPLE));
        verify(mapper, never()).insert(any(BusinessNumberAllocation.class));
        verify(transactions).rollback(any());
        verify(transactions, never()).commit(any());
    }

    @Test void retriesCollisionInFreshTransactionAndReadsNewWatermark() {
        var watermark = new BusinessNumberAllocation();
        watermark.setSequenceNo(1);
        when(mapper.selectOne(any(QueryWrapper.class))).thenReturn(null, watermark);
        when(mapper.insert(any(BusinessNumberAllocation.class))).thenThrow(new DuplicateKeyException("allocation collision")).thenReturn(1);
        assertTrue(service.next(context, BusinessDocumentType.INSPECTION_REPORT).matches("[0-9]{8}0002"));
        verify(transactions, times(2)).getTransaction(any());
        verify(transactions).rollback(any());
        verify(transactions).commit(any());
    }

    @Test void boundsContentionAndNeverCommitsFailedReservations() {
        when(mapper.insert(any(BusinessNumberAllocation.class))).thenThrow(new DuplicateKeyException("allocation collision"));
        assertThrows(ResourceConflictException.class, () -> service.next(context, BusinessDocumentType.DEVIATION));
        verify(transactions, times(20)).getTransaction(any());
        verify(transactions, times(20)).rollback(any());
        verify(transactions, never()).commit(any());
    }

    @Test void doesNotRetryUnrelatedDatabaseFailure() {
        when(mapper.insert(any(BusinessNumberAllocation.class))).thenThrow(new IllegalStateException("storage unavailable"));
        assertThrows(IllegalStateException.class, () -> service.next(context, BusinessDocumentType.EQUIPMENT_RUN));
        verify(transactions).getTransaction(any());
        verify(transactions).rollback(any());
        verify(transactions, never()).commit(any());
    }
}
