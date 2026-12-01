// MarketPriceTicker — DAM market prices ticker
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React, { useState, useEffect } from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function MarketPriceTicker({ C = lightThemeFull }) {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [_tickerOffset, setTickerOffset] = useState(0);

  useEffect(() => {
    async function fetchPrices() {
      try {
        const res = await fetch("/api/market-prices");
        if (res.ok) {
          const data = await res.json();
          setPrices(data.prices || []);
        }
      } catch {
        // fallback: show nothing silently
      } finally {
        setLoading(false);
      }
    }
    fetchPrices();
  }, []);

  // Animate ticker scroll
  useEffect(() => {
    if (prices.length === 0) return;
    const interval = setInterval(() => {
      setTickerOffset((prev) => (prev + 1) % prices.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [prices]);

  if (loading || prices.length === 0) return null;

  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${C.primaryDark} 0%, ${C.primary} 100%)`,
        borderRadius: 12,
        padding: "10px 14px",
        marginBottom: 12,
        color: "#fff",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 14 }}>📊</span>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.5, opacity: 0.85 }}>
          বাজার মূল্য (DAM) — আজকের দর
        </span>
        <span style={{ fontSize: 9, marginLeft: "auto", opacity: 0.65 }}>dam.gov.bd</span>
      </div>
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 2 }}>
        {prices.map((p, i) => (
          <div
            key={i}
            style={{
              flexShrink: 0,
              background: "rgba(255,255,255,0.15)",
              borderRadius: 8,
              padding: "6px 10px",
              minWidth: 120,
              backdropFilter: "blur(4px)",
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 2 }}>{p.commodity}</div>
            <div style={{ fontSize: 10, opacity: 0.85 }}>{p.market}</div>
            <div style={{ fontSize: 12, fontWeight: 800, marginTop: 3 }}>
              ৳{p.retail_price_min}–{p.retail_price_max}
              <span style={{ fontSize: 9, opacity: 0.75 }}>/কেজি</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}