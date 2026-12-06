import type {
  HomeTextStyle,
  Villa,
  VillaPageSettings,
  VillaPageStyle,
  VillaPageTextKey,
} from "../data/villas";
import { fontStack } from "./theme";

/**
 * هر متن صفحهٔ جزئیات ویلا: عنوان فارسی برای پنل، انتخابگر CSS داخل صفحه و
 * اینکه متن آن از پنل قابل تغییر است یا فقط اندازه/فونت/رنگ/حذف دارد.
 */
export type VillaTextRow = {
  key: VillaPageTextKey;
  label: string;
  group: string;
  selector: string;
  /** انتخابگری که با تیک «حذف» مخفی می‌شود (پیش‌فرض همان selector). */
  hideSelector?: string;
  /** متن پیش‌فرض یا توضیح آن؛ در پنل به‌عنوان راهنمای فیلد متن نشان داده می‌شود. */
  placeholder?: string;
  /** اگر false باشد فیلد «متن» نمایش داده نمی‌شود (مثل ردیف‌های تکراری). */
  text?: boolean;
};

export const VILLA_CALENDAR_INTRO =
  "روی روز ورود و سپس روز خروج بزنید. قیمت هر شب روی همان روز نوشته شده است؛ چون ورود ویلاها از بعدازظهر است، نرخ آخر هفته روی شب‌های چهارشنبه و پنجشنبه حساب می‌شود و شب جمعه نرخ عادی دارد. روزهای تعطیل رسمی به رنگ قرمز نمایش داده می‌شوند.";

export const VILLA_ASSIST_TEXT = "در صورت قصور میزبان در تحویل، کل مبلغ بازگردانده می‌شود.";

