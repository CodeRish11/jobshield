package com.jobshield.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Data sent by React when a user checks a job offer.
 * A DTO (Data Transfer Object) keeps API input separate from database Entity.
 */
public record CheckRequest(
        @Size(max = 200) String companyName,

        @NotBlank(message = "Job message is required")
        @Size(min = 20, max = 5000, message = "Paste the full job message (at least 20 characters)")
        String message,

        @Size(max = 200) String contactEmail,
        @Size(max = 30) String contactPhone,
        @Size(max = 500) String websiteUrl
) {
}
