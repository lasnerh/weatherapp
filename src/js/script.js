const weatherForm = document.querySelector(".weatherForm");
const cityInput = document.querySelector(".cityInput");
const card = document.querySelector(".app");
const apiKey = "889bbe94022d6b7275b74746d6474250";

weatherForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const city = cityInput.value;

  if (city) {
    try {
      const weatherData = await getWeatherData(city);
      const forecastData = await getForecastData(city);
      displayWeatherInfo(weatherData, forecastData);
    } catch (error) {
      console.error(error);
      displayError(error);
    }
  } else {
    displayError("Please Enter a city");
  }
});

async function getWeatherData(city) {
  const apiUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;

  const response = await fetch(apiUrl);

  if (!response.ok) {
    throw new Error("Could not fetch weather data 😡");
  }

  return await response.json();
}

async function getForecastData(city) {
  const apiUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=metric&cnt=8`;

  const response = await fetch(apiUrl);

  if (!response.ok) {
    throw new Error("Could not fetch weather data 😡");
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

function createWeatherColumn(title, currentValue, forecastData, getRowValue) {
  const column = createColumn(title, currentValue);

  const rows = document.createElement("div");
  rows.classList.add("rows");

  forecastData.list.forEach((entry) => {
    const time = entry.dt_txt.slice(11, 16);
    const value = getRowValue(entry);

    rows.appendChild(createRow(time, value));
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

  console.log(data);

  card.textContent = "";
  card.style.display = "flex";

  // constants
  const cols = document.createElement("div");
  const cityDisplay = document.createElement("h1");
  const tempDisplay = document.createElement("p");
  const humidityDisplay = document.createElement("p");
  const descDisplay = document.createElement("p");
  const weatherSymbol = document.createElement("p");

  // Temperature
  const tempColumn = createWeatherColumn(
    "Temperature",
    `${temp.toFixed(1)}°C`,
    forecastData,
    (entry) => `${entry.main.temp.toFixed(1)}°C`,
  );

  // Wind
  const windColumn = createWeatherColumn(
    "Wind",
    `${(wind.speed * 3.6).toFixed(1)} km/h`,
    forecastData,
    (entry) => `${(entry.wind.speed * 3.6).toFixed(1)} km/h`,
  );

  // Rain
  const rainColumn = createWeatherColumn(
    "Rain",
    `${Math.round(forecastData.list[0].pop * 100)}%`,
    forecastData,
    (entry) => `${Math.round(entry.pop * 100)}%`,
  );

  const columns = [tempColumn, rainColumn, windColumn];
  const tabNames = ["Temperature", "Rain", "Wind"];

  const tabs = document.createElement("div");
  tabs.classList.add("tabs");

  const tabButtons = tabNames.map((name, i) => {
    const button = document.createElement("button");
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
  humidityDisplay.classList.add("humidityDisplay");
  descDisplay.classList.add("descDisplay");
  weatherSymbol.classList.add("weatherEmoji");

  // Current weather content
  cityDisplay.textContent = city;
  tempDisplay.textContent = `${temp.toFixed(1)}°C`;
  humidityDisplay.textContent = `Humidity: ${humidity}%`;
  descDisplay.textContent = description;
  weatherSymbol.innerHTML = getWeatherSymbol(id);

  // Append current weather
  const now = document.createElement("div");
  now.classList.add("now");

  const nowMain = document.createElement("div");
  nowMain.classList.add("nowMain");

  const nowSide = document.createElement("div");
  nowSide.classList.add("nowSide");

  nowMain.appendChild(weatherSymbol);
  nowMain.appendChild(tempDisplay);
  nowMain.appendChild(humidityDisplay);

  nowSide.appendChild(cityDisplay);
  nowSide.appendChild(descDisplay);

  // Append current weather first
  now.appendChild(nowMain);
  now.appendChild(nowSide);
  card.appendChild(now);

  // Append tabs and columns
  card.appendChild(tabs);
  card.appendChild(cols);

  cols.classList.add("cols");

  cols.appendChild(tempColumn);
  cols.appendChild(rainColumn);
  cols.appendChild(windColumn);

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
