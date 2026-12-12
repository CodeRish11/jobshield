package com.jobshield.service;

import com.jobshield.dto.CheckRequest;
import com.jobshield.dto.CheckResponse;
import com.jobshield.dto.ReportRequest;
import com.jobshield.dto.ReportResponse;
import com.jobshield.entity.ScamCheck;
import com.jobshield.entity.ScamReport;
import com.jobshield.repository.ScamCheckRepository;
import com.jobshield.repository.ScamReportRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

/**
 * Business logic layer. Controllers stay thin: they only receive the
 * request and return the response. All real work happens here.
 */
@Service
public class JobShieldService {

    private final ScoringService scoringService;
    private final ScamCheckRepository checkRepository;
    private final ScamReportRepository reportRepository;

    // Constructor injection: Spring automatically passes the objects.
    // This is the recommended way to use Dependency Injection.
    public JobShieldService(ScoringService scoringService,
                            ScamCheckRepository checkRepository,
                            ScamReportRepository reportRepository) {
        this.scoringService = scoringService;
        this.checkRepository = checkRepository;
        this.reportRepository = reportRepository;
    }

    public CheckResponse checkOffer(CheckRequest request) {
        boolean alreadyReported = isAlreadyReported(request.contactPhone(), request.contactEmail());

        ScoringService.ScoreResult result = scoringService.score(request, alreadyReported);

        ScamCheck saved = checkRepository.save(new ScamCheck(
                request.companyName(),
                request.message(),
                result.score(),
                result.level(),
                String.join(" | ", result.reasons())));

        return new CheckResponse(saved.getId(), result.score(), result.level(),
                result.reasons(), adviceFor(result.level()));
    }

    public ReportResponse createReport(ReportRequest request) {
        ScamReport saved = reportRepository.save(new ScamReport(
                request.companyName(), request.contactEmail(),
                request.contactPhone(), request.description()));
        return ReportResponse.from(saved);
    }

    public List<ReportResponse> searchApprovedReports(String query) {
        List<ScamReport> reports = (query == null || query.isBlank())
                ? reportRepository.findByStatusOrderByCreatedAtDesc("APPROVED")
                : reportRepository.findByStatusAndCompanyNameContainingIgnoreCase("APPROVED", query.trim());
        return reports.stream().map(ReportResponse::from).toList();
    }

    /** Admin action: approve a pending report so it becomes publicly visible. */
    public ReportResponse approveReport(Long id) {
        ScamReport report = reportRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Report not found: " + id));
        report.setStatus("APPROVED");
        return ReportResponse.from(reportRepository.save(report));
    }

    public Map<String, Long> stats() {
        return Map.of(
                "totalChecks", checkRepository.count(),
                "highRiskChecks", checkRepository.countByRiskLevel("HIGH"),
                "approvedReports", reportRepository.countByStatus("APPROVED"),
                "pendingReports", reportRepository.countByStatus("PENDING"));
    }

    private boolean isAlreadyReported(String phone, String email) {
        boolean phoneMatch = phone != null && !phone.isBlank()
                && reportRepository.existsByStatusAndContactPhone("APPROVED", phone.trim());
        boolean emailMatch = email != null && !email.isBlank()
                && reportRepository.existsByStatusAndContactEmailIgnoreCase("APPROVED", email.trim());
        return phoneMatch || emailMatch;
    }

    private String adviceFor(String level) {
        return switch (level) {
            case "HIGH" -> "Do not pay anything and do not share OTP/Aadhaar/bank details. "
                    + "Verify the job only on the official company website and report this offer.";
            case "MEDIUM" -> "Be careful. Verify the company website, official email domain and "
                    + "job posting before sharing documents or money.";
            default -> "No major red flags found, but still verify the posting on the official "
                    + "company website before applying.";
        };
    }
}
