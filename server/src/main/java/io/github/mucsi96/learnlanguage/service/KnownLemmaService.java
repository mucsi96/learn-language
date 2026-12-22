package io.github.mucsi96.learnlanguage.service;

import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class KnownLemmaService {

    private final JdbcClient jdbc;

    public List<String> getKnownLemmas() {
        return jdbc.sql("""
                SELECT word FROM learn_language.known_words
                UNION
                SELECT data->>'word' FROM learn_language.cards
                WHERE type = 'VOCABULARY' AND btrim(data->>'word') <> ''
                """)
                .query(String.class)
                .list()
                .stream()
                .flatMap(word -> ContentTextService.matchingKeys(word).stream())
                .distinct()
                .sorted()
                .toList();
    }
}
