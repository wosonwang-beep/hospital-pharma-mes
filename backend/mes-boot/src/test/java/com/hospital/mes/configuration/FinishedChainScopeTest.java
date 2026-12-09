package com.hospital.mes.configuration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hospital.mes.audit.application.CurrentPlatformContext;
import com.hospital.mes.audit.application.CurrentPlatformContextResolver;
import com.hospital.mes.execution.application.ExecutionQueryService;
import com.hospital.mes.execution.application.ProductionQuantityService;
import com.hospital.mes.masterdata.application.MasterMutation;
import com.hospital.mes.production.application.ProductionQueryService;
import com.hospital.mes.production.infrastructure.ProductionStore;
import com.hospital.mes.qms.application.FinishedInspectionService;
import com.hospital.mes.qms.application.ProductionQualityService;
import com.hospital.mes.release.application.FinishedDecisionQuery;
import com.hospital.mes.wms.application.FinishedGoodsService;
import com.hospital.mes.wms.application.WmsQueryService;
import java.util.NoSuchElementException;
import java.util.Set;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/** No database or synthetic business facts: verifies the existing query boundaries. */
class FinishedChainScopeTest {
    final ObjectMapper json=new ObjectMapper();
    final ProductionQueryService production=mock(ProductionQueryService.class);
    final CurrentPlatformContextResolver contexts=mock(CurrentPlatformContextResolver.class);
    final MasterMutation mutations=mock(MasterMutation.class);
    final FinishedGoodsService goods=mock(FinishedGoodsService.class);
    final FinishedInspectionService inspection=mock(FinishedInspectionService.class);
    final ProductionQualityService quality=mock(ProductionQualityService.class);
    final FinishedDecisionQuery decisions=mock(FinishedDecisionQuery.class);
    final ProductionQuantityService quantities=mock(ProductionQuantityService.class);
    final ExecutionQueryService execution=mock(ExecutionQueryService.class);
    final FinishedChainQuery query=new FinishedChainQuery(mock(WmsQueryService.class),goods,inspection,quality,production,quantities,mock(ProductionStore.class),decisions,execution,contexts,json,mutations);
    CurrentPlatformContext context(long org){return new CurrentPlatformContext(org,11556,Set.of(),Set.of("wms:inventory:view"),"scope-probe","scope-request");}
    @Test void inventoryPermissionDoesNotExposeRestrictedSourceSections(){
        when(contexts.current()).thenReturn(context(1));
        when(production.batchFact(1,655)).thenReturn(json.createObjectNode().put("id","655").put("productionSchemaVersion",2));
        var result=query.forBatch(1,655);
        assertEquals("NOT_AUTHORIZED",result.path("access").path("decisions").asText());
        assertEquals("NOT_AUTHORIZED",result.path("access").path("finishedQuality").asText());
        assertFalse(result.has("production"));
        assertFalse(result.has("decisions"));
        verifyNoInteractions(inspection,quality,decisions,quantities,execution);
        verify(goods,never()).inboundFactsForBatch(anyLong(),anyLong());
        verify(goods,never()).shipmentFactsForBatch(anyLong(),anyLong());
    }
    @Test void mismatchedOrganizationCannotReturnTheChain(){
        when(contexts.current()).thenReturn(context(2));
        when(production.batchFact(1,655)).thenReturn(json.createObjectNode().put("productionSchemaVersion",2));
        assertThrows(NoSuchElementException.class,()->query.forBatch(1,655));
        verifyNoInteractions(goods,inspection,quality,decisions,quantities,execution);
    }
    @Test void publicReadUsesAuthenticatedOrganizationAndExistingPermission(){
        when(mutations.context("wms:inventory:view")).thenReturn(context(2));
        when(contexts.current()).thenReturn(context(2));
        when(production.batchFact(2,655)).thenReturn(json.createObjectNode().put("productionSchemaVersion",2));
        query.getBatch("655");
        verify(production).batchFact(2,655);
        verify(production,never()).batchFact(1,655);
    }
}
