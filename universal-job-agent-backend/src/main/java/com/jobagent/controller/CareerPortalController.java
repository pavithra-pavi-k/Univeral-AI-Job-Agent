
package com.jobagent.controller;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/career-portals")
@CrossOrigin(origins = "http://localhost:5173")
public class CareerPortalController {

    @GetMapping
    public List<Map<String, String>> getCareerPortals() {

        return List.of(

                Map.of(
                        "companyName", "Infosys",
                        "careerUrl", "https://career.infosys.com/",
                        "country", "India"
                ),

                Map.of(
                        "companyName", "TCS",
                        "careerUrl", "https://www.tcs.com/careers",
                        "country", "India"
                ),

                Map.of(
                        "companyName", "Wipro",
                        "careerUrl", "https://careers.wipro.com/",
                        "country", "India"
                ),

                Map.of(
                        "companyName", "Accenture",
                        "careerUrl", "https://www.accenture.com/in-en/careers/jobsearch",
                        "country", "India"
                ),

                Map.of(
                        "companyName", "Amazon",
                        "careerUrl", "https://www.amazon.jobs/en/",
                        "country", "India"
                ),

                Map.of(
                        "companyName", "Microsoft",
                        "careerUrl", "https://jobs.careers.microsoft.com/",
                        "country", "India"
                )
        );
    }
}
