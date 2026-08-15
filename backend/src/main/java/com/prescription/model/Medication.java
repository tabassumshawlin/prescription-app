package com.prescription.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "medications")
@Data
public class Medication {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    private String brandName;
    private String genericName;
    private String strength;
    private String manufacturer;
    private String dosageForm;
    private String medicineType;
    private String drugClass;
    private String indications;
    private String packageContainer;
    private String packageSize;
    private String unitPrice;
    
    @Column(columnDefinition = "TEXT")
    private String indicationDescription;
    @Column(columnDefinition = "TEXT")
    private String pharmacologyDescription;
    @Column(columnDefinition = "TEXT")
    private String dosageAdministrationDescription;
    private String monographicLink;

    // For searching
    private String searchKey;
}