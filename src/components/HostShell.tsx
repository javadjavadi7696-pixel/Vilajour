import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "./Icons";
import { useStore } from "../lib/store";
import { NotificationBell } from "./Header";

export type HostTab = "dashboard" | "listings" | "calendar" | "requests" | "reservations" | "account";

const TABS: { id: HostTab; label: string; icon: string; to: string }[] = [
  { id: "dashboard", label: "داشبورد", icon: "grid", to: "/host" },
  { id: "listings", label: "اقامتگاه‌ها", icon: "home", to: "/host/listings" },
  { id: "calendar", label: "تقویم", icon: "calendar", to: "/host/calendar" },
  { id: "requests", label: "درخواست‌ها", icon: "requests", to: "/host/requests" },
  { id: "reservations", label: "رزروها", icon: "case", to: "/host/reservations" },
  { id: "account", label: "پیشخوان", icon: "user", to: "/account" },
];

type Props = {
  title: string;
  active: HostTab;
  action?: ReactNode;
  tabs?: ReactNode;
  plain?: boolean;
  children: ReactNode;
};

export function HostShell({ title, active, action, tabs, plain, children }: Props) {
  const { profile, setMode } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className={`host-panel${plain ? " is-plain" : ""}`}>
      <header className="hp-bar">
        <div className="hp-bar-inner">
          <h1>{title}</h1>
          <div className="hp-bar-actions">
            {action}
            <NotificationBell />
            <div className="hp-avatar-wrap">
              <button
                type="button"
                className="hp-avatar-btn"
                aria-label="منوی حساب کاربری میزبان"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
              >
                {profile.avatar ? <img src={profile.avatar} alt="" /> : <Icon name="user" size={18} />}
              </button>
              {menuOpen && (
                <>
                  <div className="hp-menu-backdrop" onClick={() => setMenuOpen(false)} />
                  <div className="hp-menu" role="menu">
                    <Link to="/account" role="menuitem" className="hp-menu-item">
                      <Icon name="user" size={17} />
                      پیشخوان
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      className="hp-menu-item is-switch"
                      onClick={() => {
                        setMode("guest");
                        navigate("/");
                      }}
                    >
                      <Icon name="swap" size={17} />
                      تغییر به مهمان
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>
      {tabs}
      <div className="hp-main">{children}</div>

      <nav className="hp-nav" aria-label="منوی پنل میزبان">
        <div className="hp-nav-inner">
          {TABS.map((t) => (
            <Link key={t.id} to={t.to} className={`hp-nav-link${t.id === active ? " active" : ""}`}>
              <Icon name={t.icon} size={22} strokeWidth={t.id === active ? 2 : 1.7} />
              <span>{t.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

export function HostTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="hp-tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === value}
          className={`hp-tab${t.id === value ? " active" : ""}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function HostEmpty({ text }: { text: string }) {
  return (
    <div className="hp-empty">
      <svg className="hp-empty-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 2.6l8.4 6.1-3.2 9.8H6.8L3.6 8.7z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M12 8.4l1.4 2.9 3.2.5-2.3 2.2.5 3.2-2.8-1.5-2.8 1.5.5-3.2-2.3-2.2 3.2-.5z"
          fill="currentColor"
        />
      </svg>
      <p>{text}</p>
    </div>
  );
}