export const VILLA_TEXT_ROWS: VillaTextRow[] = [
  { key: "breadcrumb", label: "مسیر راهنما (بردکرامب)", group: "سرصفحهٔ ویلا", selector: ".villa-intro .breadcrumb" },
  { key: "badges", label: "برچسب‌های بالای عنوان", group: "سرصفحهٔ ویلا", selector: ".villa-badges" },
  { key: "title", label: "عنوان اصلی (نام ویلا)", group: "سرصفحهٔ ویلا", selector: ".villa-title", text: true, placeholder: "نام ثبت‌شدهٔ ویلا" },
  { key: "meta", label: "امتیاز و مکان زیر عنوان", group: "سرصفحهٔ ویلا", selector: ".villa-meta" },
  { key: "favorite", label: "دکمهٔ علاقه‌مندی‌ها", group: "سرصفحهٔ ویلا", selector: ".villa-head-actions .btn", text: true, placeholder: "افزودن به علاقه‌مندی‌ها" },
  { key: "subnav", label: "نوار تب‌های ویلا", group: "سرصفحهٔ ویلا", selector: ".villa-subnav" },

  { key: "specs", label: "نوار مشخصات (اتاق، تخت، متراژ)", group: "مشخصات و امکانات", selector: ".specs-row strong, .specs-row span" },
  { key: "aboutTitle", label: "عنوان «درباره اقامتگاه»", group: "مشخصات و امکانات", selector: ".about-block h2", text: true, placeholder: "درباره اقامتگاه" },
  { key: "aboutText", label: "متن توضیحات اقامتگاه", group: "مشخصات و امکانات", selector: ".about-block .description", text: true, placeholder: "توضیحاتی که در فرم ویلا ثبت کرده‌اید" },
  { key: "bedroomsTitle", label: "عنوان «فضای خواب»", group: "مشخصات و امکانات", selector: ".bedrooms-block h2", text: true, placeholder: "فضای خواب" },
  { key: "bedroomItem", label: "متن هر اتاق خواب", group: "مشخصات و امکانات", selector: ".bedrooms-block .bedrooms li strong, .bedrooms-block .bedrooms li span", hideSelector: ".bedrooms-block .bedrooms li" },
  { key: "amenitiesTitle", label: "عنوان «امکانات»", group: "مشخصات و امکانات", selector: "#amenities h2", text: true, placeholder: "امکانات" },
  { key: "amenityItem", label: "متن هر امکان", group: "مشخصات و امکانات", selector: "#amenities .amenities li", hideSelector: "#amenities .amenities li" },

  { key: "priceTitle", label: "عنوان «نرخ‌ها»", group: "نرخ و مقررات", selector: "#price h2", text: true, placeholder: "نرخ‌ها" },
  { key: "priceRow", label: "ردیف‌های نرخ", group: "نرخ و مقررات", selector: "#price .bill-row span", hideSelector: "#price .bill-row" },
  { key: "rulesTitle", label: "عنوان «مقررات اقامتگاه»", group: "نرخ و مقررات", selector: ".rules-block h2", text: true, placeholder: "مقررات اقامتگاه" },
  { key: "ruleItem", label: "متن هر مقررات", group: "نرخ و مقررات", selector: ".rules-block .rules li", hideSelector: ".rules-block .rules li" },
  { key: "cancelTitle", label: "عنوان «مقررات لغو رزرو»", group: "نرخ و مقررات", selector: ".cancel-block h2", text: true, placeholder: "مقررات لغو رزرو" },
  { key: "cancelItem", label: "متن هر قانون لغو", group: "نرخ و مقررات", selector: ".cancel-block .rules li", hideSelector: ".cancel-block .rules li" },

  { key: "calendarTitle", label: "عنوان تقویم", group: "تقویم و نقشه", selector: "#calendar h2", text: true, placeholder: "تقویم و قیمت هر شب" },
  { key: "calendarIntro", label: "توضیح بالای تقویم", group: "تقویم و نقشه", selector: ".calendar-intro", text: true, placeholder: "توضیح پیش‌فرض تقویم" },
  { key: "mapTitle", label: "عنوان «نقشه»", group: "تقویم و نقشه", selector: ".map-block h2", text: true, placeholder: "نقشه" },
  { key: "mapAccessTitle", label: "عنوان «دسترسی‌ها»", group: "تقویم و نقشه", selector: ".map-block .map-side h4", text: true, placeholder: "دسترسی‌ها" },
  { key: "mapItem", label: "متن هر دسترسی", group: "تقویم و نقشه", selector: ".map-block .map-side li", hideSelector: ".map-block .map-side li" },
  { key: "mapLabel", label: "نام مکان روی نقشه", group: "تقویم و نقشه", selector: ".map-label" },

  { key: "hostTitle", label: "عنوان «میزبان»", group: "میزبان، نظرات و انتها", selector: ".host-row h3", text: true, placeholder: "میزبان: نام میزبان" },
  { key: "hostMeta", label: "متن سابقه و پاسخ‌گویی میزبان", group: "میزبان، نظرات و انتها", selector: ".host-row p" },
  { key: "hostChat", label: "دکمهٔ «چت با میزبان»", group: "میزبان، نظرات و انتها", selector: ".host-chat", text: true, placeholder: "چت با میزبان" },
  { key: "assistTitle", label: "عنوان کادر ضمانت", group: "میزبان، نظرات و انتها", selector: ".assist-card strong", text: true, placeholder: "ضمانت تحویل ویلاجور" },
  { key: "assistText", label: "متن کادر ضمانت", group: "میزبان، نظرات و انتها", selector: ".assist-card span", text: true, placeholder: VILLA_ASSIST_TEXT },
  { key: "reviewsTitle", label: "عنوان بخش نظرات", group: "میزبان، نظرات و انتها", selector: ".reviews-head h2" },
  { key: "reviewItem", label: "متن هر نظر", group: "میزبان، نظرات و انتها", selector: ".reviews-list .review p, .reviews-list .review strong, .reviews-list .review-date", hideSelector: ".reviews-list .review" },
  { key: "similarTitle", label: "عنوان «اقامتگاه‌های مشابه»", group: "میزبان، نظرات و انتها", selector: ".similar .section-title", text: true, placeholder: "اقامتگاه‌های مشابه" },
  { key: "similarLink", label: "متن لینک «مشاهده همه»", group: "میزبان، نظرات و انتها", selector: ".similar .count-link", text: true, placeholder: "مشاهده همه" },
  { key: "reserveButton", label: "دکمهٔ پایین صفحه (رزرو)", group: "میزبان، نظرات و انتها", selector: ".btn-reserve", text: true, placeholder: "درخواست رزرو (رایگان)" },
];

export const VILLA_TEXT_GROUPS = VILLA_TEXT_ROWS.reduce<string[]>((groups, row) => {
  if (!groups.includes(row.group)) groups.push(row.group);
  return groups;
}, []);

/**
 * متن نهایی یک بخش: تنظیم همان ویلا، بعد تنظیم کلی «تنظیمات ویلا» در پنل،
 * و در آخر متن پیش‌فرض سایت.
 */
export function villaText(
  villa: Villa,
  key: VillaPageTextKey,
  fallback: string,
  globalText?: string,
): string {
  const own = villa.style?.[key]?.text;
  if (typeof own === "string" && own.trim() !== "") return own;
  if (typeof globalText === "string" && globalText.trim() !== "") return globalText;
  return fallback;
}

