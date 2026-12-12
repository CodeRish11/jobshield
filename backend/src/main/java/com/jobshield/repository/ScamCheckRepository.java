package com.jobshield.repository;

import com.jobshield.entity.ScamCheck;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data JPA creates the implementation automatically.
 * save(), findAll(), count() etc. come free from JpaRepository.
 */
public interface ScamCheckRepository extends JpaRepository<ScamCheck, Long> {
    long countByRiskLevel(String riskLevel);
}
