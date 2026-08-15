package com.prescription.repository;

import com.prescription.model.DrugClass;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DrugClassRepository extends JpaRepository<DrugClass, String> {
}