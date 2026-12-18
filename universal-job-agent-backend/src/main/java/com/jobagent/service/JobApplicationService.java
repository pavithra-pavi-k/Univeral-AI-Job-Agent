
package com.jobagent.service;

import com.jobagent.entity.JobApplication;
import com.jobagent.entity.User;
import com.jobagent.repository.JobApplicationRepository;
import com.jobagent.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class JobApplicationService {

    private final JobApplicationRepository applicationRepository;
    private final UserRepository userRepository;

    public JobApplicationService(
            JobApplicationRepository applicationRepository,
            UserRepository userRepository) {
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
    }

    public List<JobApplication> getApplications(Long userId) {
        return applicationRepository
                .findByUser_IdOrderByCreatedAtDesc(userId);
    }

    public JobApplication getApplication(
            Long userId, Long applicationId) {

        return applicationRepository.findById(applicationId)
                .filter(app ->
                        app.getUser().getId().equals(userId))
                .orElseThrow(() ->
                        new RuntimeException("Application not found"));
    }

    public JobApplication addApplication(
            Long userId, JobApplication application) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        application.setUser(user);

        if (application.getStatus() == null ||
                application.getStatus().isBlank()) {
            application.setStatus("Applied");
        }

        return applicationRepository.save(application);
    }

    public JobApplication updateApplication(
            Long userId,
            Long applicationId,
            JobApplication updatedApplication) {

        JobApplication existing =
                getApplication(userId, applicationId);

        existing.setCompanyName(updatedApplication.getCompanyName());
        existing.setJobTitle(updatedApplication.getJobTitle());
        existing.setJobLocation(updatedApplication.getJobLocation());
        existing.setJobType(updatedApplication.getJobType());
        existing.setJobUrl(updatedApplication.getJobUrl());
        existing.setAppliedDate(updatedApplication.getAppliedDate());
        existing.setStatus(updatedApplication.getStatus());
        existing.setNotes(updatedApplication.getNotes());

        return applicationRepository.save(existing);
    }

    @Transactional
    public void deleteApplication(Long userId, Long applicationId) {

        JobApplication application =
                getApplication(userId, applicationId);

        applicationRepository.delete(application);
    }
}
