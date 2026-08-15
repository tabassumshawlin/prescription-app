package com.prescription.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "manufacturers")
@Data
public class Manufacturer {
    @Id
    private String id;
    private String name;
    private String slug;
    private Integer genericsCount;
    private Integer brandNamesCount;
}