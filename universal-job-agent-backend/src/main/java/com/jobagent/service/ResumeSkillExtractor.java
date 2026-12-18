
package com.jobagent.service;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class ResumeSkillExtractor {

    private static final List<String> SKILLS = List.of(
            "Java",
            "Python",
            "C",
            "C++",
            "C#",
            "JavaScript",
            "TypeScript",
            "HTML",
            "CSS",
            "React",
            "Angular",
            "Node.js",
            "Spring Boot",
            "Spring",
            "Hibernate",
            "JDBC",
            "JPA",
            "SQL",
            "MySQL",
            "PostgreSQL",
            "MongoDB",
            "Oracle",
            "Django",
            "Flask",
            "REST API",
            "Git",
            "GitHub",
            "Maven",
            "Gradle",
            "Docker",
            "Kubernetes",
            "AWS",
            "Azure",
            "Linux",
            "Windows",
            "Data Structures",
            "Algorithms",
            "Machine Learning",
            "Deep Learning",
            "Artificial Intelligence",
            "NLP",
            "TensorFlow",
            "PyTorch",
            "Pandas",
            "NumPy",
            "Scikit-learn",
            "Power BI",
            "Excel",
            "Tableau",
            "Networking",
            "DNS",
            "DHCP",
            "Active Directory",
            "Microsoft 365"
    );

    public List<String> extractSkills(String resumeText) {

        Set<String> detectedSkills = new LinkedHashSet<>();

        if (resumeText == null || resumeText.isBlank()) {
            return new ArrayList<>();
        }

        String text = resumeText.toLowerCase(Locale.ROOT);

        for (String skill : SKILLS) {

            String skillToFind = skill.toLowerCase(Locale.ROOT);

            String regex = "(?<![a-z0-9+#])"
                    + java.util.regex.Pattern.quote(skillToFind)
                    + "(?![a-z0-9+#])";

            if (java.util.regex.Pattern.compile(regex).matcher(text).find()) {
                detectedSkills.add(skill);
            }
        }

        return new ArrayList<>(detectedSkills);
    }
}
