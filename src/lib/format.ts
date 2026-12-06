const faNum = new Intl.NumberFormat("fa-IR");

export const toFa = (n: number): string => faNum.format(n);

export const money = (n: number): string => `${toFa(Math.round(n))} تومان`;

export const shortMoney = (n: number): string => {
  if (n >= 1_000_000) return `${toFa(Math.round(n / 100_000) / 10)} میلیون`;
  return toFa(n);
};

/** ارقام فارسی/عربی را به لاتین تبدیل می‌کند تا اعتبارسنجی و ارسال درست باشد. */
export const toEnDigits = (value: string): string =>
  String(value)
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

export const faDigits = (s: string | number): string =>
  String(s).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

export const nightsBetween = (checkIn: string, checkOut: string): number => {
  const a = new Date(checkIn).setHours(12, 0, 0, 0);
  const b = new Date(checkOut).setHours(12, 0, 0, 0);
  return Math.max(0, Math.round((b - a) / 86_400_000));
};

export const pricePerNight = (price: number, discount?: number) =>
  discount ? Math.round((price * (100 - discount)) / 100 / 1000) * 1000 : price;

/** سهم سایت: ۷٪ کل اجاره‌بها که مهمان پس از تأیید میزبان پرداخت می‌کند. */
export const COMMISSION_RATE = 0.07;

export const totals = (base: number, discount: number | undefined, nights: number) => {
  const perNight = pricePerNight(base, discount);
  const rent = perNight * nights;
  const commission = Math.round((rent * COMMISSION_RATE) / 1000) * 1000;
  return { perNight, rent, commission, grand: rent + commission };
};

/**
 * تنها بخش تاریخ (YYYY-MM-DD) را از یک تاریخ کامل یا ISO برمی‌گرداند.
 * تقویم تاریخ‌ها را به صورت ISO کامل (با ساعت) ذخیره می‌کند؛ پیش از این
 * چسباندن «T12:00:00» به آن تاریخ نامعتبر می‌شد و نرخ شب‌ها صفر می‌ماند.
 */
export const isoDay = (value: string): string => {
  const text = String(value ?? "").trim();
  const plain = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (plain) return text;
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return "";
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${parsed.getFullYear()}-${month}-${day}`;
};

/** نرخ یک شب با نرخ خاص میزبان یا نرخ پایه/آخر هفته. */
export const nightlyRateFor = (
  price: number,
  discount: number | undefined,
  iso: string,
  rates?: Record<string, number>,
): number => {
  const key = isoDay(iso) || iso;
  const custom = rates?.[key];
  if (custom && custom > 0) return custom;
  const base = pricePerNight(price, discount);
  const jsDay = new Date(`${key}T12:00:00`).getDay();
  return jsDay === 3 || jsDay === 4 ? Math.round((base * 1.2) / 1000) * 1000 : base;
};

/** فهرست نرخ شب‌های یک بازه؛ شب خروج محاسبه نمی‌شود. */
export const nightlyPrices = (
  price: number,
  discount: number | undefined,
  checkIn: string,
  checkOut: string,
  rates?: Record<string, number>,
): { date: string; price: number }[] => {
  const from = isoDay(checkIn);
  const to = isoDay(checkOut);
  if (!from || !to) return [];
  const list: { date: string; price: number }[] = [];
  const start = new Date(`${from}T12:00:00`);
  const end = new Date(`${to}T12:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return [];
  for (let d = start; d < end; d = new Date(d.getTime() + 86_400_000)) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    list.push({ date: iso, price: nightlyRateFor(price, discount, iso, rates) });
  }
  return list;
};

export const rangeTotals = (nights: { price: number }[]) => {
  const rent = nights.reduce((sum, night) => sum + night.price, 0);
  const commission = Math.round((rent * COMMISSION_RATE) / 1000) * 1000;
  const perNight = nights.length ? Math.round(rent / nights.length) : 0;
  return { perNight, rent, commission, grand: rent + commission };
};
