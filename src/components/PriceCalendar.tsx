import { useMemo, useState } from "react";
import { DateObject, persian, persian_fa, toDateObject } from "../lib/date";
import { faDigits, money, pricePerNight, toFa } from "../lib/format";
import { Icon } from "./Icons";
import holidays from "../data/holidays.json";

// هم‌خوان با نرخ «شب‌های آخر هفته» در صفحهٔ ویلا (چهارشنبه و پنجشنبه)
// چون ورود ویلاها از بعدازظهر است، شب جمعه با نرخ عادی محاسبه می‌شود.
const WEEKEND_RATE = 1.2;

const isWeekendNight = (jsDay: number) => jsDay === 3 || jsDay === 4;

const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);

const isoOf = (date: DateObject) => date.toDate().toISOString();

const dayStamp = (iso: string) => {
  const d = new Date(iso);
  d.setHours(12, 0, 0, 0);
  return d.getTime();
};

const startOfMonth = (date: DateObject) =>
  new DateObject({
    year: date.year,
    month: date.month.number,
    day: 1,
    calendar: persian,
    locale: persian_fa,
  });

const priceFor = (jsDay: number, perNight: number) =>
  isWeekendNight(jsDay) ? Math.round((perNight * WEEKEND_RATE) / 1000) * 1000 : perNight;

type Cell = {
  date: DateObject;
  key: string;
  ymd: string;
  iso: string;
  stamp: number;
  custom: boolean;
  num: string;
  price: number;
  basePrice: number;
  past: boolean;
  blocked: boolean;
  weekend: boolean;
  holiday: boolean;
  holidayNames: string[];
};

