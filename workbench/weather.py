"""Multi-tier local visual weather resolver with 30-min cache and no-GPS desktop fallback.

Privacy boundary:
- Never executes when `weather_enabled == False`.
- Coordinates / IP-resolved rough city are used transiently in RAM only and NEVER stored in SQLite.
- Gracefully degrades to a seasonal/time-of-day micro-climate when offline or firewalled.
"""
from __future__ import annotations

import json
import time
import urllib.parse
import urllib.request
from contextlib import suppress
from datetime import datetime

WEATHER_TTL_SEC = 1800.0

# Built-in instant coordinates for major cities (avoids extra geocoding round-trip)
CITY_PRESETS: dict[str, tuple[float, float, str]] = {
    "北京": (39.9042, 116.4074, "北京"),
    "beijing": (39.9042, 116.4074, "北京"),
    "上海": (31.2304, 121.4737, "上海"),
    "shanghai": (31.2304, 121.4737, "上海"),
    "广州": (23.1291, 113.2644, "广州"),
    "guangzhou": (23.1291, 113.2644, "广州"),
    "深圳": (22.5431, 114.0579, "深圳"),
    "shenzhen": (22.5431, 114.0579, "深圳"),
    "杭州": (30.2741, 120.1551, "杭州"),
    "hangzhou": (30.2741, 120.1551, "杭州"),
    "成都": (30.5728, 104.0668, "成都"),
    "chengdu": (30.5728, 104.0668, "成都"),
    "武汉": (30.5928, 114.3055, "武汉"),
    "wuhan": (30.5928, 114.3055, "武汉"),
    "南京": (32.0603, 118.7969, "南京"),
    "nanjing": (32.0603, 118.7969, "南京"),
    "西安": (34.3416, 108.9398, "西安"),
    "xian": (34.3416, 108.9398, "西安"),
    "重庆": (29.5630, 106.5516, "重庆"),
    "chongqing": (29.5630, 106.5516, "重庆"),
    "苏州": (31.2989, 120.5853, "苏州"),
    "天津": (39.3434, 117.3616, "天津"),
    "长沙": (28.2282, 112.9388, "长沙"),
    "青岛": (36.0671, 120.3826, "青岛"),
    "厦门": (24.4798, 118.0894, "厦门"),
    "香港": (22.3193, 114.1694, "香港"),
    "台北": (25.0330, 121.5654, "台北"),
    "tokyo": (35.6762, 139.6503, "东京"),
    "东京": (35.6762, 139.6503, "东京"),
    "london": (51.5072, -0.1276, "伦敦"),
    "new york": (40.7128, -74.0060, "纽约"),
    "san francisco": (37.7749, -122.4194, "旧金山"),
    "singapore": (1.3521, 103.8198, "新加坡"),
    "新加坡": (1.3521, 103.8198, "新加坡"),
}

WMO_MAP: dict[int, tuple[str, str, str, str]] = {
    0: ("晴朗", "☀️", "clear", "clear"),
    1: ("晴间多云", "🌤️", "cloud", "clear"),
    2: ("多云", "⛅", "cloud", "cloud"),
    3: ("阴天", "☁️", "cloud", "cloud"),
    45: ("薄雾", "🌫️", "mist", "fog"),
    48: ("雾凇", "🌫️", "mist", "fog"),
    51: ("毛毛雨", "🌦️", "rain", "rain"),
    53: ("细雨", "🌦️", "rain", "rain"),
    55: ("绵雨", "🌧️", "rain", "rain"),
    61: ("小雨", "🌧️", "rain", "rain"),
    63: ("中雨", "🌧️", "rain", "rain"),
    65: ("大雨", "🌧️", "rain", "rain"),
    71: ("小雪", "❄️", "snow", "snow"),
    73: ("瑞雪", "❄️", "snow", "snow"),
    75: ("大雪", "❄️", "snow", "snow"),
    77: ("雪粒", "❄️", "snow", "snow"),
    80: ("阵雨", "🌦️", "rain", "rain"),
    81: ("中阵雨", "🌧️", "rain", "rain"),
    82: ("强阵雨", "🌧️", "rain", "storm"),
    85: ("阵雪", "❄️", "snow", "snow"),
    86: ("强阵雪", "❄️", "snow", "snow"),
    95: ("雷阵雨", "⛈️", "rain", "storm"),
    96: ("雷雨冰雹", "⛈️", "rain", "storm"),
    99: ("强雷雨", "⛈️", "rain", "storm"),
}

_CACHE: dict[str, tuple[float, dict]] = {}


def _http_get_json(url: str, timeout: float = 3.2) -> dict | None:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "PelicanWorkbench/3.8 (LocalVisualWeather)"},
    )
    with suppress(Exception):
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status == 200:
                return json.loads(resp.read().decode("utf-8", errors="replace"))
    return None


