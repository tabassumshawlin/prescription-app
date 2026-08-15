package com.prescription.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "brands")
@Data
public class Brand {
    @Id
    private String id; // brand_id from CSV

    private String brandName;
    private String type; // allopathic/herbal
    private String slug;
    private String strength;
    private String packageContainer;
    private String packageSize;
    private String unitPrice; 
    @ManyToOne
    @JoinColumn(name = "dosage_form_id")
    private DosageForm dosageForm;

    @ManyToOne
    @JoinColumn(name = "manufacturer_id")
    private Manufacturer manufacturer;

    private String searchKey;
}