package it.giulia.weatherapp.app;

import it.giulia.weatherapp.model.WeatherData;
import it.giulia.weatherapp.service.WeatherService;
import java.util.Scanner;

/**
 * Punto di ingresso dell'applicazione meteo da console.
 *
 * <p>L'app legge il nome di una citta' da input utente, recupera la temperatura corrente
 * tramite {@link WeatherService} e stampa il risultato in un formato semplice.</p>
 *
 * <p>Esempio di esecuzione:</p>
 *
 * <pre>{@code
 * Inserisci il nome della citta': Roma
 * Temperatura attuale a Roma: 18.7°C
 * }</pre>
 */
public class Main {
    /**
     * Avvia l'applicazione meteo da console.
     *
     * @param args argomenti da riga di comando; attualmente non utilizzati
     */
    public static void main(String[] args) {
        try (Scanner scanner = new Scanner(System.in)) {
            System.out.print("Inserisci il nome della citta': ");
            String city = scanner.nextLine().trim();

            if (city.isEmpty()) {
                System.out.println("Devi inserire il nome di una citta'.");
                return;
            }

            WeatherService weatherService = new WeatherService();
            WeatherData weatherData = weatherService.getCurrentTemperature(city);

            System.out.printf(
                    "Temperatura attuale a %s: %.1f%s%n",
                    weatherData.cityName(),
                    weatherData.temperature(),
                    weatherData.unit());
        } catch (Exception e) {
            String details = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
            System.out.println("Errore durante il recupero dei dati meteo: " + details);
        }
    }
}
