import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, apiGet } from "../lib/api";
import { Icon } from "../components/Icons";
import { useData } from "../lib/data";

export function Support() {
  const { settings } = useData();
  const navigate = useNavigate();
  const [trackCode, setTrackCode] = useState("");
  const [trackPhone, setTrackPhone] = useState("");
  const [trackError, setTrackError] = useState("");
  const [tracking, setTracking] = useState(false);

  const trackBooking = async (event: React.FormEvent) => {
    event.preventDefault();
    setTrackError("");
    const code = trackCode.trim().toUpperCase();
    const phone = trackPhone.replace(/\D/g, "");
    if (!code || !/^09\d{9}$/.test(phone)) {
      setTrackError("کد رزرو و شمارهٔ موبایل همان رزرو را کامل وارد کنید.");
      return;
    }
    setTracking(true);
    try {
      const result = await apiGet<{ token: string }>(
        `booking_lookup&code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`,
      );
      // توکن در hash می‌ماند تا در لاگ سرور، Referer و تاریخچهٔ مرورگر ثبت نشود.
      navigate(`/confirmation/${encodeURIComponent(code)}#t=${encodeURIComponent(result.token || "")}`);
    } catch (error) {
      setTrackError(error instanceof ApiError ? error.message : "پیگیری رزرو انجام نشد.");
    } finally {
      setTracking(false);
    }
  };
  const channels = [
    settings.phone && settings.phoneHref
      ? { label: "تماس تلفنی", value: settings.phone, href: `tel:${settings.phoneHref}`, icon: "phone" }
      : null,
    settings.email
      ? { label: "ایمیل", value: settings.email, href: `mailto:${settings.email}`, icon: "mail" }
      : null,
    settings.whatsapp
      ? { label: "واتس‌اپ", value: "گفت‌وگو در واتس‌اپ", href: settings.whatsapp, icon: "chat" }
      : null,
    settings.telegram
      ? { label: "تلگرام", value: "پیام در تلگرام", href: settings.telegram, icon: "send" }
      : null,
  ].filter(Boolean) as { label: string; value: string; href: string; icon: string }[];

  return (
    <div className="container page-pad support-page">
      <div className="section-head">
        <div>
          <h1 className="section-title">پشتیبانی</h1>
          <p className="section-sub">هر روز از ۸ صبح تا ۱۲ شب پاسخگوی شما هستیم</p>
        </div>
      </div>

      <div className="support-cards">
        <Link to="/guide" className="support-card">
          <span className="support-card-icon">
            <Icon name="buoy" size={26} />
          </span>
          <span className="support-card-label">راهنمای رزرو</span>
        </Link>
        <Link to="/faq" className="support-card">
          <span className="support-card-icon">
            <Icon name="chat" size={26} />
          </span>
          <span className="support-card-label">سوالات متداول</span>
        </Link>
        <Link to="/trips" className="support-card">
          <span className="support-card-icon">
            <Icon name="calendar" size={26} />
          </span>
          <span className="support-card-label">پیگیری رزرو</span>
        </Link>
      </div>

      <section className="panel support-track-panel">
        <h2>پیگیری رزرو بدون حساب</h2>
        <p className="summary-hint">
          اگر بدون ورود به حساب رزرو کرده‌اید، با کد رزرو و شمارهٔ موبایلی که هنگام رزرو وارد کردید
          وضعیت رزرو، پیام‌های میزبان و اطلاعات پرداخت را ببینید.
        </p>
        <form className="support-track-form" onSubmit={trackBooking}>
          <label className="input-label">
            کد رزرو
            <input
              className="input"
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value.toUpperCase())}
              placeholder="VJ-XXXXXXXX"
              dir="ltr"
              autoComplete="off"
            />
          </label>
          <label className="input-label">
            شمارهٔ موبایل
            <input
              className="input"
              value={trackPhone}
              onChange={(e) => setTrackPhone(e.target.value)}
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
            />
          </label>
          <button className="btn btn-primary" type="submit" disabled={tracking}>
            {tracking ? "در حال بررسی…" : "پیگیری رزرو"}
          </button>
        </form>
        {trackError && <p className="form-error">{trackError}</p>}
      </section>

      <section className="panel support-contact-panel">
        <h2>راه‌های تماس</h2>
        <p className="summary-hint">
          برای پیگیری سریع‌تر، کد رزرو یا نشانی صفحهٔ اقامتگاه را همراه پیام بفرستید. این صفحه پیام
          نمی‌گیرد؛ از یکی از راه‌های زیر با ما در تماس باشید.
        </p>
        {channels.length > 0 ? (
          <ul className="support-channels">
            {channels.map((channel) => (
              <li key={channel.label}>
                <a href={channel.href} target={channel.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
                  <Icon name={channel.icon} size={18} />
                  <span>
                    <strong>{channel.label}</strong>
                    <small dir={channel.label === "ایمیل" ? "ltr" : undefined}>{channel.value}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="support-empty">
            راه‌های تماس مستقیم (تلفن، ایمیل، واتس‌اپ) هنوز در تنظیمات سایت ثبت نشده است. تا آن زمان از «راهنمای
            رزرو» و «سوالات متداول» بالا استفاده کنید؛ برای پیگیری یک رزرو، کد رزرو را در صفحهٔ «سفرهای من»
            ببینید یا از گفت‌وگوی همان رزرو با میزبان در تماس باشید.
          </p>
        )}
      </section>
    </div>
  );
}
