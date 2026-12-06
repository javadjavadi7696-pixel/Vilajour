import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import data from "../data/villas.json";
import defaults from "../data/site-defaults.json";
import type {
  Article,
  Destination,
  Host,
  Platform,
  Review,
  SiteSettings,
  SiteTexts,
  Villa,
} from "../data/villas";

export interface AppData {
  villas: Villa[];
  reviews: Review[];
  destinations: Destination[];
  articles: Article[];
  platform: Platform;
  amenities: Record<string, { label: string; icon: string }>;
  cities: string[];
  quickSearches: { label: string; count: number; tag: string }[];
  regions: { label: string; region: string; sub: string }[];
  lmdCities: string[];
  texts: SiteTexts;
  settings: SiteSettings;
  updatedAt?: string;
}

const siteDefaults = defaults as unknown as { texts: SiteTexts; settings: SiteSettings };
const seed = data as unknown as Omit<AppData, "texts" | "settings">;

/**
 * اقامتگاه‌های ثبت‌شده از پنل میزبان ممکن است هنوز بعضی فیلدهای ویلاهای اولیه
 * (مثل features یا geo) را نداشته باشند. یک رکورد ناقص نباید کل سایت را از کار
 * بیندازد؛ پس این‌جا همهٔ آرایه‌ها و اعداد با مقدار امن پر می‌شوند.
 */
function normalizeVilla(raw: unknown, index: number): Villa {
  const v = (raw ?? {}) as Partial<Villa> & { lat?: unknown; lng?: unknown };
  const list = (value: unknown): string[] =>
    Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string" && item.trim() !== "")
      : [];
  const num = (value: unknown, fallback = 0) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
  const id = typeof v.id === "string" && v.id.trim() ? v.id : `villa-${index + 1}`;
  const lat = typeof v.geo?.lat === "number" ? v.geo.lat : typeof v.lat === "number" ? v.lat : undefined;
  const lng = typeof v.geo?.lng === "number" ? v.geo.lng : typeof v.lng === "number" ? v.lng : undefined;
  const host = v.host ?? ({} as Partial<Host>);

  return {
    ...(v as Villa),
    id,
    slug: typeof v.slug === "string" && v.slug.trim() ? v.slug : id,
    name: typeof v.name === "string" && v.name.trim() ? v.name : "اقامتگاه ویلاجور",
    type: v.type ?? "ویلا",
    city: typeof v.city === "string" ? v.city : "",
    province: typeof v.province === "string" ? v.province : "",
    region: v.region ?? "شمال",
    price: num(v.price),
    discount: num(v.discount),
    capacity: num(v.capacity, 1),
    bedrooms: num(v.bedrooms),
    beds: num(v.beds, 1),
    baths: num(v.baths),
    size: num(v.size),
    rating: num(v.rating),
    reviewCount: num(v.reviewCount),
    amenities: list(v.amenities),
    features: list(v.features),
    rules: list(v.rules),
    description: typeof v.description === "string" ? v.description : "",
    images: list(v.images),
    host: {
      name: typeof host.name === "string" && host.name.trim() ? host.name : "میزبان ویلاجور",
      color: typeof host.color === "string" && host.color.trim() ? host.color : "#caa53d",
      since: typeof host.since === "string" && host.since.trim() ? host.since : "۱۴۰۵",
      response: num(host.response, 100),
    },
    instantBooking: Boolean(v.instantBooking),
    geo: lat !== undefined && lng !== undefined ? { lat, lng } : v.geo,
    reviews: Array.isArray(v.reviews) ? v.reviews : [],
  };
}

/**
 * محتوای سایت دو منبع دارد:
 *  - پنل مدیریت (PHP API) که محتوای زنده را برمی‌گرداند؛
 *  - همین فایل‌های JSON به‌عنوان نسخهٔ پشتیبان/آفلاین و دادهٔ اولیه.
 */
function withDefaults(live: Partial<AppData> | null): AppData {
  const liveTexts = (live?.texts ?? {}) as Partial<SiteTexts>;
  const liveSettings = (live?.settings ?? {}) as Partial<SiteSettings>;

  return {
    ...seed,
    ...(live ?? {}),
    villas: (live?.villas ?? seed.villas).map(normalizeVilla),
    reviews: live?.reviews ?? seed.reviews,
    destinations: live?.destinations ?? seed.destinations,
    articles: live?.articles ?? seed.articles,
    amenities: live?.amenities ?? seed.amenities,
    cities: live?.cities ?? seed.cities,
    quickSearches: live?.quickSearches ?? seed.quickSearches,
    regions: live?.regions ?? seed.regions,
    lmdCities: live?.lmdCities ?? seed.lmdCities,
    texts: {
      ...siteDefaults.texts,
      ...liveTexts,
      sections: { ...siteDefaults.texts.sections, ...(liveTexts.sections ?? {}) },
      seo: { ...siteDefaults.texts.seo, ...(liveTexts.seo ?? {}) },
      footer: { ...siteDefaults.texts.footer, ...(liveTexts.footer ?? {}) },
    },
    settings: {
      ...siteDefaults.settings,
      ...liveSettings,
      colors: { ...siteDefaults.settings.colors, ...(liveSettings.colors ?? {}) },
      typography: { ...siteDefaults.settings.typography, ...(liveSettings.typography ?? {}) },
      search: { ...siteDefaults.settings.search, ...(liveSettings.search ?? {}) },
      map: { ...siteDefaults.settings.map, ...(liveSettings.map ?? {}) },
      hostSection: { ...siteDefaults.settings.hostSection, ...(liveSettings.hostSection ?? {}) },
      lmd: { ...siteDefaults.settings.lmd, ...(liveSettings.lmd ?? {}) },
    },
  };
}

const DataContext = createContext<AppData>(withDefaults(null));
const ReloadContext = createContext<() => void>(() => {});

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppData>(() => withDefaults(null));
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch("/api/index.php?action=content", {
      cache: "no-store",
      headers: { Accept: "application/json" },
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((payload: { ok?: boolean; content?: Partial<AppData> }) => {
        if (!alive || !payload?.ok || !payload.content) return;
        setState(withDefaults(payload.content));
      })
      .catch(() => {
        /* بدون PHP یا در حالت آفلاین، دادهٔ JSON همراه سایت نمایش داده می‌شود */
      });
    return () => {
      alive = false;
    };
  }, [version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  return (
    <DataContext.Provider value={state}>
      <ReloadContext.Provider value={reload}>{children}</ReloadContext.Provider>
    </DataContext.Provider>
  );
}

export function useData() {
  return useContext(DataContext);
}

export function useReloadData() {
  return useContext(ReloadContext);
}
