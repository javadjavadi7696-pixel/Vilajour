import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useStore } from "../lib/store";
import { useData } from "../lib/data";
import { iconName, iconText } from "../lib/iconStyle";
import { Icon } from "./Icons";
import { faDigits } from "../lib/format";
import { SITE_VERSION } from "../lib/version";

type Props = {
  open: boolean;
  onClose: () => void;
  onLogin: () => void;
};

export function UserDrawer({ open, onClose, onLogin }: Props) {
  const { profile, user, logout, favorites, bookings, mode, setMode } = useStore();
  const { settings } = useData();
  const location = useLocation();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  useEffect(() => {
  }, [open]);

  if (!open) return null;

  const name = profile.name.trim() || user?.name || "مهمان";
  const items = [
    { key: "menu.home", to: "/", label: "صفحه اصلی", icon: "home", badge: 0, end: true },
    { key: "menu.trips", to: "/trips", label: "سفرها", icon: "calendar", badge: bookings.length, end: false },
    { key: "menu.favorites", to: "/favorites", label: "علاقه‌مندی‌ها", icon: "heart", badge: favorites.length, end: false },
    { key: "menu.account", to: "/account", label: "حساب کاربری", icon: "user", badge: 0, end: false },
    { key: "menu.reviews", to: "/reviews", label: "نظرات", icon: "chat", badge: 0, end: false },
    { key: "menu.host", to: "/host", label: "میزبان شو", icon: "plus", badge: 0, end: false },
  ];

  const helpItems = [
    { key: "menu.support", to: "/support", label: "پشتیبانی", icon: "headset" },
    { key: "menu.faq", to: "/faq", label: "سوالات متداول", icon: "help" },
    { key: "menu.guide", to: "/guide", label: "راهنما", icon: "buoy" },
    { key: "menu.guarantee", to: "/guarantee", label: "ضمانت تحویل", icon: "shield" },
    { key: "menu.rules", to: "/rules", label: "قوانین وب‌سایت", icon: "rules" },
  ];

  const moreItems = [
    { key: "menu.magazine", to: "/magazine", label: "مجله ویلاجور", icon: "sparkle" },
    { key: "menu.app", to: "/app", label: "نصب ویلاجور", icon: "download" },
    { key: "menu.about", to: "/about", label: "درباره ما", icon: "info" },
  ];

  const isActive = (to: string, end = false) =>
    end ? location.pathname === to : location.pathname === to || location.pathname.startsWith(`${to}/`);

  const renderItem = (it: {
    key: string;
    to: string;
    label: string;
    icon: string;
    badge?: number;
    end?: boolean;
  }) => (
    <Link
      key={it.to}
      to={it.to}
      onClick={onClose}
      className={`drawer-item ${isActive(it.to, Boolean(it.end)) ? "active" : ""}`}
    >
      <span className="drawer-item-label" data-ic={it.key}>
        {iconText(settings, it.key, it.label)}
      </span>
      <span className="drawer-item-side">
        {Boolean(it.badge) && <span className="drawer-badge">{faDigits(it.badge as number)}</span>}
        <Icon name={iconName(settings, `${it.key}.icon`, it.icon)} size={21} dataIc={`${it.key}.icon`} />
      </span>
    </Link>
  );


  return (
    <div className="drawer-layer" role="presentation">
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="user-drawer" role="dialog" aria-modal="true" aria-label="منوی حساب کاربری">
        <div className="drawer-head">
          <div className="drawer-avatar">
            {profile.avatar ? (
              <img src={profile.avatar} alt={name} />
            ) : (
              <Icon name="user" size={34} />
            )}
          </div>
          <div className="drawer-id">
            <strong className="drawer-name">{name}</strong>
            {user ? (
              <Link to="/account" className="drawer-edit" onClick={onClose}>
                ویرایش حساب کاربری
              </Link>
            ) : (
              <button
                className="drawer-edit"
                onClick={() => {
                  onClose();
                  onLogin();
                }}
              >
                ورود / ثبت‌نام
              </button>
            )}
          </div>
          <button className="drawer-close" onClick={onClose} aria-label="بستن منو">
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="drawer-divider" />

        <nav className="drawer-nav">
          {items.map(renderItem)}
          <Link
            to={mode === "host" ? "/" : "/host"}
            onClick={() => {
              setMode(mode === "host" ? "guest" : "host");
              onClose();
            }}
            className="drawer-item drawer-item-switch"
          >
            <span className="drawer-item-label" data-ic="menu.switch">
              {iconText(settings, "menu.switch", mode === "host" ? "تغییر به مهمان" : "تغییر به میزبان")}
            </span>
            <span className="drawer-item-side">
              <Icon name={iconName(settings, "menu.switch.icon", "swap")} size={21} dataIc="menu.switch.icon" />
            </span>
          </Link>
        </nav>

        <div className="drawer-divider" />

        <nav className="drawer-nav">{helpItems.map(renderItem)}</nav>

        <div className="drawer-divider" />

        <nav className="drawer-nav">
          {moreItems.map(renderItem)}

          {user ? (
            <button
              className="drawer-item drawer-item-btn"
              onClick={() => {
                logout();
                onClose();
              }}
            >
              <span className="drawer-item-label" data-ic="menu.auth">
                {iconText(settings, "menu.auth", "خروج")}
              </span>
              <span className="drawer-item-side">
                <Icon name={iconName(settings, "menu.auth.icon", "logout")} size={21} dataIc="menu.auth.icon" />
              </span>
            </button>
          ) : (
            <button
              className="drawer-item drawer-item-btn"
              onClick={() => {
                onClose();
                onLogin();
              }}
            >
              <span className="drawer-item-label" data-ic="menu.auth">
                {iconText(settings, "menu.auth", "ورود / ثبت‌نام")}
              </span>
              <span className="drawer-item-side">
                <Icon name={iconName(settings, "menu.auth.icon", "logout")} size={21} dataIc="menu.auth.icon" />
              </span>
            </button>
          )}
        </nav>

        <div className="drawer-version" dir="ltr">
          {SITE_VERSION}
        </div>

        {settings.instagram ? (
          <div className="drawer-social" aria-label="صفحه‌های رسمی ویلاجور">
            <a
              className="drawer-social-link"
              href={settings.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="اینستاگرام ویلاجور"
            >
              <Icon name={iconName(settings, "menu.instagram", "instagram")} size={22} dataIc="menu.instagram" />
            </a>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
