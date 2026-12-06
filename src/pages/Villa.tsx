import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AMENITIES } from "../data/villas";
import { useData } from "../lib/data";
import { VillaCard } from "../components/VillaCard";
import { SmartImage } from "../components/SmartImage";
import { PriceCalendar } from "../components/PriceCalendar";
import { BookingSheet } from "../components/BookingSheet";
import { Icon } from "../components/Icons";
import { useStore } from "../lib/store";
import { faDate } from "../lib/date";
import { faDigits, money, pricePerNight, toFa } from "../lib/format";
import { policyInfo } from "../lib/policy";
import { ApiError, apiGet, apiPost } from "../lib/api";
import {
  VILLA_ASSIST_TEXT,
  VILLA_CALENDAR_INTRO,
  buildGlobalVillaCss,
  buildVillaCss,
  villaText,
} from "../lib/villaStyle";
import type { VillaPageTextKey } from "../data/villas";

const TABS = [
  { id: "gallery", label: "تصاویر", icon: "grid" },
  { id: "calendar", label: "تقویم", icon: "calendar" },
  { id: "about", label: "مشخصات", icon: "doc" },
  { id: "amenities", label: "امکانات", icon: "check" },
  { id: "price", label: "نرخ", icon: "tag" },
  { id: "reviews", label: "نظرات", icon: "star" },
  { id: "host", label: "میزبان", icon: "users" },
];

