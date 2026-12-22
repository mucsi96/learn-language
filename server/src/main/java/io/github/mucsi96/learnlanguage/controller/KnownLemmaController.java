package io.github.mucsi96.learnlanguage.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.github.mucsi96.learnlanguage.model.CardType;
import io.github.mucsi96.learnlanguage.model.KnownLemmasResponse;
import io.github.mucsi96.learnlanguage.service.KnownLemmaService;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class KnownLemmaController {

    private final KnownLemmaService knownLemmaService;

    @GetMapping("/internal/known-lemmas")
    public KnownLemmasResponse getKnownLemmas(
            @RequestParam(name = "groupId") List<String> groupIds,
            @RequestParam CardType cardType) {
        return KnownLemmasResponse.builder()
                .lemmas(knownLemmaService.getKnownLemmas(groupIds, cardType))
                .build();
    }
}
