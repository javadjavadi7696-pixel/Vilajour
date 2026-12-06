import type { CSSProperties } from "react";
import type {
  HomeBox,
  HomeTextStyle,
  HostPageSettings,
  HostStepSettings,
} from "../data/villas";
import { fontStack } from "./theme";

/**
 * مراحل ویزارد «میزبان شوید»؛ هم در خود ویزارد و هم در پنل مدیریت استفاده می‌شود
 * تا فهرست مراحل یک منبع داشته باشد.
 */
export type HostStepMeta = { id: string; label: string; short: string };

export const HOST_STEPS: HostStepMeta[] = [
  { id: "s1", label: "انتخاب شهر و موقعیت مکانی", short: "موقعیت مکانی" },
  { id: "s2", label: "آدرس", short: "آدرس" },
  { id: "s3", label: "تصاویر اقامتگاه", short: "تصاویر" },
  { id: "s4", label: "درباره اقامتگاه", short: "توضیحات" },
  { id: "s5", label: "فضای اقامتگاه", short: "فضای اقامتگاه" },
  { id: "s6", label: "ظرفیت اقامتگاه", short: "ظرفیت" },
  { id: "s7", label: "فضای خواب", short: "فضای خواب" },
  { id: "s8", label: "امکانات", short: "امکانات" },
  { id: "s9", label: "اقلام بهداشتی", short: "بهداشتی" },
  { id: "s10", label: "ساعات تحویل و تخلیه", short: "تحویل" },
  { id: "s11", label: "اجاره‌بها", short: "اجاره‌بها" },
  { id: "s12", label: "تخفیف رزرو چند روزه", short: "تخفیف" },
  { id: "s13", label: "امکانات ایمنی", short: "ایمنی" },
  { id: "s14", label: "مقررات اقامتگاه", short: "مقررات" },
  { id: "s15", label: "مقررات لغو رزرو", short: "لغو رزرو" },
];

/** یک متن قابل تنظیم در ویزارد میزبان. */
export type HostTextRow = {
  /** کلید ذخیره‌سازی، مثل s3.title */
  key: string;
  label: string;
  /** مرحلهٔ مربوطه (شناسهٔ s1…s15) یا «head» و «footer» برای بخش‌های ثابت */
  step: string;
  /** انتخابگر نسبی داخل همان مرحله */
  selector: string;
  /** اگر false باشد فیلد «متن» ندارد و فقط اندازه/فونت/رنگ/حذف دارد. */
  text?: boolean;
  /** متن پیش‌فرض؛ در پنل به‌عنوان راهنمای فیلد متن نشان داده می‌شود. */
  placeholder?: string;
};

