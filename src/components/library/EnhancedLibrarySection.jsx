// EnhancedLibrarySection — main library section with video, slides, readings, audio
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React, { useState } from "react";
import { lightThemeFull } from "../../data/themes.js";
import { LIBRARY_MEDIA } from "../../data/libraryMedia.js";
import { toDrivePreviewUrl, toDriveViewUrl, toDriveDownloadUrl } from "../shared/helpers.jsx";
import MediaFrame from "./MediaFrame.jsx";
import AudioPodcastCard from "./AudioPodcastCard.jsx";
import VideoGalleryCard from "./VideoGalleryCard.jsx";

/**
 * @param {Object} props
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function EnhancedLibrarySection({ C = lightThemeFull }) {
  const [section, setSection] = useState("video");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeVideoCategory, setActiveVideoCategory] = useState("intro");
  const [playingVideo, setPlayingVideo] = useState(null);
  const sections = [
    { id: "video", label: "🎬 ভিডিও গাইড", icon: "🎬" },
    { id: "slides", label: "🖼️ স্লাইড ডেক", icon: "🖼️" },
    { id: "read", label: "📖 পড়ার ডকুমেন্ট", icon: "📖" },
    { id: "audio", label: "🎙️ অডিও পডকাস্ট", icon: "🎙️" },
  ];
  const slide = LIBRARY_MEDIA.slides[currentSlide];
  const allVideos = LIBRARY_MEDIA.videoCategories || [];
  const currentCategory = allVideos.find((c) => c.id === activeVideoCategory) || allVideos[0];
  const totalVideos = allVideos.reduce((sum, c) => sum + c.videos.length, 0);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {section === "video" && playingVideo && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, animation: "fadeIn 0.3s ease" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 20 }}>{playingVideo.emoji}</span>
              <div className="ud-headline" style={{ fontWeight: 800, fontSize: 16, color: C.primaryDark }}>
                {playingVideo.title}
              </div>
            </div>
            <button
              onClick={() => setPlayingVideo(null)}
              style={{
                padding: "8px 14px",
                borderRadius: 12,
                border: `1px solid ${C.border}`,
                background: C.bgCard,
                cursor: "pointer",
                fontWeight: 700,
                color: C.danger,
                fontSize: 12,
              }}
            >
              ✕ বন্ধ করুন
            </button>
          </div>
          <div style={{ fontSize: 12.5, color: C.textMuted, lineHeight: 1.6, padding: "0 4px" }}>
            {playingVideo.desc}
          </div>
          <MediaFrame title={playingVideo.title} src={toDrivePreviewUrl(playingVideo.id)} height={420} C={C} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a
              href={toDriveViewUrl(playingVideo.id)}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "10px 16px",
                borderRadius: 14,
                border: `1px solid ${C.border}`,
                background: C.bgSuccess,
                textDecoration: "none",
                color: C.primary,
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              🔗 Drive এ খুলুন
            </a>
            <a
              href={toDriveDownloadUrl(playingVideo.id)}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "10px 16px",
                borderRadius: 14,
                border: `1px solid ${C.accent}`,
                background: C.bgWarning,
                textDecoration: "none",
                color: C.accentDark,
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              📥 ডাউনলোড
            </a>
          </div>
        </div>
      )}
      {section === "video" && !playingVideo && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, animation: "fadeIn 0.3s ease" }}>
          <div
            className="ud-editorial-shadow"
            style={{
              background: "linear-gradient(135deg,#d2e9d0,#f5fbf6)",
              border: `1px solid ${C.border}`,
              borderRadius: 28,
              padding: 18,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "end",
                gap: 12,
                flexWrap: "wrap",
                marginBottom: 8,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 11,
                    color: C.primary,
                    fontWeight: 700,
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    marginBottom: 6,
                  }}
                >
                  🎬 ভিডিও গাইড
                </div>
                <div
                  className="ud-headline"
                  style={{ fontWeight: 800, fontSize: 28, color: C.primaryDark, lineHeight: 1.1 }}
                >
                  দেখে শিখুন
                </div>
              </div>
              <div
                style={{
                  padding: "8px 14px",
                  borderRadius: 999,
                  background: C.bgCard,
                  border: `1px solid ${C.border}`,
                  fontSize: 12,
                  fontWeight: 700,
                  color: C.primary,
                }}
              >
                🎬 {totalVideos}টি ভিডিও
              </div>
            </div>
            <div style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.7 }}>
              ক্যাটাগরি থেকে বেছে নিন ও ভিডিও দেখুন — রোগ নির্ণয় থেকে পোকামাকড় দমন পর্যন্ত সব কিছু
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {allVideos.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveVideoCategory(cat.id)}
                style={{
                  padding: "9px 14px",
                  borderRadius: 999,
                  border: `1px solid ${activeVideoCategory === cat.id ? C.primary : C.border}`,
                  background: activeVideoCategory === cat.id ? C.primary : C.bgCard,
                  color: activeVideoCategory === cat.id ? "#fff" : C.text,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontSize: 12.5,
                  transition: "all 0.2s ease",
                }}
              >
                {cat.title}
              </button>
            ))}
          </div>
          {currentCategory && (
            <div
              style={{
                padding: "10px 14px",
                background: C.bgMuted,
                borderRadius: 14,
                borderLeft: `4px solid ${C.primary}`,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 13, color: C.primaryDark, marginBottom: 2 }}>
                {currentCategory.title}
              </div>
              <div style={{ fontSize: 12, color: C.textMuted }}>
                {currentCategory.desc} — {currentCategory.videos.length}টি ভিডিও
              </div>
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {currentCategory &&
              currentCategory.videos.map((video) => (
                <VideoGalleryCard key={video.id} video={video} onPlay={setPlayingVideo} C={C} />
              ))}
          </div>
          <div style={{ marginTop: 4 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: C.textMuted, marginBottom: 10 }}>
              ⚡ সব ভিডিও একসাথে:
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {allVideos
                .flatMap((c) => c.videos)
                .map((video) => (
                  <button
                    key={video.id}
                    onClick={() => setPlayingVideo(video)}
                    style={{
                      padding: "7px 12px",
                      borderRadius: 12,
                      border: `1px solid ${C.border}`,
                      background: C.bgCard,
                      cursor: "pointer",
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: C.text,
                      transition: "all 0.2s ease",
                    }}
                  >
                    {video.emoji} {video.title.length > 25 ? video.title.substring(0, 25) + "…" : video.title}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {sections.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setSection(item.id);
              setPlayingVideo(null);
            }}
            className="ud-headline"
            style={{
              padding: "11px 16px",
              borderRadius: 999,
              border: `1px solid ${section === item.id ? C.primary : C.border}`,
              background: section === item.id ? C.primary : C.bgCard,
              color: section === item.id ? "#fff" : C.text,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </div>
      {section === "slides" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {LIBRARY_MEDIA.slides.map((item, index) => (
              <button
                key={item.id}
                onClick={() => setCurrentSlide(index)}
                style={{
                  padding: "8px 12px",
                  borderRadius: 14,
                  border: `1px solid ${currentSlide === index ? C.primary : C.border}`,
                  background: currentSlide === index ? C.bgSuccess : C.bgCard,
                  color: currentSlide === index ? C.primaryDark : C.text,
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                📄 {index + 1}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <button
              onClick={() => setCurrentSlide((s) => Math.max(0, s - 1))}
              disabled={currentSlide === 0}
              style={{
                padding: "10px 14px",
                borderRadius: 14,
                border: `1px solid ${C.border}`,
                background: C.bgCard,
                cursor: "pointer",
              }}
            >
              ← আগেরটি
            </button>
            <a
              href={toDriveViewUrl(slide.id)}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "10px 14px",
                borderRadius: 14,
                border: `1px solid ${C.border}`,
                background: C.bgSuccess,
                textDecoration: "none",
                color: C.primary,
                fontWeight: 700,
              }}
            >
              Drive এ খুলুন
            </a>
            <button
              onClick={() => setCurrentSlide((s) => Math.min(LIBRARY_MEDIA.slides.length - 1, s + 1))}
              disabled={currentSlide === LIBRARY_MEDIA.slides.length - 1}
              style={{
                padding: "10px 14px",
                borderRadius: 14,
                border: `1px solid ${C.border}`,
                background: C.bgCard,
                cursor: "pointer",
              }}
            >
              পরেরটি →
            </button>
          </div>
          <MediaFrame title={slide.title} src={toDrivePreviewUrl(slide.id)} height={640} C={C} />
        </div>
      )}
      {section === "read" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 14 }}>
          {LIBRARY_MEDIA.readings.map((item) => (
            <div key={item.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <MediaFrame title={item.title} src={toDrivePreviewUrl(item.id)} height={560} C={C} />
              <a
                href={toDriveViewUrl(item.id)}
                target="_blank"
                rel="noreferrer"
                style={{
                  alignSelf: "flex-start",
                  padding: "10px 14px",
                  borderRadius: 14,
                  border: `1px solid ${C.border}`,
                  background: C.bgSuccess,
                  textDecoration: "none",
                  color: C.primary,
                  fontWeight: 700,
                }}
              >
                পূর্ণ স্ক্রিনে পড়ুন
              </a>
            </div>
          ))}
        </div>
      )}
      {section === "audio" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14 }}>
          {LIBRARY_MEDIA.audio.map((item) => (
            <AudioPodcastCard key={item.id} title={item.title} id={item.id} C={C} />
          ))}
        </div>
      )}
    </div>
  );
}