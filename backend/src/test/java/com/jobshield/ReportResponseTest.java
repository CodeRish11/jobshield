package com.jobshield;

import com.jobshield.dto.ReportResponse;
import com.jobshield.entity.ScamReport;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

/** Privacy tests: public reports must never expose full phone/email. */
class ReportResponseTest {

    @Test
    void phoneAndEmailAreMasked() {
        ScamReport report = new ScamReport(
                "ABC Solutions", "hr.abc@gmail.com", "9876543210", "Asked for fee");

        ReportResponse response = ReportResponse.from(report);

        assertEquals("98765*****", response.maskedPhone());
        assertEquals("hr***@gmail.com", response.maskedEmail());
    }

    @Test
    void missingContactStaysNull() {
        ScamReport report = new ScamReport("ABC Solutions", null, "", "Asked for fee");

        ReportResponse response = ReportResponse.from(report);

        assertNull(response.maskedPhone());
        assertNull(response.maskedEmail());
    }
}
