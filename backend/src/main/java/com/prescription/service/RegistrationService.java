package com.prescription.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RegistrationService {

    @Autowired
    private FirebaseEmailService firebaseEmailService;

    @Autowired
    private KeycloakService keycloakService;

    private Map<String, OtpData> otpStorage = new ConcurrentHashMap<>();
    private static final int OTP_EXPIRY_MINUTES = 5;

    public String sendOtp(String email, String firstName) {
        // Send real email via Firebase and get OTP
        String otp = firebaseEmailService.sendOtpEmail(email, firstName);
        
        // Store OTP for verification
        otpStorage.put(email, new OtpData(otp, System.currentTimeMillis()));
        System.out.println("📝 OTP stored for " + email + ": " + otp);
        
        return otp;
    }

    public boolean verifyOtp(String email, String otp) {
        OtpData data = otpStorage.get(email);
        
        if (data == null) {
            System.out.println("❌ No OTP found for: " + email);
            return false;
        }
        
        System.out.println("🔍 Verifying OTP for " + email + ": entered=" + otp + ", stored=" + data.otp);
        
        long elapsed = System.currentTimeMillis() - data.timestamp;
        if (elapsed > OTP_EXPIRY_MINUTES * 60 * 1000) {
            System.out.println("⏰ OTP expired for: " + email);
            otpStorage.remove(email);
            return false;
        }
        
        boolean valid = data.otp.equals(otp);
        if (valid) {
            System.out.println("✅ OTP verified for: " + email);
        } else {
            System.out.println("❌ Invalid OTP for: " + email);
        }
        return valid;
    }

    public String registerUser(String email, String firstName, String lastName, String role, String password, String otp) {
        // Verify OTP
        if (!verifyOtp(email, otp)) {
            throw new RuntimeException("Invalid or expired OTP");
        }
        
        otpStorage.remove(email);
        System.out.println("🗑️ OTP removed for: " + email);
        
        String roleName = role.toLowerCase();
        System.out.println("📝 Assigning role: " + roleName);
        
        return keycloakService.createUser(
            email,
            firstName,
            lastName,
            roleName,
            password
        );
    }

    private static class OtpData {
        String otp;
        long timestamp;
        OtpData(String otp, long timestamp) {
            this.otp = otp;
            this.timestamp = timestamp;
        }
    }
}