package com.prescription.service;

import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.KeycloakBuilder;
import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import jakarta.ws.rs.core.Response;
import java.util.*;

@Service
public class KeycloakService {

    @Value("${keycloak.auth-server-url}")
    private String serverUrl;

    @Value("${keycloak.realm}")
    private String realm;

    @Value("${keycloak.admin.client-id}")
    private String adminClientId;

    @Value("${keycloak.admin.username}")
    private String adminUsername;

    @Value("${keycloak.admin.password}")
    private String adminPassword;

    private Keycloak getAdminInstance() {
        return KeycloakBuilder.builder()
            .serverUrl(serverUrl)
            .realm("master")
            .clientId(adminClientId)
            .username(adminUsername)
            .password(adminPassword)
            .build();
    }

    public String createUser(String email, String firstName, String lastName, String role, String password) {
        try {
            Keycloak keycloak = getAdminInstance();
            
            UserRepresentation user = new UserRepresentation();
            user.setUsername(email);
            user.setEmail(email);
            user.setFirstName(firstName);
            user.setLastName(lastName);
            user.setEnabled(true);
            user.setEmailVerified(true);
            
            CredentialRepresentation credential = new CredentialRepresentation();
            credential.setType(CredentialRepresentation.PASSWORD);
            credential.setValue(password);
            credential.setTemporary(false);
            user.setCredentials(Collections.singletonList(credential));

            Response response = keycloak.realm(realm).users().create(user);
            
            if (response.getStatus() != 201) {
                String error = response.readEntity(String.class);
                throw new RuntimeException("Failed to create user: " + error);
            }

            String location = response.getLocation().toString();
            String userId = location.substring(location.lastIndexOf("/") + 1);
            
            assignRole(userId, role);
            
            System.out.println("✅ User created in Keycloak: " + email + " with role: " + role);
            
            return userId;
            
        } catch (Exception e) {
            System.err.println("❌ Keycloak error: " + e.getMessage());
            throw new RuntimeException("Error creating user in Keycloak: " + e.getMessage());
        }
    }

    public void assignRole(String userId, String roleName) {
        try {
            Keycloak keycloak = getAdminInstance();
            
            RoleRepresentation role;
            try {
                role = keycloak.realm(realm)
                    .roles()
                    .get(roleName)
                    .toRepresentation();
            } catch (Exception e) {
                System.err.println("❌ Role '" + roleName + "' not found in Keycloak");
                throw new RuntimeException("Role '" + roleName + "' does not exist. Please create it in Keycloak.");
            }
            
            keycloak.realm(realm)
                .users()
                .get(userId)
                .roles()
                .realmLevel()
                .add(Collections.singletonList(role));
                
            System.out.println("✅ Role '" + roleName + "' assigned to user");
                
        } catch (Exception e) {
            throw new RuntimeException("Error assigning role: " + e.getMessage());
        }
    }

    public void updateUserStatus(String userId, boolean enabled) {
        try {
            Keycloak keycloak = getAdminInstance();
            UserRepresentation user = keycloak.realm(realm)
                .users()
                .get(userId)
                .toRepresentation();
            user.setEnabled(enabled);
            keycloak.realm(realm)
                .users()
                .get(userId)
                .update(user);
        } catch (Exception e) {
            throw new RuntimeException("Error updating user status: " + e.getMessage());
        }
    }

    public List<Map<String, String>> getUsersByRole(String role) {
        try {
            Keycloak keycloak = getAdminInstance();
            List<UserRepresentation> users = keycloak.realm(realm).users().list();
            List<Map<String, String>> result = new ArrayList<>();
            
            for (UserRepresentation user : users) {
                List<RoleRepresentation> userRoles = keycloak.realm(realm)
                    .users()
                    .get(user.getId())
                    .roles()
                    .realmLevel()
                    .listAll();
                
                boolean hasRole = userRoles.stream()
                    .anyMatch(r -> r.getName().equalsIgnoreCase(role));
                
                if (hasRole) {
                    Map<String, String> userInfo = new HashMap<>();
                    userInfo.put("id", user.getId());
                    userInfo.put("username", user.getUsername());
                    userInfo.put("email", user.getEmail());
                    userInfo.put("firstName", user.getFirstName() != null ? user.getFirstName() : "");
                    userInfo.put("lastName", user.getLastName() != null ? user.getLastName() : "");
                    userInfo.put("enabled", String.valueOf(user.isEnabled()));
                    String userRole = userRoles.stream()
                        .filter(r -> r.getName().equalsIgnoreCase(role))
                        .findFirst()
                        .map(RoleRepresentation::getName)
                        .orElse(role);
                    userInfo.put("role", userRole);
                    result.add(userInfo);
                }
            }
            return result;
        } catch (Exception e) {
            throw new RuntimeException("Error getting users: " + e.getMessage());
        }
    }

    public List<Map<String, String>> getAllUsersWithRoles() {
        try {
            Keycloak keycloak = getAdminInstance();
            List<UserRepresentation> users = keycloak.realm(realm).users().list();
            List<Map<String, String>> result = new ArrayList<>();
            
            for (UserRepresentation user : users) {
                List<RoleRepresentation> userRoles = keycloak.realm(realm)
                    .users()
                    .get(user.getId())
                    .roles()
                    .realmLevel()
                    .listAll();
                
                Map<String, String> userInfo = new HashMap<>();
                userInfo.put("id", user.getId());
                userInfo.put("username", user.getUsername());
                userInfo.put("email", user.getEmail());
                userInfo.put("firstName", user.getFirstName() != null ? user.getFirstName() : "");
                userInfo.put("lastName", user.getLastName() != null ? user.getLastName() : "");
                userInfo.put("enabled", String.valueOf(user.isEnabled()));
                
                // Get the first non-default role
                String role = userRoles.stream()
                    .map(RoleRepresentation::getName)
                    .filter(r -> !r.equals("offline_access") && !r.equals("uma_authorization") && !r.equals("default-roles-prescription-app"))
                    .findFirst()
                    .orElse("patient");
                userInfo.put("role", role);
                
                result.add(userInfo);
            }
            return result;
        } catch (Exception e) {
            throw new RuntimeException("Error getting all users: " + e.getMessage());
        }
    }

    public void deleteUser(String userId) {
        try {
            Keycloak keycloak = getAdminInstance();
            keycloak.realm(realm).users().get(userId).remove();
        } catch (Exception e) {
            throw new RuntimeException("Error deleting user: " + e.getMessage());
        }
    }
}