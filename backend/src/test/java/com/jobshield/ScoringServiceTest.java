package com.jobshield;

import com.jobshield.dto.CheckRequest;
import com.jobshield.service.ScoringService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Unit tests for the scoring engine. Run with: mvn test
 * Interview point: "I wrote JUnit tests for the core scoring logic."
 */
class ScoringServiceTest {

    private final ScoringService scoringService = new ScoringService();

    @Test
    void fakeOfferGetsHighRiskScore() {
        CheckRequest request = new CheckRequest(
                "ABC Solutions",
                "Guaranteed job, no interview. Pay Rs 2000 training fee today only. "
                        + "Salary Rs 150000 per month. Contact on WhatsApp, hr.abc@gmail.com",
                "hr.abc@gmail.com", "9876543210", "");

        ScoringService.ScoreResult result = scoringService.score(request, false);

        assertEquals("HIGH", result.level());
        assertTrue(result.score() >= 61);
    }

    @Test
    void genuineOfferGetsLowRiskScore() {
        CheckRequest request = new CheckRequest(
                "Infosys",
                "Dear candidate, your interview is scheduled on Monday at 10 AM. "
                        + "Please carry your resume and government ID. Details are on our careers page.",
                "careers@infosys.com", "", "https://www.infosys.com/careers");

        ScoringService.ScoreResult result = scoringService.score(request, false);

        assertEquals("LOW", result.level());
        assertTrue(result.score() <= 30);
    }

    @Test
    void alreadyReportedContactAddsPoints() {
        CheckRequest request = new CheckRequest(
                "XYZ Ltd",
                "We are hiring interns for a 6 month program. Please reply to this email to apply for the role.",
                "hr@xyzltd.in", "9999999999", "https://xyzltd.in");

        int normal = scoringService.score(request, false).score();
        int reported = scoringService.score(request, true).score();

        assertEquals(normal + 20, reported);
    }

    @Test
    void scoreNeverExceedsHundred() {
        CheckRequest request = new CheckRequest(
                "",
                "Guaranteed job no interview pay training fee deposit send OTP bank account "
                        + "aadhaar today only hurry salary Rs 500000 per month WhatsApp hr@gmail.com",
                "hr@gmail.com", "9876543210", "");

        ScoringService.ScoreResult result = scoringService.score(request, true);

        assertTrue(result.score() <= 100);
    }

    @Test
    void telegramOnlyContactAddsPoints() {
        CheckRequest request = new CheckRequest(
                "XYZ Ltd",
                "Contact us on Telegram to apply for this internship role.",
                "hr@xyzltd.in", "9999999999", "");

        ScoringService.ScoreResult result = scoringService.score(request, false);

        assertEquals(10, result.score());
        assertTrue(result.reasons().stream()
                .anyMatch(reason -> reason.contains("Telegram")));
    }

    @Test
    void lookAlikeEmailDomainAddsPoints() {
        CheckRequest request = new CheckRequest(
                "Infosys",
                "Dear candidate, your interview is scheduled on Monday at 10 AM. "
                        + "Please carry your resume and government ID for verification.",
                "hr@infosys-careers.xyz", "", "https://www.infosys.com/careers");

        ScoringService.ScoreResult result = scoringService.score(request, false);

        assertEquals(20, result.score());
        assertTrue(result.reasons().stream()
                .anyMatch(reason -> reason.contains("does not match")));
    }

    @Test
    void personalEmailIsNotDoubleCountedAsDomainMismatch() {
        CheckRequest request = new CheckRequest(
                "Infosys",
                "Dear candidate, your interview is scheduled on Monday at 10 AM. "
                        + "Please carry your resume and government ID for verification.",
                "hr@gmail.com", "", "https://www.infosys.com/careers");

        ScoringService.ScoreResult result = scoringService.score(request, false);

        assertEquals(20, result.score());
    }

    @Test
    void shortenedLinkAddsPoints() {
        CheckRequest request = new CheckRequest(
                "XYZ Ltd",
                "We are hiring interns. Apply for this role using this link: https://bit.ly/apply-now",
                "hr@xyzltd.in", "9999999999", "https://xyzltd.in");

        ScoringService.ScoreResult result = scoringService.score(request, false);

        assertEquals(15, result.score());
        assertTrue(result.reasons().stream()
                .anyMatch(reason -> reason.contains("shortened")));
    }

    @Test
    void hiddenScamPhrasesAreDetected() {
        CheckRequest request = new CheckRequest(
                "XYZ Ltd",
                "Pay the refundable amount and share the verification code to confirm your seat.",
                "hr@xyzltd.in", "9999999999", "https://xyzltd.in");

        ScoringService.ScoreResult result = scoringService.score(request, false);

        assertEquals(65, result.score());
        assertEquals("HIGH", result.level());
    }

    @Test
    void personalUpiIdAddsPoints() {
        CheckRequest request = new CheckRequest(
                "XYZ Ltd",
                "To confirm your internship seat, transfer the amount to hr.sharma@paytm today.",
                "hr@xyzltd.in", "9999999999", "https://xyzltd.in");

        ScoringService.ScoreResult result = scoringService.score(request, false);

        assertEquals(20, result.score());
        assertTrue(result.reasons().stream()
                .anyMatch(reason -> reason.contains("personal UPI")));
    }
}