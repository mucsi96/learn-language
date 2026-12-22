package io.github.mucsi96.learnlanguage.controller;

import java.util.Arrays;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.github.mucsi96.learnlanguage.model.CardType;
import io.github.mucsi96.learnlanguage.model.KnownLemmasResponse;
import io.github.mucsi96.learnlanguage.model.WordSourcesResponse;
import io.github.mucsi96.learnlanguage.service.KnownLemmaService;
import io.github.mucsi96.learnlanguage.service.SourceGroupService;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class InternalController {

    private final KnownLemmaService knownLemmaService;
    private final SourceGroupService sourceGroupService;

    @GetMapping("/internal/known-lemmas")
    public KnownLemmasResponse getKnownLemmas(
            @RequestParam(name = "groupId") List<String> groupIds,
            @RequestParam CardType cardType) {
        return KnownLemmasResponse.builder()
                .lemmas(knownLemmaService.getKnownLemmas(groupIds, cardType))
                .build();
    }

    @GetMapping("/internal/word-sources")
    public WordSourcesResponse getWordSources() {
        return WordSourcesResponse.builder()
                .sourceGroups(sourceGroupService.getSourceGroupsByName())
                .cardTypes(Arrays.stream(CardType.values()).map(CardType::name).toList())
                .build();
    }
}
