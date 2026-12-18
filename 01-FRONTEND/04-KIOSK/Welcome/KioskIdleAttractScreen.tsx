import React, { useEffect, useRef, useState } from "react";

type Props = {
  storeName: string;
  logoUrl?: string;
  heroImageUrl?: string;
  headline?: string;
  subtitle?: string;
  idleAfterSeconds?: number;
  sessionTimeoutSeconds?: number;
  onStart: () => void;
  onSessionTimeout?: () => void;
  onLanguageChange?: (language: string) => void;
  languages?: { code: string; label: string }[];
  currencyLabel?: string;
};

export default function KioskIdleAttractScreen({
  storeName,
  logoUrl,
  heroImageUrl,
  headline = "ترکیب میوه دلخواهت را بساز",
  subtitle = "تازه، زیبا و مخصوص سلیقه تو",
  idleAfterSeconds = 45,
  sessionTimeoutSeconds = 180,
  onStart,
  onSessionTimeout,
  onLanguageChange,
  languages = [{ code: "fa", label: "فارسی" }, { code: "en", label: "English" }],
  currencyLabel
}: Props) {
  const [language, setLanguage] = useState(languages[0]?.code || "fa");
  const [showIdleNotice, setShowIdleNotice] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const activityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timeoutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef<number | null>(null);

  const clearTimers = () => {
    if (activityTimer.current) clearTimeout(activityTimer.current);
    if (timeoutTimer.current) clearTimeout(timeoutTimer.current);
    if (countdownTimer.current) clearInterval(countdownTimer.current);
    activityTimer.current = null;
    timeoutTimer.current = null;
    countdownTimer.current = null;
  };

  const resetIdleNotice = () => {
    if (activityTimer.current) clearTimeout(activityTimer.current);
    setShowIdleNotice(false);
    setCountdown(null);
    activityTimer.current = setTimeout(() => setShowIdleNotice(true), Math.max(5, idleAfterSeconds) * 1000);
  };

  useEffect(() => {
    resetIdleNotice();
    if (sessionTimeoutSeconds > 0 && onSessionTimeout) {
      timeoutTimer.current = setTimeout(() => {
        clearTimers();
        onSessionTimeout();
      }, sessionTimeoutSeconds * 1000);
    }
    const activityEvents: Array<keyof WindowEventMap> = ["pointerdown", "keydown", "touchstart"];
    const onActivity = () => resetIdleNotice();
    activityEvents.forEach(eventName => window.addEventListener(eventName, onActivity, { passive: true }));
    return () => {
      clearTimers();
      activityEvents.forEach(eventName => window.removeEventListener(eventName, onActivity));
    };
  }, [idleAfterSeconds, sessionTimeoutSeconds, onSessionTimeout]);

  const begin = () => {
    clearTimers();
    startedAt.current = Date.now();
    onStart();
  };

  const dismissIdle = () => {
    setShowIdleNotice(false);
    resetIdleNotice();
  };

  const changeLanguage = (code: string) => {
    setLanguage(code);
    onLanguageChange?.(code);
  };

  return (
    <main className="kiosk-idle-attract" dir={language === "fa" ? "rtl" : "ltr"}>
      <div className="kiosk-idle-attract__ambient" aria-hidden="true" />
      <header className="kiosk-idle-attract__header">
        {logoUrl ? <img src={logoUrl} alt={storeName} /> : <strong>{storeName}</strong>}
        {languages.length > 1 && (
          <label className="kiosk-idle-attract__language">
            <span className="sr-only">زبان</span>
            <select value={language} onChange={event => changeLanguage(event.target.value)}>
              {languages.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}
            </select>
          </label>
        )}
      </header>

      <section className="kiosk-idle-attract__hero">
        {heroImageUrl && <div className="kiosk-idle-attract__image"><img src={heroImageUrl} alt="" /></div>}
        <div className="kiosk-idle-attract__copy">
          <span className="kiosk-idle-attract__eyebrow">{storeName}</span>
          <h1>{headline}</h1>
          <p>{subtitle}</p>
          {currencyLabel && <small>قیمت‌ها بر اساس {currencyLabel} نمایش داده می‌شوند.</small>}
          <button type="button" onClick={begin}>شروع سفارش</button>
        </div>
      </section>

      <footer className="kiosk-idle-attract__footer">
        <span>برای شروع، صفحه را لمس کنید</span>
        <span>تجربه سفارش‌سازی تازه و اختصاصی</span>
      </footer>

      {showIdleNotice && (
        <div className="kiosk-idle-attract__idle-overlay" role="dialog" aria-modal="true" aria-labelledby="kiosk-idle-title">
          <div className="kiosk-idle-attract__idle-card">
            <h2 id="kiosk-idle-title">هنوز آماده شروع هستید؟</h2>
            <p>برای ادامه، دکمه زیر را لمس کنید.</p>
            <button type="button" onClick={dismissIdle}>ادامه و شروع</button>
            <button type="button" className="button-secondary" onClick={() => setShowIdleNotice(false)}>بستن پیام</button>
          </div>
        </div>
      )}
    </main>
  );
}