export function VillaPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { search, setSearch, favorites, toggleFavorite, user, bookings } = useStore();
  const data = useData();
  const VILLAS = data.villas;
  const villa = VILLAS.find((v) => v.id === id);

  const [checkIn, setCheckIn] = useState(search.checkIn);
  const [checkOut, setCheckOut] = useState(search.checkOut);
  const [guests, setGuests] = useState(Math.min(search.guests || 2, villa?.capacity ?? 16));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef(0);
  const dragDistance = useRef(0);

  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [rates, setRates] = useState<Record<string, number>>({});
  const [guestReviews, setGuestReviews] = useState<
    { id: string; userId: string; name: string; rating: number; text: string; createdAt: string }[]
  >([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);

  // تاریخ‌های رزروشده/بسته و نظرات مهمانان از سرور
  useEffect(() => {
    let alive = true;
    apiGet<{ blocked: string[]; rates?: Record<string, number> }>(`availability&villaId=${encodeURIComponent(id)}`)
      .then((result) => {
        if (!alive) return;
        if (Array.isArray(result.blocked)) setBlockedDates(result.blocked);
        if (result.rates && typeof result.rates === "object") setRates(result.rates);
      })
      .catch(() => undefined);
    apiGet<{ reviews: typeof guestReviews }>(`reviews&villaId=${encodeURIComponent(id)}`)
      .then((result) => {
        if (alive && Array.isArray(result.reviews)) setGuestReviews(result.reviews);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setActiveImage(0);
  }, [id]);

  // فضای پایین صفحه برای نوار ثابت رزرو (روی فوتر نیفتد)
  useEffect(() => {
    document.body.classList.add("villa-dock-open");
    return () => document.body.classList.remove("villa-dock-open");
  }, []);

  if (!villa) {
    return (
      <div className="container empty-state page-pad">
        <Icon name="home" size={30} />
        <h3>این اقامتگاه پیدا نشد</h3>
        <Link to="/search" className="btn btn-primary">
          بازگشت به جستجو
        </Link>
      </div>
    );
  }

  // فقط نظرات واقعی ثبت‌شده در API نمایش داده می‌شوند؛ نظرات نمونهٔ seed حذف شده‌اند.
  const villaReviews = guestReviews.map((r) => ({
    name: r.name,
    date: faDate(r.createdAt, "MMMM YYYY"),
    rating: r.rating,
    text: r.text,
  }));
  const reviewCount = villaReviews.length;
  const myReview = user ? guestReviews.find((r) => r.userId === user.id) : undefined;
  // با سرور هم‌خوان: فقط رزرو تأییدشده‌ای که تاریخ خروج آن گذشته باشد اجازهٔ نظر دارد.
  const today = new Date().toISOString().slice(0, 10);
  const canReview =
    Boolean(user) &&
    !myReview &&
    bookings.some(
      (b) => b.villaId === villa.id && b.status === "confirmed" && Boolean(b.checkOut) && b.checkOut < today,
    );

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewText.trim().length < 10) {
      setReviewMsg("متن نظر را کامل‌تر بنویسید (حداقل ۱۰ کاراکتر).");
      return;
    }
    setReviewBusy(true);
    setReviewMsg("");
    try {
      const result = await apiPost<{ review: (typeof guestReviews)[number] }>("review_add", {
        villaId: villa.id,
        rating: reviewRating,
        text: reviewText.trim(),
      });
      setGuestReviews((prev) => [result.review, ...prev]);
      setReviewText("");
      setReviewMsg("نظر شما ثبت شد. ممنون از اشتراک تجربه‌تان!");
    } catch (error) {
      setReviewMsg(error instanceof ApiError ? error.message : "ثبت نظر انجام نشد.");
    } finally {
      setReviewBusy(false);
    }
  };
  const perNight = pricePerNight(villa.price, villa.discount);
  const liked = favorites.includes(villa.id);
  const similar = VILLAS.filter((v) => v.id !== villa.id && v.region === villa.region).slice(0, 3);
  const vt = (key: VillaPageTextKey, fallback: string) =>
    villaText(villa, key, fallback, data.settings.villaPage?.texts?.[key]?.text);

  const goBooking = () => {
    setSearch({ checkIn, checkOut, guests });
    const params = new URLSearchParams();
    if (checkIn) params.set("in", checkIn);
    if (checkOut) params.set("out", checkOut);
    params.set("guests", String(guests));
    navigate(`/booking/${villa.id}?${params.toString()}`);
  };

  return (
    <div className="villa-page" data-villa={villa.id}>
      <style>{buildGlobalVillaCss(data.settings)}</style>
      <style>{buildVillaCss(villa)}</style>
      <div
        className="villa-hero"
        id="gallery"
        onTouchStart={(e) => {
          dragStart.current = e.touches[0].clientX;
          dragDistance.current = 0;
          setDragging(true);
        }}
        onTouchMove={(e) => {
          if (!dragging) return;
          const dx = e.touches[0].clientX - dragStart.current;
          dragDistance.current = dx;
          setDragX(dx);
        }}
        onTouchEnd={() => {
          const total = villa.images.length;
          const dx = dragDistance.current;
          if (Math.abs(dx) > 45) {
            setActiveImage((i) => (dx > 0 ? (i - 1 + total) % total : (i + 1) % total));
          }
          dragDistance.current = 0;
          setDragX(0);
          setDragging(false);
        }}
        onTouchCancel={() => {
          dragDistance.current = 0;
          setDragX(0);
          setDragging(false);
        }}
      >
        <div
          className="villa-hero-track"
          style={{
            transform: `translateX(calc(-${activeImage * 100}% + ${dragX}px))`,
            transition: dragging ? "none" : undefined,
          }}
        >
          {villa.images.map((src, i) => (
            <div className="villa-hero-slide" key={src + i}>
              <SmartImage
                src={src}
                alt={`${villa.name} — تصویر ${faDigits(i + 1)}`}
                sizes="(max-width: 900px) 100vw, 900px"
                loading={i === 0 ? "eager" : "lazy"}
                draggable={false}
              />
            </div>
          ))}
        </div>

        {villa.images.length > 1 && (
          <>
            <button
              type="button"
              className="villa-hero-nav is-next"
              onClick={() => setActiveImage((i) => (i + 1) % villa.images.length)}
              aria-label="تصویر بعدی"
            >
              <Icon name="chevron" size={22} />
            </button>
            <button
              type="button"
              className="villa-hero-nav is-prev"
              onClick={() => setActiveImage((i) => (i - 1 + villa.images.length) % villa.images.length)}
              aria-label="تصویر قبلی"
            >
              <Icon name="chevronLeft" size={22} />
            </button>
            <div className="villa-hero-dots">
              {villa.images.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  className={`villa-hero-dot ${i === activeImage ? "active" : ""}`}
                  onClick={() => setActiveImage(i)}
                  aria-label={`تصویر ${faDigits(i + 1)}`}
                />
              ))}
            </div>
          </>
        )}

        <span className="villa-hero-count">
          {toFa(activeImage + 1)} / {toFa(villa.images.length)}
        </span>
        <button type="button" className="villa-hero-expand" onClick={() => setLightbox(true)}>
          <Icon name="grid" size={16} /> نمایش همه تصاویر
        </button>
      </div>

      <div className="container villa-intro">
      <nav className="breadcrumb">
        <Link to="/">صفحه اصلی</Link>
        <Icon name="chevronLeft" size={13} />
        <Link to={`/search?city=${encodeURIComponent(villa.city)}`}>اجاره ویلا {villa.city}</Link>
        <Icon name="chevronLeft" size={13} />
        <span>{villa.name}</span>
      </nav>

      <div className="villa-head">
        <div>
          <div className="villa-badges">
            {villa.plus && (
              <span className="badge badge-gold">
                <Icon name="sparkle" size={12} filled /> ممتاز
              </span>
            )}
            {villa.instantBooking && (
              <span className="badge badge-green">
                <Icon name="bolt" size={12} filled /> رزرو فوری
              </span>
            )}
            <span className="badge badge-soft">{villa.type}</span>
          </div>
          <h1 className="villa-title">{vt("title", villa.name)}</h1>
          <p className="villa-meta">
            <Icon name="pin" size={15} /> {villa.area ? `${villa.area}، ` : ""}{villa.city} · {villa.province}
          </p>
        </div>
        <div className="villa-head-actions">
          <button className="btn btn-ghost" onClick={() => toggleFavorite(villa.id)}>
            <Icon name="heart" size={18} filled={liked} /> {liked ? "ذخیره شد" : vt("favorite", "افزودن به علاقه‌مندی‌ها")}
          </button>
        </div>
      </div>

      </div>

      <nav className="villa-subnav" aria-label="بخش‌های اقامتگاه">
        <div className="container villa-subnav-inner">
          {TABS.map((t) => (
            <a key={t.id} href={`#${t.id}`} className="subnav-item">
              <Icon name={t.icon} size={15} />
              {t.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="container villa-main">
      <div className="villa-layout">
        <main className="villa-content">
          <section className="villa-block specs-row" id="about">
            <div>
              <strong>{villa.bedrooms > 0 ? `${toFa(villa.bedrooms)} اتاق خواب` : "استودیو"}</strong>
              <span>{toFa(villa.size)} متر مربع</span>
            </div>
            <div>
              <strong>{toFa(villa.beds)} تخت</strong>
              <span>ظرفیت {toFa(villa.capacity)} مسافر</span>
            </div>
            <div>
              <strong>{toFa(villa.baths)} سرویس</strong>
              <span>حمام اختصاصی</span>
            </div>
          </section>


          <section className="villa-block about-block">
            <h2>{vt("aboutTitle", "درباره اقامتگاه")}</h2>
            <p className="description">{vt("aboutText", villa.description)}</p>
          </section>

          <section className="villa-block bedrooms-block">
            <h2>{vt("bedroomsTitle", "فضای خواب")}</h2>
            <ul className="bedrooms">
              {villa.bedrooms > 0 ? (
                Array.from({ length: villa.bedrooms }).map((_, i) => (
                  <li key={i}>
                    <span className="amenity-icon">
                      <Icon name="bed" size={18} />
                    </span>
                    <div>
                      <strong>اتاق خواب {faDigits(i + 1)}</strong>
                      <span>یک تخت دو نفره</span>
                    </div>
                  </li>
                ))
              ) : (
                <li>
                  <span className="amenity-icon">
                    <Icon name="bed" size={18} />
                  </span>
                  <div>
                    <strong>فضای خواب مشترک</strong>
                    <span>{toFa(villa.beds)} تخت در فضای اصلی</span>
                  </div>
                </li>
              )}
            </ul>
          </section>

          <section className="villa-block" id="amenities">
            <h2>{vt("amenitiesTitle", "امکانات")}</h2>
            <ul className="amenities">
              {villa.amenities
                .slice()
                .sort(
                  (a, b) =>
                    Object.keys(AMENITIES).indexOf(a) -
                    Object.keys(AMENITIES).indexOf(b),
                )
                .map((a) => (
                  <li key={a}>
                    <span className="amenity-icon">
                      <Icon name={AMENITIES[a]?.icon ?? "check"} size={26} />
                    </span>
                    {AMENITIES[a]?.label ?? a}
                  </li>
                ))}
            </ul>
          </section>

          <section className="villa-block" id="price">
            <h2>{vt("priceTitle", "نرخ‌ها")}</h2>
            <div className="price-table">
              <div className="bill-row">
                <span>شب‌های عادی (شنبه تا سه‌شنبه و جمعه)</span>
                <span>{money(perNight)}</span>
              </div>
              <div className="bill-row">
                <span>شب‌های آخر هفته (چهارشنبه و پنجشنبه)</span>
                <span>{money(Math.round((perNight * 1.2) / 1000) * 1000)}</span>
              </div>
              <div className="bill-row">
                <span>حداقل مدت اقامت</span>
                <span>{toFa(villa.minNights ?? 1)} شب</span>
              </div>
              <div className="bill-row">
                <span>هزینه‌ی هر مسافر اضافه</span>
                <span>
                  {villa.extraGuestPrice
                    ? `${money(villa.extraGuestPrice)} برای هر نفر بیشتر از ${toFa(villa.extraGuestAfter ?? villa.capacity)} نفر`
                    : `رایگان تا ظرفیت ${toFa(villa.capacity)} نفر`}
                </span>
              </div>
            </div>
          </section>

          <section className="villa-block rules-block">
            <h2>{vt("rulesTitle", "مقررات اقامتگاه")}</h2>
            <ul className="rules">
              {villa.rules.map((r) => (
                <li key={r}>
                  <Icon name="check" size={15} /> {r}
                </li>
              ))}
            </ul>
          </section>

          <section className="villa-block cancel-block">
            <h2>
              {vt("cancelTitle", "مقررات لغو رزرو")} · سیاست {policyInfo(villa.cancellationPolicy).label}
            </h2>
            <ul className="rules">
              {policyInfo(villa.cancellationPolicy).lines.map((line) => (
                <li key={line}>
                  <Icon name="check" size={15} /> {line}
                </li>
              ))}
            </ul>
            <p className="calendar-intro">
              کارمزد ۷٪ سایت پس از تأیید میزبان جداگانه پرداخت می‌شود و شامل مبلغ بازگشتی اجاره‌بها نیست.
            </p>
          </section>

          <section className="villa-block" id="calendar">
            <h2>{vt("calendarTitle", "تقویم و قیمت هر شب")}</h2>
            <p className="calendar-intro">{vt("calendarIntro", VILLA_CALENDAR_INTRO)}</p>
            <PriceCalendar
              price={villa.price}
              discount={villa.discount}
              blockedDates={blockedDates}
              rates={rates}
              minNights={villa.minNights ?? 1}
              extraGuestPrice={villa.extraGuestPrice}
              extraGuestAfter={villa.extraGuestAfter ?? villa.capacity}
              capacity={villa.capacity}
              instant={villa.instantBooking}
              checkIn={checkIn}
              checkOut={checkOut}
              onChange={(a, b) => {
                setCheckIn(a);
                setCheckOut(b);
              }}
            />
          </section>

          <section className="villa-block map-block">
            <h2>{vt("mapTitle", "نقشه")}</h2>
            <div className="map-card">
              <a
                className="map-placeholder"
                href={
                  villa.geo
                    ? `https://www.openstreetmap.org/?mlat=${villa.geo.lat}&mlon=${villa.geo.lng}#map=15/${villa.geo.lat}/${villa.geo.lng}`
                    : `https://www.openstreetmap.org/search?query=${encodeURIComponent(
                        `${villa.city}${villa.area ? ` ${villa.area}` : ""}`,
                      )}`
                }
                target="_blank"
                rel="noopener noreferrer"
                aria-label="مشاهدهٔ محدودهٔ اقامتگاه روی نقشه"
              >
                <span className="map-pin">
                  <Icon name="pin" size={22} filled />
                </span>
                <span className="map-label">
                  {villa.area ? `${villa.area}، ` : ""}{villa.city}
                </span>
                <span className="map-open">مشاهده روی نقشه</span>
              </a>
              <div className="map-side">
                <h4>{vt("mapAccessTitle", "دسترسی‌ها")}</h4>
                <ul>
                  <li>
                    <Icon name="pin" size={15} /> {villa.area ? `${villa.area} — ` : ""}{villa.city}
                  </li>
                  <li>
                    <Icon name="car" size={15} /> موقعیت دقیق پس از تأیید رزرو با شما هماهنگ می‌شود
                  </li>
                  <li>
                    <Icon name="lock" size={15} /> آدرس دقیق پس از پرداخت ارسال می‌شود
                  </li>
                </ul>
              </div>
            </div>
          </section>

          <section className="villa-block host-block" id="host">
            <div className="host-row">
              <span className="avatar avatar-lg" style={{ background: villa.host.color }}>
                {villa.host.name.charAt(0)}
              </span>
              <div>
                <h3>{vt("hostTitle", `میزبان: ${villa.host.name}`)}</h3>
                <p>
                  میزبان از {villa.host.since} · پاسخ‌گویی به {toFa(villa.host.response)}٪ پیام‌ها
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline host-chat"
              onClick={() => setSheetOpen(true)}
              title="برای گفت‌وگو با میزبان، درخواست رزرو را ثبت کنید"
            >
              <Icon name="chat" size={17} /> {vt("hostChat", "چت با میزبان")}
            </button>
          </section>

          <section className="villa-block">
            <div className="assist-card">
              <Icon name="shield" size={20} />
              <div>
                <strong>{vt("assistTitle", "ضمانت تحویل ویلاجور")}</strong>
                <span>{vt("assistText", VILLA_ASSIST_TEXT)}</span>
              </div>
            </div>
          </section>
        </main>
      </div>

      <section className="villa-block" id="reviews">
        <div className="reviews-head">
          <h2>
            {reviewCount > 0
              ? `${toFa(reviewCount)} نظر ثبت‌شده`
              : "هنوز نظری ثبت نشده است"}
          </h2>
        </div>
        <div className="reviews-list">
          {villaReviews.map((r, index) => (
            <article key={`${r.name}-${index}`} className="review">
              <div className="review-top">
                <span className="avatar">{r.name.charAt(0)}</span>
                <div>
                  <strong>{r.name}</strong>
                  <span className="review-date">{r.date}</span>
                </div>
                <span className="review-stars">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Icon key={i} name="star" size={13} filled />
                  ))}
                </span>
              </div>
              <p>{r.text}</p>
            </article>
          ))}
        </div>

        {canReview && (
          <form className="review-form" onSubmit={submitReview}>
            <h3>تجربهٔ اقامت خود را ثبت کنید</h3>
            <div className="review-form-stars" role="group" aria-label="امتیاز">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`review-star${n <= reviewRating ? " is-on" : ""}`}
                  onClick={() => setReviewRating(n)}
                  aria-label={`${n} ستاره`}
                >
                  <Icon name="star" size={22} filled={n <= reviewRating} />
                </button>
              ))}
            </div>
            <textarea
              className="input textarea"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value.slice(0, 1200))}
              placeholder="نظافت، برخورد میزبان، امکانات و هر نکته‌ای که برای مهمان بعدی مفید است…"
            />
            {reviewMsg && <p className="panel-hint">{reviewMsg}</p>}
            <button className="btn btn-primary btn-sm" type="submit" disabled={reviewBusy}>
              {reviewBusy ? "در حال ثبت…" : "ثبت نظر"}
            </button>
          </form>
        )}

        {myReview && (
          <div className="assist-card review-thanks">
            <Icon name="check" size={20} />
            <div>
              <strong>نظر شما ثبت شده است</strong>
              <span>نظر شما با نام «{myReview.name}» در همین صفحه نمایش داده می‌شود.</span>
            </div>
          </div>
        )}

        {user && !myReview && !canReview && (
          <p className="panel-hint muted">ثبت نظر برای مهمانانی فعال است که این اقامتگاه را رزرو کرده‌اند.</p>
        )}
      </section>

      {similar.length > 0 && (
        <section className="section similar">
          <div className="section-head">
            <h2 className="section-title">{vt("similarTitle", "اقامتگاه‌های مشابه")}</h2>
            <Link to={`/search?city=${encodeURIComponent(villa.city)}`} className="count-link">
              {vt("similarLink", "مشاهده همه")} <Icon name="chevronLeft" size={15} />
            </Link>
          </div>
          <div className="grid villas">
            {similar.map((v) => (
              <VillaCard key={v.id} villa={v} />
            ))}
          </div>
        </section>
      )}
      </div>

      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(false)} role="presentation">
          <button className="lightbox-close" onClick={() => setLightbox(false)} aria-label="بستن">
            <Icon name="close" size={22} />
          </button>
          <div
            className="lightbox-stage"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchStartX === null) return;
              const dx = e.changedTouches[0].clientX - touchStartX;
              if (Math.abs(dx) > 50) {
                if (dx < 0) {
                  setActiveImage((i) => (i + 1) % villa.images.length);
                } else {
                  setActiveImage((i) => (i - 1 + villa.images.length) % villa.images.length);
                }
              }
              setTouchStartX(null);
            }}
          >
            <SmartImage src={villa.images[activeImage]} alt={villa.name} sizes="95vw" />
          </div>
          <div className="lightbox-nav" onClick={(e) => e.stopPropagation()}>
            {villa.images.map((src, i) => (
              <button
                key={src + i}
                type="button"
                className={`gallery-thumb ${i === activeImage ? "active" : ""}`}
                onClick={() => setActiveImage(i)}
                aria-label={`تصویر ${faDigits(i + 1)}`}
              >
                <img src={src} alt="" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="reserve-dock" role="region" aria-label="درخواست رزرو">
        <div className="container reserve-dock-inner">
          <button type="button" className="btn btn-primary btn-reserve" onClick={() => setSheetOpen(true)}>
            <Icon name="calendar" size={24} /> {vt("reserveButton", "درخواست رزرو (رایگان)")}
          </button>
        </div>
      </div>

      <BookingSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        price={villa.price}
        discount={villa.discount}
        capacity={villa.capacity}
        minNights={villa.minNights ?? 1}
        extraGuestPrice={villa.extraGuestPrice}
        extraGuestAfter={villa.extraGuestAfter ?? villa.capacity}
        blockedDates={blockedDates}
        rates={rates}
        checkIn={checkIn}
        checkOut={checkOut}
        guests={guests}
        onDatesChange={(a, b) => {
          setCheckIn(a);
          setCheckOut(b);
        }}
        onGuestsChange={setGuests}
        onConfirm={() => {
          setSheetOpen(false);
          goBooking();
        }}
      />
    </div>
  );
}
