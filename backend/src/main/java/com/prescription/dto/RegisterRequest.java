package com.prescription.dto;

import lombok.Data;

@Data
public class RegisterRequest {
    private String phone;
    private String otp; // For verification
    private String email;
    private String password;
    private String firstName;
    private String lastName;
    private String role; // PATIENT, DOCTOR, PHARMACIST
    
    // Doctor/Pharmacist specific
    private String licenseNumber;
    private String specialization;
    private String pharmacyName;
    private String practiceAddress;
}