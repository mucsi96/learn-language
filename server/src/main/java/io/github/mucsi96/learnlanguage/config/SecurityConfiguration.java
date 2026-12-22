package io.github.mucsi96.learnlanguage.config;

import java.util.Collection;
import java.util.Optional;
import java.util.stream.Stream;

import org.springframework.context.annotation.Bean;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfFilter;

@Configuration
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfiguration {

  @Bean
  @Order(1)
  SecurityFilterChain dictionaryFilterChain(HttpSecurity http)
      throws Exception {

    http.securityMatcher("/api/dictionary", "/api/known-cards");
    http.csrf(csrf -> csrf.disable());
    http.authorizeHttpRequests(requests -> requests.anyRequest().permitAll());

    return http.build();
  }

  @Bean
  @Order(2)
  SecurityFilterChain securityFilterChain(HttpSecurity http, @Value("${app-origin}") String appOrigin)
      throws Exception {

    http.oauth2ResourceServer(oauth2 -> oauth2
        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())));

    // The gateway supplies bearer tokens from HttpOnly sessions, so bearer
    // requests must also pass browser mutation protection.
    http.csrf(csrf -> csrf.disable());
    http.addFilterBefore(new MutationOriginFilter(appOrigin), CsrfFilter.class);

    http.authorizeHttpRequests(requests -> requests
        .requestMatchers(
            "/api/test/cleanup-storage",
            "/api/environment",
            "/api/source/*/content/*/media",
            "/actuator/**",
            "/internal/**")
        .permitAll()
        .anyRequest().hasAuthority("SCOPE_api-access"));

    return http.build();
  }

  private JwtAuthenticationConverter jwtAuthenticationConverter() {
    final JwtGrantedAuthoritiesConverter scopeConverter = new JwtGrantedAuthoritiesConverter();

    final JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(jwt -> Stream.concat(
        scopeConverter.convert(jwt).stream(),
        Optional.ofNullable(jwt.getClaimAsStringList("roles"))
            .stream()
            .flatMap(Collection::stream)
            .map(role -> new SimpleGrantedAuthority("APPROLE_" + role)))
        .toList());
    return converter;
  }
}
