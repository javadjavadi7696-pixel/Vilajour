import type { HomeTextStyle, IconPageSettings, IconSpec, SiteSettings } from "../data/villas";
import { fontStack } from "./theme";

/** گروه‌های بخش «آیکون»؛ به ترتیب از بالای سایت تا پایین. */
export type IconGroup = { id: string; label: string; desc: string };

export const ICON_GROUPS: IconGroup[] = [
  {
    id: "brand",
    label: "آیکون سایت (لوگو) و متن آن",
    desc: "تصویر آیکون سایت، اندازه و گردی گوشه‌ها و متن نام سایت کنار آیکون",
  },
  {
    id: "header",
    label: "آیکون‌های سربرگ",
    desc: "آیکون حساب کاربری، نام کاربر و آیکون منو در نوار بالای سایت",
  },
  {
    id: "hero",
    label: "کارت‌های اطمینان صفحهٔ اصلی",
    desc: "آیکون‌ها و متن دو کارت «قیمت شفاف» و «اقامتگاه» در تصویر اصلی صفحه",
  },
  {
    id: "menu",
    label: "منوی حساب کاربری (آیکون و متن هر آیتم)",
    desc: "آیکون و متن همهٔ آیتم‌های منوی کشویی سایت، از بالا به پایین",
  },
  {
    id: "footer",
    label: "آیکون‌های فوتر",
    desc: "آیکون و متن سه نشان اطمینان و نام شبکه‌های اجتماعی در فوتر",
  },
  {
    id: "map",
    label: "پین نقشه",
    desc: "اندازه و رنگ پین قرمز نقشهٔ انتخاب موقعیت در ثبت اقامتگاه",
  },
];

export type IconRow = {
  /** کلید ذخیره‌سازی، مثل header.menu */
  key: string;
  label: string;
  group: string;
  /** متن قابل ویرایش دارد. */
  text?: boolean;
  /** راهنمای فیلد متن (خالی یعنی متن اصلی همان مورد). */
  placeholder?: string;
  /** آیکون با اندازه و رنگ قابل تنظیم دارد. */
  icon?: boolean;
};

export const ICON_ROWS: IconRow[] = [
  { key: "brand.name", label: "متن کنار آیکون (نام سایت)", group: "brand", text: true, placeholder: "ویلاجور" },

  { key: "header.avatar", label: "آیکون حساب کاربری", group: "header", icon: true },
  { key: "header.name", label: "نام کاربر در دکمهٔ حساب", group: "header", text: true, placeholder: "خالی = نام خود کاربر" },
  { key: "header.menu", label: "آیکون منو (سه خط)", group: "header", icon: true },

  { key: "hero.guard.icon", label: "آیکون «قیمت شفاف»", group: "hero", icon: true },
  { key: "hero.guard.title", label: "عنوان «قیمت شفاف»", group: "hero", text: true, placeholder: "قیمت شفاف" },
  { key: "hero.guard.text", label: "توضیح «قیمت شفاف»", group: "hero", text: true, placeholder: "بدون هزینهٔ پنهان" },
  { key: "hero.users.icon", label: "آیکون «اقامتگاه»", group: "hero", icon: true },
  { key: "hero.users.title", label: "عنوان «اقامتگاه»", group: "hero", text: true, placeholder: "خالی = تعداد اقامتگاه‌ها" },
  { key: "hero.users.text", label: "توضیح «اقامتگاه»", group: "hero", text: true, placeholder: "در سراسر ایران" },

  { key: "menu.home", label: "صفحه اصلی", group: "menu", text: true, icon: true, placeholder: "صفحه اصلی" },
  { key: "menu.trips", label: "سفرها", group: "menu", text: true, icon: true, placeholder: "سفرها" },
  { key: "menu.favorites", label: "علاقه‌مندی‌ها", group: "menu", text: true, icon: true, placeholder: "علاقه‌مندی‌ها" },
  { key: "menu.account", label: "حساب کاربری", group: "menu", text: true, icon: true, placeholder: "حساب کاربری" },
  { key: "menu.reviews", label: "نظرات", group: "menu", text: true, icon: true, placeholder: "نظرات" },
  { key: "menu.host", label: "میزبان شو", group: "menu", text: true, icon: true, placeholder: "میزبان شو" },
  { key: "menu.switch", label: "تغییر به میزبان / مهمان", group: "menu", text: true, icon: true, placeholder: "تغییر به میزبان" },
  { key: "menu.support", label: "پشتیبانی", group: "menu", text: true, icon: true, placeholder: "پشتیبانی" },
  { key: "menu.faq", label: "سوالات متداول", group: "menu", text: true, icon: true, placeholder: "سوالات متداول" },
  { key: "menu.guide", label: "راهنما", group: "menu", text: true, icon: true, placeholder: "راهنما" },
  { key: "menu.guarantee", label: "ضمانت تحویل", group: "menu", text: true, icon: true, placeholder: "ضمانت تحویل" },
  { key: "menu.rules", label: "قوانین وب‌سایت", group: "menu", text: true, icon: true, placeholder: "قوانین وب‌سایت" },
  { key: "menu.app", label: "نصب ویلاجور", group: "menu", text: true, icon: true, placeholder: "نصب ویلاجور" },
  { key: "menu.about", label: "درباره ما", group: "menu", text: true, icon: true, placeholder: "درباره ما" },
  { key: "menu.auth", label: "خروج / ورود و ثبت‌نام", group: "menu", text: true, icon: true, placeholder: "خالی = خروج یا ورود، بسته به حساب" },
  { key: "menu.lang", label: "زبان", group: "menu", text: true, icon: true, placeholder: "خالی = زبان فعال" },
  { key: "menu.instagram", label: "آیکون اینستاگرام منو", group: "menu", icon: true },

  { key: "footer.trust1", label: "نشان «ضمانت تحویل»", group: "footer", text: true, icon: true, placeholder: "ضمانت تحویل" },
  { key: "footer.trust2", label: "نشان «پشتیبانی روزانه»", group: "footer", text: true, icon: true, placeholder: "پشتیبانی روزانه" },
  { key: "footer.trust3", label: "نشان «تأیید اقامتگاه»", group: "footer", text: true, icon: true, placeholder: "تأیید اقامتگاه" },
  { key: "footer.social1", label: "نام شبکهٔ اجتماعی اول", group: "footer", text: true, placeholder: "اینستاگرام" },
  { key: "footer.social2", label: "نام شبکهٔ اجتماعی دوم", group: "footer", text: true, placeholder: "تلگرام" },
  { key: "footer.social3", label: "نام شبکهٔ اجتماعی سوم", group: "footer", text: true, placeholder: "آپارات" },

  { key: "map.pin", label: "پین نقشه", group: "map", icon: true },
];

