package org.example.translatorresource.dto;


import jakarta.validation.constraints.NotBlank;

public record TranslationRequest(
        @NotBlank(message = "text cannot be empty")
        String text
) {
}
