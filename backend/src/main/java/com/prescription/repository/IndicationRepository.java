package com.prescription.repository;

import com.prescription.model.Indication;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IndicationRepository extends JpaRepository<Indication, String> {
}