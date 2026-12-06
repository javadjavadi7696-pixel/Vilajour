import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

/**
 * تاریخ‌های «YYYY-MM-DD» باید به وقت محلی خوانده شوند، نه UTC؛
 * وگرنه برای کاربران غرب UTC یک روز عقب نمایش داده می‌شوند.
 */
export const parseDate = (iso: string): Date => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
  }
  return new Date(iso);
};

export const faDate = (iso: string, format = "D MMMM YYYY"): string => {
  if (!iso) return "";
  return new DateObject({ date: parseDate(iso), calendar: persian, locale: persian_fa }).format(format);
};

export const faDateShort = (iso: string): string => faDate(iso, "D MMMM");

export const toDateObject = (iso: string) =>
  new DateObject({ date: parseDate(iso), calendar: persian, locale: persian_fa });

export { persian, persian_fa, DateObject };
