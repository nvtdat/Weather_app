function getUVStatus(uvIndex) {
    const value = Number(uvIndex);

    if (!Number.isFinite(value)) {
        return { status: "N/A", color: "#B0BEC5" };
    }

    if (value < 3) {
        return { status: "Low", color: "#4CAF50" , advise: "No protection needed." }; // Green
    }
    else if(value < 6) {
        return {status: "Moderate", color: "#FFEB3B", advise: "Apply sunscreen." }; // Yellow
    }
    else if(value < 8) {
        return {status: "High", color: "#FF9800", advise: "Seek shade during midday hours." }; // Orange
    }
    else if(value < 11) {
        return {status: "Very High", color: "#F44336", advise: "Take extra precautions, such as wearing a hat and sunglasses." }; // Red
    }

    return { status: "Extreme", color: "#9C27B0", advise: "Take all precautions, as sunburn is very likely." };
}
// Hàm lấy chỉ số UV, ưu tiên từ dữ liệu hiện tại, nếu không có sẽ gọi API One Call để lấy
async function getUVIndex(weatherData) {
    if (Number.isFinite(Number(weatherData?.uv))) {
        return Number(weatherData.uv);
    }

    if (Number.isFinite(Number(weatherData?.uvi))) {
        return Number(weatherData.uvi);
    }

    if (weatherData?.coord?.lat != null && weatherData?.coord?.lon != null) {
        try {
            const response = await fetch(
                `https://api.openweathermap.org/data/2.5/onecall?lat=${weatherData.coord.lat}&lon=${weatherData.coord.lon}&exclude=minutely,hourly,daily,alerts&appid=${API_KEY}&units=metric`
            );

            if (response.ok) {
                const uvData = await response.json();
                if (Number.isFinite(Number(uvData?.current?.uvi))) {
                    return Number(uvData.current.uvi);
                }
            }
        } catch (err) {
            console.error("Error fetching UV index:", err);
        }
    }

    return null;
}
async function display5DayForecast(weatherData) {
    const forecastContainer = document.getElementById("forecast-5day-container");
    const humidityContainer = document.getElementById("humidity-container");
    const sunriseContainer = document.getElementById("sunrise-container");
    const UVContainer = document.getElementById("uv-container");
    if (!forecastContainer) {
        console.error("Forecast container not found!");
        return;
    }

    let forecastDataResult = null;
    let list = null;

    if (weatherData && weatherData.list) {
        list = weatherData.list;
        forecastDataResult = weatherData;
    } else if (weatherData && weatherData.coord && weatherData.coord.lat != null && weatherData.coord.lon != null) {
        try {
            const resp = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${weatherData.coord.lat}&lon=${weatherData.coord.lon}&appid=${API_KEY}&units=metric`);
            if (resp.ok) {
                forecastDataResult = await resp.json();
                list = forecastDataResult.list;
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

    if (!list || list.length === 0) {
        console.error("No forecast items available");
        return;
    }

    // Nhóm dự báo theo ngày (lấy dự báo cho mỗi ngày, thường lấy dự báo buổi trưa)
    const dailyForecasts = {};
    list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dayKey = date.toLocaleDateString();
        
        if (!dailyForecasts[dayKey]) {
            dailyForecasts[dayKey] = item;
        }
    });

    // Giới hạn đến 5 ngày
    const forecastDays = Object.values(dailyForecasts).slice(0, 5);
    const cityName = forecastDataResult.city ? forecastDataResult.city.name : weatherData.name || "Unknown";

    const forecastHTML = forecastDays.map(day => {
        const forecastDate = new Date(day.dt * 1000);
        const forecastIcon = getWeatherIcon(day.weather[0].main);
        const temp = day.main.temp;
        const tempMin = day.main.temp_min;
        const tempMax = day.main.temp_max;
        const description = day.weather[0].description;

        return `
        <div class= "forecast-days-item">
            <div class="forecast-day">
                <p class="forecast-date">${forecastDate.toLocaleDateString('en-US', {weekday: 'short'})}</p> 
                <img src="${forecastIcon}" alt="forecast icon" class="forecast-icon">
                <p class="forecast-days-temp">${temp}°C</p>
            </div>
        </div>
            
        `;
    }).join('');

    const uvIndex = await getUVIndex(weatherData);
    const uvStatus = getUVStatus(uvIndex);

    UVContainer.innerHTML = `
        <div class = "UV-container">
            <div class = "UV-panel">
                <h3 class="UV-title"> 
                    <img src="assets/UV.png" alt="UV Icon" class="UV-icon">
                    UV Index 
                </h3>
                <div class="uv-bar-bg">
                    <div class="uv-indicator" style="width: ${uvIndex === null ? 0 : Math.min((uvIndex / 11) * 100, 100)}%; background-color: ${uvStatus.color};"></div>
                </div>
                <p class="UV-status" style="color: ${uvStatus.color}"> ${uvStatus.status} </p>
                <div class="uv-desc">${uvStatus.advise || ""}</div>

            </div>
        </div>
        `;

    forecastContainer.innerHTML = `
        <h2 class = "location-name"> ${cityName} </h2>
        <div class = "description"> 
            <p> ${weatherData.weather[0].description.charAt(0).toUpperCase() + weatherData.weather[0].description.slice(1)}</p>
        </div>
        <div class = "temp-range">
            <span class = "temp-min"> Min: ${weatherData.main.temp_min}°C </span>
            <span class = "temp-max"> Max: ${weatherData.main.temp_max}°C </span>
        </div>
        <h3 class = "forecast-days-subtitle">5-Day Forecast</h3>
        <div class= "forecast-section">
            <div class="scroll-wrapper">
                <div class="forecast-days-container">
                    ${forecastHTML}
                </div>
            </div>
        </div>
        </button>
    `;
    humidityContainer.innerHTML = `
        <div class = "humidity-panel">
            <h3 class="humidity-title">
                <img src="assets/humidity.png" alt="Humidity Icon" class="humidity-icon">
                Humidity
            </h3>
            <p class="humidity-value">${weatherData.main.humidity}%</p>
            <h4 class = "pressure-title"> Pressure: ${weatherData.main.pressure} hPa </h4>
        </div>
    `;
    sunriseContainer.innerHTML = `
        <div class = "sunrise-panel">
            <h3 class="sunrise-title">
                <img src="assets/star.png" alt="Sunrise Icon" class="sunrise-icon">
                Sunrise
            </h3>
            <p class="sunrise-value">${new Date(weatherData.sys.sunrise * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
            <h4 class = "sunset-title"> Sunset: ${new Date(weatherData.sys.sunset * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} </h4>
        </div>
    `;
}