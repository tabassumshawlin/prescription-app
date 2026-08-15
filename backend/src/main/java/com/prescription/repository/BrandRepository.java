package com.prescription.repository;

import com.prescription.model.Brand;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface BrandRepository extends JpaRepository<Brand, String> {
    
    List<Brand> findByBrandNameContainingIgnoreCase(String brandName);
    
    Brand findByBrandNameIgnoreCase(String brandName);
    
    @Query("SELECT b FROM Brand b WHERE LOWER(b.brandName) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(b.searchKey) LIKE LOWER(CONCAT('%', :search, '%'))")
    List<Brand> searchBrands(@Param("search") String search);
}