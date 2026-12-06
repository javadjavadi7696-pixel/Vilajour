import { Link } from "react-router-dom";
import { useData } from "../lib/data";
import { brandMark, iconName, iconText } from "../lib/iconStyle";
import { Icon, Logo } from "./Icons";
import { SITE_VERSION_FA } from "../lib/version";

const SEARCH_LINKS = [
  { label: "اجاره ویلا شمال", to: "/search?region=شمال" },
  { label: "اجاره ویلا کردان", to: "/search?city=کردان" },
  { label: "اجاره ویلا سوادکوه", to: "/search?city=سوادکوه" },
  { label: "اجاره سوئیت در شیراز", to: "/search?city=شیراز" },
  { label: "ویلا استخردار شمال", to: "/search?region=شمال&cat=pool" },
  { label: "اجاره کلبه چوبی", to: "/search?cat=cottage" },
  { label: "اجاره ویلا ماسال", to: "/search?city=ماسال" },
  { label: "سوئیت قشم", to: "/search?city=قشم" },
  { label: "اجاره ویلا رشت", to: "/search?city=رشت" },
  { label: "رزرو اقامتگاه بوم گردی", to: "/search?type=خانه بوم‌گردی" },
  { label: "اجاره ویلا رامسر", to: "/search?city=رامسر" },
  { label: "اجاره سوئیت در کیش", to: "/search?city=کیش" },
  { label: "اجاره ویلا انزلی", to: "/search?city=بندر انزلی" },
  { label: "اجاره ویلا اطراف تهران", to: "/search?region=اطراف تهران" },
  { label: "اجاره سوئیت در اصفهان", to: "/search?city=اصفهان" },
];

export function Footer() {
  const { settings, texts } = useData();
  const socials = [
    { key: "social1", label: "اینستاگرام", url: settings.instagram },
    { key: "social2", label: "تلگرام", url: settings.telegram },
    { key: "social3", label: "آپارات", url: settings.aparat },
  ].filter((item) => item.url.trim() !== "");

  return (
    <footer className="footer" id="support">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo
            text={iconText(settings, "brand.name", settings.siteName)}
            mark={brandMark(settings)}
            markData="brand.mark"
            textData="brand.name"
          />
          <p>{texts.footer.about}</p>
          <div className="footer-trust">
            <span data-ic="footer.trust1">
              <Icon name={iconName(settings, "footer.trust1.icon", "shield")} size={16} dataIc="footer.trust1.icon" />
              {iconText(settings, "footer.trust1", "ضمانت تحویل")}
            </span>
            <span data-ic="footer.trust2">
              <Icon name={iconName(settings, "footer.trust2.icon", "chat")} size={16} dataIc="footer.trust2.icon" />
              {iconText(settings, "footer.trust2", "پشتیبانی هر روز")}
            </span>
            <span data-ic="footer.trust3">
              <Icon name={iconName(settings, "footer.trust3.icon", "check")} size={16} dataIc="footer.trust3.icon" />
              {iconText(settings, "footer.trust3", "تأیید اقامتگاه")}
            </span>
          </div>
          {socials.length > 0 && (
          <div className="socials">
            {socials.map((social) => (
              <a
                key={social.label}
                className="social"
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                data-ic={`footer.${social.key}`}
              >
                {iconText(settings, `footer.${social.key}`, social.label)}
              </a>
            ))}
          </div>
          )}
        </div>

        <div className="footer-col">
          <h4>دسترسی سریع</h4>
          <Link to="/">صفحه اصلی</Link>
          <Link to="/search">جستجوی اقامتگاه</Link>
          <Link to="/host">میزبان شوید</Link>
          <Link to="/trips">سفرهای من</Link>
          <Link to="/favorites">علاقه‌مندی‌ها</Link>
        </div>

        <div className="footer-col">
          <h4>راهنما و قوانین</h4>
          <Link to="/faq">سوالات متداول</Link>
          <Link to="/guide">راهنمای رزرو</Link>
          <Link to="/magazine">مجله ویلاجور</Link>
          <Link to="/guarantee">ضمانت تحویل</Link>
          <Link to="/rules">قوانین وبسایت</Link>
          <Link to="/rules#cancel">مقررات لغو رزرو</Link>
          <Link to="/privacy">حریم خصوصی</Link>
          <Link to="/about">درباره ما</Link>
        </div>

        <div className="footer-col">
          <h4>تماس با ما</h4>
          {settings.phone && settings.phoneHref && (
            <a className="footer-contact" href={`tel:${settings.phoneHref}`} dir="ltr">
              {settings.phone}
            </a>
          )}
          {settings.email && (
            <a className="footer-contact" href={`mailto:${settings.email}`}>
              {settings.email}
            </a>
          )}
          {settings.address && <span>{settings.address}</span>}
          <Link to="/app" className="footer-app">
            نصب اپلیکیشن {settings.siteName}
          </Link>
          <button
            type="button"
            className="footer-share"
            onClick={async () => {
              const url = window.location.origin;
              if (navigator.share) {
                await navigator.share({ title: settings.siteName, url }).catch(() => undefined);
              } else {
                await navigator.clipboard?.writeText(url).catch(() => undefined);
              }
            }}
          >
            <Icon name="send" size={14} /> دعوت از دوستان
          </button>
        </div>
      </div>

      <div className="container footer-search">
        <h4>جستجوی سریع</h4>
        <div className="footer-tags">
          {SEARCH_LINKS.map((l) => (
            <Link key={l.label} to={l.to}>
              {l.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="container footer-bottom">
        <span>{texts.footer.copyright}</span>
        <span className="footer-version">فارسی · نسخه {SITE_VERSION_FA}</span>
      </div>
    </footer>
  );
}
