import { fetchForecast, fetchSuggestions, fetchWeather } from "./api.js";
import {
  formatPercent,
  formatTemp,
  formatTime,
  formatWeekdayAndTime,
  formatWindSpeed,
  toKmh,
} from "./format.js";
import { getIconPath } from "./icons.js";

const weatherForm = document.querySelector(".weatherForm");
const cityInput = document.querySelector(".cityInput");
const card = document.querySelector(".app");

const searchBox = document.querySelector(".searchBox");
const suggestionList = document.querySelector(".suggestions");
let debounceTimer;
let selectedPlace = null;

weatherForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideSuggestions();

  const city = cityInput.value.trim();
  const place = selectedPlace || { city };

  if (city) {
    try {
      const weatherData = await fetchWeather(place);
      const forecastData = await fetchForecast(place);
      displayWeatherInfo(weatherData, forecastData);
    } catch (error) {
      console.error(error);
      displayError(error.message);
    }
  } else {
    displayError("Please Enter a city");
  }
});

cityInput.addEventListener("input", () => {
  selectedPlace = null;
  clearTimeout(debounceTimer);
  const query = cityInput.value.trim();

  if (query.length < 3) {
    hideSuggestions();
    return;
  }

  debounceTimer = setTimeout(() => loadSuggestions(query), 250);
});

async function loadSuggestions(query) {
  try {
    const places = await fetchSuggestions(query);
    // ignore answers that arrive after the user typed something else
    if (query !== cityInput.value.trim()) return;

    showSuggestions(places);
  } catch (error) {
    console.error(error);
    hideSuggestions();
  }
}

function showSuggestions(places) {
  suggestionList.textContent = "";

  if (places.length === 0) {
    hideSuggestions();
    return;
  }

  places.forEach((place) => {
    const item = document.createElement("li");

    const icon = document.createElement("i");
    icon.className = "fa-solid fa-location-dot";

    const name = document.createElement("span");
    name.textContent = place.name;

    const region = document.createElement("span");
    region.classList.add("suggestionRegion");
    region.textContent = place.region;

    item.append(icon, name, region);

    item.addEventListener("click", () => {
      selectedPlace = { lat: place.lat, lon: place.lon };
      cityInput.value = `${place.name}, ${place.region}`;
      hideSuggestions();
      weatherForm.requestSubmit();
    });

    suggestionList.appendChild(item);
  });

  searchBox.classList.add("open");
}

function hideSuggestions() {
  searchBox.classList.remove("open");
}

document.addEventListener("click", (event) => {
  if (!searchBox.contains(event.target)) hideSuggestions();
});

function createColumn(title, value) {
  const col = document.createElement("div");
  const heading = document.createElement("h2");
  const valueDisplay = document.createElement("p");

  heading.textContent = title;
  valueDisplay.textContent = value;

  col.classList.add("col");
  col.appendChild(heading);
  col.appendChild(valueDisplay);

  return col;
}

function createRow(time, value, iconPath) {
  const row = document.createElement("div");
  const timeDisplay = document.createElement("span");
  const valueDisplay = document.createElement("span");

  const icon = document.createElement("img");
  icon.src = iconPath;
  icon.alt = "";
  icon.classList.add("rowIcon");

  timeDisplay.textContent = time;
  valueDisplay.textContent = value;

  row.classList.add("row");
  row.appendChild(timeDisplay);
  row.appendChild(icon);
  row.appendChild(valueDisplay);

  return row;
}

function createChart(labels, values, color, yMin, yMax) {
  const box = document.createElement("div");
  box.classList.add("chartBox");

  const canvas = document.createElement("canvas");
  box.appendChild(canvas);

  new Chart(canvas, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          data: values,
          borderColor: color,
          fill: "start",
          backgroundColor: color + "26",
          tension: 0.4,
          pointRadius: 0,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { offset: true, display: false },
        y: { display: false, min: yMin, max: yMax },
      },
    },
  });

  return box;
}

function createWeatherColumn(options, forecastData) {
  const { title, current, rowText, number, color, yMin, yMax } = options;

  const offsetSeconds = forecastData.city.timezone;
  const column = createColumn(title, current);

  const labels = forecastData.list.map((entry) =>
    formatTime(entry.dt, offsetSeconds),
  );

  const values = forecastData.list.map(number);

  column.appendChild(createChart(labels, values, color, yMin, yMax));

  const rows = document.createElement("div");
  rows.classList.add("rows");

  forecastData.list.forEach((entry) => {
    const time = formatTime(entry.dt, offsetSeconds);
    const isNight = entry.sys.pod === "n";
    const iconPath = getIconPath(entry.weather[0].id, isNight);

    rows.appendChild(createRow(time, rowText(entry), iconPath));
  });

  column.appendChild(rows);
  return column;
}

