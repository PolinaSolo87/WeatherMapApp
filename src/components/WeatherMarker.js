import React, { useEffect, useState } from 'react';
import { Marker, Callout } from 'react-native-maps';
import { View, Text, StyleSheet } from 'react-native';
import { getWeatherByCity } from '../services/weatherAPI';
import { getWeatherIcon, getWindArrow, getTempColor } from '../utils/icons';

export default function WeatherMarker({ city, coordinate, onPress }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    getWeatherByCity(city)
      .then(data => {
        setWeather(data);
        setError(null);
      })
      .catch(err => {
        setError(err.message);
        setWeather(null);
      })
      .finally(() => setLoading(false));
  }, [city]);

  if (loading) {
    return (
      <Marker coordinate={coordinate}>
        <View style={styles.marker}>
          <Text style={styles.icon}>⏳</Text>
          <Text style={styles.temp}>...</Text>
        </View>
      </Marker>
    );
  }

  if (error) {
    return (
      <Marker coordinate={coordinate}>
        <View style={[styles.marker, styles.errorMarker]}>
          <Text style={styles.icon}>!</Text>
          <Text style={styles.temp}>Error</Text>
        </View>
        <Callout>
          <Text style={styles.errorText}>Error: {error}</Text>
        </Callout>
      </Marker>
    );
  }

  if (!weather) return null;

  const icon = getWeatherIcon(weather.weather[0].id);
  const temp = Math.round(weather.main.temp);
  const tempColor = getTempColor(temp);
  const windArrow = getWindArrow(weather.wind.deg);
  const windSpeed = weather.wind.speed;
  const clouds = weather.clouds.all;
  const pressure = weather.main.pressure;
  const humidity = weather.main.humidity;
  const description = weather.weather[0].description;

  return (
    <Marker coordinate={coordinate} onPress={() => onPress?.(weather, city)}>
      <View style={[styles.marker, { backgroundColor: tempColor }]}>
        <Text style={styles.icon}>{icon}</Text>
        <Text style={styles.temp}>{temp}°</Text>
      </View>
      
      <Callout tooltip>
        <View style={styles.callout}>
          <Text style={styles.cityName}>{weather.name}, {weather.sys.country}</Text>
          
          <View style={styles.divider} />
          
          <View style={styles.calloutRow}>
            <Text style={styles.label}>Температура:</Text>
            <Text style={styles.value}>{temp}°C (ощущается {Math.round(weather.main.feels_like)}°C)</Text>
          </View>
          
          <View style={styles.calloutRow}>
            <Text style={styles.label}>Ветер:</Text>
            <Text style={styles.value}>{windArrow} {windSpeed} м/с</Text>
          </View>
          
          <View style={styles.calloutRow}>
            <Text style={styles.label}>Облачность:</Text>
            <Text style={styles.value}>{clouds}%</Text>
          </View>
          
          <View style={styles.calloutRow}>
            <Text style={styles.label}>Давление:</Text>
            <Text style={styles.value}>{pressure} гПа</Text>
          </View>
          
          <View style={styles.calloutRow}>
            <Text style={styles.label}>Влажность:</Text>
            <Text style={styles.value}>{humidity}%</Text>
          </View>
          
          <View style={styles.calloutRow}>
            <Text style={styles.label}>Погода:</Text>
            <Text style={styles.value}>{description}</Text>
          </View>
        </View>
      </Callout>
    </Marker>
  );
}

const styles = StyleSheet.create({
  marker: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: 'white',
    minWidth: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    elevation: 5,
  },
  errorMarker: {
    backgroundColor: '#ffcccc',
    borderColor: 'red',
  },
  icon: { fontSize: 22 },
  temp: { fontSize: 12, fontWeight: 'bold', color: '#333' },
  errorText: { color: 'red', fontSize: 12 },
  callout: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    elevation: 5,
  },
  cityName: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    textAlign: 'center', 
    marginBottom: 8,
    color: '#1f2937'
  },
  calloutRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginTop: 6 
  },
  label: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  value: {
    fontSize: 12,
    color: '#1f2937',
    fontWeight: '500',
  },
  divider: { 
    height: 1, 
    backgroundColor: '#e5e5e5', 
    marginVertical: 6 
  },
});