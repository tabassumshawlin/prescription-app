package com.prescription.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.prescription.model.Prescription;
import com.prescription.repository.PrescriptionRepository;
import com.prescription.service.OpenRouterService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/prescriptions")
public class UploadController {

    @Autowired
    private PrescriptionRepository repository;

    @Autowired
    private OpenRouterService openRouterService;

    @PostMapping("/upload")
    public Map<String, Object> uploadPrescription(
            @RequestParam("image") MultipartFile file,
            @RequestParam(value = "patientId", required = false) String patientId,
            @RequestParam(value = "patientName", required = false) String patientName,
            @RequestParam(value = "patientPhone", required = false) String patientPhone) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            System.out.println("📸 Received file: " + file.getOriginalFilename());
            System.out.println("📏 File size: " + file.getSize());
            
            // Default patientId if not provided
            if (patientId == null || patientId.isEmpty()) {
                patientId = "patient1";
                System.out.println("⚠️ No patientId provided, using default: patient1");
            }
            
            // Convert image to Base64 - IMPORTANT: Store this!
            byte[] imageBytes = file.getBytes();
            String base64Image = Base64.getEncoder().encodeToString(imageBytes);
            System.out.println("🖼️ Image converted to Base64, length: " + base64Image.length());
            
            // Call OpenRouter AI to extract text
            String aiResult = openRouterService.extractTextFromImage(base64Image);
            System.out.println("🤖 AI Raw Result: " + aiResult);
            
            // Clean and parse JSON
            String cleanJson = aiResult;
            if (aiResult.contains("```json")) {
                cleanJson = aiResult.replaceAll("```json\\s*", "").replaceAll("```\\s*", "");
            } else if (aiResult.contains("```")) {
                cleanJson = aiResult.replaceAll("```\\s*", "");
            }
            cleanJson = cleanJson.trim();
            System.out.println("🧹 Cleaned JSON: " + cleanJson);
            
            // Parse JSON
            ObjectMapper mapper = new ObjectMapper();
            JsonNode jsonNode = mapper.readTree(cleanJson);
            
            String diseaseName = jsonNode.has("diseaseName") ? jsonNode.get("diseaseName").asText() : "Unknown";
            String medicationsJson = jsonNode.has("medications") ? jsonNode.get("medications").toString() : "[]";
            String specialInstructions = jsonNode.has("specialInstructions") ? jsonNode.get("specialInstructions").asText() : "";
            
            System.out.println("📋 Disease: " + diseaseName);
            System.out.println("💊 Medications: " + medicationsJson);
            
            // Create new prescription with image data
            Prescription prescription = new Prescription();
            prescription.setPatientId(patientId);
            prescription.setPatientName(patientName != null ? patientName : "Unknown Patient");
            prescription.setPatientPhone(patientPhone != null ? patientPhone : "");
            prescription.setImageUrl("File: " + file.getOriginalFilename());
            
            // CRITICAL: Save the actual image data
            prescription.setImageData(base64Image);
            System.out.println("✅ Image data saved to prescription");
            
            prescription.setExtractedText(aiResult);
            prescription.setDiseaseName(diseaseName);
            prescription.setMedications(medicationsJson);
            prescription.setDiagnosis(specialInstructions);
            prescription.setStatus("PENDING");
            prescription.setCreatedAt(LocalDateTime.now());
            prescription.setUpdatedAt(LocalDateTime.now());

            Prescription saved = repository.save(prescription);
            System.out.println("✅ Prescription saved with ID: " + saved.getId());
            
            response.put("success", true);
            response.put("id", saved.getId());
            response.put("diseaseName", saved.getDiseaseName());
            response.put("medications", medicationsJson);
            response.put("diagnosis", specialInstructions);
            response.put("status", saved.getStatus());
            response.put("message", "✅ Prescription processed by AI!");
            response.put("aiResult", aiResult);
            response.put("hasImage", saved.getImageData() != null);
            
        } catch (Exception e) {
            System.err.println("❌ Error: " + e.getMessage());
            e.printStackTrace();
            response.put("success", false);
            response.put("error", e.getMessage());
            response.put("message", "❌ Upload failed: " + e.getMessage());
        }
        
        return response;
    }
}