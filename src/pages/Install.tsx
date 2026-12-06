import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/Icons";
import { useData } from "../lib/data";
import { toFa } from "../lib/format";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function Install() {
  const data = useData();
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [shareNote, setShareNote] = useState("");

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if (window.matchMedia("(display-mode: standalone)").matches) setInstalled(true);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice?.catch(() => null);
    if (choice?.outcome === "accepted") setInstalled(true);
    setPromptEvent(null);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setShareNote("نشانی سایت کپی شد.");
    } catch {
      setShareNote("نشانی سایت: " + window.location.origin);
    }
  };

  return (
    <div className="install-page">
      <div className="install-hero">
        <div className="install-phones" aria-hidden="true">
          <div className="install-phone install-phone-a">
            <div className="install-phone-notch" />
            <div className="install-phone-top">
              <span className="install-phone-logo">
                <Icon name="home" size={13} />
              </span>
              <span className="install-phone-bar" />
            </div>
            <div className="install-phone-photo" style={{ backgroundImage: "url(/img/v1.jpg)" }} />
            <div className="install-phone-line" />
            <div className="install-phone-line short" />
            <div className="install-phone-chips">
              <span />
              <span />
              <span />
            </div>
            <div className="install-phone-grid">
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="install-phone install-phone-b">
            <div className="install-phone-notch" />
            <div className="install-phone-top">
              <span className="install-phone-logo">
                <Icon name="home" size={13} />
              </span>
              <span className="install-phone-bar" />
            </div>
            <div className="install-phone-photo tall" style={{ backgroundImage: "url(/img/hero.jpg)" }} />
            <div className="install-phone-line" />
            <div className="install-phone-grid four">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="install-phone-line short" />
            <div className="install-phone-grid four">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>

        <div className="install-copy">
          <h1>نصب ویلاجور روی گوشی</h1>
          <p>
            {toFa(data.villas.filter((v) => (v.status ?? "active") === "active").length)} اقامتگاه
            تأییدشده، بدون نیاز به فروشگاه اپلیکیشن.
          </p>

          <div className="install-cta">
            {installed ? (
              <span className="install-note">ویلاجور روی این دستگاه نصب شده است.</span>
            ) : promptEvent ? (
              <button type="button" className="btn btn-primary" onClick={install}>
                <Icon name="download" size={18} /> افزودن به صفحهٔ اصلی
              </button>
            ) : (
              <button type="button" className="btn btn-outline" onClick={copyLink}>
                <Icon name="send" size={18} /> کپی نشانی سایت
              </button>
            )}
          </div>

          {shareNote && <p className="install-note">{shareNote}</p>}

          <div className="install-help">
            <strong>در آیفون (Safari)</strong>
            <span>دکمهٔ اشتراک‌گذاری پایین صفحه را بزنید و «افزودن به صفحهٔ اصلی» را انتخاب کنید.</span>
            <strong>در اندروید (کروم)</strong>
            <span>از منوی سه‌نقطه گزینهٔ «نصب برنامه» یا «افزودن به صفحهٔ اصلی» را بزنید.</span>
          </div>

          <Link to="/" className="install-open">
            <span>باز شدن ویلاجور</span>
            <Icon name="chevronLeft" size={18} />
          </Link>

          <p className="install-note">
            نسخهٔ نصب‌شدنی همان وب‌سایت ویلاجور است و همهٔ امکانات رزرو را در دسترس شما می‌گذارد.
          </p>
        </div>
      </div>
    </div>
  );
}
