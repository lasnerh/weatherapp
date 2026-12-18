import { fetchForecast, fetchSuggestions, fetchWeather } from "./api.js";
import { makeElement, readCssVariable } from "./dom.js";
import { formatPercent, formatTime, formatWeekdayAndTime } from "./format.js";
import { getIconPath } from "./icons.js";
import { METRICS, RAIN, TEMPERATURE, WIND } from "./metrics.js";

const weatherForm = document.querySelector(".weatherForm");
const cityInput = document.querySelector(".cityInput");
const card = document.querySelector(".app");

const searchBox = document.querySelector(".searchBox");
const suggestionList = document.querySelector(".suggestions");
let debounceTimer;
let selectedPlace = null;

// Search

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

  // wait 250ms after the last keystroke so "berlin" sends 1 request not 6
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
    const item = makeElement("li");
    item.append(
      makeElement("i", "fa-solid fa-location-dot"),
      makeElement("span", "", place.name),
      makeElement("span", "suggestionRegion", place.region),
    );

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

// Rendering

function createRow(time, value, iconPath) {
  const row = makeElement("div", "row");

  const icon = makeElement("img", "rowIcon");
  icon.src = iconPath;
  icon.alt = "";

  row.append(
    makeElement("span", "", time),
    icon,
    makeElement("span", "", value),
  );

  return row;
}

function createChart(labels, values, metric) {
  const box = makeElement("div", "chartBox");
  const canvas = makeElement("canvas");
  box.appendChild(canvas);

  new Chart(canvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          data: values,
          borderColor: readCssVariable(metric.colorVar),
          backgroundColor: readCssVariable(metric.fillVar),
          fill: "start",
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
        y: { display: false, min: metric.yMin, max: metric.yMax },
      },
    },
  });

  return box;
}

// one tab panel
function createMetricPanel(metric, forecastData) {
  const utcOffset = forecastData.city.timezone;
  const entries = forecastData.list;

  const panel = makeElement("div", "col");

  const labels = entries.map((entry) => formatTime(entry.dt, utcOffset));
  const values = entries.map(metric.read);
  panel.appendChild(createChart(labels, values, metric));

  const rows = makeElement("div", "rows");
  entries.forEach((entry) => {
    const isNight = entry.sys.pod === "n";
    rows.appendChild(
      createRow(
        formatTime(entry.dt, utcOffset),
        metric.format(metric.read(entry)),
        getIconPath(entry.weather[0].id, isNight),
      ),
    );
  });
  panel.appendChild(rows);

  return panel;
}

function createTabs(titles, panels) {
  const tabs = makeElement("div", "tabs");

  const buttons = titles.map((title, index) => {
    const button = makeElement("button", "", title);
    button.type = "button";
    button.addEventListener("click", () => selectTab(index));
    tabs.appendChild(button);
    return button;
  });

  function selectTab(index) {
    panels.forEach((panel, i) => panel.classList.toggle("active", i === index));
    buttons.forEach((button, i) =>
      button.classList.toggle("active", i === index),
    );
  }

  selectTab(0);
  return tabs;
}

function createCurrentSection(data, forecastData) {
  const {
    name: city,
    main: { humidity },
    weather: [{ description, id, icon }],
  } = data;
  const isNight = icon.endsWith("n");

  const symbol = makeElement("img", "weatherIcon");
  symbol.src = getIconPath(id, isNight);
  symbol.alt = description;

  const details = makeElement("div", "details");
  details.append(
    makeElement(
      "p",
      "",
      `Precipitation: ${RAIN.format(RAIN.read(forecastData.list[0]))}`,
    ),
    makeElement("p", "", `Humidity: ${formatPercent(humidity)}`),
    makeElement("p", "", `Wind: ${WIND.format(WIND.read(data))}`),
  );

  const nowMain = makeElement("div", "nowMain");
  nowMain.append(
    symbol,
    makeElement("p", "tempDisplay", TEMPERATURE.format(TEMPERATURE.read(data))),
    details,
  );

  const nowSide = makeElement("div", "nowSide");
  nowSide.append(
    makeElement("h1", "cityDisplay", city),
    makeElement(
      "p",
      "timeDisplay",
      formatWeekdayAndTime(data.dt, data.timezone),
    ),
    makeElement("p", "descDisplay", description),
  );

  const section = makeElement("div", "now");
  section.append(nowMain, nowSide);
  return section;
}

function displayWeatherInfo(data, forecastData) {
  const panels = METRICS.map((metric) =>
    createMetricPanel(metric, forecastData),
  );

  const panelsBox = makeElement("div", "cols");
  panels.forEach((panel) => panelsBox.appendChild(panel));

  card.textContent = "";
  card.style.display = "flex";
  card.append(
    createCurrentSection(data, forecastData),
    createTabs(
      METRICS.map((metric) => metric.title),
      panels,
    ),
    panelsBox,
  );
}

function displayError(message) {
  card.textContent = "";
  card.style.display = "flex";
  card.appendChild(makeElement("p", "errorDisplay", message));
}
