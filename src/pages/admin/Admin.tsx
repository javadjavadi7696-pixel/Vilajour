import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, apiGet, apiPost } from "../../lib/api";
import { useReloadData, type AppData } from "../../lib/data";
import type { Villa } from "../../data/villas";
import seedData from "../../data/villas.json";
import { Icon, Logo } from "../../components/Icons";
import { Card, Field, type ToastState } from "./shared";
import { VillaForm } from "./VillaForm";
import { HomeTab } from "./HomeTab";
import { VillaPageTab } from "./VillaPageTab";
import { HostTab } from "./HostTab";
import { IconTab } from "./IconTab";
import { SmsTab } from "./SmsTab";
import { BookingsTab } from "./BookingsTab";
import { UsersTab } from "./UsersTab";
import "./admin.css";

type SetupInfo = {
  dataDir: string;
  markerPaths: string[];
  markerFound: string | null;
  dataWritable: boolean;
};

type Session = {
  ok: true;
  setupRequired: boolean;
  authenticated: boolean;
  csrf: string;
  username: string | null;
  totpEnabled?: boolean;
  setup?: SetupInfo | null;
};

type TabId = "home" | "villaPage" | "villas" | "bookings" | "users" | "host" | "icon" | "sms" | "security";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "home", label: "صفحه اصلی", icon: "home" },
  { id: "villaPage", label: "تنظیمات ویلا", icon: "sliders" },
  { id: "villas", label: "ویلاها", icon: "home" },
  { id: "bookings", label: "رزروها و کارمزد", icon: "requests" },
  { id: "users", label: "کاربران و نظرات", icon: "users" },
  { id: "host", label: "میزبان شوید", icon: "users" },
  { id: "icon", label: "آیکون", icon: "sparkle" },
  { id: "sms", label: "پیامک و ورود", icon: "shield" },
  { id: "security", label: "امنیت پنل", icon: "shield" },
];

const fieldClass = "input";

function AuthScreen({
  setupRequired,
  setup,
  onRefresh,
  onReady,
}: {
  setupRequired: boolean;
  setup?: SetupInfo | null;
  onRefresh: () => void;
  onReady: () => void;
}) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const creating = setupRequired || resetMode;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (creating) {
      if (password.length < 8) return setError("رمز عبور باید حداقل ۸ کاراکتر باشد.");
      if (password !== repeat) return setError("تکرار رمز عبور یکسان نیست.");
    }
    setBusy(true);
    try {
      if (setupRequired) {
        await apiPost("setup", { username, password });
      } else if (resetMode) {
        await apiPost("admin_reset", { password });
      } else {
        await apiPost("login", { username, password, code });
      }
      onReady();
    } catch (err) {
      if (err instanceof ApiError && err.data?.totpRequired) {
        setNeedsCode(true);
      }
      setError(err instanceof ApiError ? err.message : "اتصال به سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-auth" dir="rtl">
      <div className="admin-auth-card">
        <Logo />
        <h1>{setupRequired ? "راه‌اندازی پنل مدیریت" : resetMode ? "بازیابی رمز مدیر" : "ورود به پنل مدیریت"}</h1>
        <p>
          {setupRequired
            ? "برای شروع، یک نام کاربری و رمز عبور قوی برای مدیر سایت تعیین کنید. این اطلاعات فقط یک بار ساخته می‌شود."
            : resetMode
              ? "رمز جدید مدیر را تعیین کنید. برای این کار باید فایل تأیید setup.allow را در پوشهٔ داده ساخته باشید؛ پس از بازیابی خودکار حذف می‌شود."
              : "نام کاربری و رمز عبور مدیر را وارد کنید."}
        </p>
        <form onSubmit={submit} className="admin-auth-form">
          {!resetMode && (
            <label>
              <span>نام کاربری</span>
              <input
                className={fieldClass}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                dir="ltr"
                autoComplete="username"
              />
            </label>
          )}
          <label>
            <span>رمز عبور</span>
            <input
              className={fieldClass}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={creating ? "new-password" : "current-password"}
            />
          </label>
          {needsCode && !setupRequired && (
            <label>
              <span>کد ورود دومرحله‌ای</span>
              <input
                className={fieldClass}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                dir="ltr"
                placeholder="123456 یا کد بازیابی"
                autoFocus
              />
            </label>
          )}
          {creating && (
            <label>
              <span>تکرار رمز عبور</span>
              <input
                className={fieldClass}
                type="password"
                value={repeat}
                onChange={(event) => setRepeat(event.target.value)}
                autoComplete="new-password"
              />
            </label>
          )}
          {setupRequired && (
            <div className={setup?.markerFound ? "admin-hint admin-hint-ok" : "admin-hint"}>
              {setup?.markerFound ? (
                <p>فایل تأیید پیدا شد؛ می‌توانید پنل را بسازید.</p>
              ) : (
                <>
                  <p>برای فعال‌سازی، یک فایل خالی با نام setup.allow در این مسیر بسازید:</p>
                  <code className="admin-hint-path" dir="ltr">
                    {setup?.markerPaths?.[0] ?? "vilajour-data/setup.allow"}
                  </code>
                  {setup?.markerPaths?.[1] && (
                    <p>
                      یا در: <code className="admin-hint-path" dir="ltr">{setup.markerPaths[1]}</code>
                    </p>
                  )}
                  <p>بعد دکمهٔ «بررسی دوباره» را بزنید. فایل پس از ساخت پنل خودکار حذف می‌شود.</p>
                </>
              )}
              <button type="button" className="admin-hint-refresh" onClick={onRefresh}>
                بررسی دوباره
              </button>
            </div>
          )}
          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={busy}>
            {busy
              ? "در حال پردازش…"
              : setupRequired
                ? "ساخت پنل و ورود"
                : resetMode
                  ? "تعیین رمز جدید و ورود"
                  : "ورود"}
          </button>
        </form>
        {!setupRequired && (
          <button
            type="button"
            className="admin-auth-switch"
            onClick={() => {
              setResetMode((value) => !value);
              setError("");
            }}
          >
            {resetMode ? "بازگشت به ورود" : "رمز عبور را فراموش کرده‌اید؟"}
          </button>
        )}
        <Link to="/" className="admin-auth-link">
          بازگشت به سایت
        </Link>
      </div>
    </div>
  );
}

