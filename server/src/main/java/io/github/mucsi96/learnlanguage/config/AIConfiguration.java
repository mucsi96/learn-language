package io.github.mucsi96.learnlanguage.config;

import java.time.Duration;

import org.springframework.ai.elevenlabs.api.ElevenLabsVoicesApi;
import org.springframework.ai.model.elevenlabs.autoconfigure.ElevenLabsConnectionProperties;
import org.springframework.ai.model.google.genai.autoconfigure.chat.GoogleGenAiConnectionProperties;
import org.springframework.ai.model.openai.autoconfigure.OpenAiCommonProperties;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.ReactorClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import com.google.genai.Client;
import com.google.genai.types.HttpOptions;
import com.openai.client.OpenAIClient;
import com.openai.client.okhttp.OpenAIOkHttpClient;

@Configuration
public class AIConfiguration {
  private static final String GEMINI_API_VERSION = "v1beta";

  private final String googleAiBaseUrl;

  AIConfiguration(@Value("${spring.ai.google.genai.base-url:#{null}}") String googleAiBaseUrl) {
    this.googleAiBaseUrl = googleAiBaseUrl;
  }

  @Bean
  OpenAIClient openAIClient(OpenAiCommonProperties connectionProperties) {
    var clientBuilder = OpenAIOkHttpClient.builder().apiKey(connectionProperties.getApiKey());

    if (connectionProperties.getBaseUrl() != null && !connectionProperties.getBaseUrl().isEmpty()) {
      clientBuilder.baseUrl(connectionProperties.getBaseUrl());
    }

    return clientBuilder.build();
  }

  @Bean
  Client googleAiClient(GoogleGenAiConnectionProperties connectionProperties) {
    final HttpOptions.Builder httpOptions = HttpOptions.builder().apiVersion(GEMINI_API_VERSION);
    final HttpOptions resolvedHttpOptions = googleAiBaseUrl != null && !googleAiBaseUrl.isEmpty()
        ? httpOptions.baseUrl(googleAiBaseUrl).build()
        : httpOptions.build();

    return Client.builder()
        .apiKey(connectionProperties.getApiKey())
        .httpOptions(resolvedHttpOptions)
        .build();
  }

  @Bean
  RestClient ideogramRestClient(
      @Value("${spring.ai.ideogram.api-key}") String apiKey,
      @Value("${spring.ai.ideogram.base-url:https://api.ideogram.ai}") String baseUrl,
      @Value("${spring.ai.ideogram.connect-timeout}") Duration connectTimeout,
      @Value("${spring.ai.ideogram.read-timeout}") Duration readTimeout) {
    final ReactorClientHttpRequestFactory requestFactory = new ReactorClientHttpRequestFactory();
    requestFactory.setConnectTimeout(connectTimeout);
    requestFactory.setReadTimeout(readTimeout);

    return RestClient.builder()
        .baseUrl(baseUrl)
        .defaultHeader("Api-Key", apiKey)
        .requestFactory(requestFactory)
        .build();
  }

  @Bean
  XaiChatModel xaiChatModel(
      @Value("${spring.ai.xai.api-key}") String apiKey,
      @Value("${spring.ai.xai.base-url:https://api.x.ai/v1}") String baseUrl) {
    final OpenAIClient xaiClient = OpenAIOkHttpClient.builder()
        .apiKey(apiKey)
        .baseUrl(baseUrl)
        .build();
    return new XaiChatModel(OpenAiChatModel.builder()
        .openAiClient(xaiClient)
        .openAiClientAsync(xaiClient.async())
        .build());
  }

  @Bean
  ElevenLabsVoicesApi elevenLabsVoicesApi(ElevenLabsConnectionProperties connectionProperties) {
    return ElevenLabsVoicesApi.builder()
        .baseUrl(connectionProperties.getBaseUrl())
        .apiKey(connectionProperties.getApiKey())
        .build();
  }
}
