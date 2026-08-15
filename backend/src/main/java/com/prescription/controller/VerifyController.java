package com.prescription.controller;

import com.prescription.model.Prescription;
import com.prescription.repository.PrescriptionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/verify")
public class VerifyController {

    @Autowired
    private PrescriptionRepository repository;

    @PutMapping("/{id}")
    public Map<String, Object> verifyPrescription(@PathVariable String id) {
        Map<String, Object> response = new HashMap<>();
        
        try {
            Prescription prescription = repository.findById(id).orElse(null);
            if (prescription == null) {
                response.put("error", "Prescription not found");
                return response;
            }
            
            prescription.setStatus("VERIFIED");
            prescription.setUpdatedAt(LocalDateTime.now());
            repository.save(prescription);
            
            response.put("success", true);
            response.put("message", "✅ Prescription verified!");
            response.put("status", prescription.getStatus());
            
        } catch (Exception e) {
            response.put("error", e.getMessage());
        }
        
        return response;
    }
}