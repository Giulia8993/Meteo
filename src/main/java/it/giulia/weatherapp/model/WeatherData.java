package it.giulia.weatherapp.model;

/**
 * Modello dati che rappresenta una risposta meteo semplificata.
 *
 * @param cityName nome della citta' risolta dal servizio geocoding
 * @param temperature temperatura corrente della citta'
 * @param unit unita' di misura della temperatura, ad esempio {@code °C}
 */
public record WeatherData(String cityName, double temperature, String unit) {
}
