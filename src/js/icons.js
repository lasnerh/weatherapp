import { THEME } from "./config.js";

function getIconFile(weatherId, isNight) {
  if (weatherId === 800) return isNight ? "clear_night.svg" : "sunny.svg";
  if (weatherId >= 200 && weatherId < 300) return "thunderstorms.svg";
  if (weatherId >= 300 && weatherId < 600) return "cloudy_with_rain.svg";
  if (weatherId >= 600 && weatherId < 700) return "heavy_snow.svg";
  return "cloudy.svg";
}

export function getIconPath(weatherId, isNight) {
  return `icons/${THEME}/${getIconFile(weatherId, isNight)}`;
}
