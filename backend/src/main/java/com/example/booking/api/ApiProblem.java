package com.example.booking.api;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;

public final class ApiProblem {

  public static final String VALIDATION_FAILED = "validation_failed";
  public static final String MEETING_TYPE_NOT_FOUND = "meeting_type_not_found";

  private ApiProblem() {}

  public static ProblemDetail validationFailed(Map<String, String> errors) {
    ProblemDetail problem =
        ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Request validation failed");
    problem.setTitle("Validation failed");
    problem.setProperty("code", VALIDATION_FAILED);
    if (errors != null && !errors.isEmpty()) {
      problem.setProperty("errors", errors);
    }
    return problem;
  }

  public static ProblemDetail meetingTypeNotFound() {
    ProblemDetail problem =
        ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "Meeting type not found");
    problem.setTitle("Meeting type not found");
    problem.setProperty("code", MEETING_TYPE_NOT_FOUND);
    return problem;
  }

  public static ResponseEntity<ProblemDetail> response(ProblemDetail problem) {
    return ResponseEntity.status(problem.getStatus())
        .contentType(MediaType.APPLICATION_PROBLEM_JSON)
        .body(problem);
  }
}
