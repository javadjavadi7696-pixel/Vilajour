import { lazy, Suspense, useMemo } from "react";
import { Link } from "react-router-dom";
import type { HomeDestination } from "../data/villas";
import { useData } from "../lib/data";
import { homeOf, inPriceRange, newestFirst, priceRangeOf } from "../lib/home";
import { iconName, iconText } from "../lib/iconStyle";
import { SearchBox } from "../components/SearchBox";
import { Rail } from "../components/Rail";
import { LazyVisible } from "../components/LazyVisible";
import { LastMinute } from "../components/LastMinute";
import { VillaCard } from "../components/VillaCard";
import { Icon } from "../components/Icons";
import { pricePerNight, shortMoney, toFa } from "../lib/format";
import { magazinePath } from "../data/magazine";

// نقشه و Leaflet فقط وقتی به بخش نقشه رسیدیم بارگذاری می‌شوند.
const NearbyMap = lazy(() =>
  import("../components/NearbyMap").then((module) => ({ default: module.NearbyMap })),
);

function SectionHead({
  title,
  sub,
  to,
  linkLabel = "مشاهده همه",
}: {
  title: string;
  sub?: string;
  to?: string;
  linkLabel?: string;
}) {
  return (
    <div className="section-head">
      <div>
        <h2 className="section-title">{title}</h2>
        {sub && <p className="section-sub">{sub}</p>}
      </div>
      {to && (
        <Link to={to} className="count-link">
          {linkLabel}
          <Icon name="chevronLeft" size={14} />
        </Link>
      )}
    </div>
  );
}