/**
 * آیکون‌های قابل انتخاب در پنل. نام‌ها همان کلیدهای `Icon` در components/Icons هستند.
 * اگر آیکونی در این فهرست نباشد، شکل پیش‌فرض همان مورد نمایش داده می‌شود.
 */
export const ICON_CHOICES: { name: string; label: string }[] = [
  { name: "home", label: "خانه" },
  { name: "tree", label: "درخت / باغ" },
  { name: "pool", label: "استخر" },
  { name: "wave", label: "موج / دریا" },
  { name: "mountain", label: "کوه" },
  { name: "bed", label: "تخت" },
  { name: "bath", label: "حمام" },
  { name: "kitchen", label: "آشپزخانه" },
  { name: "bbq", label: "باربیکیو" },
  { name: "wifi", label: "وای‌فای" },
  { name: "tv", label: "تلویزیون" },
  { name: "car", label: "خودرو" },
  { name: "snow", label: "برف" },
  { name: "coffee", label: "قهوه" },
  { name: "ball", label: "توپ" },
  { name: "kids", label: "کودک" },
  { name: "paw", label: "حیوان خانگی" },
  { name: "search", label: "جست‌وجو" },
  { name: "star", label: "ستاره" },
  { name: "heart", label: "قلب" },
  { name: "calendar", label: "تقویم" },
  { name: "clock", label: "ساعت" },
  { name: "users", label: "کاربران" },
  { name: "user", label: "کاربر" },
  { name: "pin", label: "مکان" },
  { name: "map", label: "نقشه" },
  { name: "menu", label: "منو" },
  { name: "grid", label: "شبکه" },
  { name: "sliders", label: "تنظیمات" },
  { name: "shield", label: "سپر / ضمانت" },
  { name: "check", label: "تیک" },
  { name: "tag", label: "برچسب" },
  { name: "sparkle", label: "درخشش" },
  { name: "bolt", label: "صاعقه" },
  { name: "chat", label: "گفت‌وگو" },
  { name: "headset", label: "پشتیبانی" },
  { name: "phone", label: "تلفن" },
  { name: "mail", label: "ایمیل" },
  { name: "send", label: "ارسال" },
  { name: "globe", label: "کره / زبان" },
  { name: "instagram", label: "اینستاگرام" },
  { name: "wallet", label: "کیف پول" },
  { name: "card", label: "کارت بانکی" },
  { name: "swap", label: "جابجایی" },
  { name: "plus", label: "افزودن" },
  { name: "pencil", label: "مداد" },
  { name: "trash", label: "حذف" },
  { name: "lock", label: "قفل" },
  { name: "logout", label: "خروج" },
  { name: "help", label: "راهنما" },
  { name: "info", label: "اطلاعات" },
  { name: "alert", label: "هشدار" },
  { name: "doc", label: "سند" },
  { name: "rules", label: "قوانین" },
  { name: "camera", label: "دوربین" },
  { name: "download", label: "دانلود" },
  { name: "requests", label: "درخواست" },
  { name: "case", label: "کیف" },
  { name: "bag", label: "خرید" },
  { name: "play", label: "پخش" },
  { name: "apple", label: "اپل" },
  { name: "myket", label: "مایکت" },
  { name: "buoy", label: "نجات" },
  { name: "close", label: "بستن" },
];

