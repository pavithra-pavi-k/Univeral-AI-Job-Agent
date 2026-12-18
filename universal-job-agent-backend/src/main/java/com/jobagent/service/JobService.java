
package com.jobagent.service;

import com.jobagent.entity.Job;
import com.jobagent.repository.JobRepository;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
public class JobService {

    private final JobRepository jobRepository;

    // Supported official company career sources
    private static final Set<String> SUPPORTED_COMPANIES = Set.of(
            "Infosys",
            "TCS",
            "Wipro",
            "Accenture",
            "Amazon",
            "Microsoft"
    );

    public JobService(JobRepository jobRepository) {
        this.jobRepository = jobRepository;
    }

    // Get all active jobs
    public List<Job> getAllJobs() {
        return jobRepository.findByActiveTrue();
    }

    // Get jobs from a particular company
    public List<Job> getJobsByCompany(String companyName) {
        validateCompany(companyName);

        return jobRepository
                .findByCompanyNameContainingIgnoreCaseAndActiveTrue(
                        companyName.trim()
                );
    }

    // Get jobs from a particular source
    public List<Job> getJobsBySource(String source) {
        validateCompany(source);

        return jobRepository
                .findBySourcePortalIgnoreCaseAndActiveTrue(source.trim());
    }

    // Get job by ID
    public Optional<Job> getJobById(Long id) {
        return jobRepository.findById(id)
                .filter(Job::isActive);
    }

    // Search jobs by title
    public List<Job> searchByTitle(String title) {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Job title is required");
        }

        return jobRepository
                .findByTitleContainingIgnoreCaseAndActiveTrue(title.trim());
    }

    // Search jobs by company
    public List<Job> searchByCompany(String company) {
        if (company == null || company.isBlank()) {
            throw new IllegalArgumentException("Company name is required");
        }

        return jobRepository
                .findByCompanyNameContainingIgnoreCaseAndActiveTrue(
                        company.trim()
                );
    }

    // Search jobs by location
    public List<Job> searchByLocation(String location) {
        if (location == null || location.isBlank()) {
            throw new IllegalArgumentException("Location is required");
        }

        return jobRepository
                .findByLocationContainingIgnoreCaseAndActiveTrue(
                        location.trim()
                );
    }

    // Validate supported company
    private void validateCompany(String company) {
        if (company == null || company.isBlank()) {
            throw new IllegalArgumentException(
                    "Company name is required"
            );
        }

        boolean supported = SUPPORTED_COMPANIES.stream()
                .anyMatch(name ->
                        name.equalsIgnoreCase(company.trim())
                );

        if (!supported) {
            throw new IllegalArgumentException(
                    "Unsupported company. Supported companies: "
                            + String.join(", ", SUPPORTED_COMPANIES)
            );
        }
    }

    // Save a verified official company vacancy
    public Job saveJob(Job job) {

        if (job == null) {
            throw new IllegalArgumentException("Job details are required");
        }

        if (job.getTitle() == null || job.getTitle().isBlank()) {
            throw new IllegalArgumentException("Job title is required");
        }

        if (job.getCompanyName() == null ||
                job.getCompanyName().isBlank()) {
            throw new IllegalArgumentException("Company name is required");
        }

        if (job.getJobUrl() == null || job.getJobUrl().isBlank()) {
            throw new IllegalArgumentException(
                    "Original job application URL is required"
            );
        }

        validateCompany(job.getCompanyName());

        // Normalize company name
        String companyName = SUPPORTED_COMPANIES.stream()
                .filter(name -> name.equalsIgnoreCase(
                        job.getCompanyName().trim()
                ))
                .findFirst()
                .orElseThrow();

        job.setCompanyName(companyName);

        // Validate official company domain
        if (!isOfficialJobUrl(companyName, job.getJobUrl())) {
            throw new IllegalArgumentException(
                    "Job URL must belong to the official company career website"
            );
        }

        // Prevent duplicate external vacancy IDs
        if (job.getExternalJobId() != null &&
                !job.getExternalJobId().isBlank()) {

            boolean duplicate = jobRepository
                    .findByExternalJobId(job.getExternalJobId().trim())
                    .filter(Job::isActive)
                    .isPresent();

            if (duplicate) {
                throw new IllegalArgumentException(
                        "This vacancy already exists"
                );
            }
        }

        // Prevent duplicate vacancy URLs
        boolean duplicateUrl = jobRepository
                .findByJobUrl(job.getJobUrl().trim())
                .filter(Job::isActive)
                .isPresent();

        if (duplicateUrl) {
            throw new IllegalArgumentException(
                    "A vacancy with this application URL already exists"
            );
        }

        job.setJobUrl(job.getJobUrl().trim());
        job.setSourcePortal(companyName);
        job.setActive(true);

        return jobRepository.save(job);
    }

    // Validate HTTPS and official company domain
    private boolean isOfficialJobUrl(String company, String jobUrl) {

        try {
            URI uri = URI.create(jobUrl.trim());

            if (!"https".equalsIgnoreCase(uri.getScheme())) {
                return false;
            }

            if (uri.getUserInfo() != null || uri.getPort() != -1) {
                return false;
            }

            String host = uri.getHost();

            if (host == null) {
                return false;
            }

            host = host.toLowerCase();

            String allowedDomain = switch (company.toLowerCase()) {
                case "infosys" -> "infosys.com";
                case "tcs" -> "tcs.com";
                case "wipro" -> "wipro.com";
                case "accenture" -> "accenture.com";
                case "amazon" -> "amazon.jobs";
                case "microsoft" -> "microsoft.com";
                default -> null;
            };

            if (allowedDomain == null) {
                return false;
            }

            return host.equals(allowedDomain)
                    || host.endsWith("." + allowedDomain);

        } catch (IllegalArgumentException exception) {
            return false;
        }
    }

    // Deactivate a job
    public boolean deactivateJob(Long id) {

        Optional<Job> optionalJob = jobRepository.findById(id);

        if (optionalJob.isEmpty()) {
            return false;
        }

        Job job = optionalJob.get();
        job.setActive(false);

        jobRepository.save(job);

        return true;
    }
}
