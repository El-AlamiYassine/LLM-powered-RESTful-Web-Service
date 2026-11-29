package org.example.translatorresource.service;

import jakarta.validation.constraints.NotNull;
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
    private final RestClient restClient;

    public TranslationService(
            RestClient.Builder builder,
            @Value("${gemini.api.url}") String apiUrl,
            @Value("${gemini.api.key}") String apiKey) {

        this.restClient = builder.build();
        this.apiUrl = apiUrl;
        this.apiKey = apiKey;
    }

    public TranslationResponse translate(TranslationRequest request){
        // 1. Création du prompt
        String prompt = """
        Translate the following text into Moroccan Darija.
        Use natural Moroccan expressions.
        Write the translation using Arabic script.
        Return only the translation without explanations.

        Text: %s
        """.formatted(request.text());
        // 2. Préparer le JSON
        /*
            {
              "contents": [
                {
                  "parts": [
                    {
                      "text": "Translate the following text..."
                    }
                  ]
                }
              ]
            }
         */
        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of(
                                "parts", List.of(
                                        Map.of("text", prompt)
                                )
                        )
                )
        );
        // 4.Envoyer la requête HTTP à Gemini
        JsonNode response = restClient.post()
                .uri(apiUrl)
                .header("x-goog-api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(JsonNode.class);
        // 5. Extraire la traduction
        String translation = response
                .path("candidates")
                .path(0)
                .path("content")
                .path("parts")
                .path(0)
                .path("text")
                .asText(); //Convertit la valeur JSON en String.
        return new TranslationResponse(request.text(),translation);
    }
}
