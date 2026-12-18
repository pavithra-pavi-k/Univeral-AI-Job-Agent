
package com.jobagent.repository;

import com.jobagent.entity.Resume;
import com.jobagent.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ResumeRepository extends JpaRepository<Resume, Long> {

    List<Resume> findByUser(User user);

    List<Resume> findByUserId(Long userId);

    // Find resumes belonging to the same user with the same filename.
    // Ignore uppercase/lowercase differences and surrounding spaces.
    @Query("""
            SELECT r
            FROM Resume r
            WHERE r.user.id = :userId
            AND LOWER(TRIM(r.fileName)) = LOWER(TRIM(:fileName))
            ORDER BY r.id ASC
            """)
    List<Resume> findMatchingResumes(
            @Param("userId") Long userId,
            @Param("fileName") String fileName
    );
}