export function PriceCalendar({
  price,
  discount,
  checkIn,
  checkOut,
  onChange,
  minNights,
  extraGuestPrice,
  extraGuestAfter,
  capacity,
  instant = false,
  dense = false,
  blockedDates = [],
  rates,
}: {
  price: number;
  discount?: number;
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
  minNights?: number;
  extraGuestPrice?: number;
  extraGuestAfter?: number;
  capacity?: number;
  /** رزرو فوری؛ روی خانه‌های قابل رزرو آیکون صاعقه نشان داده می‌شود. */
  instant?: boolean;
  dense?: boolean;
  /** تاریخ‌های ISO که رزرو شده یا میزبان بسته است */
  blockedDates?: string[];
  /** نرخ‌های خاص هر روز که میزبان تعیین کرده است: YYYY-MM-DD → تومان */
  rates?: Record<string, number>;
}) {
  const perNight = pricePerNight(price, discount);
  // پیش‌فرض سرور ۱ شب است؛ پیش‌تر UI حداقل ۲ شب نشان می‌داد و با ثبت رزرو نمی‌خواند.
  const minStay = Math.max(1, minNights ?? 1);
  const extraAfter = Math.max(1, extraGuestAfter ?? capacity ?? 1);
  const extraPrice = extraGuestPrice && extraGuestPrice > 0 ? extraGuestPrice : 0;

  const [showGuide, setShowGuide] = useState(false);
  const [view, setView] = useState(() =>
    startOfMonth(checkIn ? toDateObject(checkIn) : new DateObject({ calendar: persian, locale: persian_fa })),
  );

  const today = new DateObject({ calendar: persian, locale: persian_fa });
  const todayKey = `${today.year}-${pad2(today.month.number)}-${pad2(today.day)}`;
  const todayStamp = dayStamp(today.toDate().toISOString());

  const blockedStamps = useMemo(() => {
    const set = new Set<number>();
    blockedDates.forEach((iso) => {
      if (iso) set.add(dayStamp(iso));
    });
    return set;
  }, [blockedDates]);

  const cells = useMemo<(Cell | null)[]>(() => {
    const first = startOfMonth(view);
    const list: (Cell | null)[] = [];

    for (let i = 0; i < first.weekDay.index; i += 1) list.push(null);

    for (let day = 1; day <= first.month.length; day += 1) {
      const date = new DateObject({
        year: first.year,
        month: first.month.number,
        day,
        calendar: persian,
        locale: persian_fa,
      });
      const jsDay = date.toDate().getDay();
      const key = `${date.year}-${pad2(date.month.number)}-${pad2(date.day)}`;
      const names = (holidays as Record<string, string[]>)[key];
      const holidayNames = Array.isArray(names) ? names : [];
      const jsDate = date.toDate();
      const ymd = `${jsDate.getFullYear()}-${pad2(jsDate.getMonth() + 1)}-${pad2(jsDate.getDate())}`;
      const customPrice = rates?.[ymd];
      const hasCustom = Boolean(customPrice && customPrice > 0);
      const base = priceFor(jsDay, price);
      list.push({
        date,
        key,
        ymd,
        iso: isoOf(date),
        stamp: dayStamp(isoOf(date)),
        custom: hasCustom,
        num: toFa(date.day),
        price: hasCustom ? Number(customPrice) : priceFor(jsDay, perNight),
        basePrice: base,
        past: dayStamp(isoOf(date)) < todayStamp,
        blocked: blockedStamps.has(dayStamp(isoOf(date))),
        weekend: isWeekendNight(jsDay),
        holiday: holidayNames.length > 0 || jsDay === 5,
        holidayNames,
      });
    }

    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [view, perNight, price, todayStamp, blockedStamps, rates]);

  const startStamp = checkIn ? dayStamp(checkIn) : null;
  const endStamp = checkOut ? dayStamp(checkOut) : null;

  const blockedInRange = (from: string, to: string) => {
    const a = dayStamp(from);
    const b = dayStamp(to);
    for (const stamp of blockedStamps) {
      if (stamp >= a && stamp < b) return true;
    }
    return false;
  };

  const pick = (cell: Cell) => {
    if (cell.past || cell.blocked) return;
    if (!checkIn || (checkIn && checkOut)) {
      onChange(cell.iso, "");
      return;
    }
    if (cell.stamp <= dayStamp(checkIn) || blockedInRange(checkIn, cell.iso)) {
      onChange(cell.iso, "");
      return;
    }
    onChange(checkIn, cell.iso);
  };

  return (
    <div className={`price-calendar ${dense ? "is-dense" : ""}`}>
      <div className="pc-top">
        <button
          type="button"
          className="pc-nav"
          aria-label="ماه بعد"
          onClick={() => setView((v) => startOfMonth(v).add(1, "month"))}
        >
          <Icon name="chevron" size={18} />
        </button>
        <div className="pc-title">
          <strong>
            {view.month.name} {faDigits(view.year)}
          </strong>
          <span>نرخ هر شب</span>
        </div>
        <button
          type="button"
          className="pc-nav"
          aria-label="ماه قبل"
          onClick={() => setView((v) => startOfMonth(v).subtract(1, "month"))}
        >
          <Icon name="chevronLeft" size={18} />
        </button>
      </div>

      <div className="pc-scroll">
        <div className="pc-week">
          {WEEKDAYS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div className="pc-grid">
        {cells.map((cell, index) =>
          cell ? (
            <button
              type="button"
              key={cell.key}
              className={[
                "pc-day",
                cell.past ? "is-past" : "",
                cell.weekend ? "is-weekend" : "",
                cell.holiday ? "is-holiday" : "",
                cell.blocked ? "is-blocked" : "",
                cell.custom ? "is-custom" : "",
                cell.key === todayKey ? "is-today" : "",
                startStamp !== null && cell.stamp === startStamp ? "is-start" : "",
                endStamp !== null && cell.stamp === endStamp ? "is-end" : "",
                startStamp !== null && endStamp !== null && cell.stamp > startStamp && cell.stamp < endStamp
                  ? "is-between"
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
              disabled={cell.past || cell.blocked}
              onClick={() => pick(cell)}
              title={cell.blocked ? "این روز رزرو یا بسته شده است" : cell.holidayNames.length ? cell.holidayNames.join("، ") : undefined}
            >
              {instant && !cell.past && !cell.blocked && (
                <span className="pc-bolt" aria-hidden="true">
                  <Icon name="bolt" size={11} filled />
                </span>
              )}
              <span className="pc-num">{cell.num}</span>
              {!cell.past && !cell.blocked && (
                <span className="pc-prices">
                  {cell.basePrice > cell.price && (
                    <s className="pc-price-old">{toFa(cell.basePrice)}</s>
                  )}
                  <span className="pc-price">{toFa(cell.price)}</span>
                </span>
              )}
              {cell.blocked && <span className="pc-blocked">رزرو</span>}
            </button>
          ) : (
            <span className="pc-day pc-day-empty" key={`empty-${index}`} />
          ),
          )}
        </div>
      </div>

      <div className="pc-actions">
        <button
          type="button"
          className="pc-btn pc-btn-guide"
          aria-expanded={showGuide}
          onClick={() => setShowGuide((s) => !s)}
        >
          <Icon name="help" size={15} /> راهنمای تقویم
        </button>
        <button
          type="button"
          className="pc-btn pc-btn-clear"
          aria-label="پاک کردن تاریخ‌ها"
          onClick={() => onChange("", "")}
        >
          <span className="pc-clear-badge" aria-hidden="true">
            <Icon name="headset" size={14} />
          </span>
          <span className="pc-clear-text">پاک</span>
          <Icon name="trash" size={15} />
        </button>
      </div>

      {showGuide && (
        <div className="pc-guide">
          <span>
            <i style={{ background: "var(--yellow)" }} /> روزهای انتخاب‌شده
          </span>
          <span>
            <i style={{ background: "#fff6f6", border: "1px solid #f4cccc" }} /> تعطیلات رسمی (قرمز)
          </span>
          <span>
            <i style={{ background: "#fffdf3", border: "1px solid var(--line)" }} /> پنجشنبه و جمعه
          </span>
          <span>روی روز ورود و سپس روز خروج بزنید.</span>
        </div>
      )}

      <div className="pc-info">
        <div className="pc-info-row pc-info-note">
          <span>ارقام به تومان می‌باشند</span>
        </div>
        <div className="pc-info-row">
          <span>نرخ هر نفر اضافه</span>
          <strong>
            {extraPrice
              ? `${money(extraPrice)} / بیشتر از ${toFa(extraAfter)} نفر`
              : `رایگان تا ظرفیت ${toFa(extraAfter)} نفر`}
          </strong>
        </div>
        <div className="pc-info-row">
          <span>حداقل اقامت</span>
          <strong>{toFa(minStay)} شب</strong>
        </div>
      </div>
    </div>
  );
}
