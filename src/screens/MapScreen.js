import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
  Alert,
  Dimensions,
  ActivityIndicator
} from 'react-native';
import { WebView } from 'react-native-webview';
import { getWeatherByCity } from '../services/weatherAPI';
import { getWeatherIcon, getTempColor } from '../utils/icons';

const { width, height } = Dimensions.get('window');

// 7 городов согласно заданию
const CITIES = [
  { name: 'Москва', coord: { lat: 55.7558, lon: 37.6173 } },
  { name: 'Санкт-Петербург', coord: { lat: 59.9343, lon: 30.3351 } },
  { name: 'Новосибирск', coord: { lat: 55.0084, lon: 82.9357 } },
  { name: 'Екатеринбург', coord: { lat: 56.8389, lon: 60.6057 } },
  { name: 'Казань', coord: { lat: 55.7887, lon: 49.1221 } },
  { name: 'Сочи', coord: { lat: 43.5855, lon: 39.7231 } },
  { name: 'Владивосток', coord: { lat: 43.1155, lon: 131.8855 } }
];

export default function MapScreen() {
  const webviewRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [weatherData, setWeatherData] = useState({});
  const [activeLayer, setActiveLayer] = useState('temperature');

  // Загрузка погоды для всех городов
  useEffect(() => {
    const loadAllWeather = async () => {
      const data = {};
      for (const city of CITIES) {
        try {
          const weather = await getWeatherByCity(city.name);
          data[city.name] = weather;
        } catch (error) {
          console.error(`Ошибка загрузки ${city.name}:`, error);
        }
      }
      setWeatherData(data);
    };
    loadAllWeather();
  }, []);

  // Кнопка "Вернуться к центру"
  const centerMap = () => {
    const jsCode = `
      if (map) {
        map.setView([55.7558, 37.6173], 6);
      }
      true;
    `;
    webviewRef.current?.injectJavaScript(jsCode);
  };

  // Кнопка "Показать все маркеры"
  const showAllMarkers = () => {
    const bounds = CITIES.map(c => `[${c.coord.lat}, ${c.coord.lon}]`).join(',');
    const jsCode = `
      if (map && typeof L !== 'undefined') {
        var bounds = L.latLngBounds([${bounds}]);
        map.fitBounds(bounds);
      }
      true;
    `;
    webviewRef.current?.injectJavaScript(jsCode);
  };

  // Генерация HTML карты
  const getMapHTML = () => {
    // Создаём маркеры с данными погоды
    const markersJS = CITIES.map(city => {
      const weather = weatherData[city.name];
      let icon = '📍';
      let temp = '?';
      let color = '#3b82f6';
      
      if (weather) {
        temp = Math.round(weather.main.temp);
        const weatherId = weather.weather[0].id;
        if (weatherId === 800) icon = '☀️';
        else if (weatherId >= 600 && weatherId < 700) icon = '❄️';
        else if (weatherId >= 300 && weatherId < 600) icon = '🌧️';
        else if (weatherId >= 200 && weatherId < 300) icon = '⛈️';
        else if (weatherId >= 700 && weatherId < 800) icon = '🌫️';
        else icon = '☁️';
        color = getTempColor(temp);
      }
      
      return `
        var customIcon = L.divIcon({
          html: '<div style="background: ${color}; border-radius: 30px; padding: 6px 10px; border: 2px solid white; text-align: center; min-width: 50px; box-shadow: 0 2px 5px rgba(0,0,0,0.2);"><div style="font-size: 20px;">${icon}</div><div style="font-size: 12px; font-weight: bold; color: white;">${temp}°</div></div>',
          className: 'custom-marker',
          iconSize: [50, 50],
          popupAnchor: [0, -25]
        });
        
        var marker = L.marker([${city.coord.lat}, ${city.coord.lon}], { icon: customIcon }).addTo(map);
        
        var popupContent = '<div style="text-align: center; min-width: 150px;">' +
          '<b style="font-size: 16px;">${city.name}</b><br>' +
          '<span style="font-size: 32px;">${icon}</span><br>' +
          '<span style="font-size: 20px; font-weight: bold;">${temp}°C</span><br>' +
          '<hr style="margin: 5px 0;">' +
          '<div style="text-align: left;">' +
          '<div>💨 Ветер: ${weather ? weather.wind.speed : '?'} м/с</div>' +
          '<div>☁️ Облачность: ${weather ? weather.clouds.all : '?'}%</div>' +
          '<div>📊 Давление: ${weather ? weather.main.pressure : '?'} гПа</div>' +
          '<div>💧 Влажность: ${weather ? weather.main.humidity : '?'}%</div>' +
          '</div>' +
          '</div>';
        
        marker.bindPopup(popupContent);
        
        marker.on('click', function() {
          window.ReactNativeWebView.postMessage(JSON.stringify({ city: '${city.name}', weather: ${JSON.stringify(weather || {})} }));
        });
      `;
    }).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes">
        <meta charset="UTF-8">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { margin: 0; padding: 0; overflow: hidden; }
          #map { position: absolute; top: 0; bottom: 0; width: 100%; height: 100%; }
          .custom-marker { background: transparent; border: none; }
          .leaflet-popup-content { margin: 12px; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map').setView([55.7558, 37.6173], 6);
          
          L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CartoDB',
            subdomains: 'abcd',
            maxZoom: 19
          }).addTo(map);
          
          ${markersJS}
          
          window.onload = function() {
            setTimeout(function() {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
            }, 500);
          };
        </script>
      </body>
      </html>
    `;
  };

    const handleMessage = (event) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.city && data.weather) {
                const w = data.weather;
                Alert.alert(
                    `${data.city}`,
                    `Температура: ${Math.round(w.main?.temp || 0)}°C\n` +
                    `Ветер: ${w.wind?.speed || 0} м/с\n` +
                    `Облачность: ${w.clouds?.all || 0}%\n` +
                    `Давление: ${w.main?.pressure || 0} гПа\n` +
                    `Влажность: ${w.main?.humidity || 0}%`
                );
            }
        } catch (e) {
            console.log('Message error:', e);
        }
    };

  // Информация о слоях
  const showLayerInfo = (layer) => {
    const info = {
      temperature: '🌡️ ТЕМПЕРАТУРА\n\nЦвет маркера показывает температуру:\n🔵 Синий: холодно\n🟢 Зелёный: прохладно\n🟡 Жёлтый: тепло\n🟠 Оранжевый: жарко\n🔴 Красный: очень жарко',
      rain: '🌧️ ОСАДКИ\n\nИконки на маркерах:\n☀️ Ясно\n🌧️ Дождь\n❄️ Снег\n⛈️ Гроза\n🌫️ Туман',
      wind: '💨 ВЕТЕР\n\nСкорость ветра указана в м/с при нажатии на маркер',
      clouds: '☁️ ОБЛАЧНОСТЬ\n\nУровень облачности в процентах при нажатии на маркер',
      pressure: '📊 ДАВЛЕНИЕ\n\nАтмосферное давление в гПа при нажатии на маркер'
    };
    Alert.alert(`📋 Слой: ${layer}`, info[layer]);
  };

  const layers = [
    { id: 'temperature', name: '🌡️ Температура' },
    { id: 'rain', name: '🌧️ Осадки' },
    { id: 'wind', name: '💨 Ветер' },
    { id: 'clouds', name: '☁️ Облачность' },
    { id: 'pressure', name: '📊 Давление' }
  ];

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loaderText}>Загрузка карты и погоды...</Text>
        </View>
      )}
      
      <WebView
        ref={webviewRef}
        source={{ html: getMapHTML() }}
        style={styles.map}
        onMessage={handleMessage}
        onLoadEnd={() => setLoading(false)}
        originWhitelist={['*']}
        javaScriptEnabled={true}
        domStorageEnabled={true}
      />

      {/* Панель управления слоями (горизонтальная) */}
      <View style={styles.layerPanelContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.layerPanel}
        >
          {layers.map(layer => (
            <TouchableOpacity
              key={layer.id}
              style={[
                styles.layerButton,
                activeLayer === layer.id && styles.activeLayer
              ]}
              onPress={() => {
                setActiveLayer(layer.id);
                showLayerInfo(layer.id);
              }}
            >
              <Text style={styles.layerButtonText}>{layer.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Кнопка "Вернуться к центру" */}
      <TouchableOpacity style={[styles.button, styles.centerButton]} onPress={centerMap}>
        <Text style={styles.buttonText}>🎯 Вернуться к центру</Text>
      </TouchableOpacity>

      {/* Кнопка "Показать все маркеры" */}
      <TouchableOpacity style={[styles.button, styles.allButton]} onPress={showAllMarkers}>
        <Text style={styles.buttonText}>📍 Показать все маркеры</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  loader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
    zIndex: 10,
  },
  loaderText: { marginTop: 10, fontSize: 16, color: '#666' },
  
  // Панель слоёв
  layerPanelContainer: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  layerPanel: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  layerButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 5,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  activeLayer: {
    backgroundColor: '#007AFF',
  },
  layerButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Кнопки управления
  button: {
    position: 'absolute',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 25,
    backgroundColor: '#007AFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    elevation: 5,
  },
  centerButton: { top: 50, right: 16 },
  allButton: { top: 110, right: 16 },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
});