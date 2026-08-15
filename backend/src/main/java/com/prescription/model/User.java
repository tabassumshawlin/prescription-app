package com.prescription.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "app_users")
@Data
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = false)
    private String password; // Hashed

    private String firstName;
    private String lastName;
    private String phone;

    @Column(nullable = false)
    private String role; // PATIENT, DOCTOR, PHARMACIST, ADMIN

    private String status = "PENDING"; // PENDING, ACTIVE, REJECTED, SUSPENDED

    // Doctor/Pharmacist specific fields
    private String licenseNumber;
    private String practiceAddress;
    private String specialization; // For doctors
    private String pharmacyName; // For pharmacists

    private String profilePictureUrl;
    private boolean emailVerified = false;
    private boolean phoneVerified = false;

    @Column(columnDefinition = "TEXT")
    private String adminNotes;

    private String approvedBy; // Admin ID who approved
    private LocalDateTime approvedAt;
    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();
}