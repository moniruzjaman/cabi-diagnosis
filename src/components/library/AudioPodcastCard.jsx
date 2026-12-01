// AudioPodcastCard — audio player for Google Drive podcasts
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React, { useState, useRef, useEffect } from "react";
import { lightThemeFull } from "../../data/themes.js";
import { toDriveDownloadUrl, toDriveViewUrl, formatTime } from "../shared/helpers.jsx";

/**
 * @param {Object} props
 * @param {string} props.title - Podcast title
 * @param {string} props.id - Google Drive file ID
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function AudioPodcastCard({ title, id, C = lightThemeFull }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onMeta = () => setDuration(audio.duration || 0);
    const onEnd = () => setPlaying(false);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("ended", onEnd);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("ended", onEnd);
    };
  }, []);
  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      await audio.play();
      setPlaying(true);
    } else {
      audio.pause();
      setPlaying(false);
    }
  };
  const seek = (event) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
  };
  const skip = (seconds) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + seconds));
  };
  const progress = duration ? `${(currentTime / duration) * 100}%` : "0%";
  return (
    <div
      style={{
        background: C.bgCard,
        border: `1px solid ${C.border}`,
        borderRadius: 18,
        padding: 16,
        boxShadow: C.shadow,
      }}
    >
      <audio ref={audioRef} preload="metadata" src={toDriveDownloadUrl(id)} />
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 14,
            background: C.bgTeal,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
          }}
        >
          🎙️
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: 15, color: C.primaryDark }}>{title}</div>
          <div style={{ fontSize: 11, color: C.textMuted }}>Google Drive podcast</div>
        </div>
        <button
          onClick={toggle}
          style={{
            width: 46,
            height: 46,
            borderRadius: "50%",
            border: "none",
            background: C.primary,
            color: "#fff",
            cursor: "pointer",
            fontSize: 18,
          }}
        >
          {playing ? "⏸" : "▶"}
        </button>
      </div>
      <div
        onClick={seek}
        style={{
          height: 10,
          background: "#e5efe5",
          borderRadius: 999,
          cursor: "pointer",
          overflow: "hidden",
          marginBottom: 12,
        }}
      >
        <div
          style={{
            width: progress,
            height: "100%",
            background: `linear-gradient(90deg,${C.primary},${C.primaryLight})`,
          }}
        />
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: 12,
          color: C.textMuted,
          marginBottom: 12,
        }}
      >
        <span>{formatTime(currentTime)}</span>
        <span>{formatTime(duration)}</span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          onClick={() => skip(-10)}
          style={{
            padding: "8px 12px",
            borderRadius: 12,
            border: `1px solid ${C.border}`,
            background: C.bgCard,
            cursor: "pointer",
          }}
        >
          ⏪ 10s
        </button>
        <button
          onClick={() => skip(10)}
          style={{
            padding: "8px 12px",
            borderRadius: 12,
            border: `1px solid ${C.border}`,
            background: C.bgCard,
            cursor: "pointer",
          }}
        >
          10s ⏩
        </button>
        <a
          href={toDriveViewUrl(id)}
          target="_blank"
          rel="noreferrer"
          style={{
            padding: "8px 12px",
            borderRadius: 12,
            border: `1px solid ${C.border}`,
            background: C.bgSuccess,
            cursor: "pointer",
            textDecoration: "none",
            color: C.primary,
            fontWeight: 700,
          }}
        >
          Drive লিংক
        </a>
      </div>
    </div>
  );
}