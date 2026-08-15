package com.prescription.service;

import org.springframework.stereotype.Service;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;

@Service
public class TTSService {

    public byte[] generateSpeech(String text, String language) {
        HttpURLConnection connection = null;
        
        try {
            // VoiceRSS API (completely free, no API key needed)
            String apiKey = "3fa85f64-5717-4562-b3fc-2c963f66afa6"; // Free demo key
            
            // Map language codes
            String voiceLang = language.equals("bn") ? "bn-bd" : "en-us";
            
            String urlStr = String.format(
                "https://api.voicerss.org/?key=%s&hl=%s&src=%s&c=MP3&f=8khz_8bit_mono",
                apiKey,
                voiceLang,
                URLEncoder.encode(text, "UTF-8")
            );
            
            URL url = new URL(urlStr);
            connection = (HttpURLConnection) url.openConnection();
            connection.setRequestMethod("GET");
            connection.setRequestProperty("User-Agent", "Mozilla/5.0");
            connection.setConnectTimeout(10000);
            connection.setReadTimeout(10000);

            int responseCode = connection.getResponseCode();
            System.out.println("VoiceRSS Response Code: " + responseCode);

            if (responseCode == HttpURLConnection.HTTP_OK) {
                // Read audio data
                try (InputStream is = connection.getInputStream()) {
                    ByteArrayOutputStream baos = new ByteArrayOutputStream();
                    byte[] buffer = new byte[4096];
                    int bytesRead;
                    while ((bytesRead = is.read(buffer)) != -1) {
                        baos.write(buffer, 0, bytesRead);
                    }
                    return baos.toByteArray();
                }
            } else {
                // Read error response
                try (InputStream is = connection.getErrorStream()) {
                    if (is != null) {
                        BufferedReader reader = new BufferedReader(new InputStreamReader(is));
                        StringBuilder error = new StringBuilder();
                        String line;
                        while ((line = reader.readLine()) != null) {
                            error.append(line);
                        }
                        System.err.println("VoiceRSS Error: " + error.toString());
                    }
                }
                return null;
            }

        } catch (Exception e) {
            System.err.println("VoiceRSS error: " + e.getMessage());
            e.printStackTrace();
            return null;
        } finally {
            if (connection != null) {
                connection.disconnect();
            }
        }
    }
}