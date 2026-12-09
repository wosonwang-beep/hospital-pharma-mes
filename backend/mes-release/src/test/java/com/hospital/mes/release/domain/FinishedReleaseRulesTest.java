package com.hospital.mes.release.domain;
import com.hospital.mes.common.exception.ResourceConflictException;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
class FinishedReleaseRulesTest {
 @Test void rejectsNoOpSupersessionWithSameDecision() {
  assertThatThrownBy(()->FinishedReleaseRules.resultingBatchStatus("QA_RELEASED","RELEASED",true))
   .isInstanceOfSatisfying(ResourceConflictException.class,ex->assertThat(ex.code()).isEqualTo("FINISHED_RELEASE_STATE_CONFLICT"));
  assertThatThrownBy(()->FinishedReleaseRules.resultingBatchStatus("REJECTED","REJECTED",true))
   .isInstanceOfSatisfying(ResourceConflictException.class,ex->assertThat(ex.code()).isEqualTo("FINISHED_RELEASE_STATE_CONFLICT"));
 }
 @Test void allowsValidSupersedingTransition() {
  assertThat(FinishedReleaseRules.resultingBatchStatus("QA_RELEASED","REJECTED",true)).isEqualTo("REJECTED");
  assertThat(FinishedReleaseRules.resultingBatchStatus("REJECTED","RELEASED",true)).isEqualTo("QA_RELEASED");
  assertThat(FinishedReleaseRules.resultingBatchStatus("PENDING_QA","RELEASED",false)).isEqualTo("QA_RELEASED");
 }
}
