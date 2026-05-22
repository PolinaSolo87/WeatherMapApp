// Иконка погоды по ID - ТОЛЬКО РУССКИЕ БУКВЫ
export const getWeatherIcon = (weatherId) => {
    if (weatherId === 800) return 'С';      // Солнце
    if (weatherId >= 801 && weatherId < 900) return 'О';  // Облачно
    if (weatherId >= 200 && weatherId < 300) return 'Г';  // Гроза
    if (weatherId >= 300 && weatherId < 600) return 'Д';  // Дождь
    if (weatherId >= 600 && weatherId < 700) return 'СН'; // Снег
    if (weatherId >= 700 && weatherId < 800) return 'Т';  // Туман
    return '?';
};

// Стрелка направления ветра - простые символы
export const getWindArrow = (deg) => {
    if (deg === undefined || deg === null) return '-';
    if (deg >= 337.5 || deg < 22.5) return 'С';    // Север
    if (deg >= 22.5 && deg < 67.5) return 'СВ';    // Северо-восток
    if (deg >= 67.5 && deg < 112.5) return 'В';    // Восток
    if (deg >= 112.5 && deg < 157.5) return 'ЮВ';  // Юго-восток
    if (deg >= 157.5 && deg < 202.5) return 'Ю';   // Юг
    if (deg >= 202.5 && deg < 247.5) return 'ЮЗ';  // Юго-запад
    if (deg >= 247.5 && deg < 292.5) return 'З';   // Запад
    return 'СЗ';                                    // Северо-запад
};

// Цвет по температуре
export const getTempColor = (temp) => {
    if (temp <= -20) return '#3b82f6';
    if (temp <= -10) return '#60a5fa';
    if (temp <= 0) return '#86efac';
    if (temp <= 10) return '#fde047';
    if (temp <= 20) return '#fb923c';
    if (temp <= 30) return '#f97316';
    return '#ef4444';
};