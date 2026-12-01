// SprayingWidget — weather-based spray condition indicator
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import { lightThemeFull } from "../../data/themes.js";
import { getSprayingCondition } from "../shared/helpers.jsx";

/**
 * @param {Object} props
 * @param {Object} props.weather - Weather data { windSpeed, rain24h, temp, uvIndex }
 * @param {boolean} props.weatherLoading - Whether weather is loading
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function SprayingWidget({ weather, weatherLoading, C = lightThemeFull }) {
  if (weatherLoading || !weather) return null;
  const spray = getSprayingCondition(weather);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 14px",
        background: spray.ok ? C.bgSuccess : C.bgOrange,
        border: `1px solid ${spray.ok ? C.borderSuccess : C.borderOrange}`,
        borderRadius: 14,
        marginBottom: 12,
      }}
    >
      <span style={{ fontSize: 20 }}>{spray.ok ? "✅" : "⚠️"}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: 12, color: spray.ok ? C.success : C.warning }}>
          স্প্রে: {spray.ok ? "অনুকূল" : "প্রতিকূল"}
        </div>
        <div style={{ fontSize: 11, color: C.textMuted }}>{spray.reason}</div>
      </div>
      {!spray.ok && spray.until && (
        <div style={{ fontSize: 11, color: C.warning, fontWeight: 600, whiteSpace: "nowrap" }}>{spray.until}</div>
      )}
    </div>
  );
}