def _geocode_city(city: str) -> tuple[float, float, str] | None:
    clean = city.strip()
    if not clean:
        return None
    preset = CITY_PRESETS.get(clean.lower()) or CITY_PRESETS.get(clean)
    if preset:
        return preset
    q = urllib.parse.quote(clean)
    data = _http_get_json(
        f"https://geocoding-api.open-meteo.com/v1/search?name={q}&count=1&language=zh&format=json",
        timeout=3.0,
    )
    if data and isinstance(data.get("results"), list) and data["results"]:
        top = data["results"][0]
        return float(top["latitude"]), float(top["longitude"]), str(top.get("name") or clean)
    return None


def _resolve_ip_location() -> tuple[float, float, str] | None:
    """Zero-GPS approximate city lookup for desktop PCs and WebView2 containers."""
    geo = _http_get_json("https://get.geojs.io/v1/ip/geo.json", timeout=2.6)
    if geo and "latitude" in geo and "longitude" in geo:
        with suppress(Exception):
            return float(geo["latitude"]), float(geo["longitude"]), str(geo.get("city") or "")
    ipw = _http_get_json("https://ipwho.is/", timeout=2.6)
    if ipw and ipw.get("success") and "latitude" in ipw and "longitude" in ipw:
        with suppress(Exception):
            return float(ipw["latitude"]), float(ipw["longitude"]), str(ipw.get("city") or "")
    return None


def offline_seasonal_weather(now_dt: datetime | None = None) -> dict:
    """Graceful offline micro-climate so air-gapped desktops never show broken weather UI."""
    dt = now_dt or datetime.now()
    month = dt.month
    hour = dt.hour
    if month in (12, 1, 2):
        base_temp = 7
    elif month in (3, 4, 5):
        base_temp = 19
    elif month in (6, 7, 8):
        base_temp = 27
    else:
        base_temp = 20
    diurnal = 3 if 12 <= hour <= 16 else (-3 if (hour >= 21 or hour <= 6) else 0)
    return {
        "ok": True,
        "temperature": base_temp + diurnal,
        "weather_code": 1,
        "label": "晴间微云",
        "icon": "🌤️",
        "kind": "clear",
        "artKind": "clear",
        "city": "",
        "source": "offline_fallback",
    }


def resolve_visual_weather(
    *,
    weather_enabled: bool,
    lat: float | None = None,
    lon: float | None = None,
    city: str = "",
) -> dict:
    if not weather_enabled:
        return {"ok": True, "enabled": False, "source": "disabled"}

    clean_city = city.strip()[:60]
    cache_key = (
        f"city:{clean_city.lower()}"
        if clean_city
        else (f"coord:{round(lat, 2)},{round(lon, 2)}" if (lat is not None and lon is not None) else "auto_ip")
    )
    now_ts = time.time()
    cached = _CACHE.get(cache_key)
    if cached and (now_ts - cached[0]) < WEATHER_TTL_SEC:
        return {**cached[1], "cached": True}

    resolved_city = ""
    target_lat = lat
    target_lon = lon

    if clean_city:
        geo = _geocode_city(clean_city)
        if geo:
            target_lat, target_lon, resolved_city = geo
    elif target_lat is None or target_lon is None:
        ip_loc = _resolve_ip_location()
        if ip_loc:
            target_lat, target_lon, resolved_city = ip_loc

    if target_lat is not None and target_lon is not None:
        forecast = _http_get_json(
            f"https://api.open-meteo.com/v1/forecast?latitude={target_lat:.4f}&longitude={target_lon:.4f}"
            "&current=temperature_2m,weather_code&timezone=auto",
            timeout=3.5,
        )
        if forecast and isinstance(forecast.get("current"), dict):
            cur = forecast["current"]
            code = int(cur.get("weather_code", 0) or 0)
            label, icon, kind, art_kind = WMO_MAP.get(code, ("晴好", "🌤️", "clear", "clear"))
            temp = round(float(cur.get("temperature_2m", 20.0)), 1)
            payload = {
                "ok": True,
                "enabled": True,
                "temperature": int(temp) if temp == int(temp) else temp,
                "weather_code": code,
                "label": label,
                "icon": icon,
                "kind": kind,
                "artKind": art_kind,
                "city": resolved_city,
                "source": "city" if clean_city else ("geolocation" if lat is not None else "ip_fallback"),
                "cached": False,
            }
            _CACHE[cache_key] = (now_ts, payload)
            return payload

    if cached:
        return {**cached[1], "cached": True, "source": "stale_cache"}
    return {**offline_seasonal_weather(), "enabled": True, "city": clean_city or resolved_city, "cached": False}
