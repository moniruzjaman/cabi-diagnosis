// ShareAndInstallBar — PWA install prompt and social sharing
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React, { useState, useEffect } from "react";
import { lightThemeFull } from "../../data/themes.js";

/**
 * @param {Object} props
 * @param {Object} [props.C=lightThemeFull] - Theme tokens
 */
export default function ShareAndInstallBar({ C = lightThemeFull }) {
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [canInstall, setCanInstall] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [shared, setShared] = useState(false);
  const APP_URL = "https://cabi-diagnosis.vercel.app";
  const SHARE_TEXT =
    "🌾 উদ্ভিদ গোয়েন্দা — কৃষকের সহজ রোগ নির্ণয় অ্যাপ! CABI Plantwise প্রোটোকল দিয়ে ফসলের রোগ চিনুন।";

  // PWA install prompt capture
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
      setCanInstall(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    // If app is already installed, never show install button
    window.addEventListener("appinstalled", () => {
      setCanInstall(false);
      setInstallPrompt(null);
      setDismissed(true);
    });
    // Check if already installed (standalone mode)
    if (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone) {
      setCanInstall(false);
      setDismissed(true);
    }
    // Check localStorage for dismissed
    try {
      if (localStorage.getItem("ud-install-dismissed")) setDismissed(true);
    } catch {}
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === "accepted") {
      setCanInstall(false);
      setDismissed(true);
      try {
        localStorage.setItem("ud-install-dismissed", "1");
      } catch {}
    }
    setInstallPrompt(null);
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem("ud-install-dismissed", "1");
    } catch {}
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "উদ্ভিদ গোয়েন্দা", text: SHARE_TEXT, url: APP_URL });
        setShared(true);
        setTimeout(() => setShared(false), 2000);
        return;
      } catch {}
    }
    setShowShareMenu(!showShareMenu);
  };

  const shareLinks = [
    {
      name: "Facebook",
      icon: "📘",
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(APP_URL)}&quote=${encodeURIComponent(SHARE_TEXT)}`,
    },
    {
      name: "LinkedIn",
      icon: "💼",
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(APP_URL)}`,
    },
    {
      name: "Twitter/X",
      icon: "🐦",
      url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(SHARE_TEXT)}&url=${encodeURIComponent(APP_URL)}`,
    },
    { name: "WhatsApp", icon: "💬", url: `https://wa.me/?text=${encodeURIComponent(SHARE_TEXT + " " + APP_URL)}` },
    { name: "Copy Link", icon: "📋", action: "copy" },
  ];

  const showInstallBanner = canInstall && !dismissed;

  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8 }}>
      {/* One-tap Install button — prominent green pill */}
      {showInstallBanner && (
        <button
          onClick={handleInstall}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 14px",
            borderRadius: 50,
            border: "none",
            background: "linear-gradient(135deg,#16a34a,#006A4E)",
            color: "#fff",
            fontSize: 11,
            fontWeight: 800,
            cursor: "pointer",
            boxShadow: "0 4px 14px rgba(0,96,40,0.35)",
            letterSpacing: 0.3,
            animation: "popIn .4s ease",
            whiteSpace: "nowrap",
          }}
        >
          <span style={{ fontSize: 16, lineHeight: 1 }}>📲</span> ইন্সটল করুন
        </button>
      )}
      {/* Dismiss install banner (tiny X) */}
      {showInstallBanner && (
        <button
          onClick={handleDismiss}
          style={{
            position: "absolute",
            top: -6,
            right: -6,
            width: 18,
            height: 18,
            borderRadius: "50%",
            border: "none",
            background: "#e5e7eb",
            color: "#6b7280",
            fontSize: 11,
            fontWeight: 800,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            lineHeight: 1,
            padding: 0,
            zIndex: 1,
          }}
        >
          ✕
        </button>
      )}
      {/* Share button — always visible */}
      <button
        onClick={handleNativeShare}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 5,
          padding: "7px 12px",
          borderRadius: 50,
          border: `1px solid ${shared ? C.success : C.border}`,
          background: shared ? C.bgSuccess : C.bgCard,
          color: shared ? C.success : C.textMuted,
          fontSize: 11,
          fontWeight: 700,
          cursor: "pointer",
          boxShadow: C.shadow,
          transition: "all .15s",
        }}
      >
        {shared ? "✅" : "📤"} শেয়ার
      </button>
      {/* Share dropdown menu */}
      {showShareMenu && (
        <>
          <div onClick={() => setShowShareMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 199 }} />
          <div
            style={{
              position: "absolute",
              top: 44,
              right: 0,
              background: C.bgCard,
              border: `1px solid ${C.border}`,
              borderRadius: 14,
              padding: 8,
              boxShadow: C.shadowLg,
              zIndex: 200,
              minWidth: 190,
              animation: "popIn .2s ease",
            }}
          >
            <div
              style={{ fontSize: 11, color: C.textLight, fontWeight: 700, padding: "4px 10px 8px", letterSpacing: 0.3 }}
            >
              শেয়ার করুন
            </div>
            {shareLinks.map((link) =>
              link.action === "copy" ? (
                <button
                  key={link.name}
                  onClick={async () => {
                    await navigator.clipboard.writeText(APP_URL);
                    setShared(true);
                    setShowShareMenu(false);
                    setTimeout(() => setShared(false), 2000);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "9px 10px",
                    border: "none",
                    background: "none",
                    cursor: "pointer",
                    width: "100%",
                    borderRadius: 8,
                    fontSize: 12.5,
                    color: C.text,
                    fontWeight: 600,
                  }}
                >
                  <span style={{ fontSize: 18 }}>{link.icon}</span> {link.name}
                </button>
              ) : (
                <a
                  key={link.name}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setShowShareMenu(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "9px 10px",
                    textDecoration: "none",
                    color: C.text,
                    borderRadius: 8,
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  <span style={{ fontSize: 18 }}>{link.icon}</span> {link.name}
                </a>
              ),
            )}
          </div>
        </>
      )}
    </div>
  );
}