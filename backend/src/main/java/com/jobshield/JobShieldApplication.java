package com.jobshield;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Entry point of the JobShield backend.
 * Spring Boot scans this package and its sub-packages for controllers,
 * services, repositories and entities.
 */
@SpringBootApplication
public class JobShieldApplication {

    public static void main(String[] args) {
        SpringApplication.run(JobShieldApplication.class, args);
    }
}
