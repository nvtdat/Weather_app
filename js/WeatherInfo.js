//Trích xuất icon thời tiết từ js/WeattherIcon.js
function getWeatherIcon(weatherMain) {
    const condition = weatherMain.toLowerCase();
    if(condition.includes("sunny") || condition.includes("clear")) {
        return 'assets/sunny.png';
    }
    else if(condition.includes("cloudy") || condition.includes("clouds")) {
        return 'assets/cloudy.png';
    }
    else if(condition.includes("rainy") || condition.includes("rain") || condition.includes("drizzle")) {
        return 'assets/rainy.png';
    }
    else if(condition.includes("thunderstorm")) {
        return 'assets/thunderstorm.png';
    }
    return 'assets/default.png'; // Icon mặc định nếu không khớp với bất kỳ điều kiện nào
}

//Lấy API của OpenWeatherMap
const API_KEY = "e2b54f1ff6b91bfe4dbd153ce13edb26"; //API key của OpenWeatherMap
const API_URL = "https://api.openweathermap.org/data/2.5/weather"; //URL của OpenWeatherMap

//Ham lấy dữ liệu thời tiết từ OpenWeatherMap
async function getWeather(city) {
    try {
        //Mã hóa tên thành phố để đảm bảo URL hợp lệ
        const response = await fetch(`${API_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`);
        if(response.ok) {
            const data = await response.json();
            return data;
        }
        else {
            throw new Error("Unable to fetch weather data !");
        }
    }
    catch(error) {
        console.error(error);
        throw error;
    }
}

//Hàm hiển thị dữ liệu thời tiết lên giao diện
function displayWeather(data) {
    const weatherContainer = document.getElementById("weather-container");
    const weatherIcon = getWeatherIcon(data.weather[0].main);
    weatherContainer.innerHTML = `
        <div id = "weather-icon" class = "weather-icon">
            <img src="${weatherIcon}" alt = "weather icon">
        </div>
        <h3 class = "location-name">${data.name}</h3>
        <div class = "temperature" id = "temperature">
            <p> ${data.main.temp}°C</p>
        </div>
        <div class = "description"> 
            <p> ${data.weather[0].description.charAt(0).toUpperCase() + data.weather[0].description.slice(1)}</p>
        </div>
        <div class = "temp-range">
            <span class = "temp-min"> Min: ${data.main.temp_min}°C </span>
            <span class = "temp-max"> Max: ${data.main.temp_max}°C </span>
        </div>
    `;
}

async function displayForecast(data) {
    const forecastContainer = document.getElementById("forecast-container");
    if (!forecastContainer) {
        console.error("Forecast container not found!");
        return;
    }

    let list = null;
    if (data && data.list) {
        list = data.list;
    } else if (data && data.coord && data.coord.lat != null && data.coord.lon != null) {
        try {
            const resp = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${data.coord.lat}&lon=${data.coord.lon}&appid=${API_KEY}&units=metric`);
            if (resp.ok) {
                const forecastData = await resp.json();
                list = forecastData.list;
            } else {
                console.error("Unable to fetch forecast data (forecast API responded with error)");
                return;
            }
        } catch (err) {
            console.error("Error fetching forecast data:", err);
            return;
        }
    } else {
        console.error("No forecast data available (no list and no coords)");
        return;
    }

    const hourlyForecast = list.slice(0, 4).map(item => {
        const forecastTime = new Date(item.dt * 1000);
        const forecastTemp = item.main.temp;
        const forecastIcon = getWeatherIcon(item.weather[0].main);
        return `
            <div class="forecast-item">
                <p class="forecast-time">${forecastTime.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</p>
                <img src="${forecastIcon}" alt="forecast icon" class="forecast-icon">
                <p class="forecast-temp">${forecastTemp}°C</p>
            </div>
        `;
    }).join('');

    forecastContainer.innerHTML = `
        <div class="forecast-title">
            <span class="forecast-subtitle"> Today </span>
            <span class="forecast-date"> ${new Date().toLocaleDateString()}</span>
        </div>
        <div class="forecast-items">
            ${hourlyForecast}
        </div>
    `;
}