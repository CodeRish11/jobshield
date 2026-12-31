package com.jobshield.service;

import com.jobshield.dto.CheckRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * THE HEART OF THE PROJECT: a weighted rules engine.
 *
 * Every red flag adds points. Total score is capped at 100.
 *   0-30   LOW risk
 *   31-60  MEDIUM risk
 *   61-100 HIGH risk
 *
 * Why rules and not ML? Rules are explainable: the user sees the exact
 * reason for every point. ML needs a large labelled dataset, which is
 * planned as future work using reports collected by this app.
 */
@Service
public class ScoringService {

    public record ScoreResult(int score, String level, List<String> reasons) {
    }

    private static final List<String> MONEY_WORDS = List.of(
            "training fee", "registration fee", "security deposit", "pay rs",
            "pay ₹", "payment of", "deposit", "joining fee", "processing fee",
            "pay amount", "send money", "upi payment", "pay first",
            "refundable amount", "caution money", "laptop charge", "id card charge");

    private static final List<String> SECRET_WORDS = List.of(
            "otp", "bank account", "account number", "ifsc", "aadhaar",
            "aadhar", "pan card", "atm pin", "cvv", "password",
            "verification code", "one time password", "one-time password",
            "screen sharing", "anydesk", "teamviewer");

    private static final List<String> GUARANTEE_WORDS = List.of(
            "guaranteed job", "100% job", "no interview", "direct joining",
            "without interview", "confirm job", "guarantee");

    private static final List<String> URGENCY_WORDS = List.of(
            "today only", "limited seats", "hurry", "pay now", "last chance",
            "offer expires", "immediately", "within 1 hour", "urgent joining");

    private static final List<String> PERSONAL_EMAIL_DOMAINS = List.of(
            "gmail.com", "yahoo.com", "yahoo.in", "hotmail.com",
            "outlook.com", "rediffmail.com");

