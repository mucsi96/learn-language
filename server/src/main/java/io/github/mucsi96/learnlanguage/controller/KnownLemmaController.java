package io.github.mucsi96.learnlanguage.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.mucsi96.learnlanguage.model.KnownLemmasResponse;
import io.github.mucsi96.learnlanguage.service.KnownLemmaService;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class KnownLemmaController {

    private final KnownLemmaService knownLemmaService;

    @GetMapping("/internal/known-lemmas")
    public KnownLemmasResponse getKnownLemmas() {
        return KnownLemmasResponse.builder()
                .lemmas(knownLemmaService.getKnownLemmas())
                .build();
    }
}
