
package org.example.translatorresource.service;

import org.springframework.beans.factory.annotation.Value;
import org.example.translatorresource.dto.TranslationRequest;
import org.example.translatorresource.dto.TranslationResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

@Service
public class TranslationService {

        private final String apiKey;
        private final String apiUrl;
        private final String model;
        private final RestClient restClient;

        public TranslationService(
                        RestClient.Builder builder,
                        @Value("${groq.api.url}") String apiUrl,
                        @Value("${groq.api.key}") String apiKey,
                        @Value("${groq.api.model}") String model) {

                this.restClient = builder.build();
                this.apiUrl = apiUrl;
                this.apiKey = apiKey;
                this.model = model;
        }

        public TranslationResponse translate(TranslationRequest request) {

                String systemPrompt = """
                                Translate the user's text into Moroccan Darija.
                                Use natural Moroccan expressions.
                                Write the translation using Arabic script.
                                Return only the translation without explanations.
                                """;

                // Prepare Chat Completions request
                Map<String, Object> body = Map.of(
                                "model", model,
                                "messages", List.of(
                                                Map.of(
                                                                "role", "system",
                                                                "content", systemPrompt),
                                                Map.of(
                                                                "role", "user",
                                                                "content", request.text())),
                                "temperature", 0.3);

                // Send request to Groq
                JsonNode response = restClient.post()
                                .uri(apiUrl)
                                .header("Authorization", "Bearer " + apiKey)
                                .contentType(MediaType.APPLICATION_JSON)
                                .body(body)
                                .retrieve()
                                .body(JsonNode.class);

                // Extract translation
                String translation = response
                                .path("choices")
                                .path(0)
                                .path("message")
                                .path("content")
                                .asText("");

                if (translation.isBlank()) {
                        throw new IllegalStateException(
                                        "Groq returned an empty translation.");
                }

                return new TranslationResponse(
                                request.text(),
                                translation.trim());
        }
}
