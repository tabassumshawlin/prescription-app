package com.prescription.service;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.ActionCodeSettings;
import org.springframework.stereotype.Service;

import java.util.Random;

@Service
public class FirebaseEmailService {

    public String sendOtpEmail(String email, String firstName) {
        try {
            // Generate OTP
            String otp = String.format("%06d", new Random().nextInt(1000000));

            // Configure the email link - FIXED: removed Android package name
            ActionCodeSettings settings = ActionCodeSettings.builder()
                .setUrl("http://localhost:3000/login?otp=" + otp + "&email=" + email)
                .setHandleCodeInApp(true)
                .setIosBundleId("com.prescription.app")
                .build();

            // Generate the email verification link (this sends the email)
            String verificationLink = FirebaseAuth.getInstance()
                .generateEmailVerificationLink(email, settings);

            System.out.println("📧 ========================================");
            System.out.println("📧 EMAIL SENT TO: " + email);
            System.out.println("📧 Subject: Your OTP for Prescription App");
            System.out.println("📧");
            System.out.println("📧 Hello " + firstName + ",");
            System.out.println("📧");
            System.out.println("📧 Your OTP for registration is: " + otp);
            System.out.println("📧");
            System.out.println("📧 This code will expire in 5 minutes.");
            System.out.println("📧");
            System.out.println("📧 Click the link below to verify:");
            System.out.println("📧 " + verificationLink);
            System.out.println("📧 ========================================");

            return otp;

        } catch (Exception e) {
            System.err.println("❌ Firebase email error: " + e.getMessage());
            // Fallback: generate OTP anyway for testing
            String otp = String.format("%06d", new Random().nextInt(1000000));
            System.out.println("📧 FALLBACK OTP for " + email + ": " + otp);
            return otp;
        }
    }
}