export function Home() {
  const data = useData();
  const { texts } = data;
  const home = homeOf(data.settings);
  const heroLabel = home.hero?.labelText ?? {};
  const showHeroLabel = !heroLabel.hidden && Boolean(heroLabel.text || home.hero?.labelImage);
  const installment = home.destinations?.installment;
  // کارت «پرداخت اقساطی» فقط وقتی نمایش داته می‌شود که مدیر صراحتاً آن را روشن کند؛
  // پیش‌تر پیش‌فرض روشن بود و خدمتی را تبلیغ می‌کرد که وجود ندارد.
  const showInstallment = installment?.text?.hidden === false;
  const host = home.host ?? {};
  const mag = home.magazine ?? {};
  const destinationFor = (tag: string) =>
    (home.destinations as Record<string, HomeDestination | undefined> | undefined)?.[tag];
  const VILLAS = useMemo(() => newestFirst(data.villas), [data.villas]);
  const DESTINATIONS = data.destinations;
  const ARTICLES = data.articles;
  const premiumRange = priceRangeOf(home.premium, "premium");
  const budgetRange = priceRangeOf(home.budget, "budget");
  const luxuryRange = priceRangeOf(home.luxury, "luxury");
  const premium = useMemo(
    () =>
      VILLAS.filter(
        (v) => (v.status ?? "active") !== "pending" && inPriceRange(pricePerNight(v.price, v.discount), premiumRange),
      ).slice(0, 4),
    [VILLAS, premiumRange.min, premiumRange.max],
  );
  const cheap = useMemo(
    () =>
      VILLAS.filter(
        (v) => (v.status ?? "active") !== "pending" && inPriceRange(pricePerNight(v.price, v.discount), budgetRange),
      ).slice(0, 4),
    [VILLAS, budgetRange.min, budgetRange.max],
  );
  const luxury = useMemo(
    () =>
      VILLAS.filter(
        (v) => (v.status ?? "active") !== "pending" && inPriceRange(pricePerNight(v.price, v.discount), luxuryRange),
      )
        .sort((a, b) => b.price - a.price)
        .slice(0, 4),
    [VILLAS, luxuryRange.min, luxuryRange.max],
  );

  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-bg" />
        <div className="container hero-inner">
          <div className="hero-brand">
            {showHeroLabel && (
              <div className="hero-label">
                {home.hero?.labelImage && <img src={home.hero.labelImage} alt="" loading="lazy" />}
                {heroLabel.text && <span>{heroLabel.text}</span>}
              </div>
            )}
            <span className="hero-tag">
              <Icon name="sparkle" size={13} filled /> {home.hero?.badge?.text || texts.heroBadge}
            </span>
            <h1>{home.hero?.title?.text || texts.heroTitle}</h1>
            <p>{home.hero?.subtitle?.text || texts.heroSubtitle}</p>
          </div>

          <div className="hero-gl" aria-hidden="true">
            <div className="glass-card gc-1">
              <span className="gc-icon">
                <Icon name={iconName(data.settings, "hero.guard.icon", "shield")} size={17} dataIc="hero.guard.icon" />
              </span>
              <div>
                <strong data-ic="hero.guard.title">
                  {iconText(data.settings, "hero.guard.title", "قیمت شفاف")}
                </strong>
                <span data-ic="hero.guard.text">
                  {iconText(data.settings, "hero.guard.text", "بدون هزینهٔ پنهان")}
                </span>
              </div>
            </div>
            <div className="glass-card gc-2">
              <span className="gc-icon">
                <Icon name={iconName(data.settings, "hero.users.icon", "users")} size={17} dataIc="hero.users.icon" />
              </span>
              <div>
                <strong data-ic="hero.users.title">
                  {iconText(data.settings, "hero.users.title", `${toFa(VILLAS.length)} اقامتگاه`)}
                </strong>
                <span data-ic="hero.users.text">
                  {iconText(data.settings, "hero.users.text", "در سراسر ایران")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container hero-search-wrap">
        <SearchBox home />
      </div>

      <div className="home-sheet">
      <section className="container section home-sec home-sec-dest">
        <SectionHead title={home.destinations?.title?.text || texts.sections.destinations} />
        <div className="dest-grid">
          {showInstallment && (
            <div className="dest-featured">
              <Link to="/search" className="dest-card dest-card-installment" data-dest="installment">
                <img src={installment?.image || "/img/v1.jpg"} alt="ویلا با پرداخت اقساطی" loading="lazy" />
                <div className="dest-body">
                  <span className="dest-label">
                    {installment?.text?.text || "ویلا با پرداخت اقساطی"}
                  </span>
                  <span className="dest-count">
                    <Icon name="sparkle" size={12} filled /> اقساط بدون بهره
                  </span>
                </div>
              </Link>
            </div>
          )}
          {DESTINATIONS.map((d) => {
            const config = destinationFor(d.tag);
            if (config?.text?.hidden) return null;
            return (
              <Link key={d.tag} to={`/search?cat=${d.tag}`} className="dest-card" data-dest={d.tag}>
                <img src={config?.image || d.image} alt={config?.text?.text || d.label} loading="lazy" />
                <div className="dest-body">
                  <span className="dest-label">{config?.text?.text || d.label}</span>
                  <span className="dest-count">
                    <Icon name={d.icon} size={12} />{" "}
                    {toFa(VILLAS.filter((v) => (v.features ?? []).includes(d.tag)).length)} اقامتگاه
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="container nearby home-sec home-sec-map">
        <div className="nearby-card">
          <h2>{home.map?.title?.text || "اقامتگاه‌های دوروبر"}</h2>
          <p>{home.map?.sub?.text || "اقامتگاه‌های نزدیک رو در نقشه پیدا کن"}</p>
          <LazyVisible minHeight={400}>
            <Suspense fallback={<div style={{ minHeight: 400 }} />}>
              <NearbyMap />
            </Suspense>
          </LazyVisible>
        </div>
      </section>

      <section className="container section home-sec home-sec-premium">
        <SectionHead
          title={home.premium?.title?.text || texts.sections.premium}
          sub={home.premium?.sub?.text || texts.sections.premiumSub}
          to="/search?plus=1"
          linkLabel="مشاهده همه"
        />
        <Rail label="اقامتگاه‌های ممتاز">
          {premium.map((v) => (
            <VillaCard key={v.id} villa={v} />
          ))}
        </Rail>
      </section>

      <section className="container section home-sec home-sec-budget">
        <SectionHead
          title={home.budget?.title?.text || texts.sections.budget}
          sub={home.budget?.sub?.text || texts.sections.budgetSub}
          to="/search?cat=cheap"
          linkLabel="مشاهده همه"
        />
        <Rail label="اقامتگاه‌های اقتصادی">
          {cheap.map((v) => (
            <VillaCard key={v.id} villa={v} />
          ))}
        </Rail>
      </section>

      <section className="container section home-sec home-sec-luxury">
        <SectionHead
          title={home.luxury?.title?.text || texts.sections.luxury}
          sub={home.luxury?.sub?.text || texts.sections.luxurySub}
          to="/search?cat=luxury"
          linkLabel="مشاهده همه"
        />
        <Rail label="ویلاهای لوکس و مجلل">
          {luxury.map((v) => (
            <VillaCard key={v.id} villa={v} />
          ))}
        </Rail>
      </section>

      <LastMinute />

      <section className="container section home-sec home-sec-host">
        <div className="host-banner">
          <h2>{host.title?.text || texts.sections.host}</h2>
          <p>{host.text?.text || texts.sections.hostText}</p>
          <div className="host-media">
            <Link to="/host" className="btn btn-dark">
              {host.cta?.text || texts.sections.hostCta}
            </Link>
            <img
              src={host.image || data.settings.hostSection.image || "/img/host.jpg"}
              alt="میزبانان ویلاجور"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {mag.hidden !== true && (
      <section className="container section home-sec home-sec-mag" id="magazine">
        <div className="section-head">
          <div>
            <div className="mag-head">
              <h2 className="section-title">{mag.title?.text || texts.sections.articles}</h2>
              <span className="mag-badge">MAG</span>
            </div>
            <p className="section-sub">{mag.sub?.text || texts.sections.articlesSub}</p>
          </div>
          <Link to="/magazine" className="count-link">
            همه مقالات
            <Icon name="chevronLeft" size={14} />
          </Link>
        </div>

        <Rail label="مجله ویلاجور">
          {ARTICLES.map((a, index) => (
            <article key={a.title} className="rail-item mag-rail-item">
              <Link to={magazinePath(a.title, index)} className="mag-card">
                <img src={a.image} alt={a.title} loading="lazy" />
                <div className="mag-body">
                  <span className="mag-tag">{mag.badge?.text || a.tag}</span>
                  <h3 className="mag-title">{mag.itemTitle?.text || a.title}</h3>
                  <span className="mag-author">
                    <span>{a.author.charAt(0)}</span>
                    {mag.itemMeta?.text || `${a.author} · ${a.readTime} مطالعه`}
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </Rail>
      </section>
      )}

      <div className="mobile-searchbar">
        <Link to="/search" className="msb-filter" aria-label="فیلترها">
          <Icon name="sliders" size={18} />
        </Link>
        <Link to="/search" className="msb-search">
          <Icon name="search" size={17} />
          میخوای کجا بری؟
        </Link>
        {data.settings.phoneHref && (
          <a href={`tel:${data.settings.phoneHref}`} className="msb-call" aria-label="تماس با پشتیبانی">
            <Icon name="phone" size={18} />
          </a>
        )}
      </div>

      <section className="container section">
        <div className="seo-box">
          <h2>{texts.seo.title}</h2>
          <p>{texts.seo.text1}</p>
          <p>{texts.seo.text2}</p>
          <span className="price-note">
            <Icon name="tag" size={14} /> قیمت‌ها برای هر شب اقامت است و از {shortMoney(pricePerNight(2900000, 0))}{" "}
            تومان شروع می‌شود.
          </span>
        </div>
      </section>
      </div>
    </div>
  );
}
