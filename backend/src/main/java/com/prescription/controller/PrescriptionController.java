package com.prescription.controller;

import com.prescription.model.Prescription;
import com.prescription.repository.PrescriptionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/prescriptions")
public class PrescriptionController {

    @Autowired
    private PrescriptionRepository repository;

    @GetMapping
    public List<Prescription> getAll() {
        return repository.findAll();
    }

    @GetMapping("/patient/{patientId}")
    public List<Prescription> getByPatient(@PathVariable String patientId) {
        return repository.findByPatientId(patientId);
    }

    @GetMapping("/{id}")
    public Prescription getById(@PathVariable String id) {
        return repository.findById(id).orElse(null);
    }

    @PostMapping
    public Prescription create(@RequestBody Prescription prescription) {
        prescription.setCreatedAt(LocalDateTime.now());
        prescription.setUpdatedAt(LocalDateTime.now());
        return repository.save(prescription);
    }

    // ==================== UPDATE STATUS (FIXED) ====================
    
    @PutMapping("/{id}/status")
    public Map<String, Object> updateStatus(@PathVariable String id, @RequestBody Map<String, String> request) {
        Map<String, Object> response = new HashMap<>();
        try {
            Prescription prescription = repository.findById(id).orElse(null);
            if (prescription == null) {
                response.put("success", false);
                response.put("message", "Prescription not found");
                return response;
            }
            
            String newStatus = request.get("status");
            System.out.println("📝 Updating prescription " + id + " to status: " + newStatus);
            
            prescription.setStatus(newStatus);
            prescription.setUpdatedAt(LocalDateTime.now());
            
            // If dispensing, set pharmacist ID
            if ("DISPENSED".equals(newStatus)) {
                // You can add pharmacist ID here if you have it
                // prescription.setPharmacistId(currentUser.getId());
            }
            
            repository.save(prescription);
            
            response.put("success", true);
            response.put("message", "✅ Status updated to " + newStatus);
            response.put("status", prescription.getStatus());
            response.put("prescriptionId", prescription.getId());
            
        } catch (Exception e) {
            System.err.println("❌ Status update error: " + e.getMessage());
            response.put("success", false);
            response.put("message", "Error updating status: " + e.getMessage());
        }
        return response;
    }

    // ==================== FLAG WRONG DETECTION ====================
    
    @PutMapping("/{id}/flag-wrong")
    public Map<String, Object> flagWrongDetection(@PathVariable String id, @RequestBody Map<String, String> request) {
        Map<String, Object> response = new HashMap<>();
        try {
            Prescription prescription = repository.findById(id).orElse(null);
            if (prescription == null) {
                response.put("success", false);
                response.put("message", "Prescription not found");
                return response;
            }

            prescription.setStatus("FLAGGED");
            prescription.setUpdatedAt(LocalDateTime.now());

            String medicationName = request.get("medicationName");
            String flaggedBy = request.get("flaggedBy");

            String flagNote = "⚠️ Wrong detection: " + medicationName + " (flagged by: " + flaggedBy + " at " + LocalDateTime.now() + ")";

            String existingDiagnosis = prescription.getDiagnosis();
            if (existingDiagnosis != null && !existingDiagnosis.isEmpty()) {
                prescription.setDiagnosis(existingDiagnosis + " | " + flagNote);
            } else {
                prescription.setDiagnosis(flagNote);
            }

            repository.save(prescription);

            response.put("success", true);
            response.put("message", "✅ Prescription flagged as wrong detection");
            response.put("status", "FLAGGED");
            response.put("prescriptionId", prescription.getId());
            response.put("flaggedMedication", medicationName);

        } catch (Exception e) {
            System.err.println("❌ Flag wrong detection error: " + e.getMessage());
            response.put("success", false);
            response.put("message", "Error flagging prescription: " + e.getMessage());
        }
        return response;
    }

    @PutMapping("/{id}/unflag")
    public Map<String, Object> unflagPrescription(@PathVariable String id) {
        Map<String, Object> response = new HashMap<>();
        try {
            Prescription prescription = repository.findById(id).orElse(null);
            if (prescription == null) {
                response.put("success", false);
                response.put("message", "Prescription not found");
                return response;
            }
            prescription.setStatus("PENDING");
            prescription.setUpdatedAt(LocalDateTime.now());
            repository.save(prescription);
            response.put("success", true);
            response.put("message", "✅ Prescription unflagged successfully");
            response.put("status", "PENDING");
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", e.getMessage());
        }
        return response;
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> deletePrescription(@PathVariable String id) {
        Map<String, Object> response = new HashMap<>();
        try {
            Prescription prescription = repository.findById(id).orElse(null);
            if (prescription == null) {
                response.put("success", false);
                response.put("message", "Prescription not found");
                return response;
            }
            repository.deleteById(id);
            response.put("success", true);
            response.put("message", "✅ Prescription deleted successfully");
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", e.getMessage());
        }
        return response;
    }
}