
package com.jobagent.controller;

import com.jobagent.entity.JobApplication;
import com.jobagent.service.JobApplicationService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "http://localhost:5173")
public class JobApplicationController {

    private final JobApplicationService applicationService;

    public JobApplicationController(
            JobApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    private boolean isOwner(Long requestedUserId, Jwt jwt) {
        Object claim = jwt.getClaim("userId");

        if (!(claim instanceof Number)) {
            return false;
        }

        return requestedUserId.equals(((Number) claim).longValue());
    }

    private ResponseEntity<Map<String, String>> forbiddenResponse() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                Map.of(
                        "status", "error",
                        "message", "You cannot access another user's applications"
                )
        );
    }

    // 1. Get all applications for a user
    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getApplications(
            @PathVariable Long userId,
            @AuthenticationPrincipal Jwt jwt) {

        if (!isOwner(userId, jwt)) {
            return forbiddenResponse();
        }

        List<ApplicationResponse> applications =
                applicationService.getApplications(userId)
                        .stream()
                        .map(this::toResponse)
                        .toList();

        return ResponseEntity.ok(applications);
    }

    // 2. Add a new application
    @PostMapping("/user/{userId}")
    public ResponseEntity<?> addApplication(
            @PathVariable Long userId,
            @RequestBody ApplicationRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        if (!isOwner(userId, jwt)) {
            return forbiddenResponse();
        }

        JobApplication application = new JobApplication();
        updateEntity(application, request);

        JobApplication saved =
                applicationService.addApplication(userId, application);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toResponse(saved));
    }

    // 3. Update an application
    @PutMapping("/user/{userId}/{applicationId}")
    public ResponseEntity<?> updateApplication(
            @PathVariable Long userId,
            @PathVariable Long applicationId,
            @RequestBody ApplicationRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        if (!isOwner(userId, jwt)) {
            return forbiddenResponse();
        }

        JobApplication application = new JobApplication();
        updateEntity(application, request);

        JobApplication updated =
                applicationService.updateApplication(
                        userId, applicationId, application);

        return ResponseEntity.ok(toResponse(updated));
    }

    // 4. Delete an application
    @DeleteMapping("/user/{userId}/{applicationId}")
    public ResponseEntity<?> deleteApplication(
            @PathVariable Long userId,
            @PathVariable Long applicationId,
            @AuthenticationPrincipal Jwt jwt) {

        if (!isOwner(userId, jwt)) {
            return forbiddenResponse();
        }

        applicationService.deleteApplication(userId, applicationId);

        return ResponseEntity.noContent().build();
    }

    private void updateEntity(
            JobApplication application,
            ApplicationRequest request) {

        application.setCompanyName(request.companyName);
        application.setJobTitle(request.jobTitle);
        application.setJobLocation(request.jobLocation);
        application.setJobType(request.jobType);
        application.setJobUrl(request.jobUrl);
        application.setAppliedDate(request.appliedDate);
        application.setStatus(request.status);
        application.setNotes(request.notes);
    }

    private ApplicationResponse toResponse(
            JobApplication application) {

        ApplicationResponse response = new ApplicationResponse();

        response.applicationId = application.getApplicationId();
        response.companyName = application.getCompanyName();
        response.jobTitle = application.getJobTitle();
        response.jobLocation = application.getJobLocation();
        response.jobType = application.getJobType();
        response.jobUrl = application.getJobUrl();
        response.appliedDate = application.getAppliedDate();
        response.status = application.getStatus();
        response.notes = application.getNotes();
        response.createdAt = application.getCreatedAt();
        response.updatedAt = application.getUpdatedAt();

        return response;
    }

    public static class ApplicationRequest {
        public String companyName;
        public String jobTitle;
        public String jobLocation;
        public String jobType;
        public String jobUrl;
        public LocalDate appliedDate;
        public String status;
        public String notes;
    }

    public static class ApplicationResponse {
        public Long applicationId;
        public String companyName;
        public String jobTitle;
        public String jobLocation;
        public String jobType;
        public String jobUrl;
        public LocalDate appliedDate;
        public String status;
        public String notes;
        public LocalDateTime createdAt;
        public LocalDateTime updatedAt;
    }
}