/** آیکون انتخاب‌شده در پنل برای یک مورد، یا آیکون پیش‌فرض همان مورد. */
export function iconName(
  settings: Partial<SiteSettings> | null | undefined,
  key: string,
  fallback: string,
): string {
  const own = settings?.iconPage?.items?.[key]?.icon?.name;
  if (typeof own === "string" && own.trim() !== "") return own.trim();
  return fallback;
}

/** شکل انتخاب‌شده برای آیکون سایت (لوگوی پیش‌فرض)؛ خالی یعنی خانهٔ زرد. */
export function brandMark(settings: Partial<SiteSettings> | null | undefined): string {
  const own = settings?.iconPage?.items?.["brand.mark"]?.icon?.name;
  return typeof own === "string" ? own.trim() : "";
}

/** متنی که از پنل «آیکون» ویرایش شده، یا متن پیش‌فرض همان مورد. */
export function iconText(
  settings: Partial<SiteSettings> | null | undefined,
  key: string,
  fallback: string,
): string {
  const own = settings?.iconPage?.items?.[key]?.text?.text;
  if (typeof own === "string" && own.trim() !== "") return own;
  return fallback;
}

const px = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.min(2400, Math.round(value)) : 0;

const size = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.min(200, Math.round(value)) : 0;

const tone = (value: unknown): string =>
  typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : "";

function textRules(key: string, style: HomeTextStyle | undefined): string[] {
  if (!style) return [];
  const selector = `[data-ic="${key}"]`;
  if (style.hidden) return [`${selector}{display:none!important}`];
  const decls: string[] = [];
  const fontSize = size(style.size);
  if (fontSize) decls.push(`font-size:${fontSize}px!important`);
  if (style.font) decls.push(`font-family:${fontStack(style.font)}!important`);
  const color = tone(style.color);
  if (color) decls.push(`color:${color}!important`);
  return decls.length ? [`${selector}{${decls.join(";")}}`] : [];
}

function iconRules(key: string, icon: IconSpec | undefined): string[] {
  if (!icon) return [];
  const rules: string[] = [];
  const selector = `[data-ic="${key}"]`;
  if (icon.hidden) {
    rules.push(`${selector}{display:none!important}`);
    if (key === "map.pin") rules.push(`.map-pin-leaflet{display:none!important}`);
    return rules;
  }
  const decls: string[] = [];
  const iconSize = size(icon.size);
  if (iconSize) {
    decls.push(`width:${iconSize}px!important`, `height:${iconSize}px!important`);
  }
  const color = tone(icon.color);
  if (color) decls.push(`color:${color}!important`);
  if (decls.length) rules.push(`${selector}{${decls.join(";")}}`);

  /* پین نقشه رنگش را از fill می‌گیرد؛ متن عنصر svg روی آن اثر ندارد. */
  if (key === "map.pin") {
    if (color) rules.push(`.map-pin-leaflet__svg path{fill:${color}!important}`);
    if (iconSize) rules.push(`.map-pin-leaflet{width:${iconSize}px!important;height:${iconSize}px!important}`);
  }
  return rules;
}

/** CSS تنظیمات بخش «آیکون»؛ روی همان آیکون/متن مورد نظر اثر می‌گذارد. */
export function buildIconCss(settings?: Partial<SiteSettings> | null): string {
  const page: IconPageSettings | undefined = settings?.iconPage;
  if (!page) return "";

  const rules: string[] = [];

  for (const row of ICON_ROWS) {
    const item = page.items?.[row.key];
    if (!item) continue;
    if (row.text) rules.push(...textRules(row.key, item.text));
    if (row.icon) {
      /* ردیفهایی که متن و آیکون با هم دارند، آیکونشان پسوند icon. دارد. */
      rules.push(...iconRules(row.text ? `${row.key}.icon` : row.key, item.icon));
    }
  }

  const mark = page.boxes?.["brand.mark"];
  if (mark) {
    const decls: string[] = [];
    const width = px(mark.width);
    const height = px(mark.height);
    const radius = px(mark.radius);
    if (width) decls.push(`width:${width}px!important`);
    if (height) decls.push(`height:${height}px!important`);
    if (radius) decls.push(`border-radius:${radius}px!important`);
    if (decls.length) rules.push(`[data-ic="brand.mark"]{${decls.join(";")}}`);
  }

  return rules.join("\n");
}
