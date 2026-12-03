const weatherForm = document.querySelector(".weatherForm");
const cityInput = document.querySelector(".cityInput");
const card = document.querySelector(".app");
const apiKey = "889bbe94022d6b7275b74746d6474250";

weatherForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();

  if (city) {
    try {
      const weatherData = await getWeatherData(city);
      const forecastData = await getForecastData(city);
      displayWeatherInfo(weatherData, forecastData);
    } catch (error) {
      console.error(error);
      displayError(error.message);
    }
  } else {
    displayError("Please Enter a city");
  }
});

async function getWeatherData(city) {
  const apiUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;

  const response = await fetch(apiUrl);

  if (!response.ok) {
    throw new Error("Could not fetch weather data");
  }

  return await response.json();
}

async function getForecastData(city) {
  const apiUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric&cnt=8`;

  const response = await fetch(apiUrl);

  if (!response.ok) {
    throw new Error("Could not fetch forecast data");
  }

  return await response.json();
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

function createRow(time, value) {
  const row = document.createElement("div");
  const timeDisplay = document.createElement("span");
  const valueDisplay = document.createElement("span");

  timeDisplay.textContent = time;
  valueDisplay.textContent = value;

  row.classList.add("row");
  row.appendChild(timeDisplay);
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

  const column = createColumn(title, current);

  const labels = forecastData.list.map((entry) => entry.dt_txt.slice(11, 16));
  const values = forecastData.list.map(number);

  column.appendChild(createChart(labels, values, color, yMin, yMax));

  const rows = document.createElement("div");
  rows.classList.add("rows");

  forecastData.list.forEach((entry) => {
    const time = entry.dt_txt.slice(11, 16);
    rows.appendChild(createRow(time, rowText(entry)));
  });

  column.appendChild(rows);
  return column;
}

function displayWeatherInfo(data, forecastData) {
  const {
    name: city,
    main: { temp, humidity },
    wind,
    weather: [{ description, id }],
  } = data;

  card.textContent = "";
  card.style.display = "flex";

  // Current weather elements
  const cols = document.createElement("div");
  const cityDisplay = document.createElement("h1");
  const tempDisplay = document.createElement("p");
  const descDisplay = document.createElement("p");
  const weatherSymbol = document.createElement("p");

  // Temperature forecast
  const tempColumn = createWeatherColumn(
    {
      title: "Temperature",
      current: `${temp.toFixed(1)}°C`,
      rowText: (entry) => `${entry.main.temp.toFixed(1)}°C`,
      number: (entry) => entry.main.temp,
      color: "#fbbc04",
    },
    forecastData,
  );

  // Wind forecast
  const windColumn = createWeatherColumn(
    {
      title: "Wind",
      current: `${(wind.speed * 3.6).toFixed(1)} km/h`,
      rowText: (entry) => `${(entry.wind.speed * 3.6).toFixed(1)} km/h`,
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
  tempDisplay.classList.add("tempDisplay");
  descDisplay.classList.add("descDisplay");
  weatherSymbol.classList.add("weatherIcon");

  // Current weather content
  cityDisplay.textContent = city;
  tempDisplay.textContent = `${temp.toFixed(1)}°C`;
  descDisplay.textContent = description;
  weatherSymbol.innerHTML = getWeatherSymbol(id);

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
  windDisplay.textContent = `Wind: ${(wind.speed * 3.6).toFixed(1)} km/h`;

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

function getWeatherSymbol(weatherId) {
  switch (true) {
    case weatherId >= 200 && weatherId < 300:
      return '<i class="fa-solid fa-cloud-bolt"></i>';

    case weatherId >= 300 && weatherId < 600:
      return '<i class="fa-solid fa-cloud-rain"></i>';

    case weatherId >= 600 && weatherId < 700:
      return '<i class="fa-solid fa-snowflake"></i>';

    case weatherId >= 700 && weatherId < 800:
      return '<i class="fa-solid fa-smog"></i>';

    case weatherId === 800:
      return '<i class="fa-solid fa-sun"></i>';

    case weatherId > 800 && weatherId < 900:
      return '<i class="fa-solid fa-cloud"></i>';

    default:
      return '<i class="fa-solid fa-circle-question"></i>';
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
