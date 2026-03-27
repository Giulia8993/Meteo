package it.giulia.weatherapp.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import it.giulia.weatherapp.client.OpenMeteoClient;
import it.giulia.weatherapp.model.WeatherData;
import java.io.IOException;
import org.junit.jupiter.api.Test;

class WeatherServiceTest {

    @Test
    void getCurrentTemperatureDelegatesToClient() throws IOException, InterruptedException {
        OpenMeteoClient client = new StubOpenMeteoClient();
        WeatherService service = new WeatherService(client);

        WeatherData result = service.getCurrentTemperature("Milano");

        assertEquals("Milano", result.cityName());
        assertEquals(22.4, result.temperature());
        assertEquals("°C", result.unit());
    }

    private static final class StubOpenMeteoClient extends OpenMeteoClient {
        @Override
        public WeatherData fetchCurrentTemperature(String city) {
            return new WeatherData(city, 22.4, "°C");
        }
    }
}
