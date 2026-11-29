package org.example.translatorresource.controller;

import jakarta.validation.Valid;
import org.example.translatorresource.dto.TranslationRequest;
import org.example.translatorresource.dto.TranslationResponse;
import org.example.translatorresource.service.TranslationService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class TranslatorResource {

    private final TranslationService translationService;

    public TranslatorResource(TranslationService translationService){

        this.translationService = translationService;
    }
    @PostMapping("/translate")
    public TranslationResponse translate(@Valid @RequestBody TranslationRequest request){
        return translationService.translate(request);
    }
}
