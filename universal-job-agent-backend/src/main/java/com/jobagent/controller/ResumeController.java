
package com.jobagent.controller;

import com.jobagent.entity.Resume;
import com.jobagent.service.ResumeService;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/resumes")
@CrossOrigin(origins = "http://localhost:5173")
public class ResumeController {

    private final ResumeService resumeService;

    public ResumeController(ResumeService resumeService) {
        this.resumeService = resumeService;
    }

    private Long getAuthenticatedUserId(Jwt jwt) {
        Object userIdClaim = jwt.getClaim("userId");

        if (!(userIdClaim instanceof Number)) {
            throw new IllegalArgumentException("Invalid authentication token");
        }

        return ((Number) userIdClaim).longValue();
    }

    private boolean isOwner(Long requestedUserId, Jwt jwt) {
        return requestedUserId.equals(getAuthenticatedUserId(jwt));
    }

    // 1. Upload resume
    @PostMapping("/upload")
    public ResponseEntity<?> uploadResume(
            @RequestParam("userId") Long userId,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal Jwt jwt) {

        if (!isOwner(userId, jwt)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                    Map.of("status", "error",
                            "message", "You cannot upload a resume for another user")
            );
        }

        try {
            Resume resume = resumeService.uploadResume(userId, file);

            return ResponseEntity.status(HttpStatus.CREATED).body(
                    Map.of(
                            "status", "success",
                            "message", "Resume uploaded successfully",
                            "resumeId", resume.getId(),
                            "fileName", resume.getFileName(),
                            "skills", resume.getSkills() == null ? "" : resume.getSkills()
                    )
            );

        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(
                    Map.of("status", "error", "message", exception.getMessage())
            );

        } catch (IOException exception) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(
                    Map.of("status", "error", "message", "Unable to read the resume file")
            );
        }
    }

    // 2. Get resumes belonging to the authenticated user
    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getUserResumes(
            @PathVariable Long userId,
            @AuthenticationPrincipal Jwt jwt) {

        if (!isOwner(userId, jwt)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                    Map.of("status", "error",
                            "message", "You cannot access another user's resumes")
            );
        }

        try {
            List<Resume> resumes = resumeService.getUserResumes(userId);

            List<Map<String, Object>> response = resumes.stream()
                    .map(resume -> Map.<String, Object>of(
                            "resumeId", resume.getId(),
                            "fileName", resume.getFileName(),
                            "contentType", resume.getContentType() == null
                                    ? "application/octet-stream"
                                    : resume.getContentType(),
                            "skills", resume.getSkills() == null
                                    ? "" : resume.getSkills(),
                            "uploadedAt", resume.getUploadedAt().toString()
                    ))
                    .toList();

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(
                    Map.of("status", "error", "message", exception.getMessage())
            );
        }
    }

    // 3. Analyze resume
    @GetMapping("/{userId}/{resumeId}/analyze")
    public ResponseEntity<?> analyzeResume(
            @PathVariable Long userId,
            @PathVariable Long resumeId,
            @AuthenticationPrincipal Jwt jwt) {

        if (!isOwner(userId, jwt)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                    Map.of("status", "error",
                            "message", "You cannot analyze another user's resume")
            );
        }

        try {
            Map<String, Object> analysis =
                    resumeService.analyzeResume(userId, resumeId);

            return ResponseEntity.ok(
                    Map.of(
                            "status", "success",
                            "message", "Resume analyzed successfully",
                            "analysis", analysis
                    )
            );

        } catch (IllegalArgumentException exception) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
                    Map.of("status", "error", "message", exception.getMessage())
            );
        }
    }

    // 4. View resume
    @GetMapping("/{userId}/{resumeId}/view")
    public ResponseEntity<?> viewResume(
            @PathVariable Long userId,
            @PathVariable Long resumeId,
            @AuthenticationPrincipal Jwt jwt) {

        if (!isOwner(userId, jwt)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                    Map.of("status", "error",
                            "message", "You cannot view another user's resume")
            );
        }

        return getResumeFile(userId, resumeId, false);
    }

    // 5. Download resume
    @GetMapping("/{userId}/{resumeId}/download")
    public ResponseEntity<?> downloadResume(
            @PathVariable Long userId,
            @PathVariable Long resumeId,
            @AuthenticationPrincipal Jwt jwt) {

        if (!isOwner(userId, jwt)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                    Map.of("status", "error",
                            "message", "You cannot download another user's resume")
            );
        }

        return getResumeFile(userId, resumeId, true);
    }

    // Shared method for viewing and downloading
    private ResponseEntity<?> getResumeFile(
            Long userId,
            Long resumeId,
            boolean download) {

        try {
            Resume resume = resumeService.getResumeById(userId, resumeId);
            byte[] fileData = resume.getFileData();

            if (fileData == null || fileData.length == 0) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
                        Map.of(
                                "status", "error",
                                "message", "Original file is not available. Please upload the resume again."
                        )
                );
            }

            MediaType mediaType;

            try {
                mediaType = MediaType.parseMediaType(resume.getContentType());
            } catch (Exception exception) {
                mediaType = MediaType.APPLICATION_OCTET_STREAM;
            }

            ContentDisposition disposition = download
                    ? ContentDisposition.attachment()
                    .filename(resume.getFileName(), StandardCharsets.UTF_8)
                    .build()
                    : ContentDisposition.inline()
                    .filename(resume.getFileName(), StandardCharsets.UTF_8)
                    .build();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(mediaType);
            headers.setContentDisposition(disposition);
            headers.setContentLength(fileData.length);
            headers.set("X-Content-Type-Options", "nosniff");

            return new ResponseEntity<>(
                    fileData,
                    headers,
                    HttpStatus.OK
            );

        } catch (IllegalArgumentException exception) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
                    Map.of("status", "error", "message", exception.getMessage())
            );
        }
    }
}
