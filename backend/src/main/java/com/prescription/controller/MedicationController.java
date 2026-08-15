package com.prescription.controller;

import com.prescription.model.Brand;
import com.prescription.repository.BrandRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/medications")
public class MedicationController {

    @Autowired
    private BrandRepository brandRepository;

    @GetMapping("/verify")
    public Map<String, Object> verify(@RequestParam String name) {
        Map<String, Object> response = new HashMap<>();
        
        try {
            List<Brand> results = brandRepository.findByBrandNameContainingIgnoreCase(name);
            
            if (!results.isEmpty()) {
                Brand brand = results.get(0);
                response.put("exists", true);
                
                Map<String, Object> details = new HashMap<>();
                details.put("brandName", brand.getBrandName());
                details.put("strength", brand.getStrength());
                details.put("type", brand.getType());
                details.put("slug", brand.getSlug());
                details.put("packageContainer", brand.getPackageContainer());
                details.put("packageSize", brand.getPackageSize());
                details.put("unitPrice", brand.getUnitPrice());  // ← Add price
                
                if (brand.getManufacturer() != null) {
                    details.put("manufacturer", brand.getManufacturer().getName());
                }
                
                if (brand.getDosageForm() != null) {
                    details.put("dosageForm", brand.getDosageForm().getName());
                }
                
                response.put("medication", details);
                response.put("message", "✅ Medication found in database");
            } else {
                response.put("exists", false);
                response.put("message", "❌ Medication not found. Please verify manually.");
            }
            
        } catch (Exception e) {
            response.put("exists", false);
            response.put("message", "Error searching: " + e.getMessage());
        }
        
        return response;
    }

    @GetMapping("/search")
    public List<Brand> search(@RequestParam String q) {
        return brandRepository.findByBrandNameContainingIgnoreCase(q);
    }

    @GetMapping
    public List<Brand> getAll() {
        return brandRepository.findAll();
    }
}