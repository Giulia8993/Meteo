package it.giulia.weatherapp.client;

import it.giulia.weatherapp.model.WeatherData;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Client HTTP per il recupero dei dati meteo da Open-Meteo.
 *
 * <p>Il client usa due endpoint:
 * prima il geocoding per convertire il nome di una citta' in coordinate,
 * poi il forecast per ottenere la temperatura corrente.</p>
 */
public class OpenMeteoClient {
    private static final String GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";
    private static final String FORECAST_API = "https://api.open-meteo.com/v1/forecast";

    private final HttpClient httpClient;
    private final String geocodingApi;
    private final String forecastApi;

    /**
     * Crea un client configurato con {@link HttpClient} di default
     * e con gli endpoint pubblici ufficiali di Open-Meteo.
     */
    public OpenMeteoClient() {
        this(HttpClient.newHttpClient(), GEOCODING_API, FORECAST_API);
    }

    /**
     * Crea un client personalizzato, utile soprattutto nei test.
     *
     * @param httpClient client HTTP da usare per le richieste
     * @param geocodingApi URL base dell'API di geocoding
     * @param forecastApi URL base dell'API forecast
     */
    public OpenMeteoClient(HttpClient httpClient, String geocodingApi, String forecastApi) {
        this.httpClient = httpClient;
        this.geocodingApi = geocodingApi;
        this.forecastApi = forecastApi;
    }

    /**
     * Recupera la temperatura corrente per la citta' richiesta.
     *
     * <p>Il metodo:
     * cerca la citta' tramite geocoding,
     * legge latitudine e longitudine,
     * interroga il forecast corrente
     * e restituisce un {@link WeatherData} con nome citta', temperatura e unita'.</p>
     *
     * <p>Esempio di utilizzo:</p>
     *
     * <pre>{@code
     * OpenMeteoClient client = new OpenMeteoClient();
     * WeatherData weather = client.fetchCurrentTemperature("Roma");
     *
     * System.out.println(weather.cityName());
     * System.out.println(weather.temperature());
     * System.out.println(weather.unit());
     * }</pre>
     *
     * @param city nome della citta' da cercare; non deve essere nullo o vuoto
     * @return dati meteo correnti della prima citta' trovata
     * @throws IllegalArgumentException se la citta' non viene trovata
     * @throws IllegalStateException se la risposta API non contiene i campi attesi
     * @throws IOException se la richiesta HTTP fallisce o la risposta non e' valida
     * @throws InterruptedException se il thread viene interrotto durante la chiamata HTTP
     */
    public WeatherData fetchCurrentTemperature(String city) throws IOException, InterruptedException {
        String geocodingResponse = sendGetRequest(buildGeocodingUrl(city));

        if (!geocodingResponse.contains("\"results\"")) {
            throw new IllegalArgumentException("Nessun risultato trovato per la citta' \"" + city + "\".");
        }

        String resolvedCity = extractFirstString(geocodingResponse, "\"name\"\\s*:\\s*\"([^\"]+)\"");
        double latitude = extractFirstDouble(geocodingResponse, "\"latitude\"\\s*:\\s*(-?\\d+(?:\\.\\d+)?)");
        double longitude = extractFirstDouble(geocodingResponse, "\"longitude\"\\s*:\\s*(-?\\d+(?:\\.\\d+)?)");

        String forecastResponse = sendGetRequest(buildForecastUrl(latitude, longitude));
        double temperature = extractFirstDouble(
                forecastResponse,
                "\"current\"\\s*:\\s*\\{.*?\"temperature_2m\"\\s*:\\s*(-?\\d+(?:\\.\\d+)?)");
        String unit = extractFirstString(
                forecastResponse,
                "\"current_units\"\\s*:\\s*\\{.*?\"temperature_2m\"\\s*:\\s*\"([^\"]+)\"");

        return new WeatherData(resolvedCity, temperature, unit);
    }

    /**
     * Costruisce l'URL per la ricerca geocoding di una citta'.
     *
     * @param city nome della citta'
     * @return URL completo dell'endpoint geocoding
     */
    private String buildGeocodingUrl(String city) {
        String encodedCity = URLEncoder.encode(city, StandardCharsets.UTF_8);
        return geocodingApi + "?name=" + encodedCity + "&count=1&language=it&format=json";
    }

    /**
     * Costruisce l'URL per la richiesta forecast usando coordinate geografiche.
     *
     * @param latitude latitudine della citta'
     * @param longitude longitudine della citta'
     * @return URL completo dell'endpoint forecast
     */
    private String buildForecastUrl(double latitude, double longitude) {
        return forecastApi
                + "?latitude=" + latitude
                + "&longitude=" + longitude
                + "&current=temperature_2m"
                + "&timezone=auto";
    }

    /**
     * Esegue una richiesta HTTP GET e restituisce il corpo della risposta.
     *
     * @param url URL completo da chiamare
     * @return corpo della risposta come stringa JSON
     * @throws IOException se la risposta HTTP non e' valida oppure e' vuota
     * @throws InterruptedException se la richiesta viene interrotta
     */
    private String sendGetRequest(String url) throws IOException, InterruptedException {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .GET()
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() != 200) {
            throw new IOException("Risposta API non valida: HTTP " + response.statusCode());
        }

        if (response.body() == null || response.body().isBlank()) {
            throw new IOException("La risposta API e' vuota.");
        }

        return response.body();
    }

    /**
     * Estrae la prima occorrenza testuale che corrisponde alla regex indicata.
     *
     * @param text testo sorgente da analizzare
     * @param regex espressione regolare usata per estrarre il valore
     * @return prima stringa catturata dalla regex
     * @throws IllegalStateException se la regex non trova alcun valore
     */
    private String extractFirstString(String text, String regex) {
        Matcher matcher = Pattern.compile(regex, Pattern.DOTALL).matcher(text);
        if (!matcher.find()) {
            throw new IllegalStateException("Impossibile leggere il dato richiesto dalla risposta API.");
        }
        return matcher.group(1);
    }

    /**
     * Estrae il primo numero decimale che corrisponde alla regex indicata.
     *
     * @param text testo sorgente da analizzare
     * @param regex espressione regolare usata per estrarre il valore
     * @return valore numerico convertito in {@code double}
     */
    private double extractFirstDouble(String text, String regex) {
        return Double.parseDouble(extractFirstString(text, regex));
    }
}
