import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AMENITIES } from "../data/villas";
import type { Region, VillaType } from "../data/villas";
import { useData } from "../lib/data";
import { VillaCard } from "../components/VillaCard";
import { DateRange, GuestsField } from "../components/SearchBox";
import { Icon } from "../components/Icons";
import { useStore } from "../lib/store";
import { faDate } from "../lib/date";
import { faDigits, pricePerNight, shortMoney, toFa } from "../lib/format";
import { apiGet } from "../lib/api";

const TYPES: VillaType[] = ["ویلا", "کلبه", "سوئیت", "آپارتمان", "خانه بوم‌گردی"];
const REGION_LIST: Region[] = ["شمال", "اطراف تهران", "مرکز", "جنوب", "شمال غرب"];

/** پارامتر آدرس فقط وقتی پذیرفته می‌شود که یک منطقهٔ شناخته‌شده باشد. */
function regionFromParam(value: string | null): Region | "" {
  return value && (REGION_LIST as string[]).includes(value) ? (value as Region) : "";
}

function typeFromParam(value: string | null): VillaType | null {
  return value && (TYPES as string[]).includes(value) ? (value as VillaType) : null;
}
const SORTS = [
  { id: "recommended", label: "پیشنهادی" },
  { id: "cheap", label: "ارزان‌ترین" },
  { id: "expensive", label: "گران‌ترین" },
];
const TAGS = [
  { id: "pool", label: "ویلا استخردار" },
  { id: "cottage", label: "کلبه" },
  { id: "waterfront", label: "لب آب" },
  { id: "scenic", label: "خوش‌منظره" },
  { id: "cheap", label: "اقتصادی" },
  { id: "luxury", label: "لوکس" },
  { id: "guard", label: "نگهبان ۲۴ ساعته" },
  { id: "bbq", label: "باربیکیو" },
];

