
package com.jobagent.controller;

import com.jobagent.entity.Job;
import com.jobagent.service.JobService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/jobs")
@CrossOrigin(origins = "http://localhost:5173")
public class JobController {

    private final JobService jobService;

    public JobController(JobService jobService) {
        this.jobService = jobService;
    }

    // GET: Retrieve all active vacancies
    // URL: GET /api/jobs
    @GetMapping
    public ResponseEntity<List<Job>> getAllJobs() {

        return ResponseEntity.ok(jobService.getAllJobs());
    }

    // GET: Retrieve vacancies from a particular company
    // URL: GET /api/jobs/company/Infosys
    @GetMapping("/company/{companyName}")
    public ResponseEntity<?> getJobsByCompany(
            @PathVariable String companyName) {

        try {
            return ResponseEntity.ok(
                    jobService.getJobsByCompany(companyName)
            );

        } catch (IllegalArgumentException exception) {
            return badRequest(exception.getMessage());
        }
    }

    // GET: Retrieve vacancies by official company source
    // URL: GET /api/jobs/source/TCS
    @GetMapping("/source/{source}")
    public ResponseEntity<?> getJobsBySource(
            @PathVariable String source) {

        try {
            return ResponseEntity.ok(
                    jobService.getJobsBySource(source)
            );

        } catch (IllegalArgumentException exception) {
            return badRequest(exception.getMessage());
        }
    }

    // GET: Retrieve vacancy by ID
    // URL: GET /api/jobs/1
    @GetMapping("/{id}")
    public ResponseEntity<?> getJobById(
            @PathVariable Long id) {

        if (id == null || id <= 0) {
            return badRequest("Invalid job ID");
        }

        return jobService.getJobById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity
                        .status(HttpStatus.NOT_FOUND)
                        .body(Map.of(
                                "message",
                                "Job not found"
                        )));
    }

    // GET: Search vacancies by job title
    // URL: GET /api/jobs/search/title?title=Software Engineer
    @GetMapping("/search/title")
    public ResponseEntity<?> searchByTitle(
            @RequestParam String title) {

        try {
            return ResponseEntity.ok(
                    jobService.searchByTitle(title)
            );

        } catch (IllegalArgumentException exception) {
            return badRequest(exception.getMessage());
        }
    }

    // GET: Search vacancies by company
    // URL: GET /api/jobs/search/company?company=Infosys
    @GetMapping("/search/company")
    public ResponseEntity<?> searchByCompany(
            @RequestParam String company) {

        try {
            return ResponseEntity.ok(
                    jobService.searchByCompany(company)
            );

        } catch (IllegalArgumentException exception) {
            return badRequest(exception.getMessage());
        }
    }

    // GET: Search vacancies by location
    // URL: GET /api/jobs/search/location?location=Bengaluru
    @GetMapping("/search/location")
    public ResponseEntity<?> searchByLocation(
            @RequestParam String location) {

        try {
            return ResponseEntity.ok(
                    jobService.searchByLocation(location)
            );

        } catch (IllegalArgumentException exception) {
            return badRequest(exception.getMessage());
        }
    }

    // POST: Save a verified official company vacancy
    // URL: POST /api/jobs
    @PostMapping
    public ResponseEntity<?> saveJob(@RequestBody Job job) {

        try {
            Job savedJob = jobService.saveJob(job);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(savedJob);

        } catch (IllegalArgumentException exception) {

            return badRequest(exception.getMessage());
        }
    }

    // DELETE: Deactivate a vacancy
    // URL: DELETE /api/jobs/1
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deactivateJob(
            @PathVariable Long id) {

        if (id == null || id <= 0) {
            return badRequest("Invalid job ID");
        }

        boolean deleted = jobService.deactivateJob(id);

        if (!deleted) {
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(Map.of(
                            "message",
                            "Job not found"
                    ));
        }

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Job deactivated successfully"
                )
        );
    }

    // Common bad request response
    private ResponseEntity<Map<String, String>> badRequest(
            String message) {

        return ResponseEntity
                .badRequest()
                .body(Map.of("message", message));
    }
}
