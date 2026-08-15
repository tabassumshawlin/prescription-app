package com.prescription.repository;

import com.prescription.model.DosageForm;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DosageFormRepository extends JpaRepository<DosageForm, String> {
}