const num = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.min(200, Math.round(value)) : 0;

const color = (value: unknown): string =>
  typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : "";

function selectors(scope: string, selector: string): string {
  return selector
    .split(",")
    .map((part) => `${scope} ${part.trim()}`)
    .join(",");
}

/** قواعد CSS یک متن (اندازه، فونت، رنگ یا حذف) داخل محدودهٔ داده‌شده. */
function textRules(scope: string, row: VillaTextRow, item: HomeTextStyle | undefined): string[] {
  if (!item) return [];

  if (item.hidden) {
    return [`${selectors(scope, row.hideSelector ?? row.selector)}{display:none!important}`];
  }

  const decls: string[] = [];
  const size = num(item.size);
  if (size) decls.push(`font-size:${size}px!important`);
  if (item.font) decls.push(`font-family:${fontStack(item.font)}!important`);
  const tone = color(item.color);
  if (tone) decls.push(`color:${tone}!important`);

  return decls.length ? [`${selectors(scope, row.selector)}{${decls.join(";")}}`] : [];
}

const styleDecls = (item: HomeTextStyle | undefined): string => {
  const decls: string[] = [];
  const size = num(item?.size);
  if (size) decls.push(`font-size:${size}px!important`);
  if (item?.font) decls.push(`font-family:${fontStack(item.font)}!important`);
  const tone = color(item?.color);
  if (tone) decls.push(`color:${tone}!important`);
  return decls.join(";");
};

/**
 * CSS تنظیمات ظاهری متن‌های صفحهٔ یک ویلا.
 * انتخابگرها با شناسهٔ همان ویلا محدود می‌شوند تا تنظیم یک ویلا روی بقیه اثر نگذارد.
 */
export function buildVillaCss(villa: Villa): string {
  const style: VillaPageStyle = villa.style ?? {};
  const scope = `.villa-page[data-villa="${String(villa.id).replace(/["\\]/g, "")}"]`;
  const rules: string[] = [];

  for (const row of VILLA_TEXT_ROWS) {
    rules.push(...textRules(scope, row, style[row.key]));
  }

  return rules.join("\n");
}

/**
 * CSS تنظیمات کلی «تنظیمات ویلا» در پنل؛ روی همهٔ ویلاها اعمال می‌شود.
 * در صفحهٔ ویلا قبل از استایل اختصاصی همان ویلا تزریق می‌شود تا تنظیم ویلا اولویت داشته باشد.
 */
export function buildGlobalVillaCss(settings?: { villaPage?: VillaPageSettings } | null): string {
  const config = settings?.villaPage;
  if (!config) return "";

  const scope = ".villa-page";
  const rules: string[] = [];

  for (const row of VILLA_TEXT_ROWS) {
    rules.push(...textRules(scope, row, config.texts?.[row.key]));
  }

  /* اندازه‌ها روی هر دو تقویم اثر دارند: تقویم صفحهٔ ویلا و تقویم برگهٔ رزرو (is-dense) */
  const cellWidth = num(config.calendar?.cellWidth);
  if (cellWidth) {
    rules.push(
      `${scope} .price-calendar .pc-day{width:${cellWidth}px!important;max-width:100%!important}`,
      `${scope} .price-calendar .pc-grid,${scope} .price-calendar .pc-week{grid-template-columns:repeat(7,minmax(0,${cellWidth}px))!important;justify-content:center}`,
    );
  }

  const cell = num(config.calendar?.cellSize);
  if (cell) {
    rules.push(
      `${scope} .price-calendar .pc-day{height:${cell}px!important;min-height:${cell}px!important}`,
    );
  }

  const radius = num(config.calendar?.radius);
  if (radius) {
    rules.push(`${scope} .price-calendar .pc-day{border-radius:${radius}px!important}`);
  }

  const dayDecls = styleDecls(config.calendar?.day);
  if (dayDecls) rules.push(`${scope} .pc-day:not(.is-past) .pc-num{${dayDecls}}`);

  const priceDecls = styleDecls(config.calendar?.price);
  if (priceDecls) rules.push(`${scope} .pc-price,${scope} .pc-price-old{${priceDecls}}`);

  const mapHeight = num(config.map?.height);
  if (mapHeight) {
    rules.push(`${scope} .map-placeholder{height:${mapHeight}px!important;min-height:${mapHeight}px!important}`);
  }

  return rules.join("\n");
}
