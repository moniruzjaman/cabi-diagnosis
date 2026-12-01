// WeatherBar — weather display with risk assessment
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";
import { assessWeatherRisks } from "../shared/helpers.jsx";

/**
 * @param {Object} props
 * @param {Object} props.weather - Weather data { temp, humidity, rain24h, windSpeed, uvIndex }
 * @param {boolean} props.weatherLoading - Whether weather is loading
 * @param {string} props.locationName - Location name
 * @param {string} props.locationSource - "gps" | "ip" | etc.
 * @param {() => void} props.onRefresh - Refresh callback
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function WeatherBar({ weather, weatherLoading, locationName, locationSource, onRefresh, C = lightThemeFull }) {
  const risks = assessWeatherRisks(weather);
  const top = risks[0];
  return (
    <div
      style={{
        background: C.bgBlue,
        border: `1px solid ${C.borderBlue}`,
        borderRadius: 14,
        overflow: "hidden",
        marginBottom: 12,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "9px 14px",
          background: "linear-gradient(90deg,#0ea5e9,#0284c7)",
          color: "#fff",
        }}
      >
        <span style={{ fontSize: 15 }}>🌦️</span>
        <span style={{ fontWeight: 700, fontSize: 12 }}>আবহাওয়া {locationSource === "gps" ? "📍" : "🌐"}</span>
        {locationName && (
          <span
            style={{
              fontSize: 11,
              opacity: 0.85,
              flex: 1,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            — {locationName}
          </span>
        )}
        <button
          onClick={onRefresh}
          style={{
            marginLeft: "auto",
            background: "rgba(255,255,255,0.2)",
            border: "none",
            borderRadius: 8,
            color: "#fff",
            padding: "2px 10px",
            cursor: "pointer",
            fontSize: 11,
            flexShrink: 0,
          }}
        >
          🔄
        </button>
      </div>
      {weatherLoading && !weather && (
        <div style={{ padding: "10px 14px", color: C.textBlue, fontSize: 12 }}>⏳ আবহাওয়া সংগ্রহ...</div>
      )}
      {weather && (
        <div style={{ padding: "8px 14px" }}>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 5 }}>
            {[
              { icon: "🌡️", v: `${weather.temp}°C` },
              { icon: "💧", v: `${weather.humidity}%` },
              { icon: "🌧️", v: `${weather.rain24h}mm` },
              { icon: "💨", v: `${weather.windSpeed}km/h` },
              { icon: "☀️", v: `UV${weather.uvIndex}` },
            ].map(({ icon, v }) => (
              <div key={v} style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 12, color: C.text }}>
                <span>{icon}</span>
                <span style={{ fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
          {top && (
            <div
              style={{
                fontSize: 11,
                color: top.level === "high" ? C.danger : top.level === "medium" ? C.warning : C.success,
                fontWeight: 600,
              }}
            >
              {top.icon} {top.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
}