    private static final List<String> SHORTENER_DOMAINS = List.of(
            "bit.ly", "tinyurl.com", "t.co", "cutt.ly", "rb.gy",
            "shorturl.at", "is.gd", "buff.ly");

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}");

    private static final Pattern SALARY_PATTERN =
            Pattern.compile("(?:rs\\.?|₹|inr)\\s?([0-9,]+)\\s*(?:/|per)?\\s*(?:month|pm)?",
                    Pattern.CASE_INSENSITIVE);

    private static final Pattern IP_LINK_PATTERN =
            Pattern.compile("https?://\\d+\\.\\d+\\.\\d+\\.\\d+");

    private static final Pattern PERSONAL_UPI_PATTERN =
            Pattern.compile("[a-z0-9._-]{2,}@(paytm|ybl|okhdfcbank|okicici|oksbi|okaxis|phonepe|upi)\\b");

    /**
     * @param alreadyReported true if this phone/email exists in approved reports
     */
    public ScoreResult score(CheckRequest request, boolean alreadyReported) {
        String text = request.message() == null ? "" : request.message();
        String lower = text.toLowerCase(Locale.ROOT);

        int score = 0;
        List<String> reasons = new ArrayList<>();

        if (containsAny(lower, MONEY_WORDS)) {
            score += 35;
            reasons.add("Asks for money (fee/deposit). Genuine companies do not charge candidates for a job. (+35)");
        }
        if (containsAny(lower, SECRET_WORDS)) {
            score += 30;
            reasons.add("Asks for OTP/bank/Aadhaar details. Never share these for a job offer. (+30)");
        }
        if (hasPersonalEmail(lower, request.contactEmail())) {
            score += 20;
            reasons.add("Contact email is a personal email (Gmail/Yahoo), not an official company domain. (+20)");
        }
        if (hasDomainMismatch(request, lower)) {
            score += 20;
            reasons.add("Email domain does not match the company website domain. Verify on the official website. (+20)");
        }
        if (hasSuspiciousLink(lower, request.websiteUrl())) {
            score += 15;
            reasons.add("Message contains a shortened or IP-address link that hides the real website. (+15)");
        }
        if (PERSONAL_UPI_PATTERN.matcher(lower).find()) {
            score += 20;
            reasons.add("Payment is asked on a personal UPI ID. Genuine companies do not collect job fees like this. (+20)");
        }
        if (containsAny(lower, GUARANTEE_WORDS)) {
            score += 15;
            reasons.add("Promises guaranteed job / no interview. Real hiring always has a selection process. (+15)");
        }
        if (hasUnrealisticSalary(lower)) {
            score += 15;
            reasons.add("Salary looks too high for a fresher/intern role. Very high pay with no interview is a common scam trap. (+15)");
        }
        if (containsAny(lower, URGENCY_WORDS)) {
            score += 10;
            reasons.add("Creates urgency/pressure to decide or pay quickly. (+10)");
        }
        if (lower.contains("whatsapp") && isBlank(request.websiteUrl())) {
            score += 10;
            reasons.add("Contact is only on WhatsApp and no official website is given. (+10)");
        }
        if (lower.contains("telegram") && isBlank(request.websiteUrl())) {
            score += 10;
            reasons.add("Contact is only on Telegram and no official website is given. (+10)");
        }
        if (isBlank(request.companyName())) {
            score += 5;
            reasons.add("Company name is not clearly mentioned. (+5)");
        }
        if (alreadyReported) {
            score += 20;
            reasons.add("This phone/email was already reported by other students in JobShield. (+20)");
        }

        score = Math.min(score, 100);
        String level = score >= 61 ? "HIGH" : score >= 31 ? "MEDIUM" : "LOW";

        if (reasons.isEmpty()) {
            reasons.add("No common scam red flags were found in this message.");
        }
        return new ScoreResult(score, level, reasons);
    }

    private boolean hasDomainMismatch(CheckRequest request, String lowerText) {
        String emailDomain = emailDomain(request, lowerText);
        String websiteHost = websiteHost(request.websiteUrl());
        if (emailDomain == null || websiteHost == null) return false;
        if (PERSONAL_EMAIL_DOMAINS.contains(emailDomain)) return false;
        return !(emailDomain.equals(websiteHost)
                || emailDomain.endsWith("." + websiteHost)
                || websiteHost.endsWith("." + emailDomain));
    }

    private String emailDomain(CheckRequest request, String lowerText) {
        String email = request.contactEmail();
        if (email == null || !email.contains("@")) {
            Matcher matcher = EMAIL_PATTERN.matcher(lowerText);
            if (!matcher.find()) return null;
            email = matcher.group();
        }
        String domain = email.trim().toLowerCase(Locale.ROOT);
        domain = domain.substring(domain.lastIndexOf('@') + 1);
        return domain.replaceAll("[^a-z0-9.-].*$", "");
    }

    private String websiteHost(String websiteUrl) {
        if (isBlank(websiteUrl)) return null;
        String host = websiteUrl.trim().toLowerCase(Locale.ROOT);
        host = host.replaceFirst("^https?://", "");
        host = host.split("[/?#]")[0];
        if (host.startsWith("www.")) host = host.substring(4);
        return host.isBlank() ? null : host;
    }

    private boolean hasSuspiciousLink(String lowerText, String websiteUrl) {
        String combined = lowerText + " " + (websiteUrl == null ? "" : websiteUrl.toLowerCase(Locale.ROOT));
        if (containsAny(combined, SHORTENER_DOMAINS)) return true;
        return IP_LINK_PATTERN.matcher(combined).find();
    }

    private boolean containsAny(String text, List<String> words) {
        for (String word : words) {
            if (text.contains(word)) return true;
        }
        return false;
    }

    private boolean hasPersonalEmail(String lowerText, String contactEmail) {
        if (contactEmail != null && isPersonalDomain(contactEmail.toLowerCase(Locale.ROOT))) {
            return true;
        }
        Matcher matcher = EMAIL_PATTERN.matcher(lowerText);
        while (matcher.find()) {
            if (isPersonalDomain(matcher.group())) return true;
        }
        return false;
    }

    private boolean isPersonalDomain(String email) {
        for (String domain : PERSONAL_EMAIL_DOMAINS) {
            if (email.endsWith("@" + domain)) return true;
        }
        return false;
    }

    /** Fresher salary above Rs 1,00,000/month in an unsolicited message is suspicious. */
    private boolean hasUnrealisticSalary(String lowerText) {
        Matcher matcher = SALARY_PATTERN.matcher(lowerText);
        while (matcher.find()) {
            try {
                long amount = Long.parseLong(matcher.group(1).replace(",", ""));
                if (amount >= 100_000) return true;
            } catch (NumberFormatException ignored) {
                // Not a valid number, skip this match.
            }
        }
        return lowerText.contains("lakh per month") || lowerText.contains("lakhs per month");
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}