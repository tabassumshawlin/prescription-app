package com.prescription.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "otp_codes")
@Data
public class OtpCode {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String phone;

    @Column(nullable = false)
    private String code;

    @Column(nullable = false)
    private String purpose; // REGISTRATION, LOGIN

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    private boolean used = false;
    private int attempts = 0;
    private LocalDateTime createdAt = LocalDateTime.now();
}