const userTab = document.querySelector("[data-userWeather]");
const searchTab = document.querySelector("[data-searchWeather]");
const userContainer = document.querySelector(".weather-container");

const grantAccessContainer = document.querySelector(".grant-location-container");
const searchForm = document.querySelector("[data-searchForm]");
const searchInput = document.querySelector("[data-searchInput]");
const loadingScreen = document.querySelector(".loading-container");
const userInfoContainer = document.querySelector(".user-info-container");
const apiErrorContainer = document.querySelector(".api-error-container");
const apiErrorText = document.querySelector("[data-apiErrorText]");
const apiErrorBtn = document.querySelector("[data-apiErrorBtn]");
const unitToggleBtn = document.querySelector("[data-unitToggle]");

let oldTab = userTab;
let currentUnit = "C";
let lastWeatherData = null;

const API_KEY = "d1845658f92b31c64bd94f06f7188c9c";
oldTab.classList.add("current-tab");
getfromSessionStorage();

function switchTab(newTab) {
    if (newTab !== oldTab) {
        oldTab.classList.remove("current-tab");
        oldTab = newTab;
        oldTab.classList.add("current-tab");

        apiErrorContainer.classList.remove("active");

        if (!searchForm.classList.contains("active")) {
            userInfoContainer.classList.remove("active");
            grantAccessContainer.classList.remove("active");
            searchForm.classList.add("active");
            searchInput.focus();
        } else {
            searchForm.classList.remove("active");
            userInfoContainer.classList.remove("active");
            getfromSessionStorage();
        }
    }
}

userTab.addEventListener("click", () => {
    switchTab(userTab);
});

searchTab.addEventListener("click", () => {
    switchTab(searchTab);
});

unitToggleBtn.addEventListener("click", () => {
    currentUnit = currentUnit === "C" ? "F" : "C";
    unitToggleBtn.innerText = `°${currentUnit}`;
    if (lastWeatherData) {
        renderWeatherInfo(lastWeatherData);
    }
});

function formatTemperature(tempCelsius) {
    if (typeof tempCelsius !== "number" || Number.isNaN(tempCelsius)) {
        return `-- °${currentUnit}`;
    }
    const value = currentUnit === "C" ? tempCelsius : (tempCelsius * 9) / 5 + 32;
    return `${value.toFixed(1)} °${currentUnit}`;
}

function showError(message, showRetry = true) {
    loadingScreen.classList.remove("active");
    userInfoContainer.classList.remove("active");
    grantAccessContainer.classList.remove("active");
    apiErrorText.innerText = message;
    apiErrorBtn.style.display = showRetry ? "inline-flex" : "none";
    apiErrorContainer.classList.add("active");
}

function getfromSessionStorage() {
    const localCoordinates = sessionStorage.getItem("user-coordinates");
    if (!localCoordinates) {
        grantAccessContainer.classList.add("active");
    } else {
        const coordinates = JSON.parse(localCoordinates);
        fetchUserWeatherInfo(coordinates);
    }
}

async function fetchUserWeatherInfo(coordinates) {
    const { lat, lon } = coordinates;
    grantAccessContainer.classList.remove("active");
    apiErrorContainer.classList.remove("active");
    loadingScreen.classList.add("active");

    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
        );
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data?.message || "Unable to fetch weather for your location.");
        }

        loadingScreen.classList.remove("active");
        userInfoContainer.classList.add("active");
        renderWeatherInfo(data);
    } catch (err) {
        showError(err?.message || "Unable to fetch weather data. Please try again.");
    }
}

function renderWeatherInfo(weatherInfo) {
    lastWeatherData = weatherInfo;

    const cityName = document.querySelector("[data-cityName]");
    const countryIcon = document.querySelector("[data-countryIcon]");
    const desc = document.querySelector("[data-weatherDesc]");
    const weatherIcon = document.querySelector("[data-weatherIcon]");
    const temp = document.querySelector("[data-temp]");
    const feelsLike = document.querySelector("[data-feelsLike]");
    const windspeed = document.querySelector("[data-windspeed]");
    const humidity = document.querySelector("[data-humidity]");
    const cloudiness = document.querySelector("[data-cloudiness]");

    cityName.innerText = weatherInfo?.name || "Unknown Location";

    const countryCode = weatherInfo?.sys?.country;
    if (countryCode) {
        countryIcon.src = `https://flagcdn.com/144x108/${countryCode.toLowerCase()}.png`;
        countryIcon.alt = `${countryCode} flag`;
        countryIcon.style.display = "inline-block";
    } else {
        countryIcon.style.display = "none";
    }

    desc.innerText = weatherInfo?.weather?.[0]?.description || "";

    const iconCode = weatherInfo?.weather?.[0]?.icon;
    if (iconCode) {
        weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
        weatherIcon.alt = weatherInfo?.weather?.[0]?.description || "Weather icon";
        weatherIcon.style.display = "block";
    } else {
        weatherIcon.style.display = "none";
    }

    temp.innerText = formatTemperature(weatherInfo?.main?.temp);
    feelsLike.innerText =
        typeof weatherInfo?.main?.feels_like === "number"
            ? `Feels like ${formatTemperature(weatherInfo.main.feels_like)}`
            : "";

    windspeed.innerText = `${weatherInfo?.wind?.speed ?? "--"} m/s`;
    humidity.innerText = `${weatherInfo?.main?.humidity ?? "--"}%`;
    cloudiness.innerText = `${weatherInfo?.clouds?.all ?? "--"}%`;
}

function getLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(showPosition, showLocationError);
    } else {
        showError("Geolocation is not supported by your browser.", false);
    }
}

function showPosition(position) {
    const userCoordinates = {
        lat: position.coords.latitude,
        lon: position.coords.longitude,
    };

    sessionStorage.setItem("user-coordinates", JSON.stringify(userCoordinates));
    fetchUserWeatherInfo(userCoordinates);
}

function showLocationError(error) {
    switch (error.code) {
        case error.PERMISSION_DENIED:
            showError("Location permission was denied. Please allow access or use Search Weather.");
            break;
        case error.POSITION_UNAVAILABLE:
            showError("Location information is currently unavailable.");
            break;
        case error.TIMEOUT:
            showError("The request to get your location timed out.");
            break;
        default:
            showError("An unknown error occurred while retrieving your location.");
    }
}

const grantAccessButton = document.querySelector("[data-grantAccess]");
grantAccessButton.addEventListener("click", getLocation);

apiErrorBtn.addEventListener("click", () => {
    apiErrorContainer.classList.remove("active");
    if (oldTab === searchTab) {
        searchInput.focus();
    } else {
        getfromSessionStorage();
    }
});

searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const cityName = searchInput.value.trim();

    if (cityName === "") return;
    fetchSearchWeatherInfo(cityName);
});

async function fetchSearchWeatherInfo(city) {
    loadingScreen.classList.add("active");
    userInfoContainer.classList.remove("active");
    grantAccessContainer.classList.remove("active");
    apiErrorContainer.classList.remove("active");

    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`
        );
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data?.message ? `City not found (${data.message}).` : "City not found.");
        }

        loadingScreen.classList.remove("active");
        userInfoContainer.classList.add("active");
        renderWeatherInfo(data);
    } catch (err) {
        showError(err?.message || "Failed to fetch weather. Please check the city name and try again.");
    }
}
