
package com.jobagent.repository;

import com.jobagent.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface JobRepository extends JpaRepository<Job, Long> {

    // Get all active vacancies
    List<Job> findByActiveTrue();

    // Find vacancies by company
    List<Job> findByCompanyNameContainingIgnoreCaseAndActiveTrue(
            String companyName
    );

    // Find vacancies by job title
    List<Job> findByTitleContainingIgnoreCaseAndActiveTrue(
            String title
    );

    // Find vacancies by location
    List<Job> findByLocationContainingIgnoreCaseAndActiveTrue(
            String location
    );

    // Find vacancies by official company career source
    List<Job> findBySourcePortalIgnoreCaseAndActiveTrue(
            String sourcePortal
    );

    // Find a vacancy by its external company job ID
    Optional<Job> findByExternalJobId(String externalJobId);

    // Find a vacancy by its original application URL
    Optional<Job> findByJobUrl(String jobUrl);

    // Find an active vacancy by external ID
    Optional<Job> findByExternalJobIdAndActiveTrue(
            String externalJobId
    );

    // Find an active vacancy by application URL
    Optional<Job> findByJobUrlAndActiveTrue(
            String jobUrl
    );
}
