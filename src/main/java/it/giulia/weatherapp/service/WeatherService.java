package it.giulia.weatherapp.service;

import it.giulia.weatherapp.client.OpenMeteoClient;
import it.giulia.weatherapp.model.WeatherData;
import java.io.IOException;

/**
 * Service applicativo che coordina il recupero dei dati meteo.
 *
 * <p>Questa classe incapsula l'uso di {@link OpenMeteoClient} e offre
 * un punto unico per la logica di business legata al meteo.</p>
 */
public class WeatherService {
    private final OpenMeteoClient openMeteoClient;

    /**
     * Crea un service con il client Open-Meteo di default.
     */
    public WeatherService() {
        this.openMeteoClient = new OpenMeteoClient();
    }

    /**
     * Crea un service con un client personalizzato.
     *
     * <p>Questo costruttore e' utile nei test o in scenari in cui il client
     * deve essere configurato diversamente.</p>
     *
     * @param openMeteoClient client usato per il recupero dei dati meteo
     */
    public WeatherService(OpenMeteoClient openMeteoClient) {
        this.openMeteoClient = openMeteoClient;
    }

    /**
     * Recupera la temperatura corrente della citta' richiesta.
     *
     * <p>Esempio di utilizzo:</p>
     *
     * <pre>{@code
     * WeatherService service = new WeatherService();
     * WeatherData weather = service.getCurrentTemperature("Roma");
     *
     * System.out.println("Citta': " + weather.cityName());
     * System.out.println("Temperatura: " + weather.temperature() + weather.unit());
     * }</pre>
     *
     * @param city nome della citta' da cercare
     * @return oggetto {@link WeatherData} con nome citta', temperatura e unita'
     * @throws IOException se si verifica un errore nella comunicazione con l'API
     * @throws InterruptedException se la richiesta HTTP viene interrotta
     */
    public WeatherData getCurrentTemperature(String city) throws IOException, InterruptedException {
        return openMeteoClient.fetchCurrentTemperature(city);
    }
}
