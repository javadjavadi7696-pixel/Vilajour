import type { HomeCardSection, HomeSettings, SiteSettings } from "../data/villas";

/** تنظیمات صفحهٔ اصلی؛ اگر هنوز در پنل ذخیره نشده باشد، شیء خالی برمی‌گردد. */
export function homeOf(settings?: Partial<SiteSettings> | null): HomeSettings {
  return (settings?.home ?? {}) as HomeSettings;
}

export type PriceRange = { min: number; max: number };

/** بازهٔ پیش‌فرض قیمت شبانه (تومان) ردیف‌های ویلا در صفحهٔ اصلی. */
export const HOME_PRICE_DEFAULTS: Record<"premium" | "budget" | "luxury", PriceRange> = {
  budget: { min: 10_000, max: 5_000_000 },
  premium: { min: 5_000_100, max: 10_000_000 },
  luxury: { min: 10_000_001, max: 0 },
};

/** بازهٔ قیمت یک ردیف؛ صفر یعنی آن سمت محدودیتی ندارد. */
export function priceRangeOf(
  section: HomeCardSection | undefined,
  key: keyof typeof HOME_PRICE_DEFAULTS,
): PriceRange {
  const fallback = HOME_PRICE_DEFAULTS[key];
  return {
    min: section?.priceMin ?? fallback.min,
    max: section?.priceMax ?? fallback.max,
  };
}

/**
 * تازه‌ترین ویلاها اول، تا اقامتگاه تازه‌ثبت‌شده در ردیف‌های صفحهٔ اصلی دیده شود.
 * ویلاهای بدون تاریخ ثبت، ترتیب قبلی خود را نگه می‌دارند.
 */
export function newestFirst<T extends { createdAt?: string }>(villas: T[]): T[] {
  const time = (villa: T) => {
    const value = Date.parse(villa.createdAt ?? "");
    return Number.isNaN(value) ? 0 : value;
  };
  return [...villas].sort((a, b) => time(b) - time(a));
}

/** آیا قیمت شبانهٔ ویلا داخل بازهٔ ردیف هست؟ */
export function inPriceRange(price: number, range: PriceRange): boolean {
  return (range.min <= 0 || price >= range.min) && (range.max <= 0 || price <= range.max);
}
