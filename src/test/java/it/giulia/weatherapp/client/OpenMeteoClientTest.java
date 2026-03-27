package it.giulia.weatherapp.client;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import it.giulia.weatherapp.model.WeatherData;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpHeaders;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import javax.net.ssl.SSLSession;
import org.junit.jupiter.api.Test;

class OpenMeteoClientTest {

    @Test
    void fetchCurrentTemperatureReturnsCityAndTemperature() throws Exception {
        Map<String, String> responses = new HashMap<>();
        responses.put(
                "https://fake-geocoding.test?name=Roma&count=1&language=it&format=json",
                """
                {
                  "results": [
                    {
                      "name": "Roma",
                      "latitude": 41.8933,
                      "longitude": 12.4829
                    }
                  ]
                }
                """);
        responses.put(
                "https://fake-forecast.test?latitude=41.8933&longitude=12.4829&current=temperature_2m&timezone=auto",
                """
                {
                  "current_units": {
                    "temperature_2m": "°C"
                  },
                  "current": {
                    "temperature_2m": 18.7
                  }
                }
                """);

        OpenMeteoClient client = new OpenMeteoClient(
                new FakeHttpClient(responses),
                "https://fake-geocoding.test",
                "https://fake-forecast.test");

        WeatherData result = client.fetchCurrentTemperature("Roma");

        assertEquals("Roma", result.cityName());
        assertEquals(18.7, result.temperature());
        assertEquals("°C", result.unit());
    }

    @Test
    void fetchCurrentTemperatureThrowsWhenCityDoesNotExist() {
        Map<String, String> responses = new HashMap<>();
        responses.put(
                "https://fake-geocoding.test?name=CittaInesistente&count=1&language=it&format=json",
                """
                {
                  "generationtime_ms": 0.2
                }
                """);

        OpenMeteoClient client = new OpenMeteoClient(
                new FakeHttpClient(responses),
                "https://fake-geocoding.test",
                "https://fake-forecast.test");

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> client.fetchCurrentTemperature("CittaInesistente"));

        assertEquals("Nessun risultato trovato per la citta' \"CittaInesistente\".", exception.getMessage());
    }

    @Test
    void fetchCurrentTemperatureThrowsWhenForecastResponseIsMalformed() {
        Map<String, String> responses = new HashMap<>();
        responses.put(
                "https://fake-geocoding.test?name=Roma&count=1&language=it&format=json",
                """
                {
                  "results": [
                    {
                      "name": "Roma",
                      "latitude": 41.8933,
                      "longitude": 12.4829
                    }
                  ]
                }
                """);
        responses.put(
                "https://fake-forecast.test?latitude=41.8933&longitude=12.4829&current=temperature_2m&timezone=auto",
                """
                {
                  "current_units": {},
                  "current": {}
                }
                """);

        OpenMeteoClient client = new OpenMeteoClient(
                new FakeHttpClient(responses),
                "https://fake-geocoding.test",
                "https://fake-forecast.test");

        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> client.fetchCurrentTemperature("Roma"));

        assertEquals("Impossibile leggere il dato richiesto dalla risposta API.", exception.getMessage());
    }

    private static final class FakeHttpClient extends HttpClient {
        private final Map<String, String> responses;

        private FakeHttpClient(Map<String, String> responses) {
            this.responses = responses;
        }

        @Override
        public <T> HttpResponse<T> send(HttpRequest request, HttpResponse.BodyHandler<T> responseBodyHandler)
                throws IOException {
            String responseBody = responses.get(request.uri().toString());
            if (responseBody == null) {
                throw new IOException("Nessuna risposta finta configurata per " + request.uri());
            }

            @SuppressWarnings("unchecked")
            T body = (T) responseBody;
            return new FakeHttpResponse<>(request, body, 200);
        }

        @Override
        public <T> java.util.concurrent.CompletableFuture<HttpResponse<T>> sendAsync(
                HttpRequest request,
                HttpResponse.BodyHandler<T> responseBodyHandler) {
            throw new UnsupportedOperationException("Non usato in questi test");
        }

        @Override
        public <T> java.util.concurrent.CompletableFuture<HttpResponse<T>> sendAsync(
                HttpRequest request,
                HttpResponse.BodyHandler<T> responseBodyHandler,
                HttpResponse.PushPromiseHandler<T> pushPromiseHandler) {
            throw new UnsupportedOperationException("Non usato in questi test");
        }

        @Override
        public Optional<java.net.CookieHandler> cookieHandler() {
            return Optional.empty();
        }

        @Override
        public Optional<java.time.Duration> connectTimeout() {
            return Optional.empty();
        }

        @Override
        public Redirect followRedirects() {
            return Redirect.NEVER;
        }

        @Override
        public Optional<java.net.ProxySelector> proxy() {
            return Optional.empty();
        }

        @Override
        public javax.net.ssl.SSLContext sslContext() {
            return null;
        }

        @Override
        public javax.net.ssl.SSLParameters sslParameters() {
            return null;
        }

        @Override
        public Optional<java.net.Authenticator> authenticator() {
            return Optional.empty();
        }

        @Override
        public HttpClient.Version version() {
            return HttpClient.Version.HTTP_1_1;
        }

        @Override
        public Optional<java.util.concurrent.Executor> executor() {
            return Optional.empty();
        }
    }

    private record FakeHttpResponse<T>(HttpRequest request, T body, int statusCode) implements HttpResponse<T> {
        @Override
        public int statusCode() {
            return statusCode;
        }

        @Override
        public HttpRequest request() {
            return request;
        }

        @Override
        public Optional<HttpResponse<T>> previousResponse() {
            return Optional.empty();
        }

        @Override
        public HttpHeaders headers() {
            return HttpHeaders.of(Map.of("Content-Type", java.util.List.of("application/json")), (a, b) -> true);
        }

        @Override
        public T body() {
            return body;
        }

        @Override
        public Optional<SSLSession> sslSession() {
            return Optional.empty();
        }

        @Override
        public URI uri() {
            return request.uri();
        }

        @Override
        public HttpClient.Version version() {
            return HttpClient.Version.HTTP_1_1;
        }
    }
}