export const HOST_TEXT_ROWS: HostTextRow[] = [
  { key: "head.eyebrow", label: "برچسب بالای عنوان ویزارد", step: "head", selector: ".wiz-eyebrow", text: true, placeholder: "ثبت اقامتگاه" },
  { key: "head.title", label: "عنوان ویزارد", step: "head", selector: ".wiz-head h2", text: true, placeholder: "مراحل ثبت اقامتگاه" },
  { key: "head.sub", label: "زیرعنوان ویزارد", step: "head", selector: ".wiz-head > p", text: true, placeholder: "۱۵ قدم تا انتشار اقامتگاه شما در ویلاجور" },
  { key: "head.steps", label: "فهرست ۱۵ مرحله (شماره و نام)", step: "head", selector: ".wiz-steps" },

  { key: "s1.title", label: "عنوان مرحله", step: "s1", selector: "h3", text: true, placeholder: "انتخاب شهر و موقعیت مکانی" },
  { key: "s1.intro", label: "توضیح مرحله", step: "s1", selector: "> p", text: true },
  { key: "s1.warnTitle", label: "عنوان هشدار لوکیشن", step: "s1", selector: ".wiz-warn strong", text: true },
  { key: "s1.warnText", label: "متن هشدار لوکیشن", step: "s1", selector: ".wiz-warn span", text: true },
  { key: "s1.searchRow", label: "کادر جستجوی شهر", step: "s1", selector: ".wiz-search-row" },
  { key: "s1.mapHint", label: "راهنمای زیر نقشه", step: "s1", selector: ".wiz-map-hint", text: true },
  { key: "s1.coords", label: "مختصات ثبت‌شده", step: "s1", selector: ".wiz-coords" },
  { key: "s1.image", label: "اندازهٔ نقشه", step: "s1", selector: ".wiz-map" },

  { key: "s2.title", label: "عنوان مرحله", step: "s2", selector: "h3", text: true, placeholder: "آدرس اقامتگاه" },
  { key: "s2.intro", label: "توضیح مرحله", step: "s2", selector: "> p", text: true },
  { key: "s2.help", label: "متن راهنمای آدرس", step: "s2", selector: ".wiz-help", text: true },
  { key: "s2.count", label: "شمارندهٔ حروف آدرس", step: "s2", selector: ".wiz-count" },

  { key: "s3.title", label: "عنوان مرحله", step: "s3", selector: "h3", text: true, placeholder: "تصاویر اقامتگاه را آپلود کنید" },
  { key: "s3.intro", label: "توضیح مرحله", step: "s3", selector: "> p", text: true },
  { key: "s3.hints", label: "فهرست نکات تصاویر", step: "s3", selector: ".wiz-hints li" },
  { key: "s3.drop", label: "متن کادر انتخاب تصویر", step: "s3", selector: ".wiz-drop-text", text: true },
  { key: "s3.count", label: "تعداد تصاویر انتخاب‌شده", step: "s3", selector: ".wiz-photos-count" },
  { key: "s3.image", label: "اندازهٔ تصاویر آپلودشده", step: "s3", selector: ".wiz-photo" },

  { key: "s4.title", label: "عنوان مرحله", step: "s4", selector: "h3", text: true, placeholder: "درباره اقامتگاه" },
  { key: "s4.help", label: "متن راهنمای توضیحات", step: "s4", selector: ".wiz-help", text: true },
  { key: "s4.box", label: "کادر توضیحات اقامتگاه", step: "s4", selector: ".wiz-about" },
  { key: "s4.count", label: "شمارندهٔ حروف توضیحات", step: "s4", selector: ".wiz-count" },

  { key: "s5.title", label: "عنوان مرحله", step: "s5", selector: "h3", text: true, placeholder: "فضای اقامتگاه" },
  { key: "s5.intro", label: "توضیح مرحله", step: "s5", selector: "> p", text: true },

  { key: "s6.title", label: "عنوان مرحله", step: "s6", selector: "h3", text: true, placeholder: "ظرفیت اقامتگاه" },
  { key: "s6.rowLabels", label: "برچسب ردیف‌های ظرفیت", step: "s6", selector: ".wiz-row-label" },

  { key: "s7.title", label: "عنوان مرحله", step: "s7", selector: "h3", text: true, placeholder: "فضای خواب" },
  { key: "s7.roomNote", label: "متن «تخت خواب ندارد»", step: "s7", selector: ".wiz-room-note", text: true },
  { key: "s7.help", label: "متن راهنمای فضای خواب", step: "s7", selector: ".wiz-help", text: true },

  { key: "s8.title", label: "عنوان مرحله", step: "s8", selector: "h3", text: true, placeholder: "امکانات" },
  { key: "s8.intro", label: "توضیح مرحله", step: "s8", selector: "> p", text: true },
  { key: "s8.items", label: "متن هر امکان", step: "s8", selector: ".wiz-check-text" },

  { key: "s9.title", label: "عنوان مرحله", step: "s9", selector: "h3", text: true, placeholder: "اقلام بهداشتی" },
  { key: "s9.intro", label: "توضیح مرحله", step: "s9", selector: "> p", text: true },
  { key: "s9.items", label: "متن هر قلم بهداشتی", step: "s9", selector: ".wiz-check-text" },

  { key: "s10.title", label: "عنوان مرحله", step: "s10", selector: "h3", text: true, placeholder: "ساعات تحویل و تخلیه" },
  { key: "s10.help", label: "متن راهنمای حداقل رزرو", step: "s10", selector: ".wiz-help", text: true },
  { key: "s10.infoTitle", label: "عنوان کادر تحویل ۲۴ ساعته", step: "s10", selector: ".wiz-info strong", text: true },
  { key: "s10.infoText", label: "متن کادر تحویل ۲۴ ساعته", step: "s10", selector: ".wiz-info span", text: true },

  { key: "s11.title", label: "عنوان مرحله", step: "s11", selector: "h3", text: true, placeholder: "اجاره‌بها" },
  { key: "s11.seasons", label: "نام فصل‌های نرخ", step: "s11", selector: ".wiz-season-head span" },

  { key: "s12.title", label: "عنوان مرحله", step: "s12", selector: "h3", text: true, placeholder: "تخفیف رزرو چند روزه" },
  { key: "s12.intro", label: "توضیح مرحله", step: "s12", selector: "> p", text: true },
  { key: "s12.subs", label: "عنوان تخفیف میان‌مدت و بلندمدت", step: "s12", selector: ".wiz-sub" },

  { key: "s13.title", label: "عنوان مرحله", step: "s13", selector: "h3", text: true, placeholder: "امکانات ایمنی" },
  { key: "s13.intro", label: "توضیح مرحله", step: "s13", selector: "> p", text: true },
  { key: "s13.items", label: "متن هر امکان ایمنی", step: "s13", selector: ".wiz-check-text" },

  { key: "s14.title", label: "عنوان مرحله", step: "s14", selector: "h3", text: true, placeholder: "مقررات اقامتگاه" },
  { key: "s14.intro", label: "توضیح مرحله", step: "s14", selector: "> p", text: true },
  { key: "s14.ruleLabels", label: "متن هر مقرره", step: "s14", selector: ".wiz-rule-label" },
  { key: "s14.ruleNotes", label: "توضیح هر مقرره", step: "s14", selector: ".wiz-rule-note" },

  { key: "s15.title", label: "عنوان مرحله", step: "s15", selector: "h3", text: true, placeholder: "مقررات لغو رزرو" },
  { key: "s15.intro", label: "توضیح مرحله", step: "s15", selector: "> p", text: true },
  { key: "s15.policyTitles", label: "عنوان سیاست‌های لغو", step: "s15", selector: ".wiz-cancel-body strong" },
  { key: "s15.policyTexts", label: "متن سیاست‌های لغو", step: "s15", selector: ".wiz-cancel-body span" },

  { key: "foot.progress", label: "متن مرحلهٔ جاری", step: "foot", selector: ".wiz-progress" },
  { key: "foot.prev", label: "دکمهٔ قبلی", step: "foot", selector: ".wiz-footer .btn-outline", text: true },
  { key: "foot.next", label: "دکمهٔ بعدی", step: "foot", selector: ".wiz-footer .btn-dark", text: true },
];

