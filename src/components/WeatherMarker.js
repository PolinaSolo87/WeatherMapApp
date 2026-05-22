import React, { useEffect, useState } from 'react';
import { Marker } from 'react-native-maps';
import { View, Text, StyleSheet } from 'react-native';
import { getWeatherByCity } from '../services/weatherAPI';
import { getWeatherIcon, getTempColor } from '../utils/icons';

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
      <Marker coordinate={coordinate} onPress={() => onPress?.(null, city)}>
        <View style={styles.marker}>
          <Text style={styles.icon}>⏳</Text>
          <Text style={styles.temp}>Загрузка...</Text>
        </View>
      </Marker>
    );
  }

  if (error) {
    return (
      <Marker coordinate={coordinate} onPress={() => onPress?.(null, city)}>
        <View style={[styles.marker, styles.errorMarker]}>
          <Text style={styles.icon}>⚠️</Text>
          <Text style={styles.temp}>Ошибка</Text>
        </View>
      </Marker>
    );
  }

  if (!weather) return null;

  const icon = getWeatherIcon(weather.weather[0].id);
  const temp = Math.round(weather.main.temp);
  const tempColor = getTempColor(temp);

  return (
    <Marker coordinate={coordinate} onPress={() => onPress?.(weather, city)}>
      <View style={[styles.marker, { backgroundColor: tempColor }]}>
        <Text style={styles.icon}>{icon}</Text>
        <Text style={styles.temp}>{temp}°</Text>
      </View>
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
    backgroundColor: 'rgba(255,255,255,0.9)',
    minWidth: 55,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    elevation: 5,
  },
  errorMarker: {
    backgroundColor: '#ffcccc',
    borderColor: 'red',
  },
  icon: {
    fontSize: 24,
  },
  temp: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
});