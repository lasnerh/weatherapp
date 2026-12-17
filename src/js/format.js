function toCityDate(timestamp, utcOffsetSeconds) {
  return new Date((timestamp + utcOffsetSeconds) * 1000);
}

export function toKmh(metersPerSecond) {
  return metersPerSecond * 3.6;
}

export function formatTemp(celsius) {
  return `${Math.round(celsius)}°C`;
}

export function formatWindSpeed(metersPerSecond) {
  return `${Math.round(toKmh(metersPerSecond))} km/h`;
}

export function formatPercent(fraction) {
  return `${Math.round(fraction * 100)}%`;
}

export function formatTime(timestamp, utcOffsetSeconds) {
  return toCityDate(timestamp, utcOffsetSeconds).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export function formatWeekdayAndTime(timestamp, utcOffsetSeconds) {
  const weekday = toCityDate(timestamp, utcOffsetSeconds).toLocaleDateString(
    "en-US",
    { weekday: "long", timeZone: "UTC" },
  );
  return `${weekday} ${formatTime(timestamp, utcOffsetSeconds)}`;
}