/** متن ویرایش‌شده از پنل، یا متن پیش‌فرض همین ویزارد. */
export function hostText(
  step: HostStepSettings | undefined,
  key: string,
  fallback: string,
): string {
  const own = step?.texts?.[key]?.text;
  if (typeof own === "string" && own.trim() !== "") return own;
  return fallback;
}

const size = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.min(200, Math.round(value)) : 0;

const px = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.min(2400, Math.round(value)) : 0;

const tone = (value: unknown): string =>
  typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : "";

/** استایل درون‌خطی یک متن (برای بخش‌های دلخواه که CSS سراسری به آن‌ها نمی‌رسد). */
export function hostTextStyle(item: HomeTextStyle | undefined): CSSProperties {
  const style: CSSProperties = {};
  const fontSize = size(item?.size);
  if (fontSize) style.fontSize = `${fontSize}px`;
  if (item?.font) style.fontFamily = fontStack(item.font);
  const color = tone(item?.color);
  if (color) style.color = color;
  return style;
}

/** استایل درون‌خطی یک کادر (عرض، طول، گردی گوشه‌ها). */
export function hostBoxStyle(box: HomeBox | undefined): CSSProperties {
  const style: CSSProperties = {};
  const width = px(box?.width);
  const height = px(box?.height);
  const radius = px(box?.radius);
  if (width) style.width = `${width}px`;
  if (height) style.height = `${height}px`;
  if (radius) style.borderRadius = `${radius}px`;
  return style;
}

function selectorFor(row: HostTextRow): string {
  const inner = row.selector.startsWith(">") ? ` ${row.selector}` : ` ${row.selector}`;
  if (row.step === "head" || row.step === "foot") return `.host-wizard${inner}`;
  return `.host-wizard .wiz-body[data-hstep="${row.step}"]${inner}`;
}

function textRules(row: HostTextRow, item: HomeTextStyle | undefined): string[] {
  if (!item) return [];
  if (item.hidden) return [`${selectorFor(row)}{display:none!important}`];

  const decls: string[] = [];
  const fontSize = size(item.size);
  if (fontSize) decls.push(`font-size:${fontSize}px!important`);
  if (item.font) decls.push(`font-family:${fontStack(item.font)}!important`);
  const color = tone(item.color);
  if (color) decls.push(`color:${color}!important`);

  return decls.length ? [`${selectorFor(row)}{${decls.join(";")}}`] : [];
}

/**
 * CSS تنظیمات پنل «میزبان شوید»: متن‌ها، اندازهٔ تصاویر و نقشه.
 * فقط روی همان متن/تصویر مرحلهٔ مربوطه اثر می‌گذارد.
 */
export function buildHostCss(settings?: { hostPage?: HostPageSettings } | null): string {
  const config = settings?.hostPage;
  if (!config?.steps) return "";

  const rules: string[] = [];

  for (const row of HOST_TEXT_ROWS) {
    const item = config.steps[row.step]?.texts?.[row.key];
    rules.push(...textRules(row, item));
  }

  const map = config.steps.s1?.images?.map;
  if (map) {
    const decls: string[] = [];
    const height = px(map.height);
    const width = px(map.width);
    const radius = px(map.radius);
    if (height) decls.push(`height:${height}px!important`);
    if (width) decls.push(`width:${width}px!important`, "max-width:100%!important", "margin-inline:auto!important");
    if (radius) decls.push(`border-radius:${radius}px!important`);
    if (decls.length) rules.push(`.host-wizard .wiz-map{${decls.join(";")}}`);
  }

  const photo = config.steps.s3?.images?.photo;
  if (photo) {
    const decls: string[] = [];
    const width = px(photo.width);
    const height = px(photo.height);
    const radius = px(photo.radius);
    if (width) decls.push(`width:${width}px!important`, "max-width:100%!important");
    if (height) decls.push(`height:${height}px!important`, "aspect-ratio:auto!important");
    if (radius) decls.push(`border-radius:${radius}px!important`);
    if (decls.length) {
      rules.push(`.host-wizard .wiz-photo{${decls.join(";")}}`);
      rules.push(`.host-wizard .wiz-photo img{border-radius:inherit!important}`);
    }
  }

  return rules.join("\n");
}
