package com.prescription.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "prescriptions")
@Data
public class Prescription {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String patientId;

    private String doctorId;
    private String pharmacistId;

    @Column(columnDefinition = "TEXT")
    private String imageUrl;

    @Column(columnDefinition = "TEXT")
    private String imageData; // Base64 image data

    @Column(columnDefinition = "TEXT")
    private String extractedText;

    private String diseaseName;
    private String diagnosis;

    @Column(columnDefinition = "TEXT")
    private String medications; // JSON format

    private String status = "PENDING"; // PENDING, VERIFIED, DISPENSED, COMPLETED

    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();

    private String patientName;
    private String patientPhone;
}