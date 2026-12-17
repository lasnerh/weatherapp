const weatherForm = document.querySelector(".weatherForm");
const cityInput = document.querySelector(".cityInput");
const card = document.querySelector(".app");
const theme = "dark";

const searchBox = document.querySelector(".searchBox");
const suggestionList = document.querySelector(".suggestions");
let debounceTimer;
let selectedPlace = null;
let activeIndex = -1;

weatherForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  hideSuggestions();

  const city = cityInput.value.trim();
  const place = selectedPlace || { city };

  if (city) {
    try {
      const weatherData = await getWeatherData(place);
      const forecastData = await getForecastData(place);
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

  // wait 250ms after the last keystroke so "berlin" sends 1 request not 6
  debounceTimer = setTimeout(() => loadSuggestions(query), 250);
});

async function loadSuggestions(query) {
  try {
    const response = await fetch(
      `/api/suggest?city=${encodeURIComponent(query)}`,
    );
    if (!response.ok) {
      hideSuggestions();
      return;
    }

    const places = await response.json();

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
  activeIndex = -1;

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
  activeIndex = -1;
}

document.addEventListener("click", (event) => {
  if (!searchBox.contains(event.target)) hideSuggestions();
});

async function getWeatherData(place) {
  const response = await fetch(`/api/weather?${new URLSearchParams(place)}`);

  if (!response.ok) {
    throw new Error("Could not fetch weather data");
  }

  return await response.json();
}

async function getForecastData(place) {
  const response = await fetch(`/api/forecast?${new URLSearchParams(place)}`);

  if (!response.ok) {
    throw new Error("Could not fetch forecast data");
  }

  return await response.json();
}

function formatTime(timestamp, offsetSeconds) {
  return new Date((timestamp + offsetSeconds) * 1000).toLocaleTimeString(
    "en-GB",
    {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    },
  );
}

function formatDateTime(timestamp, offsetSeconds) {
  const weekday = new Date(
    (timestamp + offsetSeconds) * 1000,
  ).toLocaleDateString("en-US", {
    weekday: "long",
    timeZone: "UTC",
  });
  return `${weekday} ${formatTime(timestamp, offsetSeconds)}`;
}

// Helper
function formatTemp(value) {
  return `${Math.round(value)}°C`;
}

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

function createRow(time, value, iconFile) {
  const row = document.createElement("div");
  const timeDisplay = document.createElement("span");
  const valueDisplay = document.createElement("span");

  const icon = document.createElement("img");
  icon.src = `icons/${theme}/${iconFile}`;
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
    const iconFile = getWeatherIcon(entry.weather[0].id, isNight);

    rows.appendChild(createRow(time, rowText(entry), iconFile));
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
      current: `${Math.round(wind.speed * 3.6)} km/h`,
      rowText: (entry) => `${Math.round(entry.wind.speed * 3.6)} km/h`,
      number: (entry) => entry.wind.speed * 3.6,
      color: "#81c995",
    },
    forecastData,
  );

  // Rain forecast
  const rainColumn = createWeatherColumn(
    {
      title: "Rain",
      current: `${Math.round(forecastData.list[0].pop * 100)}%`,
      rowText: (entry) => `${Math.round(entry.pop * 100)}%`,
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
  timeDisplay.textContent = formatDateTime(data.dt, data.timezone);
  tempDisplay.textContent = formatTemp(temp);
  descDisplay.textContent = description;
  weatherSymbol.src = `icons/${theme}/${getWeatherIcon(id, isNight)}`;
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
  precipitationDisplay.textContent = `Precipitation: ${Math.round(forecastData.list[0].pop * 100)}%`;

  // Humidity
  const humidityDisplay = document.createElement("p");
  humidityDisplay.textContent = `Humidity: ${humidity}%`;

  // Wind
  const windDisplay = document.createElement("p");
  windDisplay.textContent = `Wind: ${Math.round(wind.speed * 3.6)} km/h`;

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

function getWeatherIcon(weatherId, isNight) {
  switch (true) {
    case weatherId === 800:
      return isNight ? "clear_night.svg" : "sunny.svg";
    case weatherId >= 200 && weatherId < 300:
      return "thunderstorms.svg";
    case weatherId >= 300 && weatherId < 600:
      return "cloudy_with_rain.svg";
    case weatherId >= 600 && weatherId < 700:
      return "heavy_snow.svg";
    case weatherId >= 700 && weatherId < 800:
      return "cloudy.svg";
    case weatherId > 800 && weatherId < 900:
      return "cloudy.svg";
    default:
      return "cloudy.svg";
  }
}

function displayError(message) {
  const errorDisplay = document.createElement("p");
  errorDisplay.textContent = message;
  errorDisplay.classList.add("errorDisplay");

  card.textContent = "";
  card.style.display = "flex";
  card.appendChild(errorDisplay);
}
