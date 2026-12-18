
package com.jobagent.repository;

import com.jobagent.entity.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobApplicationRepository
        extends JpaRepository<JobApplication, Long> {

    List<JobApplication> findByUser_IdOrderByCreatedAtDesc(Long id);

    List<JobApplication> findByUser_IdAndStatus(Long id, String status);
}
