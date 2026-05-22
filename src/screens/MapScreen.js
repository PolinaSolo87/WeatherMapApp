import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
  Alert,
  Modal,
  Dimensions,
  ActivityIndicator
} from 'react-native';
import { WebView } from 'react-native-webview';

const { width, height } = Dimensions.get('window');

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
  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedWeather, setSelectedWeather] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeLayer, setActiveLayer] = useState('temperature');
  const [weatherCache, setWeatherCache] = useState({});

  // Загрузка погоды для города
  const loadWeatherForCity = async (cityName) => {
    if (weatherCache[cityName]) return weatherCache[cityName];
    
    try {
      const { getWeatherByCity } = await import('../services/weatherAPI');
      const weather = await getWeatherByCity(cityName);
      setWeatherCache(prev => ({ ...prev, [cityName]: weather }));
      return weather;
    } catch (error) {
      console.error('Weather error:', error);
      return null;
    }
  };

  // Загрузка погоды для всех городов при старте
  useEffect(() => {
    CITIES.forEach(city => {
      loadWeatherForCity(city.name);
    });
  }, []);

  const centerMap = () => {
    const jsCode = `
      if (map) {
        map.setView([55.7558, 37.6173], 6);
      }
      true;
    `;
    webviewRef.current?.injectJavaScript(jsCode);
  };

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

  const handleMarkerPress = async (cityName) => {
    const weather = await loadWeatherForCity(cityName);
    if (!weather) {
      Alert.alert('Ошибка', `Не удалось загрузить погоду для города ${cityName}`);
      return;
    }
    setSelectedCity(cityName);
    setSelectedWeather(weather);
    setModalVisible(true);
  };

  const showLayerInfo = (layer) => {
    const layerInfo = {
      temperature: '🌡️ ТЕМПЕРАТУРА\n\nОтображается цветом маркера:\n• Синий: -20° и ниже\n• Зелёный: 0-10°\n• Жёлтый: 10-20°\n• Оранжевый: 20-30°\n• Красный: 30°+',
      rain: '🌧️ ОСАДКИ\n\n• ☀️ Ясно\n• 🌧️ Дождь\n• ❄️ Снег\n• ⛈️ Гроза\n• 🌫️ Туман',
      wind: '💨 ВЕТЕР\n\nСкорость в м/с\nНаправление указано стрелкой',
      clouds: '☁️ ОБЛАЧНОСТЬ\n\nОтображается в процентах (0-100%)\nЧем выше %, тем пасмурнее',
      pressure: '📊 ДАВЛЕНИЕ\n\nИзмеряется в гПа (гектопаскалях)\nНорма: 1013 гПа'
    };
    Alert.alert(`📋 Слой: ${layer}`, layerInfo[layer]);
  };

  // Генерация HTML с картой
  const getMapHTML = () => {
    // Создаём JavaScript для маркеров с данными из кэша
    const markersJS = CITIES.map(city => {
      const weather = weatherCache[city.name];
      let icon = '📍';
      let temp = '?';
      let color = '#3b82f6';
      
      if (weather) {
        temp = Math.round(weather.main.temp);
        const id = weather.weather[0].id;
        if (id === 800) icon = '☀️';
        else if (id >= 600 && id < 700) icon = '❄️';
        else if (id >= 300 && id < 600) icon = '🌧️';
        else if (id >= 200 && id < 300) icon = '⛈️';
        else if (id >= 700 && id < 800) icon = '🌫️';
        else icon = '☁️';
        
        // Цвет маркера от температуры
        if (temp <= -20) color = '#3b82f6';
        else if (temp <= 0) color = '#60a5fa';
        else if (temp <= 10) color = '#86efac';
        else if (temp <= 20) color = '#fde047';
        else if (temp <= 30) color = '#fb923c';
        else color = '#ef4444';
      }
      
      return `
        var customIcon = L.divIcon({
          html: '<div style="background: ${color}; border-radius: 30px; padding: 8px; border: 2px solid white; text-align: center; min-width: 50px;"><div style="font-size: 20px;">${icon}</div><div style="font-size: 12px; font-weight: bold; color: white;">${temp}°</div></div>',
          className: 'custom-marker',
          iconSize: [50, 50]
        });
        
        var marker = L.marker([${city.coord.lat}, ${city.coord.lon}], { icon: customIcon }).addTo(map);
        marker.on('click', function() {
          window.ReactNativeWebView.postMessage(JSON.stringify({ city: '${city.name}' }));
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
          
          function updateMarkers() {
            // Функция для обновления маркеров при загрузке данных
          }
          
          window.onload = function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
          };
        </script>
      </body>
      </html>
    `;
  };

  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.city) {
        handleMarkerPress(data.city);
      }
    } catch (e) {
      console.log('Message error:', e);
    }
  };

  const handleLoadEnd = () => {
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loaderText}>Загрузка карты...</Text>
        </View>
      )}
      
      <WebView
        ref={webviewRef}
        source={{ html: getMapHTML() }}
        style={styles.map}
        onMessage={handleMessage}
        onLoadEnd={handleLoadEnd}
        originWhitelist={['*']}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowsInlineMediaPlayback={true}
      />

      {/* Панель слоёв */}
      <View style={styles.layerPanelContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.layerPanel}
        >
          {['temperature', 'rain', 'wind', 'clouds', 'pressure'].map((layer) => (
            <TouchableOpacity
              key={layer}
              style={[
                styles.layerButton,
                activeLayer === layer && styles.activeLayer
              ]}
              onPress={() => {
                setActiveLayer(layer);
                showLayerInfo(layer);
              }}
            >
              <Text style={styles.layerButtonText}>
                {layer === 'temperature' && '🌡️ Температура'}
                {layer === 'rain' && '🌧️ Осадки'}
                {layer === 'wind' && '💨 Ветер'}
                {layer === 'clouds' && '☁️ Облачность'}
                {layer === 'pressure' && '📊 Давление'}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Кнопка центра */}
      <TouchableOpacity style={[styles.button, styles.centerButton]} onPress={centerMap}>
        <Text style={styles.buttonText}>🎯 Центр</Text>
      </TouchableOpacity>

      {/* Кнопка всех маркеров */}
      <TouchableOpacity style={[styles.button, styles.allButton]} onPress={showAllMarkers}>
        <Text style={styles.buttonText}>📍 Все маркеры</Text>
      </TouchableOpacity>

      {/* Модальное окно с погодой */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{selectedCity}</Text>
            
            {selectedWeather && (
              <>
                <View style={styles.weatherRow}>
                  <Text style={styles.weatherIcon}>
                    {selectedWeather.weather[0].id === 800 ? '☀️' :
                     selectedWeather.weather[0].id >= 600 ? '❄️' :
                     selectedWeather.weather[0].id >= 300 ? '🌧️' :
                     selectedWeather.weather[0].id >= 200 ? '⛈️' : '☁️'}
                  </Text>
                  <Text style={styles.weatherTemp}>
                    {Math.round(selectedWeather.main.temp)}°C
                  </Text>
                </View>
                
                <Text style={styles.weatherDesc}>
                  {selectedWeather.weather[0].description}
                </Text>
                
                <View style={styles.detailsGrid}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>🌡️ Ощущается</Text>
                    <Text style={styles.detailValue}>
                      {Math.round(selectedWeather.main.feels_like)}°C
                    </Text>
                  </View>
                  
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>💨 Ветер</Text>
                    <Text style={styles.detailValue}>
                      {selectedWeather.wind.speed} м/с
                    </Text>
                  </View>
                  
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>☁️ Облачность</Text>
                    <Text style={styles.detailValue}>
                      {selectedWeather.clouds.all}%
                    </Text>
                  </View>
                  
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>📊 Давление</Text>
                    <Text style={styles.detailValue}>
                      {selectedWeather.main.pressure} гПа
                    </Text>
                  </View>
                  
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>💧 Влажность</Text>
                    <Text style={styles.detailValue}>
                      {selectedWeather.main.humidity}%
                    </Text>
                  </View>
                </View>
              </>
            )}
            
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>Закрыть</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginHorizontal: 4,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  activeLayer: {
    backgroundColor: '#007AFF',
    borderColor: 'white',
  },
  layerButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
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
  centerButton: {
    top: 50,
    right: 16,
  },
  allButton: {
    top: 110,
    right: 16,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    width: width - 40,
    maxHeight: height - 100,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
  },
  weatherRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  weatherIcon: {
    fontSize: 50,
    marginRight: 15,
  },
  weatherTemp: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  weatherDesc: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    textTransform: 'capitalize',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  detailItem: {
    width: '48%',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  closeButton: {
    backgroundColor: '#007AFF',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  closeButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});