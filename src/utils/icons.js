export const getWeatherIcon = (weatherId) => {
  if (weatherId >= 200 && weatherId < 300) return '⛈️';
  if (weatherId >= 300 && weatherId < 600) return '🌧️';
  if (weatherId >= 600 && weatherId < 700) return '❄️';
  if (weatherId >= 700 && weatherId < 800) return '🌫️';
  if (weatherId === 800) return '☀️';
  if (weatherId === 801) return '🌤️';
  if (weatherId === 802) return '⛅';
  if (weatherId >= 803 && weatherId < 900) return '☁️';
  return '🌡️';
};

export const getWindArrow = (deg) => {
  if (deg === undefined || deg === null) return '➡️';
  if (deg >= 337.5 || deg < 22.5) return '⬆️';
  if (deg >= 22.5 && deg < 67.5) return '↗️';
  if (deg >= 67.5 && deg < 112.5) return '➡️';
  if (deg >= 112.5 && deg < 157.5) return '↘️';
  if (deg >= 157.5 && deg < 202.5) return '⬇️';
  if (deg >= 202.5 && deg < 247.5) return '↙️';
  if (deg >= 247.5 && deg < 292.5) return '⬅️';
  return '↖️';
};

export const getTempColor = (temp) => {
  if (temp <= -20) return '#0066cc';
  if (temp <= -10) return '#3399ff';
  if (temp <= 0) return '#66ccff';
  if (temp <= 10) return '#99ff99';
  if (temp <= 20) return '#ffff99';
  if (temp <= 30) return '#ffcc66';
  return '#ff6666';
};