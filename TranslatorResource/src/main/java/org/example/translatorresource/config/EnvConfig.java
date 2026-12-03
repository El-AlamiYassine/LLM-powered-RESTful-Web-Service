package org.example.translatorresource.config;

import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.context.annotation.Configuration;

// Cette classe va charger automatiquement les variables depuis .env et les rendre accessibles à Spring.
@Configuration
public class EnvConfig {

    private static final Dotenv dotenv = Dotenv.configure()
            .ignoreIfMissing()
            .load();

    public EnvConfig() {
        System.setProperty("GEMINI_API_KEY",
                dotenv.get("GEMINI_API_KEY"));

        System.setProperty("GEMINI_API_URL",
                dotenv.get("GEMINI_API_URL"));

        System.setProperty("APP_USERNAME",
                dotenv.get("APP_USERNAME"));

        System.setProperty("APP_PASSWORD",
                dotenv.get("APP_PASSWORD"));
    }
}