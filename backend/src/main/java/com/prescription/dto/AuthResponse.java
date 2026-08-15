package com.prescription.dto;

import lombok.Data;

@Data
public class AuthResponse {
    private boolean success;
    private String userId;
    private String email;
    private String firstName;
    private String lastName;
    private String role;
    private String status;
    private String message;
}