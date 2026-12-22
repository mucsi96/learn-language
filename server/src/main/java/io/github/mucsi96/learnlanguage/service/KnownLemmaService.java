package io.github.mucsi96.learnlanguage.service;

import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import io.github.mucsi96.learnlanguage.model.CardType;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class KnownLemmaService {

    private final JdbcClient jdbc;

    public List<String> getKnownLemmas(List<String> groupIds, CardType cardType) {
        return jdbc.sql("""
                SELECT word FROM learn_language.known_words
                UNION
                SELECT c.data->>'word' FROM learn_language.cards c
                JOIN learn_language.sources s ON s.id = c.source_id
                WHERE s.group_id IN (:groupIds) AND c.type = :cardType
                AND btrim(c.data->>'word') <> ''
                """)
                .param("groupIds", groupIds)
                .param("cardType", cardType.name())
                .query(String.class)
                .list()
                .stream()
                .flatMap(word -> ContentTextService.matchingKeys(word).stream())
                .distinct()
                .sorted()
                .toList();
    }
}
