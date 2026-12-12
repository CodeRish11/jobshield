package com.jobshield.controller;

import com.jobshield.dto.CheckRequest;
import com.jobshield.dto.CheckResponse;
import com.jobshield.dto.ReportRequest;
import com.jobshield.dto.ReportResponse;
import com.jobshield.service.JobShieldService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * REST API layer.
 *
 * GET  /api/health              -> deployment health check
 * POST /api/checks              -> check a job offer, returns risk score
 * POST /api/reports             -> report a scam (status = PENDING)
 * GET  /api/reports/search?q=   -> search approved reports
 * POST /api/reports/{id}/approve-> admin approves a report (X-Admin-Key header)
 * GET  /api/stats               -> dashboard numbers
 */
@RestController
@RequestMapping("/api")
public class JobShieldController {

    private final JobShieldService service;

    // Secret key from environment variable ADMIN_KEY.
    // Simple protection for the admin action in v1; Spring Security + JWT
    // with an ADMIN role is the planned upgrade.
    @Value("${app.admin-key:change-me-admin-key}")
    private String adminKey;

    public JobShieldController(JobShieldService service) {
        this.service = service;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "app", "JobShield");
    }

    @PostMapping("/checks")
    public CheckResponse checkOffer(@Valid @RequestBody CheckRequest request) {
        return service.checkOffer(request);
    }

    @PostMapping("/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public ReportResponse createReport(@Valid @RequestBody ReportRequest request) {
        return service.createReport(request);
    }

    @GetMapping("/reports/search")
    public List<ReportResponse> searchReports(
            @RequestParam(required = false) String q) {
        return service.searchApprovedReports(q);
    }

    @PostMapping("/reports/{id}/approve")
    public ReportResponse approveReport(
            @PathVariable Long id,
            @RequestHeader(value = "X-Admin-Key", required = false) String key) {
        if (key == null || !key.equals(adminKey)) {
            throw new SecurityException("Invalid or missing admin key");
        }
        return service.approveReport(id);
    }

    @GetMapping("/stats")
    public Map<String, Long> stats() {
        return service.stats();
    }
}
