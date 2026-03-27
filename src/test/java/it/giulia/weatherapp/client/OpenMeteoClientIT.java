package it.giulia.weatherapp.client;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import it.giulia.weatherapp.model.WeatherData;
import org.junit.jupiter.api.Test;

class OpenMeteoClientIT {

    @Test
    void fetchCurrentTemperatureFromRealApi() throws Exception {
        OpenMeteoClient client = new OpenMeteoClient();

        WeatherData result = client.fetchCurrentTemperature("Rome");

        assertNotNull(result);
        assertFalse(result.cityName().isBlank());
        assertTrue(result.temperature() > -100 && result.temperature() < 100);
        assertTrue(result.unit().contains("C"));
    }
}
