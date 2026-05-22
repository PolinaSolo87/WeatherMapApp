import axios from 'axios';

// Open-Meteo API - не требует API ключа!
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

// Поиск координат города
const getCoordinates = async (city) => {
  try {
    const response = await axios.get(GEOCODE_URL, {
      params: {
        name: city,
        count: 1,
        language: 'ru',
        format: 'json'
      }
    });
    
    if (!response.data.results || response.data.results.length === 0) {
      throw new Error(`Город "${city}" не найден`);
    }
    
    const result = response.data.results[0];
    return {
      lat: result.latitude,
      lon: result.longitude,
      name: result.name,
      country: result.country
    };
  } catch (error) {
    if (error.message.includes('не найден')) {
      throw error;
    }
    throw new Error('Ошибка поиска города');
  }
};

// Получение погоды по координатам
const getWeatherByCoords = async (lat, lon) => {
  try {
    const response = await axios.get(WEATHER_URL, {
      params: {
        latitude: lat,
        longitude: lon,
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover,pressure_msl',
        timezone: 'auto',
        forecast_days: 1
      }
    });
    
    return response.data;
  } catch (error) {
    throw new Error('Ошибка получения погодных данных');
  }
};

// Основная функция для получения погоды по городу
export const getWeatherByCity = async (city) => {
  try {
    const geoData = await getCoordinates(city);
    const weatherData = await getWeatherByCoords(geoData.lat, geoData.lon);
    const current = weatherData.current;
    
    const getWeatherCondition = (code) => {
      if (code === 0) return { id: 800, description: 'Ясно' };
      if (code === 1 || code === 2) return { id: 801, description: 'Малооблачно' };
      if (code === 3) return { id: 804, description: 'Пасмурно' };
      if (code >= 45 && code <= 48) return { id: 741, description: 'Туман' };
      if (code >= 51 && code <= 67) return { id: 500, description: 'Морось' };
      if (code >= 71 && code <= 77) return { id: 600, description: 'Снег' };
      if (code >= 80 && code <= 82) return { id: 502, description: 'Дождь' };
      if (code >= 95 && code <= 99) return { id: 200, description: 'Гроза' };
      return { id: 800, description: 'Ясно' };
    };
    
    const condition = getWeatherCondition(current.weather_code);
    
    return {
      weather: [{
        id: condition.id,
        description: condition.description,
        main: condition.description
      }],
      main: {
        temp: current.temperature_2m,
        feels_like: current.apparent_temperature,
        pressure: current.pressure_msl,
        humidity: current.relative_humidity_2m
      },
      wind: {
        speed: current.wind_speed_10m,
        deg: current.wind_direction_10m
      },
      clouds: {
        all: current.cloud_cover
      },
      name: geoData.name,
      sys: {
        country: geoData.country
      }
    };
  } catch (error) {
    console.error('Weather API error:', error);
    throw error;
  }
};