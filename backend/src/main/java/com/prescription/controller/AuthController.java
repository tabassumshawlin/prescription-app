package com.prescription.controller;

import com.prescription.service.KeycloakService;
import com.prescription.service.RegistrationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private RegistrationService registrationService;

    @Autowired
    private KeycloakService keycloakService;

    // ==================== REGISTRATION ENDPOINTS ====================

    @PostMapping("/register/send-otp")
    public Map<String, Object> sendOtp(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String firstName = request.get("firstName");
        
        Map<String, Object> response = new HashMap<>();
        try {
            String otp = registrationService.sendOtp(email, firstName);
            response.put("success", true);
            response.put("message", "OTP sent to your email");
            response.put("otp", otp);
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", e.getMessage());
        }
        return response;
    }

    @PostMapping("/register/complete")
    public Map<String, Object> completeRegistration(@RequestBody Map<String, String> request) {
        Map<String, Object> response = new HashMap<>();
        try {
            String email = request.get("email");
            String otp = request.get("otp");
            
            System.out.println("📝 Completing registration for: " + email);
            System.out.println("📝 OTP provided: " + otp);
            
            String userId = registrationService.registerUser(
                email,
                request.get("firstName"),
                request.get("lastName"),
                request.get("role"),
                request.get("password"),
                otp
            );
            
            response.put("success", true);
            response.put("message", "Registration successful!");
            response.put("userId", userId);
            response.put("role", request.get("role"));
        } catch (Exception e) {
            System.err.println("❌ Registration error: " + e.getMessage());
            response.put("success", false);
            response.put("message", e.getMessage());
        }
        return response;
    }

    // ==================== ADMIN ENDPOINTS ====================

    @GetMapping("/admin/users")
    public List<Map<String, String>> getAllUsers() {
        return keycloakService.getAllUsersWithRoles();
    }

    @GetMapping("/admin/pending")
    public List<Map<String, String>> getPendingUsers() {
        List<Map<String, String>> pending = keycloakService.getUsersByRole("doctor");
        pending.addAll(keycloakService.getUsersByRole("pharmacist"));
        return pending;
    }

    @PutMapping("/admin/approve/{userId}")
    public Map<String, Object> approveUser(@PathVariable String userId) {
        Map<String, Object> response = new HashMap<>();
        try {
            keycloakService.updateUserStatus(userId, true);
            response.put("success", true);
            response.put("message", "User approved successfully");
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", e.getMessage());
        }
        return response;
    }

    @PutMapping("/admin/reject/{userId}")
    public Map<String, Object> rejectUser(@PathVariable String userId) {
        Map<String, Object> response = new HashMap<>();
        try {
            keycloakService.updateUserStatus(userId, false);
            response.put("success", true);
            response.put("message", "User rejected");
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", e.getMessage());
        }
        return response;
    }

    @DeleteMapping("/admin/delete/{userId}")
    public Map<String, Object> deleteUser(@PathVariable String userId) {
        Map<String, Object> response = new HashMap<>();
        try {
            keycloakService.deleteUser(userId);
            response.put("success", true);
            response.put("message", "User deleted successfully");
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", e.getMessage());
        }
        return response;
    }
}