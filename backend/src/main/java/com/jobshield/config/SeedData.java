package com.jobshield.config;

import com.jobshield.entity.ScamReport;
import com.jobshield.repository.ScamReportRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Seeds clearly-labelled SAMPLE approved reports on first run, so search
 * and stats are not empty during a demo. Runs only when the table is empty.
 * Sample companies are fictional; real reports come from students.
 */
@Configuration
public class SeedData {

    @Bean
    public CommandLineRunner seedReports(ScamReportRepository repository) {
        return args -> {
            if (repository.count() > 0) return;

            ScamReport r1 = new ScamReport(
                    "ABC Solutions (sample)",
                    "hr.abc@gmail.com", "9876543210",
                    "Sample report: asked Rs 2,000 training fee on WhatsApp for a guaranteed job.");
            r1.setStatus("APPROVED");

            ScamReport r2 = new ScamReport(
                    "QuickHire Jobs (sample)",
                    "quickhire.jobs@yahoo.com", "9123456780",
                    "Sample report: promised Rs 1,50,000/month fresher salary, no interview, asked for security deposit.");
            r2.setStatus("APPROVED");

            ScamReport r3 = new ScamReport(
                    "DataEntry Work From Home (sample)",
                    "dataentry.work@gmail.com", "9988776655",
                    "Sample report: asked for Aadhaar and bank details before any offer letter.");
            r3.setStatus("APPROVED");

            repository.save(r1);
            repository.save(r2);
            repository.save(r3);
        };
    }
}
