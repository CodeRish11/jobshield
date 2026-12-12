package com.jobshield.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Data sent by React when a student reports a scam. */
public record ReportRequest(
        @NotBlank(message = "Company name is required")
        @Size(max = 200) String companyName,

        @Size(max = 200) String contactEmail,
        @Size(max = 30) String contactPhone,

        @Size(max = 1000) String description
) {
}
