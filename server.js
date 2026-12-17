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
  return String(req.query.city || "")
    .trim()
    .slice(0, 80);
}

function readLocation(req) {
  const { lat, lon } = req.query;

  if (
    lat &&
    lon &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lon))
  ) {
    return `lat=${Number(lat)}&lon=${Number(lon)}`;
  }

  const city = readCity(req);
  if (city) return `q=${encodeURIComponent(city)}`;

  return null;
}

async function sendOpenWeather(res, endpoint, location, extraParams = "") {
  try {
    const url = `https://api.openweathermap.org/data/2.5/${endpoint}?${location}&appid=${apiKey}&units=metric${extraParams}`;
    const response = await fetch(url);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "Weather service unavailable" });
  }
}

app.get("/api/weather", (req, res) => {
  const location = readLocation(req);
  if (!location)
    return res.status(400).json({ error: "Missing city or coordinates" });
  sendOpenWeather(res, "weather", location);
});

app.get("/api/forecast", (req, res) => {
  const location = readLocation(req);
  if (!location)
    return res.status(400).json({ error: "Missing city or coordinates" });
  sendOpenWeather(res, "forecast", location, "&cnt=8");
});

// auto suggestion
app.get("/api/suggest", async (req, res) => {
  const query = readCity(req);
  if (query.length < 3) return res.json([]);

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en`;
    const response = await fetch(url);
    if (!response.ok) return res.json([]);

    const data = await response.json();

    const suggestions = (data.results || []).map((place) => ({
      name: place.name,
      region: [place.admin1, place.country].filter(Boolean).join(", "),
      lat: place.latitude,
      lon: place.longitude,
    }));

    res.json(suggestions);
  } catch (error) {
    console.error(error);
    res.status(502).json([]);
  }
});

app.listen(port, () => console.log(`http://localhost:${port}`));
