package com.prescription.controller;

import com.prescription.service.TTSService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tts")
public class TTSController {

    @Autowired
    private TTSService ttsService;

    @PostMapping("/speak")
    public ResponseEntity<byte[]> speak(@RequestBody TTSRequest request) {
        try {
            String text = request.getText();
            String language = request.getLanguage() != null ? request.getLanguage() : "bn";
            
            System.out.println("🔊 TTS Request - Text: " + text);
            System.out.println("🔊 TTS Request - Language: " + language);
            
            byte[] audioData = ttsService.generateSpeech(text, language);
            
            if (audioData == null || audioData.length == 0) {
                System.err.println("❌ TTS: No audio data received");
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
            }
            
            System.out.println("✅ TTS: Audio generated successfully! Size: " + audioData.length + " bytes");
            
            HttpHeaders headers = new HttpHeaders();
            headers.set(HttpHeaders.CONTENT_TYPE, "audio/mpeg");
            headers.set(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=speech.mp3");
            
            return new ResponseEntity<>(audioData, headers, HttpStatus.OK);
            
        } catch (Exception e) {
            System.err.println("❌ TTS Controller error: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
        }
    }
}

class TTSRequest {
    private String text;
    private String language;

    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
}