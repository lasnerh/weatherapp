import { formatPercent, formatTemp, formatWindSpeed, toKmh } from "./format.js";

export const TEMPERATURE = {
  title: "Temperature",
  read: (entry) => entry.main.temp,
  format: formatTemp,
  colorVar: "--chart-temperature",
  fillVar: "--chart-temperature-fill",
};

export const RAIN = {
  title: "Rain",
  read: (entry) => entry.pop * 100,
  format: formatPercent,
  colorVar: "--chart-rain",
  fillVar: "--chart-rain-fill",
  yMin: 0,
  yMax: 100,
};

export const WIND = {
  title: "Wind",
  read: (entry) => toKmh(entry.wind.speed),
  format: formatWindSpeed,
  colorVar: "--chart-wind",
  fillVar: "--chart-wind-fill",
};

// order of the tabs
export const METRICS = [TEMPERATURE, RAIN, WIND];
