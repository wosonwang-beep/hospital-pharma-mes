package com.hospital.mes.wms.application;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.hospital.mes.wms.infrastructure.MaterialIssueItemEntity;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

/** In-memory potassium chloride allocation projection; no persistence or quality decision. */
class WmsIssueProjectionTest {
 private final WmsViews views = new WmsViews(new ObjectMapper().findAndRegisterModules());

 @Test void prescriptionAllocationCanBeReadWithTheSameRecipeIdentityUsedByCommands() {
  MaterialIssueItemEntity item = potassiumChlorideAllocation();
  item.setPrescriptionItemId(701L);
  ObjectNode result = views.view(item);
  assertThat(result.path("formulaItemId").asText()).isEqualTo("701");
  assertThat(result.path("prescriptionItemId").asText()).isEqualTo("701");
  assertThat(result.path("recipeItemId").asText()).isEqualTo("701");
  assertThat(result.path("issuedQty").asText()).isEqualTo("100.000000");
  assertThat(result.path("materialLotId").asText()).isEqualTo("17");
  assertThat(item.getFormulaItemId()).isNull();
 }

 @Test void legacyFormulaAllocationKeepsItsOriginalIdentityAndDecimalQuantity() {
  MaterialIssueItemEntity item = potassiumChlorideAllocation();
  item.setFormulaItemId(602L);
  ObjectNode result = views.view(item);
  assertThat(result.path("formulaItemId").asText()).isEqualTo("602");
  assertThat(result.path("recipeItemId").asText()).isEqualTo("602");
  assertThat(result.path("issuedQty").asText()).isEqualTo("100.000000");
  assertThat(result.hasNonNull("prescriptionItemId")).isFalse();
  assertThat(result.has("orgId")).isFalse();
 }

 private static MaterialIssueItemEntity potassiumChlorideAllocation() {
  MaterialIssueItemEntity item = new MaterialIssueItemEntity();
  item.setId(199L);
  item.setOrgId(1L);
  item.setIssueId(205L);
  item.setMaterialRequestItemId(801L);
  item.setMaterialLotId(17L);
  item.setIssuedQty(new BigDecimal("100.000000"));
  item.setUnitId(1L);
  item.setVersionNo(0L);
  item.setCreatedBy(11556L);
  item.setUpdatedBy(11556L);
  item.setCreatedAt(LocalDateTime.of(2026, 12, 12, 9, 20));
  item.setUpdatedAt(item.getCreatedAt());
  return item;
 }
}
