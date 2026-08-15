package com.prescription.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "drug_classes")
@Data
public class DrugClass {
    @Id
    private String id;
    private String name;
    private String slug;
    private Integer genericsCount;
}