export function Search() {
  const [params, setParams] = useSearchParams();
  const { search, setSearch } = useStore();
  const { villas: VILLAS } = useData();

  const [city, setCity] = useState(params.get("city") ?? "");
  const [region, setRegion] = useState<Region | "">(regionFromParam(params.get("region")));
  const [checkIn, setCheckIn] = useState(params.get("in") ?? search.checkIn);
  const [checkOut, setCheckOut] = useState(params.get("out") ?? search.checkOut);
  const [guests, setGuests] = useState(Number(params.get("guests") ?? search.guests) || 1);

  const [types, setTypes] = useState<VillaType[]>(() => {
    const t = typeFromParam(params.get("type"));
    return t ? [t] : [];
  });
  const [bedrooms, setBedrooms] = useState(0);
  // null یعنی «بدون سقف»؛ سقف واقعی از قیمت اقامتگاه‌های موجود حساب می‌شود.
  const [maxPrice, setMaxPrice] = useState<number | null>(null);

  const priceBounds = useMemo(() => {
    const prices = VILLAS.map((v) => pricePerNight(v.price, v.discount)).filter((n) => n > 0);
    if (!prices.length) return { min: 0, max: 13_000_000 };
    const min = Math.max(0, Math.floor(Math.min(...prices) / 250_000) * 250_000);
    const max = Math.max(
      min + 250_000,
      Math.ceil(Math.max(...prices) / 250_000) * 250_000,
    );
    return { min, max };
  }, [VILLAS]);
  const priceCap = maxPrice ?? priceBounds.max;
  const [instant, setInstant] = useState(params.get("cat") === "instant");
  const [plus, setPlus] = useState(params.get("plus") === "1");
  const [cats, setCats] = useState<string[]>(() => {
    const cat = params.get("cat");
    return cat && cat !== "instant" ? [cat] : [];
  });
  const [amenities, setAmenities] = useState<string[]>([]);
  const [sort, setSort] = useState("recommended");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [blockedByVilla, setBlockedByVilla] = useState<Record<string, string[]>>({});

  // روزهای مسدود هر اقامتگاه تا نتایج با بازهٔ انتخاب‌شده هم‌خوان باشند.
  useEffect(() => {
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setBlockedByVilla({});
      return;
    }
    let alive = true;
    apiGet<{ blocked: Record<string, string[]> }>("availability")
      .then((res) => {
        if (alive) setBlockedByVilla(res.blocked ?? {});
      })
      .catch(() => {
        if (alive) setBlockedByVilla({});
      });
    return () => {
      alive = false;
    };
  }, [checkIn, checkOut]);

  useEffect(() => {
    setCity(params.get("city") ?? "");
    setRegion(regionFromParam(params.get("region")));
    const g = Number(params.get("guests") ?? "");
    if (g) setGuests(g);
    const cat = params.get("cat");
    setCats(cat && cat !== "instant" ? [cat] : []);
    setInstant(cat === "instant");
    setPlus(params.get("plus") === "1");
    const t = typeFromParam(params.get("type"));
    setTypes(t ? [t] : []);
  }, [params]);

  const results = useMemo(() => {
    // همان قاعدهٔ سرور: اگر میزبان نرخ مهمان اضافه دارد، تا ۴ نفر بیشتر از ظرفیت هم پذیرفته می‌شود.
    let list = VILLAS.filter(
      (v) => v.capacity + ((v.extraGuestPrice ?? 0) > 0 ? 4 : 0) >= guests,
    );
    if (region) list = list.filter((v) => v.region === region);
    if (city.trim()) {
      const q = city.trim();
      list = list.filter(
        (v) =>
          v.city.includes(q) ||
          (v.area ?? "").includes(q) ||
          v.province.includes(q) ||
          v.name.includes(q),
      );
    }
    if (types.length) list = list.filter((v) => types.includes(v.type));
    if (bedrooms > 0) list = list.filter((v) => v.bedrooms >= bedrooms);
    if (instant) list = list.filter((v) => v.instantBooking);
    if (plus) list = list.filter((v) => v.plus);
    if (cats.length) {
      list = list.filter((v) =>
        cats.some((c) => (c === "lmd" ? Boolean(v.discount) : (v.features ?? []).includes(c))),
      );
    }
    if (amenities.length) list = list.filter((v) => amenities.every((a) => v.amenities.includes(a)));
    list = list.filter((v) => pricePerNight(v.price, v.discount) <= priceCap);

    if (checkIn && checkOut && checkOut > checkIn) {
      const nights = Math.round(
        (new Date(`${checkOut}T00:00:00`).getTime() - new Date(`${checkIn}T00:00:00`).getTime()) / 86400000,
      );
      list = list.filter((v) => {
        const blocked = blockedByVilla[v.id] ?? [];
        if (blocked.some((day) => day >= checkIn && day < checkOut)) return false;
        // همان قاعدهٔ سرور: پیش‌فرض حداقل اقامت ۱ شب است.
        return (v.minNights ?? 1) <= nights;
      });
    }

    const by: Record<string, (a: (typeof list)[0], b: (typeof list)[0]) => number> = {
      cheap: (a, b) => pricePerNight(a.price, a.discount) - pricePerNight(b.price, b.discount),
      expensive: (a, b) => pricePerNight(b.price, b.discount) - pricePerNight(a.price, a.discount),
      recommended: (a, b) =>
        Number(b.plus) - Number(a.plus) ||
        pricePerNight(a.price, a.discount) - pricePerNight(b.price, b.discount),
    };
    return [...list].sort(by[sort] ?? by.recommended);
  }, [
    VILLAS,
    city,
    region,
    guests,
    types,
    bedrooms,
    instant,
    plus,
    cats,
    amenities,
    priceCap,
    sort,
    checkIn,
    checkOut,
    blockedByVilla,
  ]);

  const toggle = <T,>(value: T, list: T[], setter: (v: T[]) => void) =>
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

  const reset = () => {
    setTypes([]);
    setCats([]);
    setAmenities([]);
    setBedrooms(0);
    setInstant(false);
    setPlus(false);
    setMaxPrice(null);
    setCity("");
    setRegion("");
    setParams({});
  };

  const activeCount =
    types.length +
    cats.length +
    amenities.length +
    Number(instant) +
    Number(plus) +
    Number(bedrooms > 0) +
    Number(priceCap < priceBounds.max);

  const heading = city
    ? `اجاره ویلا و اقامتگاه در ${city}`
    : region
      ? `اجاره ویلا و اقامتگاه در ${region}`
      : "اجاره ویلا و اقامتگاه در سراسر ایران";

  return (
    <div className="container search-page">
      <div className="search-toolbar">
        <div className="search-summary">
          <h1>
            {heading}
            <span className="count-pill">{toFa(results.length)} اقامتگاه</span>
          </h1>
          <p>
            {checkIn
              ? `${faDate(checkIn)}${checkOut ? ` تا ${faDate(checkOut)}` : ""} · ${faDigits(guests)} مسافر`
              : `برای ${faDigits(guests)} مسافر`}
          </p>
          {checkIn && checkOut && checkOut > checkIn && (
            <p className="search-avail-note">
              <Icon name="check" size={13} /> فقط اقامتگاه‌های آزاد در این بازه
            </p>
          )}
        </div>
        <div className="toolbar-fields">
          <DateRange
            checkIn={checkIn}
            checkOut={checkOut}
            onChange={(a, b) => {
              setCheckIn(a);
              setCheckOut(b);
              setSearch({ checkIn: a, checkOut: b });
            }}
          />
          <GuestsField guests={guests} onChange={setGuests} />
          <button className="btn btn-outline filters-toggle" onClick={() => setFiltersOpen((v) => !v)}>
            <Icon name="sliders" size={18} /> فیلترها{" "}
            {activeCount > 0 && <span className="pill-num">{faDigits(activeCount)}</span>}
          </button>
        </div>
      </div>

      <div className="search-layout">
        <aside className={`filters ${filtersOpen ? "open" : ""}`}>
          <div className="filters-head">
            <strong>فیلترها</strong>
            <button className="link-btn" onClick={reset}>
              پاک کردن همه
            </button>
          </div>

          <div className="filter-group">
            <h4>نوع اقامتگاه</h4>
            {TYPES.map((t) => (
              <label key={t} className="check">
                <input type="checkbox" checked={types.includes(t)} onChange={() => toggle(t, types, setTypes)} />
                <span>{t}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <h4>منطقه</h4>
            {REGION_LIST.map((r) => (
              <label key={r} className="check">
                <input
                  type="radio"
                  name="region"
                  checked={region === r}
                  onChange={() => setRegion(region === r ? "" : r)}
                />
                <span>{r}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <h4>تعداد خواب</h4>
            <div className="pill-row">
              {[0, 1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  className={`pill ${bedrooms === n ? "active" : ""}`}
                  onClick={() => setBedrooms(n)}
                >
                  {n === 0 ? "همه" : `${toFa(n)}+`}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <h4>ویژگی اقامتگاه</h4>
            {TAGS.map((c) => (
              <label key={c.id} className="check">
                <input type="checkbox" checked={cats.includes(c.id)} onChange={() => toggle(c.id, cats, setCats)} />
                <span>{c.label}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <h4>محدوده قیمت (هر شب)</h4>
            <input
              type="range"
              min={priceBounds.min}
              max={priceBounds.max}
              step={250_000}
              value={priceCap}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="range"
            />
            <div className="range-label">تا {shortMoney(priceCap)} تومان</div>
          </div>

          <div className="filter-group">
            <h4>امکانات رفاهی</h4>
            {Object.entries(AMENITIES)
              .slice(0, 9)
              .map(([id, a]) => (
                <label key={id} className="check">
                  <input
                    type="checkbox"
                    checked={amenities.includes(id)}
                    onChange={() => toggle(id, amenities, setAmenities)}
                  />
                  <span>{a.label}</span>
                </label>
              ))}
          </div>

          <div className="filter-group">
            <h4>گزینه‌های ویژه</h4>
            <label className="check">
              <input type="checkbox" checked={instant} onChange={(e) => setInstant(e.target.checked)} />
              <span>فقط رزرو فوری</span>
            </label>
            <label className="check">
              <input type="checkbox" checked={plus} onChange={(e) => setPlus(e.target.checked)} />
              <span>فقط اقامتگاه‌های ممتاز</span>
            </label>
          </div>

          <button className="btn btn-primary btn-block filters-apply" onClick={() => setFiltersOpen(false)}>
            نمایش {toFa(results.length)} اقامتگاه
          </button>
        </aside>

        <main className="results">
          <div className="results-bar">
            <span className="results-count">{toFa(results.length)} اقامتگاه پیدا شد</span>
            <label className="sort">
              <span>مرتب‌سازی:</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {results.length ? (
            <div className="grid villas">
              {results.map((v) => (
                <VillaCard key={v.id} villa={v} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Icon name="search" size={28} />
              <h3>اقامتگاهی با این فیلترها پیدا نشد</h3>
              <p>محدوده‌ی قیمت یا تعداد مسافر را تغییر دهید یا فیلترها را پاک کنید.</p>
              <button className="btn btn-primary" onClick={reset}>
                پاک کردن فیلترها
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
