package com.prescription.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;

import java.util.*;

@Service
public class OpenRouterService {

    @Value("${openrouter.api-key}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public String extractTextFromImage(String base64Image) {
        try {
            String url = "https://openrouter.ai/api/v1/chat/completions";

            // Build request body with best models
            Map<String, Object> requestBody = new HashMap<>();
            
            // Best model options for medical text extraction:
            // Option 1: GPT-4 (Best quality)
            requestBody.put("model", "openai/gpt-4o-mini");
            
            // Option 2: Claude (Great for medical text)
            // requestBody.put("model", "anthropic/claude-3-haiku");
            
            // Option 3: Gemini Pro (Good for images)
            // requestBody.put("model", "google/gemini-1.5-flash");

            List<Map<String, Object>> messages = new ArrayList<>();
            
            // System prompt for medical extraction
            Map<String, Object> systemMessage = new HashMap<>();
            systemMessage.put("role", "system");
            systemMessage.put("content", 
                "You are a medical assistant specializing in prescription analysis. " +
                "Extract prescription details from the image. " +
                "Return ONLY valid JSON with this exact structure: " +
                "{\"diseaseName\": \"diagnosis\", \"medications\": [{\"name\": \"drug\", \"dosage\": \"amount\", \"frequency\": \"times\"}], \"specialInstructions\": \"notes\"}"
            );
            messages.add(systemMessage);

            // User message with image
            Map<String, Object> userMessage = new HashMap<>();
            userMessage.put("role", "user");
            
            List<Map<String, Object>> content = new ArrayList<>();
            
            Map<String, Object> textContent = new HashMap<>();
            textContent.put("type", "text");
            textContent.put("text", "Extract prescription details from this image. Return JSON only.");
            content.add(textContent);
            
            Map<String, Object> imageContent = new HashMap<>();
            imageContent.put("type", "image_url");
            Map<String, String> imageUrl = new HashMap<>();
            imageUrl.put("url", "data:image/jpeg;base64," + base64Image);
            imageContent.put("image_url", imageUrl);
            content.add(imageContent);
            
            userMessage.put("content", content);
            messages.add(userMessage);

            requestBody.put("messages", messages);
            
            // Optional: Add temperature for consistent results
            requestBody.put("temperature", 0.2);

            // Headers with API key
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Authorization", "Bearer " + apiKey);
            headers.set("HTTP-Referer", "http://localhost:3000");
            headers.set("X-Title", "Prescription App");

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            // Make API call
            ResponseEntity<String> response = restTemplate.exchange(
                url,
                HttpMethod.POST,
                entity,
                String.class
            );

            // Parse response
            JsonNode root = objectMapper.readTree(response.getBody());
            String contentText = root.path("choices").get(0).path("message").path("content").asText();
            
            // Try to parse and format the JSON
            try {
                JsonNode jsonResponse = objectMapper.readTree(contentText);
                return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(jsonResponse);
            } catch (Exception e) {
                return contentText;
            }

        } catch (Exception e) {
            System.err.println("Error calling OpenRouter: " + e.getMessage());
            return "{\"error\": \"" + e.getMessage() + "\"}";
        }
    }
}