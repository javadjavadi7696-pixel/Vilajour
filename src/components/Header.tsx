import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useStore } from "../lib/store";
import { useData } from "../lib/data";
import { brandMark, iconName, iconText } from "../lib/iconStyle";
import { Icon, Logo } from "./Icons";
import { UserDrawer } from "./UserDrawer";
import { faDigits, toEnDigits, toFa } from "../lib/format";
import { apiGet, apiPost } from "../lib/api";

const VIEWS = [
  { id: "otp", label: "ورود" },
  { id: "register", label: "ثبت‌نام" },
] as const;

type AuthView = "otp" | "register" | "password" | "reset";

export function AuthModal({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const focusables = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => el.offsetParent !== null);
    window.setTimeout(() => focusables()[0]?.focus(), 0);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  const { login, requestOtp, verifyOtp } = useStore();
  const [view, setView] = useState<AuthView>("otp");
  const [phase, setPhase] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [code, setCode] = useState("");
  const [registered, setRegistered] = useState(true);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const normalizedPhone = toEnDigits(phone).replace(/\D/g, "");
  const normalizedCode = toEnDigits(code).replace(/\D/g, "");
  const validPhone = /^09\d{9}$/.test(normalizedPhone);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  const switchView = (next: AuthView) => {
    setView(next);
    setPhase("phone");
    setCode("");
    setNotice("");
    setDevCode(null);
    setError("");
  };

  const sendCode = async () => {
    if (!validPhone) {
      setError("شماره موبایل معتبر نیست. نمونه: ۰۹۱۲۳۴۵۶۷۸۹");
      return;
    }
    setBusy(true);
    setError("");
    const result = await requestOtp(
      normalizedPhone,
      view === "reset" ? "reset" : view === "register" ? "register" : "login",
    );
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    // registered اگر backend نفرستد (برای جلوگیری از user enumeration) پیش‌فرض true در نظر گرفته می‌شود.
    setRegistered(result.registered ?? true);
    setDevCode(result.devCode);
    setCode("");
    setNotice(result.message);
    setSeconds(result.retryAfter || 60);
    setPhase("code");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (view === "password") {
      if (!validPhone) return setError("شماره موبایل معتبر نیست. نمونه: ۰۹۱۲۳۴۵۶۷۸۹");
      if (password.length < 6) return setError("رمز عبور باید حداقل ۶ کاراکتر باشد.");
      setBusy(true);
      const message = await login({ mode: "login", phone: normalizedPhone, password });
      setBusy(false);
      if (message) return setError(message);
      onClose();
      return;
    }

    if (phase === "phone") {
      await sendCode();
      return;
    }

    if (!/^\d{6}$/.test(normalizedCode)) return setError("کد ۶ رقمی پیامک‌شده را وارد کنید.");
    if (view === "register" && name.trim().length < 3) {
      return setError("برای ساخت حساب، نام و نام خانوادگی را کامل وارد کنید.");
    }
    if (view === "otp" && !registered && name.trim().length < 3) {
      return setError("برای ساخت حساب، نام و نام خانوادگی را کامل وارد کنید.");
    }
    if (view === "reset" && newPassword.length < 6) {
      return setError("رمز عبور جدید باید حداقل ۶ کاراکتر باشد.");
    }

    setBusy(true);
    const message = await verifyOtp({
      phone: normalizedPhone,
      code: normalizedCode,
      purpose: view === "reset" ? "reset" : view === "register" ? "register" : "login",
      name: name.trim(),
      password: view === "reset" ? newPassword : undefined,
    });
    setBusy(false);
    if (message) return setError(message);
    onClose();
  };

  const title =
    view === "reset"
      ? "بازیابی رمز عبور"
      : view === "password"
        ? "ورود با رمز عبور"
        : view === "register"
          ? phase === "code"
            ? "ساخت حساب کاربری"
            : "ثبت‌نام در ویلاجور"
          : phase === "code"
            ? registered
              ? "کد تأیید را وارد کنید"
              : "ساخت حساب کاربری"
            : "ورود یا ثبت‌نام";

  const submitLabel =
    view === "password"
      ? "ورود"
      : phase === "phone"
        ? view === "register"
          ? "دریافت کد ثبت‌نام"
          : "دریافت کد پیامکی"
        : view === "reset"
          ? "تغییر رمز و ورود"
          : view === "register"
            ? "ساخت حساب و ورود"
            : "تأیید و ورود";

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal"
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="ورود یا ثبت‌نام"
      >
        <button className="modal-close" onClick={onClose} aria-label="بستن">
          <Icon name="close" size={18} />
        </button>
        <div className="modal-icon">
          <Icon name="shield" size={22} />
        </div>
        <h2>{title}</h2>
        <p className="modal-sub">
          {view === "reset"
            ? "با کد پیامکی هویت شما تأیید و رمز عبور جدید برای حسابتان ثبت می‌شود."
            : view === "register"
              ? "شمارهٔ موبایل خود را وارد کنید؛ با تأیید کد پیامکی، حساب کاربری‌تان ساخته می‌شود."
              : "با حساب کاربری، رزروها، سفرها و علاقه‌مندی‌های شما روی سرور ذخیره می‌شود و از هر دستگاهی در دسترس است."}
        </p>

        {view === "otp" || view === "register" ? (
          <div className="auth-tabs" role="tablist">
            {VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={view === item.id}
                className={`auth-tab${view === item.id ? " active" : ""}`}
                onClick={() => switchView(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : (
          <button type="button" className="auth-link" onClick={() => switchView("otp")}>
            بازگشت به ورود
          </button>
        )}

        <form onSubmit={submit} className="stack">
          <label className="input-label">
            شماره موبایل
            <input
              className="input"
              value={phone}
              onChange={(e) => {
                setPhone(toEnDigits(e.target.value).replace(/[^\d]/g, "").slice(0, 11));
                setPhase("phone");
              }}
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              readOnly={phase === "code"}
            />
          </label>

          {view === "password" && (
            <label className="input-label">
              رمز عبور
              <input
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                placeholder="حداقل ۶ کاراکتر"
                autoComplete="current-password"
                dir="ltr"
              />
            </label>
          )}

          {phase === "code" && view !== "password" && (
            <>
              <label className="input-label">
                کد ۶ رقمی پیامک‌شده
                <input
                  className="input auth-code"
                  value={code}
                  onChange={(e) =>
                    setCode(toEnDigits(e.target.value).replace(/[^\d]/g, "").slice(0, 6))
                  }
                  placeholder="- - - - - -"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  dir="ltr"
                  autoFocus
                />
              </label>

              {(view === "register" || (view === "otp" && !registered)) && (
                <label className="input-label">
                  نام و نام خانوادگی
                  <input
                    className="input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثلا مریم احمدی"
                    autoComplete="name"
                  />
                </label>
              )}

              {view === "reset" && (
                <label className="input-label">
                  رمز عبور جدید
                  <input
                    className="input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    type="password"
                    placeholder="حداقل ۶ کاراکتر"
                    autoComplete="new-password"
                    dir="ltr"
                  />
                </label>
              )}

              {devCode && <p className="auth-dev">حالت آزمایشی پنل پیامک روشن است؛ کد شما: {faDigits(devCode)}</p>}

              <div className="auth-resend">
                {seconds > 0 ? (
                  <span>ارسال دوبارهٔ کد تا {toFa(seconds)} ثانیه دیگر</span>
                ) : (
                  <button type="button" className="auth-link" onClick={() => void sendCode()} disabled={busy}>
                    ارسال دوبارهٔ کد
                  </button>
                )}
                <button type="button" className="auth-link" onClick={() => setPhase("phone")}>
                  ویرایش شماره
                </button>
              </div>
            </>
          )}

          {notice && phase === "code" && <p className="auth-notice">{notice}</p>}
          {error && <p className="form-error">{error}</p>}

          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? "در حال ارتباط با سرور…" : submitLabel}
          </button>

          {view === "otp" && phase === "phone" && (
            <p className="modal-note">
              ورود بدون رمز عبور انجام می‌شود؛ فقط شمارهٔ موبایل خود را وارد کنید تا کد یکبار مصرف برایتان پیامک شود.
            </p>
          )}

          {view === "password" && (
            <button type="button" className="auth-link" onClick={() => switchView("reset")}>
              رمز عبور را فراموش کرده‌اید؟
            </button>
          )}

          {(view === "otp" || view === "register") && (
            <p className="auth-switch">
              {view === "otp" ? "حساب کاربری ندارید؟" : "قبلاً ثبت‌نام کرده‌اید؟"}{" "}
              <button
                type="button"
                className="auth-link"
                onClick={() => switchView(view === "otp" ? "register" : "otp")}
              >
                {view === "otp" ? "ثبت‌نام کنید" : "وارد شوید"}
              </button>
            </p>
          )}

          {view === "otp" && (
            <button type="button" className="auth-link" onClick={() => switchView("password")}>
              ورود با رمز عبور
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  href: string;
  at: string;
  read: boolean;
};

export function NotificationBell() {
  const { user } = useStore();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const boxRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    if (!user) return;
    try {
      const data = await apiGet<{ notifications: NotificationItem[] }>("notifications");
      setItems(data.notifications ?? []);
    } catch {
      // اعلان‌ها نباید تجربهٔ صفحه را بشکنند.
    }
  };

  useEffect(() => {
    void load();
    if (!user) return;
    const timer = window.setInterval(() => void load(), 60000);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (!user) return null;
  const unread = items.filter((item) => !item.read).length;

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      setItems((list) => list.map((item) => ({ ...item, read: true })));
      try {
        await apiPost("notifications_read", {});
      } catch {
        void load();
      }
    }
  };

  return (
    <div className="notif-wrap" ref={boxRef}>
      <button
        type="button"
        className="notif-btn"
        onClick={() => void toggle()}
        aria-label={unread > 0 ? `اعلان‌ها، ${toFa(unread)} خوانده‌نشده` : "اعلان‌ها"}
        aria-expanded={open}
      >
        <Icon name="bell" size={20} />
        {unread > 0 && <span className="notif-dot">{faDigits(unread > 9 ? "9+" : unread)}</span>}
      </button>
      {open && (
        <div className="notif-panel" role="dialog" aria-label="اعلان‌ها">
          <div className="notif-head">
            <strong>اعلان‌ها</strong>
            <button type="button" className="notif-close" onClick={() => setOpen(false)} aria-label="بستن اعلان‌ها">
              ×
            </button>
          </div>
          {items.length === 0 ? (
            <p className="notif-empty">اعلانی ندارید.</p>
          ) : (
            <ul className="notif-list">
              {items.slice(0, 8).map((item) => (
                <li key={item.id} className={item.read ? "" : "unread"}>
                  <Link to={item.href || "/account"} onClick={() => setOpen(false)}>
                    <span className="notif-title">{item.title}</span>
                    {item.body && <span className="notif-body">{item.body}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const { profile, user } = useStore();
  const { settings } = useData();
  const [authOpen, setAuthOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const overlay = location.pathname === "/" && !scrolled;
  const name = profile.name.trim() || user?.name || "مهمان";

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header className={`header ${scrolled ? "header-scrolled" : ""} ${overlay ? "header-overlay" : ""}`}>
        <div className="container header-inner">
          <div className="header-actions">
            <NotificationBell />
            <button
              className="account-pill"
              onClick={() => setMenuOpen(true)}
              aria-label="منوی حساب کاربری"
              aria-expanded={menuOpen}
            >
              <span className="account-pill-avatar">
                {profile.avatar ? (
                  <img src={profile.avatar} alt="" />
                ) : (
                  <Icon name={iconName(settings, "header.avatar", "user")} size={18} dataIc="header.avatar" />
                )}
              </span>
              <span className="account-pill-text" data-ic="header.name">
                {iconText(settings, "header.name", name.split(" ")[0])}
              </span>
              <Icon name={iconName(settings, "header.menu", "menu")} size={20} dataIc="header.menu" />
            </button>
          </div>

          <Link to="/" className="brand" aria-label={`${settings.siteName}، صفحه اصلی`}>
            {settings.logo ? (
              <img className="brand-logo" src={settings.logo} alt={settings.siteName} data-ic="brand.mark" />
            ) : (
              <Logo
                text={iconText(settings, "brand.name", settings.siteName)}
                mark={brandMark(settings)}
                markData="brand.mark"
                textData="brand.name"
              />
            )}
          </Link>
        </div>
      </header>
      <UserDrawer open={menuOpen} onClose={() => setMenuOpen(false)} onLogin={() => setAuthOpen(true)} />
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </>
  );
}