function displayWeatherInfo(data, forecastData) {
  const {
    name: city,
    main: { temp, humidity },
    wind,
    weather: [{ description, id, icon }],
  } = data;

  card.textContent = "";
  card.style.display = "flex";

  const isNight = icon.endsWith("n");

  // Current weather elements
  const cols = document.createElement("div");
  const cityDisplay = document.createElement("h1");
  const timeDisplay = document.createElement("p");
  const tempDisplay = document.createElement("p");
  const descDisplay = document.createElement("p");
  const weatherSymbol = document.createElement("img");

  // Temperature forecast
  const tempColumn = createWeatherColumn(
    {
      title: "Temperature",
      current: formatTemp(temp),
      rowText: (entry) => formatTemp(entry.main.temp),
      number: (entry) => entry.main.temp,
      color: "#fbbc04",
    },
    forecastData,
  );

  // Wind forecast
  const windColumn = createWeatherColumn(
    {
      title: "Wind",
      current: formatWindSpeed(wind.speed),
      rowText: (entry) => formatWindSpeed(entry.wind.speed),
      number: (entry) => toKmh(entry.wind.speed),
      color: "#81c995",
    },
    forecastData,
  );

  // Rain forecast
  const rainColumn = createWeatherColumn(
    {
      title: "Rain",
      current: formatPercent(forecastData.list[0].pop),
      rowText: (entry) => formatPercent(entry.pop),
      number: (entry) => entry.pop * 100,
      color: "#8ab4f8",
      yMin: 0,
      yMax: 100,
    },
    forecastData,
  );

  // Tabs
  const columns = [tempColumn, rainColumn, windColumn];
  const tabNames = ["Temperature", "Rain", "Wind"];

  const tabs = document.createElement("div");
  tabs.classList.add("tabs");

  const tabButtons = tabNames.map((name, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;

    button.addEventListener("click", () => {
      showTab(i);
    });

    tabs.appendChild(button);
    return button;
  });

  // Current weather styling
  cityDisplay.classList.add("cityDisplay");
  timeDisplay.classList.add("timeDisplay");
  tempDisplay.classList.add("tempDisplay");
  descDisplay.classList.add("descDisplay");
  weatherSymbol.classList.add("weatherIcon");

  // Current weather content
  cityDisplay.textContent = city;
  timeDisplay.textContent = formatWeekdayAndTime(data.dt, data.timezone);
  tempDisplay.textContent = formatTemp(temp);
  descDisplay.textContent = description;
  weatherSymbol.src = getIconPath(id, isNight);
  weatherSymbol.alt = description;

  // Main current weather layout
  const now = document.createElement("div");
  now.classList.add("now");

  const nowMain = document.createElement("div");
  nowMain.classList.add("nowMain");

  const nowSide = document.createElement("div");
  nowSide.classList.add("nowSide");

  // Details block
  const details = document.createElement("div");
  details.classList.add("details");

  // Precipitation
  const precipitationDisplay = document.createElement("p");
  precipitationDisplay.textContent = `Precipitation: ${formatPercent(forecastData.list[0].pop)}`;

  // Humidity
  const humidityDisplay = document.createElement("p");
  humidityDisplay.textContent = `Humidity: ${humidity}%`;

  // Wind
  const windDisplay = document.createElement("p");
  windDisplay.textContent = `Wind: ${formatWindSpeed(wind.speed)}`;

  // Append details
  details.appendChild(precipitationDisplay);
  details.appendChild(humidityDisplay);
  details.appendChild(windDisplay);

  // Build nowMain
  nowMain.appendChild(weatherSymbol);
  nowMain.appendChild(tempDisplay);
  nowMain.appendChild(details);

  // Build nowSide
  nowSide.appendChild(cityDisplay);
  nowSide.appendChild(timeDisplay);
  nowSide.appendChild(descDisplay);

  // Build now
  now.appendChild(nowMain);
  now.appendChild(nowSide);

  // Append current weather
  card.appendChild(now);

  // Append tabs and forecast columns
  cols.classList.add("cols");

  cols.appendChild(tempColumn);
  cols.appendChild(rainColumn);
  cols.appendChild(windColumn);

  card.appendChild(tabs);
  card.appendChild(cols);

  // Tab functionality
  function showTab(index) {
    columns.forEach((col, i) => {
      col.classList.toggle("active", i === index);
    });

    tabButtons.forEach((btn, i) => {
      btn.classList.toggle("active", i === index);
    });
  }

  showTab(0);
}

function displayError(message) {
  const errorDisplay = document.createElement("p");
  errorDisplay.textContent = message;
  errorDisplay.classList.add("errorDisplay");

  card.textContent = "";
  card.style.display = "flex";
  card.appendChild(errorDisplay);
}
