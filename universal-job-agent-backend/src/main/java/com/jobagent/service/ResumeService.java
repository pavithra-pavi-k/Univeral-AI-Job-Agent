
package com.jobagent.service;

import com.jobagent.entity.Resume;
import com.jobagent.entity.User;
import com.jobagent.repository.ResumeRepository;
import com.jobagent.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.ArrayList;

@Service
public class ResumeService {

    private static final long MAX_FILE_SIZE = 15L * 1024 * 1024;

    private final ResumeRepository resumeRepository;
    private final UserRepository userRepository;
    private final ResumeTextExtractor textExtractor;
    private final ResumeSkillExtractor skillExtractor;

    public ResumeService(
            ResumeRepository resumeRepository,
            UserRepository userRepository,
            ResumeTextExtractor textExtractor,
            ResumeSkillExtractor skillExtractor) {

        this.resumeRepository = resumeRepository;
        this.userRepository = userRepository;
        this.textExtractor = textExtractor;
        this.skillExtractor = skillExtractor;
    }

    @Transactional
    public Resume uploadResume(Long userId, MultipartFile file)
            throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select a resume file");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "Resume file must not exceed 15 MB");
        }

        String fileName = file.getOriginalFilename();

        if (fileName == null || fileName.isBlank()) {
            throw new IllegalArgumentException(
                    "Invalid resume filename");
        }

        fileName = fileName.replace("\\", "/");

        int lastSlash = fileName.lastIndexOf("/");

        if (lastSlash >= 0) {
            fileName = fileName.substring(lastSlash + 1);
        }

        fileName = fileName.trim();

        String lowerFileName = fileName.toLowerCase(Locale.ROOT);

        if (!(lowerFileName.endsWith(".pdf")
                || lowerFileName.endsWith(".docx"))) {
            throw new IllegalArgumentException(
                    "Only PDF and DOCX files are supported");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        String extractedText = textExtractor.extractText(file);

        if (extractedText == null || extractedText.isBlank()) {
            throw new IllegalArgumentException(
                    "No readable text found in the resume");
        }

        List<String> detectedSkills =
                skillExtractor.extractSkills(extractedText);

        List<Resume> matchingResumes =
                resumeRepository.findMatchingResumes(userId, fileName);

        Resume resume;

        if (matchingResumes.isEmpty()) {
            resume = new Resume();
        } else {
            resume = matchingResumes.get(0);
        }

        resume.setFileName(fileName);

        resume.setContentType(
                file.getContentType() != null
                        ? file.getContentType()
                        : "application/octet-stream");

        resume.setExtractedText(extractedText);

        resume.setSkills(String.join(", ", detectedSkills));

        resume.setFileData(file.getBytes());

        resume.setUser(user);

        resume.setUploadedAt(LocalDateTime.now());

        return resumeRepository.save(resume);
    }

    @Transactional(readOnly = true)
    public List<Resume> getUserResumes(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        return resumeRepository.findByUser(user);
    }

    @Transactional(readOnly = true)
    public Resume getResumeById(Long userId, Long resumeId) {

        return resumeRepository.findById(resumeId)
                .filter(resume ->
                        resume.getUser().getId().equals(userId))
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Resume not found for this user"));
    }

    // ==========================================
    // RESUME ANALYSIS
    // ==========================================

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> analyzeResume(
            Long userId, Long resumeId) {

        Resume resume = getResumeById(userId, resumeId);

        String text = resume.getExtractedText();

        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException(
                    "Resume does not contain readable text");
        }

        String lowerText = text.toLowerCase(Locale.ROOT);

        List<String> skills = skillExtractor.extractSkills(text);

        List<String> suggestions = new ArrayList<>();

        int score = 0;

        // 1. Skills section
        if (!skills.isEmpty()) {
            score += 25;
        } else {
            suggestions.add(
                    "Add a dedicated technical skills section.");
        }

        // 2. Education section
        if (lowerText.contains("education")
                || lowerText.contains("academic")) {
            score += 15;
        } else {
            suggestions.add(
                    "Add your educational qualifications.");
        }

        // 3. Projects section
        if (lowerText.contains("project")
                || lowerText.contains("projects")) {
            score += 15;
        } else {
            suggestions.add(
                    "Include relevant academic or personal projects.");
        }

        // 4. Experience or internship section
        if (lowerText.contains("experience")
                || lowerText.contains("internship")
                || lowerText.contains("intern")) {
            score += 15;
        } else {
            suggestions.add(
                    "Include internship, training or practical experience.");
        }

        // 5. Contact information
        if (lowerText.contains("@")
                && (lowerText.contains("phone")
                || lowerText.matches("(?s).*\\b\\d{10}\\b.*"))) {
            score += 10;
        } else {
            suggestions.add(
                    "Ensure your email address and phone number are included.");
        }

        // 6. Professional summary
        if (lowerText.contains("summary")
                || lowerText.contains("objective")
                || lowerText.contains("profile")) {
            score += 10;
        } else {
            suggestions.add(
                    "Add a short professional summary or career objective.");
        }

        // 7. Achievements
        if (lowerText.contains("achievement")
                || lowerText.contains("certification")
                || lowerText.contains("award")) {
            score += 10;
        } else {
            suggestions.add(
                    "Add relevant certifications, achievements or awards.");
        }

        score = Math.min(score, 100);

        String rating;

        if (score >= 80) {
            rating = "Excellent";
        } else if (score >= 60) {
            rating = "Good";
        } else if (score >= 40) {
            rating = "Needs Improvement";
        } else {
            rating = "Needs Significant Improvement";
        }

        if (suggestions.isEmpty()) {
            suggestions.add(
                    "Your resume covers all the evaluated sections. "
                            + "Continue improving it with measurable achievements.");
        }

        java.util.Map<String, Object> result =
                new java.util.LinkedHashMap<>();

        result.put("resumeId", resumeId);
        result.put("fileName", resume.getFileName());
        result.put("score", score);
        result.put("rating", rating);
        result.put("totalSkills", skills.size());
        result.put("skills", skills);
        result.put("suggestions", suggestions);
        result.put("analysisType", "Rule-based Resume Analysis");

        return result;
    }
}
