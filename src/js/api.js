async function fetchJson(url, errorMessage) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(errorMessage);
  }

  return response.json();
}

export function fetchWeather(place) {
  return fetchJson(
    `/api/weather?${new URLSearchParams(place)}`,
    "Could not fetch weather data",
  );
}

export function fetchForecast(place) {
  return fetchJson(
    `/api/forecast?${new URLSearchParams(place)}`,
    "Could not fetch forecast data",
  );
}

export function fetchSuggestions(query) {
  return fetchJson(
    `/api/suggest?${new URLSearchParams({ city: query })}`,
    "Could not load suggestions",
  );
}
