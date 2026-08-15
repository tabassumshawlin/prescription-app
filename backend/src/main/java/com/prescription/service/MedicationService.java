package com.prescription.service;

import com.prescription.model.Medication;
import com.prescription.repository.MedicationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;

@Service
public class MedicationService {

    @Autowired
    private MedicationRepository medicationRepository;

    public List<Medication> searchMedications(String query) {
        if (query == null || query.trim().isEmpty()) {
            return medicationRepository.findAll();
        }
        return medicationRepository.searchMedications(query.trim());
    }

    public List<Medication> findByBrandName(String brandName) {
        return medicationRepository.findByBrandNameContainingIgnoreCase(brandName);
    }

    public Medication findExactMatch(String brandName) {
        return medicationRepository.findByBrandNameIgnoreCase(brandName.trim());
    }

    public Medication findById(String id) {
        Optional<Medication> optional = medicationRepository.findById(id);
        return optional.orElse(null);
    }

    public Medication saveMedication(Medication medication) {
        return medicationRepository.save(medication);
    }

    public void saveAllMedications(List<Medication> medications) {
        medicationRepository.saveAll(medications);
    }

    public Medication verifyMedication(String brandName) {
        List<Medication> results = medicationRepository.findByBrandNameContainingIgnoreCase(brandName);
        return results.isEmpty() ? null : results.get(0);
    }

    public void deleteMedication(String id) {
        medicationRepository.deleteById(id);
    }
}