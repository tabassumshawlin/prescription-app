package com.prescription.repository;

import com.prescription.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, String> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    List<User> findByRoleAndStatus(String role, String status);
    List<User> findByStatus(String status);
    List<User> findByRole(String role);
}