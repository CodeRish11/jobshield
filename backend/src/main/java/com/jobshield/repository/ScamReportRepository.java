package com.jobshield.repository;

import com.jobshield.entity.ScamReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Method names are converted into SQL queries by Spring Data JPA.
 * Example: findByStatusAndCompanyNameContainingIgnoreCase
 * becomes: SELECT ... WHERE status = ? AND LOWER(company_name) LIKE %?%
 */
public interface ScamReportRepository extends JpaRepository<ScamReport, Long> {

    List<ScamReport> findByStatusOrderByCreatedAtDesc(String status);

    List<ScamReport> findByStatusAndCompanyNameContainingIgnoreCase(String status, String companyName);

    boolean existsByStatusAndContactPhone(String status, String contactPhone);

    boolean existsByStatusAndContactEmailIgnoreCase(String status, String contactEmail);

    long countByStatus(String status);
}