export function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");

  const loadSession = useCallback(() => {
    setError("");
    apiGet<Session>("session")
      .then(setSession)
      .catch((err) =>
        setError(
          err instanceof ApiError
            ? err.message
            : "ارتباط با API برقرار نشد. اگر روی هاست هستید، فعال بودن PHP را بررسی کنید.",
        ),
      );
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  if (error) {
    return (
      <div className="admin-auth" dir="rtl">
        <div className="admin-auth-card">
          <h1>پنل در دسترس نیست</h1>
          <p>{error}</p>
          <button className="btn btn-primary" onClick={loadSession}>
            تلاش دوباره
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="admin-auth" dir="rtl">
        <div className="admin-auth-card">
          <p>در حال بارگذاری پنل…</p>
        </div>
      </div>
    );
  }

  if (!session.authenticated) {
    return (
      <AuthScreen
        setupRequired={session.setupRequired}
        setup={session.setup}
        onRefresh={loadSession}
        onReady={loadSession}
      />
    );
  }

  return (
    <Dashboard
      csrf={session.csrf}
      username={session.username ?? "admin"}
      totpEnabled={!!session.totpEnabled}
      onLogout={() => {
        apiPost("logout", {}, session.csrf).catch(() => {});
        setSession({ ...session, authenticated: false });
      }}
    />
  );
}

function Dashboard({
  csrf,
  username,
  totpEnabled,
  onLogout,
}: {
  csrf: string;
  username: string;
  totpEnabled: boolean;
  onLogout: () => void;
}) {
  const [content, setContent] = useState<AppData | null>(null);
  const [tab, setTab] = useState<TabId>("home");
  const [toast, setToast] = useState<ToastState>(null);
  const [authError, setAuthError] = useState("");
  const reloadPublic = useReloadData();

  const notify = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    apiGet<{ ok: true; content: AppData }>("content")
      .then((result) => setContent(result.content))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          setAuthError("نشست شما منقضی شده است؛ صفحه را دوباره بارگذاری کنید.");
        } else {
          setAuthError(err instanceof ApiError ? err.message : "بارگذاری محتوا ناموفق بود.");
        }
      });
  }, []);

  const saveCollection = useCallback(
    async (key: string, items: unknown) => {
      await apiPost("save", { key, items }, csrf);
      setContent((current) => (current ? ({ ...current, [key]: items } as AppData) : current));
      reloadPublic();
      notify("success", "تغییرات ذخیره شد و روی سایت اعمال شد.");
    },
    [csrf, notify, reloadPublic],
  );

  const saveSite = useCallback(
    async (texts: AppData["texts"], settings: AppData["settings"]) => {
      const result = await apiPost<{ ok: true; content: AppData }>("save_site", { texts, settings }, csrf);
      setContent(result.content);
      reloadPublic();
      notify("success", "متن‌ها و تنظیمات سایت ذخیره شد.");
    },
    [csrf, notify, reloadPublic],
  );

  const villaCount = content?.villas.length ?? 0;
  const activeTab = TABS.find((item) => item.id === tab) ?? TABS[0];

  return (
    <div className="admin-shell" dir="rtl">
      <aside className="admin-side">
        <div className="admin-brand">
          <Logo compact />
          <div>
            <strong>پنل مدیریت</strong>
            <span>{content?.settings.siteName ?? "ویلاجور"}</span>
          </div>
        </div>

        <nav className="admin-nav">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={tab === item.id ? "active" : ""}
              onClick={() => setTab(item.id)}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.id === "villas" && <em>{villaCount.toLocaleString("fa-IR")}</em>}
            </button>
          ))}
        </nav>

        <div className="admin-side-foot">
          <Link to="/" target="_blank" rel="noreferrer">
            <Icon name="arrowLeft" size={16} /> مشاهده سایت
          </Link>
          <button type="button" onClick={onLogout}>
            <Icon name="logout" size={16} /> خروج
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-top">
          <div>
            <h1>{activeTab.label}</h1>
            <p className="admin-hint">مدیریت کامل محتوای سایت، بدون نیاز به build دوباره</p>
          </div>
          <span className="admin-user">
            <Icon name="user" size={16} />
            {username}
          </span>
        </header>

        {authError && <div className="admin-alert">{authError}</div>}

        {!content ? (
          <p className="admin-hint">در حال بارگذاری محتوا…</p>
        ) : tab === "home" ? (
          <HomeTab content={content} csrf={csrf} onSave={saveSite} notify={notify} />
        ) : tab === "villaPage" ? (
          <VillaPageTab content={content} csrf={csrf} onSave={saveSite} notify={notify} />
        ) : tab === "villas" ? (
          <VillasTab content={content} csrf={csrf} onSave={saveCollection} notify={notify} />
        ) : tab === "users" ? (
          <UsersTab csrf={csrf} notify={notify} />
        ) : tab === "bookings" ? (
          <BookingsTab csrf={csrf} notify={notify} />
        ) : tab === "host" ? (
          <HostTab content={content} csrf={csrf} onSave={saveSite} notify={notify} />
        ) : tab === "icon" ? (
          <IconTab content={content} csrf={csrf} onSave={saveSite} notify={notify} />
        ) : tab === "sms" ? (
          <SmsTab notify={notify} />
        ) : (
          <SecurityTab csrf={csrf} initialEnabled={totpEnabled} notify={notify} />
        )}
      </div>

      {toast && <div className={`admin-toast ${toast.type}`}>{toast.text}</div>}
    </div>
  );
}

