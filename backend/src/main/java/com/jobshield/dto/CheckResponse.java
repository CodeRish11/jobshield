package com.jobshield.dto;

import java.util.List;

/** Result returned to React after scoring a job offer. */
public record CheckResponse(
        Long id,
        int riskScore,
        String riskLevel,
        List<String> reasons,
        String advice
) {
}
