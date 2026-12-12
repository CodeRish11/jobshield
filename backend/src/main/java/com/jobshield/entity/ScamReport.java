package com.jobshield.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * A scam reported by a student. New reports start as PENDING and become
 * APPROVED only after admin review, so fake reports do not go public directly.
 */
@Entity
@Table(name = "scam_reports")
public class ScamReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String companyName;

    @Column(length = 200)
    private String contactEmail;

    @Column(length = 30)
    private String contactPhone;

    @Column(length = 1000)
    private String description;

    @Column(length = 20)
    private String status = "PENDING"; // PENDING or APPROVED

    private LocalDateTime createdAt = LocalDateTime.now();

    public ScamReport() {
    }

    public ScamReport(String companyName, String contactEmail,
                      String contactPhone, String description) {
        this.companyName = companyName;
        this.contactEmail = contactEmail;
        this.contactPhone = contactPhone;
        this.description = description;
    }

    public Long getId() { return id; }
    public String getCompanyName() { return companyName; }
    public String getContactEmail() { return contactEmail; }
    public String getContactPhone() { return contactPhone; }
    public String getDescription() { return description; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