function SecurityTab({
  csrf,
  initialEnabled,
  notify,
}: {
  csrf: string;
  initialEnabled: boolean;
  notify: (type: "success" | "error", text: string) => void;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [secret, setSecret] = useState("");
  const [uri, setUri] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [recovery, setRecovery] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [ownerMode, setOwnerMode] = useState<boolean | null>(null);
  const [ownerBusy, setOwnerBusy] = useState(false);

  useEffect(() => {
    apiGet<{ ownerMode?: boolean }>("session")
      .then((result) => setOwnerMode(Boolean(result.ownerMode)))
      .catch(() => setOwnerMode(false));
  }, []);

  const toggleOwnerMode = async () => {
    if (ownerMode === null) return;
    setOwnerBusy(true);
    try {
      const next = !ownerMode;
      const result = await apiPost<{ ok: true; enabled: boolean }>(
        "admin_owner_mode",
        { enabled: next },
        csrf,
      );
      setOwnerMode(result.enabled);
      notify(
        "success",
        result.enabled
          ? "حالت بدون ثبت‌نام روشن شد؛ این مرورگر به‌عنوان «مدیر سایت» وارد سایت است."
          : "حالت بدون ثبت‌نام خاموش شد و نشست مدیر در سایت بسته شد.",
      );
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "تغییر حالت بدون ثبت‌نام ناموفق بود.");
    } finally {
      setOwnerBusy(false);
    }
  };

  const start = async () => {
    setBusy(true);
    try {
      const result = await apiPost<{ ok: true; secret: string; uri: string }>("totp_setup", {}, csrf);
      setSecret(result.secret);
      setUri(result.uri);
      setRecovery([]);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "شروع راه‌اندازی ورود دومرحله‌ای ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      notify("error", "کد ۶ رقمی برنامهٔ احراز هویت را وارد کنید.");
      return;
    }
    setBusy(true);
    try {
      const result = await apiPost<{ ok: true; recoveryCodes: string[] }>("totp_enable", { code }, csrf);
      setRecovery(result.recoveryCodes);
      setEnabled(true);
      setSecret("");
      setUri("");
      setCode("");
      notify("success", "ورود دومرحله‌ای فعال شد. کدهای بازیابی را ذخیره کنید.");
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "فعال‌سازی ورود دومرحله‌ای ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      await apiPost("totp_disable", { password, code }, csrf);
      setEnabled(false);
      setPassword("");
      setCode("");
      setRecovery([]);
      notify("success", "ورود دومرحله‌ای غیرفعال شد.");
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "غیرفعال‌سازی ورود دومرحله‌ای ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const copyRecovery = () => {
    const text = recovery.join("\n");
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => notify("success", "کدهای بازیابی کپی شد."),
        () => notify("error", "کپی خودکار ممکن نشد؛ کدها را دستی یادداشت کنید."),
      );
    } else {
      notify("error", "کپی خودکار ممکن نشد؛ کدها را دستی یادداشت کنید.");
    }
  };

  return (
    <div className="admin-stack">
      <Card
        title="ادامهٔ کار بدون ثبت‌نام و ورود"
        desc="با روشن‌کردن این گزینه، همین مرورگر بدون ثبت‌نام و بدون کد پیامکی به‌عنوان «مدیر سایت» وارد سایت می‌شود؛ پنل میزبان، حساب کاربری و سفرها بدون پنجرهٔ ورود کار می‌کنند. بازدیدکنندگان دیگر تغییری نمی‌بینند."
      >
        <p className="admin-hint">
          وضعیت:{" "}
          {ownerMode ? (
            <span className="admin-badge green">روشن</span>
          ) : (
            <span className="admin-badge">خاموش</span>
          )}
        </p>
        <div className="admin-actions">
          <button
            className="btn btn-primary btn-sm"
            type="button"
            onClick={toggleOwnerMode}
            disabled={ownerBusy || ownerMode === null}
          >
            {ownerBusy
              ? "در حال ذخیره…"
              : ownerMode
                ? "خاموش‌کردن حالت بدون ثبت‌نام"
                : "فعال‌کردن حالت بدون ثبت‌نام"}
          </button>
          {ownerMode && (
            <Link className="btn btn-outline btn-sm" to="/host" target="_blank" rel="noreferrer">
              باز کردن پنل میزبان
            </Link>
          )}
        </div>
        {ownerMode && (
          <p className="admin-hint">
            حساب «مدیر سایت» با دسترسی میزبان ساخته شده است. اگر صفحهٔ سایت از قبل باز است، یک‌بار آن را
            دوباره بارگذاری کنید تا نام مدیر در بالای صفحه دیده شود.
          </p>
        )}
      </Card>

      <Card
        title="ورود دومرحله‌ای (2FA)"
        desc="با یک برنامهٔ احراز هویت مثل Google Authenticator، ورود به پنل را امن‌تر کنید. این قابلیت بدون نیاز به پیامک یا سرویس بیرونی کار می‌کند."
      >
        <p className="admin-hint">
          وضعیت:{" "}
          {enabled ? (
            <span className="admin-badge green">فعال</span>
          ) : (
            <span className="admin-badge">غیرفعال</span>
          )}
        </p>

        {!enabled && !secret && (
          <button className="btn btn-primary btn-sm" type="button" onClick={start} disabled={busy}>
            {busy ? "در حال آماده‌سازی…" : "شروع راه‌اندازی"}
          </button>
        )}

        {!enabled && secret && (
          <div className="admin-stack">
            <p className="admin-hint">
              این کلید را در برنامهٔ احراز هویت (Google Authenticator، Authy، Microsoft Authenticator یا
              اپ مشابه) به‌صورت «ورود دستی» وارد کنید. سپس کد ۶ رقمی نمایش‌داده‌شده را پایین بنویسید.
            </p>
            <Field label="کلید مخفی (Secret)" wide>
              <input className="input" value={secret} readOnly dir="ltr" style={{ fontFamily: "monospace" }} />
            </Field>
            <p className="admin-hint">
              اگر برنامه‌تان لینک را باز می‌کند:{" "}
              <a href={uri} dir="ltr">
                افزودن خودکار به برنامهٔ احراز هویت
              </a>
            </p>
            <Field label="کد ۶ رقمی برنامه" hint="کد هر ۳۰ ثانیه عوض می‌شود.">
              <input
                className="input"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                inputMode="numeric"
                dir="ltr"
                placeholder="123456"
              />
            </Field>
            <div className="admin-actions">
              <button className="btn btn-primary btn-sm" type="button" onClick={confirm} disabled={busy}>
                {busy ? "در حال بررسی…" : "تأیید و فعال‌سازی"}
              </button>
              <button
                className="btn btn-outline btn-sm"
                type="button"
                onClick={() => {
                  setSecret("");
                  setUri("");
                  setCode("");
                }}
                disabled={busy}
              >
                انصراف
              </button>
            </div>
          </div>
        )}

        {enabled && (
          <div className="admin-stack">
            <p className="admin-hint">
              از این پس هنگام ورود، علاوه بر رمز عبور، کد ۶ رقمی برنامهٔ احراز هویت هم لازم است. اگر گوشی‌تان را
              گم کردید، با یکی از کدهای بازیابی وارد شوید.
            </p>
            <Field label="رمز عبور فعلی" hint="برای غیرفعال‌سازی، رمز عبور و یک کد معتبر لازم است.">
              <input
                className="input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />
            </Field>
            <Field label="کد ۶ رقمی یا کد بازیابی">
              <input
                className="input"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                dir="ltr"
                placeholder="123456"
              />
            </Field>
            <button className="btn btn-outline btn-sm" type="button" onClick={disable} disabled={busy}>
              {busy ? "در حال پردازش…" : "غیرفعال‌سازی ورود دومرحله‌ای"}
            </button>
          </div>
        )}

        {recovery.length > 0 && (
          <div className="admin-stack">
            <p className="admin-hint">
              کدهای بازیابی (هر کدام یک‌بار قابل استفاده است). این‌ها را جای امنی ذخیره کنید؛ دیگر نمایش داده
              نمی‌شوند.
            </p>
            <div className="admin-recovery">
              {recovery.map((item) => (
                <code key={item} dir="ltr">
                  {item}
                </code>
              ))}
            </div>
            <button className="btn btn-outline btn-sm" type="button" onClick={copyRecovery}>
              کپی همهٔ کدها
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}

function VillasTab({
  content,
  csrf,
  onSave,
  notify,
}: {
  content: AppData;
  csrf: string;
  onSave: (key: string, items: unknown) => Promise<void>;
  notify: (type: "success" | "error", text: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Villa | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const term = query.trim();
    if (!term) return content.villas;
    return content.villas.filter(
      (villa) =>
        villa.name.includes(term) ||
        villa.city.includes(term) ||
        villa.province.includes(term) ||
        villa.id === term,
    );
  }, [content.villas, query]);

  const saveVilla = async (villa: Villa) => {
    const exists = content.villas.some((item) => item.id === villa.id);
    const next = exists
      ? content.villas.map((item) => (item.id === villa.id ? villa : item))
      : [...content.villas, villa];
    setSaving(true);
    try {
      await onSave("villas", next);
      setEditing(null);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "ذخیرهٔ ویلا ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  const resetVillas = async () => {
    if (
      !window.confirm(
        "اقامتگاه‌های پیش‌فرض به حالت اولیه برگردند؟ اقامتگاه‌هایی که میزبان‌ها ثبت کرده‌اند حذف نمی‌شوند و دست‌نخورده می‌مانند.",
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      // فقط ویلاهای پیش‌فرض بازنشانی می‌شوند؛ ویلاهای ساختهٔ میزبان (که در seed نیستند)
      // حفظ می‌شوند تا بازنشانی دادهٔ واقعی را از بین نبرد.
      const seedVillas = (seedData as { villas: Villa[] }).villas;
      const seedIds = new Set(seedVillas.map((item) => item.id));
      const hostVillas = content.villas.filter((item) => !seedIds.has(item.id));
      await onSave("villas", [...seedVillas, ...hostVillas]);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "بازگشت ویلاها به حالت اولیه ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  const setVillaStatus = async (villa: Villa, status: string) => {
    const next = content.villas.map((item) =>
      item.id === villa.id ? ({ ...item, status, updatedAt: new Date().toISOString() } as Villa) : item,
    );
    try {
      await onSave("villas", next);
      notify("success", status === "active" ? "اقامتگاه منتشر شد." : "وضعیت اقامتگاه تغییر کرد.");
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "تغییر وضعیت اقامتگاه ناموفق بود.");
    }
  };

  const remove = async (villa: Villa) => {
    if (!window.confirm(`ویلای «${villa.name}» حذف شود؟ این کار قابل بازگشت نیست.`)) return;
    try {
      await onSave(
        "villas",
        content.villas.filter((item) => item.id !== villa.id),
      );
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "حذف ویلا ناموفق بود.");
    }
  };

  return (
    <Card
      title={`${content.villas.length.toLocaleString("fa-IR")} اقامتگاه`}
      desc="افزودن، ویرایش، تصاویر، قیمت، امکانات و میزبان"
      actions={
        <div className="admin-actions">
          <button type="button" className="btn btn-outline btn-sm admin-reset" onClick={resetVillas} disabled={saving}>
            بازگشت به تنظیمات اولیه
          </button>
          <input
            className="input admin-search"
            placeholder="جستجو در نام، شهر یا شناسه…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              setEditing({
                id: String(Math.max(0, ...content.villas.map((item) => Number(item.id) || 0)) + 1),
                slug: "",
                name: "",
                type: "ویلا",
                city: "",
                province: "",
                region: "شمال",
                area: "",
                price: 3000000,
                discount: 0,
                capacity: 4,
                bedrooms: 1,
                beds: 2,
                baths: 1,
                size: 100,
                rating: 4.8,
                reviewCount: 0,
                amenities: [],
                features: [],
                rules: [],
                description: "",
                images: ["/img/hero.jpg"],
                host: { name: "", since: "۱۴۰۲", response: 100, color: "#009688" },
                instantBooking: true,
                plus: false,
              })
            }
          >
            + ویلای جدید
          </button>
        </div>
      }
    >
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>شناسه</th>
              <th>نام</th>
              <th>شهر</th>
              <th>قیمت</th>
              <th>ظرفیت</th>
              <th>وضعیت</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((villa) => (
              <tr key={villa.id}>
                <td dir="ltr">{villa.id}</td>
                <td className="admin-cell-title">{villa.name}</td>
                <td>{villa.city}</td>
                <td>{villa.price.toLocaleString("fa-IR")}</td>
                <td>{villa.capacity.toLocaleString("fa-IR")}</td>
                <td>
                  {(villa as Villa & { status?: string }).status === "pending" ? (
                    <span className="admin-badge gold">در انتظار تأیید</span>
                  ) : (
                    <span className="admin-badge green">منتشر شده</span>
                  )}{" "}
                  {villa.plus && <span className="admin-badge gold">ممتاز</span>}{" "}
                  <span className={`admin-badge ${villa.instantBooking ? "green" : ""}`}>
                    {villa.instantBooking ? "رزرو فوری" : "تأیید میزبان"}
                  </span>
                </td>
                <td className="admin-cell-actions">
                  {(villa as Villa & { status?: string }).status === "pending" && (
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => void setVillaStatus(villa, "active")}
                    >
                      تأیید و انتشار
                    </button>
                  )}
                  <button type="button" className="admin-icon-btn" onClick={() => setEditing(villa)}>
                    ویرایش
                  </button>
                  <button type="button" className="admin-icon-btn danger" onClick={() => remove(villa)}>
                    حذف
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <VillaForm
          villa={editing}
          isNew={!content.villas.some((item) => item.id === editing.id)}
          amenities={content.amenities}
          existingIds={content.villas.map((item) => item.id)}
          csrf={csrf}
          saving={saving}
          onSave={saveVilla}
          onCancel={() => setEditing(null)}
          notify={notify}
        />
      )}
    </Card>
  );
}
