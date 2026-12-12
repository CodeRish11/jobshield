package com.jobshield.dto;

import com.jobshield.entity.ScamReport;

/**
 * Report data shown publicly. Phone and email are masked for privacy,
 * e.g. 98765***** and hr***@gmail.com.
 */
public record ReportResponse(
        Long id,
        String companyName,
        String maskedEmail,
        String maskedPhone,
        String description,
        String status
) {

    public static ReportResponse from(ScamReport report) {
        return new ReportResponse(
                report.getId(),
                report.getCompanyName(),
                maskEmail(report.getContactEmail()),
                maskPhone(report.getContactPhone()),
                report.getDescription(),
                report.getStatus());
    }

    static String maskPhone(String phone) {
        if (phone == null || phone.isBlank()) return null;
        String digits = phone.replaceAll("\\D", "");
        if (digits.length() <= 5) return "*****";
        return digits.substring(0, 5) + "*****";
    }

    static String maskEmail(String email) {
        if (email == null || !email.contains("@")) return null;
        String[] parts = email.split("@", 2);
        String name = parts[0];
        String visible = name.length() <= 2 ? name : name.substring(0, 2);
        return visible + "***@" + parts[1];
    }
}
