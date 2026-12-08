require("dotenv").config();
const express = require("express");
const path = require("path");

const apiKey = process.env.WEATHER_API_KEY;
const port = process.env.PORT || 3000;

if (!apiKey) {
  console.error("WEATHER_API_KEY is missing in .env");
  process.exit(1);
}

const app = express();

// only the src is pub. server.js and .env is priv
app.use(express.static(path.join(__dirname, "src")));

function readCity(req) {
  return String(req.query.city || "").trim(0, 80);
}

async function sendOpenWeather(res, endpoint, city, extraParams = "") {
  try {
    const url = `https://api.openweathermap.org/data/2.5/${endpoint}?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric${extraParams}`;
    const response = await fetch(url);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "Weather service unavailable" });
  }
}

app.get("/api/weather", (req, res) => {
  const city = readCity(req);
  if (!city) return res.status(400).json({ error: "Missing city" });
  sendOpenWeather(res, "weather", city);
});

app.get("/api/forecast", (req, res) => {
  const city = readCity(req);
  if (!city) return res.status(400).json({ error: "Missing city" });
  sendOpenWeather(res, "forecast", city, "&cnt=8");
});

app.listen(port, () => console.log(`http://localhost:${port}`));
