package com.hospital.mes.release.api;
import com.hospital.mes.common.api.ApiError;
import com.hospital.mes.common.trace.TraceIdProvider;
import org.springframework.core.annotation.Order;
import org.springframework.dao.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;
@RestControllerAdvice(basePackageClasses=FinishedReleaseController.class) @Order(-20)
public class ReleaseExceptionAdvice {
 private final TraceIdProvider traces;
 public ReleaseExceptionAdvice(TraceIdProvider traces){this.traces=traces;}
 @ExceptionHandler(HttpMessageNotReadableException.class)
 public ResponseEntity<ApiError> unreadable(HttpMessageNotReadableException e){return ResponseEntity.badRequest().body(ApiError.of(traces.currentTraceId(),"VALIDATION_ERROR","Malformed request payload"));}
 @ExceptionHandler({DuplicateKeyException.class,PessimisticLockingFailureException.class})
 public ResponseEntity<ApiError> conflict(Exception e){return ResponseEntity.status(409).body(ApiError.of(traces.currentTraceId(),"RESOURCE_CONFLICT","Release record conflict; reload and retry"));}
 @ExceptionHandler(DataIntegrityViolationException.class)
 public ResponseEntity<ApiError> integrity(DataIntegrityViolationException e){return ResponseEntity.badRequest().body(ApiError.of(traces.currentTraceId(),"VALIDATION_ERROR","Invalid release reference or constraint"));}
}
