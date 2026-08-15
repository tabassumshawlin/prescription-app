package com.prescription.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "indications")
@Data
public class Indication {
    @Id
    private String id;
    private String name;
    private String slug;
    private Integer genericsCount;
}