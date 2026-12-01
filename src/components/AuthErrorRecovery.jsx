// ============================================================
// Plant Detective — AuthErrorRecovery (UI/UX Enhancement Plan §9)
// Dedicated auth failure recovery screen with retry, re-login, offline options.
// ============================================================

import { useState, useEffect } from "react";
import { lightThemeFull } from "../data/themes.js";
import { Button } from "./ui/index.js";

/**
 * @param {Object} props
 * @param {Object} [props.C] - active theme tokens
 * @param {string} props.error - error message or code
 * @param {() => void} props.onRetry - retry authentication
 * @param {() => void} props.onReLogin - sign in again
 * @param {() => void} props.onContinueOffline - continue without auth
 * @param {boolean} [props.isLoading] - whether retry is in progress
 */
export default function AuthErrorRecovery({
  C = lightThemeFull,
  error,
  onRetry,
  onReLogin,
  onContinueOffline,
  isLoading = false,
}) {
  const [attempts, setAttempts] = useState(0);
  const [lastError, setLastError] = useState(error);

  useEffect(() => {
    if (error !== lastError) {
      setLastError(error);
      setAttempts(0);
    }
  }, [error, lastError]);

  const isNetworkError = lastError?.includes?.("network") || lastError?.includes?.("fetch") || lastError?.includes?.("offline");
  const isTokenError = lastError?.includes?.("token") || lastError?.includes?.("unauthorized") || lastError?.includes?.("401");
  const isServerError = lastError?.includes?.("500") || lastError?.includes?.("server");

  const getErrorInfo = () => {
    if (isNetworkError) {
      return {
        icon: "📡",
        title: "নেটওয়ার্ক সমস্যা",
        description: "সার্ভারের সাথে সংযোগ thiết lập করা যায়নি। ইন্টারনেট সংযোগ যাচাই করুন।",
        primaryAction: { label: "আবার চেষ্টা করুন", onClick: onRetry, icon: "🔄" },
        secondaryAction: { label: "অফলাইন চালিয়ে যান", onClick: onContinueOffline, icon: "📴" },
      };
    }
    if (isTokenError) {
      return {
        icon: "🔐",
        title: "সেশন মেয়াদোত্তীর্ণ",
        description: "আপনার লগইন সেশন শেষ হয়েছে। নিরাপত্তার জন্য আবার সাইন ইন করুন।",
        primaryAction: { label: "আবার সাইন ইন করুন", onClick: onReLogin, icon: "🔑" },
        secondaryAction: { label: "অফলাইন চালিয়ে যান", onClick: onContinueOffline, icon: "📴" },
      };
    }
    if (isServerError) {
      return {
        icon: "🔧",
        title: "সার্ভার ত্রুটি",
        description: "সার্ভারটি এই মুহূর্তে প্রতিক্রিয়া দিতে পারছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।",
        primaryAction: { label: "আবার চেষ্টা করুন", onClick: onRetry, icon: "🔄" },
        secondaryAction: { label: "অফলাইন চালিয়ে যান", onClick: onContinueOffline, icon: "📴" },
      };
    }
    return {
      icon: "⚠️",
      title: "প্রমাণীকরণ ব্যর্থ",
      description: lastError || "অজানা একটি ত্রুটি ঘটেছে।",
      primaryAction: { label: "আবার চেষ্টা করুন", onClick: onRetry, icon: "🔄" },
      secondaryAction: { label: "আবার সাইন ইন করুন", onClick: onReLogin, icon: "🔑" },
    };
  };

  const info = getErrorInfo();

  const handlePrimary = () => {
    setAttempts((a) => a + 1);
    info.primaryAction.onClick?.();
  };

  const handleSecondary = () => {
    info.secondaryAction.onClick?.();
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="auth-error-title"
      aria-describedby="auth-error-desc"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 500,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        style={{
          background: C.bgCard,
          borderRadius: 18,
          border: `1px solid ${C.border}`,
          width: "100%",
          maxWidth: 400,
          boxShadow: "0 24px 64px rgba(0,0,0,0.2)",
        }}
      >
        {/* Header */}
        <div
          style={{
            textAlign: "center",
            padding: "24px 20px 16px",
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          <div style={{ fontSize: 48, marginBottom: 12 }}>{info.icon}</div>
          <h2 id="auth-error-title" style={{ fontSize: 18, fontWeight: 800, color: C.text, marginBottom: 8 }}>
            {info.title}
          </h2>
          <p id="auth-error-desc" style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.6 }}>
            {info.description}
          </p>
        </div>

        {/* Body */}
        <div style={{ padding: "20px" }}>
          {attempts > 0 && (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                background: attempts >= 3 ? C.bgDanger : C.bgWarning,
                border: `1px solid ${attempts >= 3 ? C.borderDanger : C.borderWarning}`,
                marginBottom: 16,
                fontSize: 12,
                color: attempts >= 3 ? C.textDanger : C.textWarning,
              }}
            >
              {attempts >= 3
                ? "⚠️ একাধিকবার চেষ্টা করা হয়েছে। অফলাইন মোডে যাওয়া ভালো হতে পারে।"
                : `তত্ত্বাবধান: ${attempts}বার চেষ্টা করা হয়েছে`}
            </div>
          )}

          {/* Error details (collapsible) */}
          <details style={{ marginBottom: 16 }}>
            <summary style={{ fontSize: 11, color: C.textLight, cursor: "pointer" }}>
              ত্রুটি বিবরণ দেখুন
            </summary>
            <pre
              style={{
                marginTop: 8,
                padding: "8px 10px",
                borderRadius: 8,
                background: C.bgMuted,
                border: `1px solid ${C.border}`,
                fontSize: 10,
                color: C.textMuted,
                overflow: "auto",
                maxHeight: 120,
              }}
            >
              {lastError || "কোনো ত্রুটি বার্তা নেই"}
            </pre>
          </details>

          {/* Primary action */}
          <Button
            C={C}
            variant="primary"
            block
            disabled={isLoading}
            onClick={handlePrimary}
            style={{ marginBottom: 10 }}
          >
            {isLoading ? "প্রক্রিয়াধীন…" : info.primaryAction.icon} {info.primaryAction.label}
          </Button>

          {/* Secondary action */}
          <Button
            C={C}
            variant="secondary"
            block
            onClick={handleSecondary}
            style={{ marginBottom: 10 }}
          >
            {info.secondaryAction.icon} {info.secondaryAction.label}
          </Button>

          {/* Tertiary: Re-login if not already the primary */}
          {info.primaryAction.label !== "আবার সাইন ইন করুন" && (
            <Button
              C={C}
              variant="secondary"
              block
              onClick={onReLogin}
              style={{ marginBottom: 10 }}
            >
              🔑 আবার সাইন ইন করুন
            </Button>
          )}

          {/* Privacy note */}
          <div style={{ marginTop: 16, fontSize: 11, color: C.textLight, textAlign: "center", lineHeight: 1.5 }}>
            🔒 অফলাইন মোডে: সব ডেটা এই ডিভাইসে থাকে, সিঙ্ক 인터넷 आने পর।
          </div>
        </div>
      </div>
    </div>
  );
}