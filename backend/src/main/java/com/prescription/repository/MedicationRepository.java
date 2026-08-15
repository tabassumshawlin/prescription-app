package com.prescription.repository;

import com.prescription.model.Medication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface MedicationRepository extends JpaRepository<Medication, String> {
    
    List<Medication> findByBrandNameContainingIgnoreCase(String brandName);
    
    Medication findByBrandNameIgnoreCase(String brandName);
    
    List<Medication> findByGenericNameContainingIgnoreCase(String genericName);
    
    @Query("SELECT m FROM Medication m WHERE LOWER(m.brandName) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(m.genericName) LIKE LOWER(CONCAT('%', :search, '%'))")
    List<Medication> searchMedications(@Param("search") String search);
}