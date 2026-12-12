package com.jobshield.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * One row = one job-offer check done by a user.
 * Hibernate maps this class to the "scam_checks" table in MySQL.
 */
@Entity
@Table(name = "scam_checks")
public class ScamCheck {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 200)
    private String companyName;

    @Column(nullable = false, length = 5000)
    private String message;

    private int riskScore;

    @Column(length = 20)
    private String riskLevel; // LOW, MEDIUM or HIGH

    // Reasons stored as one text block separated by " | ".
    @Column(length = 3000)
    private String reasons;

    private LocalDateTime createdAt = LocalDateTime.now();

    public ScamCheck() {
    }

    public ScamCheck(String companyName, String message, int riskScore,
                     String riskLevel, String reasons) {
        this.companyName = companyName;
        this.message = message;
        this.riskScore = riskScore;
        this.riskLevel = riskLevel;
        this.reasons = reasons;
    }

    public Long getId() { return id; }
    public String getCompanyName() { return companyName; }
    public String getMessage() { return message; }
    public int getRiskScore() { return riskScore; }
    public String getRiskLevel() { return riskLevel; }
    public String getReasons() { return reasons; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
