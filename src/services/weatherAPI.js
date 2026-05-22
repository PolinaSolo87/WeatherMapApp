// Open-Meteo API (бесплатно, без ключа, работает в РФ)
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

// Поиск координат города
const getCoordinates = async (city) => {
    try {
        const response = await fetch(`${GEOCODE_URL}?name=${encodeURIComponent(city)}&count=1&language=ru&format=json`);
        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            throw new Error(`Город "${city}" не найден`);
        }

        return {
            lat: data.results[0].latitude,
            lon: data.results[0].longitude,
            name: data.results[0].name,
            country: data.results[0].country
        };
    } catch (error) {
        throw new Error(error.message || 'Ошибка поиска города');
    }
};

// Получение погоды
export const getWeatherByCity = async (city) => {
    try {
        const coords = await getCoordinates(city);

        const response = await fetch(
            `${WEATHER_URL}?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover,pressure_msl&timezone=auto`
        );
        const data = await response.json();
        const current = data.current;

        // Конвертация weather code в формат OpenWeatherMap
        const getWeatherId = (code) => {
            if (code === 0) return 800;      // Ясно
            if (code === 1 || code === 2) return 801;  // Малооблачно
            if (code === 3) return 804;      // Пасмурно
            if (code >= 45 && code <= 48) return 741;  // Туман
            if (code >= 51 && code <= 67) return 500;  // Дождь
            if (code >= 71 && code <= 77) return 600;  // Снег
            if (code >= 80 && code <= 82) return 502;  // Ливень
            if (code >= 95 && code <= 99) return 200;  // Гроза
            return 800;
        };

        const getDescription = (code) => {
            if (code === 0) return 'ясно';
            if (code === 1 || code === 2) return 'малооблачно';
            if (code === 3) return 'пасмурно';
            if (code >= 45 && code <= 48) return 'туман';
            if (code >= 51 && code <= 67) return 'дождь';
            if (code >= 71 && code <= 77) return 'снег';
            if (code >= 80 && code <= 82) return 'ливень';
            if (code >= 95 && code <= 99) return 'гроза';
            return 'ясно';
        };

        const weatherId = getWeatherId(current.weather_code);

        return {
            weather: [{
                id: weatherId,
                description: getDescription(current.weather_code),
                main: getDescription(current.weather_code)
            }],
            main: {
                temp: Math.round(current.temperature_2m),
                feels_like: Math.round(current.apparent_temperature),
                pressure: current.pressure_msl,
                humidity: current.relative_humidity_2m
            },
            wind: {
                speed: current.wind_speed_10m,
                deg: current.wind_direction_10m || 0
            },
            clouds: {
                all: current.cloud_cover
            },
            name: coords.name,
            sys: { country: coords.country }
        };
    } catch (error) {
        throw error;
    }
};