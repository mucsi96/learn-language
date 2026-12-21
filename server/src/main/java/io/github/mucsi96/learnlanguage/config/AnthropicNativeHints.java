package io.github.mucsi96.learnlanguage.config;

import org.springframework.aot.hint.RuntimeHints;
import org.springframework.aot.hint.RuntimeHintsRegistrar;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.ImportRuntimeHints;

/**
 * Reachability metadata for the Anthropic SDK's request and response models.
 *
 * The SDK is written in Kotlin, and Spring AI hands its parameter objects to
 * the SDK's own Jackson {@code ObjectMapper}, which has
 * {@code jackson-module-kotlin} registered. For a Kotlin class that module does
 * not read the constructor with plain Java reflection: it asks
 * {@code ReflectJvmMapping} to map the Kotlin constructor back to a
 * {@code java.lang.reflect.Constructor}. In a native image without metadata
 * that mapping finds nothing, and rather than a missing-reflection error it
 * fails as
 *
 * <pre>
 * KotlinReflectionInternalError: Could not compute caller for function:
 *     fun &lt;init&gt;(JsonField&lt;Long&gt;, JsonField&lt;List&lt;MessageParam&gt;&gt;, ...)
 * </pre>
 *
 * thrown while serializing the request body - so the symptom is every call to
 * the model failing at request time, with a stack trace naming Kotlin's
 * reflection internals rather than anything that is missing.
 *
 * Since 3.x the SDK ships a {@code reflect-config.json}, but it registers its
 * whole model surface, three quarters of it {@code com.anthropic.models.beta},
 * which nothing here calls. Together with the other SDKs that pushes the image
 * builder past the memory a CI runner has, so the build excludes it
 * ({@code --exclude-config} in {@code pom.xml}) and registers here the
 * packages this application and Spring AI use: messages, the shared core, and
 * the API error types directly in {@code com.anthropic.models} that failed
 * requests are read into.
 *
 * Only the native image needs any of this. The AOT-on-JVM run described in
 * AGENTS.md cannot show the failure - reflection always works there.
 */
@Configuration(proxyBeanMethods = false)
@ImportRuntimeHints(AnthropicNativeHints.Registrar.class)
public class AnthropicNativeHints {

  static class Registrar implements RuntimeHintsRegistrar {

    @Override
    public void registerHints(RuntimeHints hints, ClassLoader classLoader) {
      ClassPathReflectionHints.registerPackages(hints, classLoader,
          "com.anthropic.models.messages",
          "com.anthropic.core");
      ClassPathReflectionHints.registerTopLevelPackage(hints, classLoader, "com.anthropic.models");
    }
  }
}
