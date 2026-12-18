
package com.jobagent.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class HealthController {

    @GetMapping("/")
    public Map<String, String> home() {
        return Map.of(
                "status", "success",
                "message", "Welcome to Universal AI Job Agent Backend!"
        );
    }

    @GetMapping("/api/health")
    public Map<String, String> checkHealth() {
        return Map.of(
                "status", "success",
                "message", "Universal AI Job Agent Backend is running!"
        );
    }
}
