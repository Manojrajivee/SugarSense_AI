package com.sugarsense.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI sugarSenseOpenApi() {
        return new OpenAPI()
            .info(new Info()
                .title("SugarSense AI API")
                .version("0.1.0")
                .description("Modular monolith REST API for SugarSense AI (Web + Android)."));
    }
}
