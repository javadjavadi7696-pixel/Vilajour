import { useMemo, useState } from "react";
import { HostShell } from "../../components/HostShell";
import { HostAuthGate } from "../../components/HostAuthGate";
import { ApiError, apiPost } from "../../lib/api";
import { DateObject, persian, persian_fa } from "../../lib/date";
import { datesBetween, useHostOverview } from "../../lib/hostData";
import { faDigits, nightlyRateFor, toFa } from "../../lib/format";

const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);

const ymdOf = (date: DateObject) => {
  const js = date.toDate();
  return `${js.getFullYear()}-${pad2(js.getMonth() + 1)}-${pad2(js.getDate())}`;
};

const startOfMonth = (date: DateObject) =>
  new DateObject({
    year: date.year,
    month: date.month.number,
    day: 1,
    calendar: persian,
    locale: persian_fa,
  });

export function HostCalendar() {
  const { data, loading, user, refresh } = useHostOverview();
  const [villaId, setVillaId] = useState("");
  const [view, setView] = useState(() => startOfMonth(new DateObject({ calendar: persian, locale: persian_fa })));
  const [selected, setSelected] = useState<string[]>([]);
  const [priceDraft, setPriceDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const activeVilla = data.listings.find((l) => l.id === villaId) ?? data.listings[0];
  const rates = (activeVilla && data.rates[activeVilla.id]) || {};

  const flash = (msg: string) => {
    setNotice(msg);
    setError("");
    window.setTimeout(() => setNotice(""), 3000);
  };

  const booked = useMemo(() => {
    const set = new Set<string>();
    data.reservations.forEach((b) => {
      datesBetween(b.checkIn, b.checkOut).forEach((d) => {
        if (d !== b.checkOut) set.add(d);
      });
    });
    return set;
  }, [data.reservations]);

  const pending = useMemo(() => {
    const set = new Set<string>();
    data.requests.forEach((b) => {
      datesBetween(b.checkIn, b.checkOut).forEach((d) => {
        if (d !== b.checkOut) set.add(d);
      });
    });
    return set;
  }, [data.requests]);

  const blocked = useMemo(() => new Set(activeVilla ? data.blocks[activeVilla.id] ?? [] : []), [activeVilla, data.blocks]);

  const today = new DateObject({ calendar: persian, locale: persian_fa });
  const todayKey = ymdOf(today);

  const cells = useMemo<(DateObject | null)[]>(() => {
    const first = startOfMonth(view);
    const list: (DateObject | null)[] = [];
    for (let i = 0; i < first.weekDay.index; i += 1) list.push(null);
    for (let day = 1; day <= first.month.length; day += 1) {
      list.push(new DateObject({ year: first.year, month: first.month.number, day, calendar: persian, locale: persian_fa }));
    }
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [view]);

  const toggle = (key: string, disabled: boolean) => {
    if (disabled) return;
    setError("");
    setSelected((current) => {
      const next = current.includes(key) ? current.filter((d) => d !== key) : [...current, key];
      if (!current.includes(key)) {
        const existing = rates[key];
        if (existing) setPriceDraft(String(existing));
      }
      return next;
    });
  };

  const run = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true);
    setError("");
    try {
      await action();
      await refresh();
      setSelected([]);
      setPriceDraft("");
      flash(message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "انجام این تغییر ممکن نشد.");
    } finally {
      setBusy(false);
    }
  };

  const savePrices = () => {
    if (!activeVilla) return;
    const price = Number(priceDraft.replace(/\D/g, ""));
    if (!selected.length) {
      setError("اول روزهای موردنظر را در تقویم انتخاب کنید.");
      return;
    }
    if (price < 10000) {
      setError("قیمت هر شب را درست وارد کنید (حداقل ۱۰٬۰۰۰ تومان).");
      return;
    }
    const payload: Record<string, number> = {};
    selected.forEach((date) => {
      payload[date] = price;
    });
    void run(() => apiPost("host_rates_save", { villaId: activeVilla.id, rates: payload }), "قیمت روزهای انتخاب‌شده ذخیره شد.");
  };

  const clearPrices = () => {
    if (!activeVilla || !selected.length) {
      setError("اول روزهای موردنظر را انتخاب کنید.");
      return;
    }
    const payload: Record<string, number> = {};
    selected.forEach((date) => {
      payload[date] = 0;
    });
    void run(() => apiPost("host_rates_save", { villaId: activeVilla.id, rates: payload }), "قیمت خاص این روزها حذف شد.");
  };

  const blockDays = (mode: "add" | "remove") => {
    if (!activeVilla || !selected.length) {
      setError("اول روزهای موردنظر را انتخاب کنید.");
      return;
    }
    void run(
      () => apiPost("host_block", { villaId: activeVilla.id, dates: selected, mode }),
      mode === "add" ? "این روزها بسته شدند." : "این روزها آزاد شدند.",
    );
  };

  const selectedLabel = selected.length ? `${faDigits(selected.length)} روز انتخاب شده` : "روزی انتخاب نشده";

  return (
    <HostShell title="تقویم و قیمت‌ها" active="calendar">
      {notice && <p className="hp-toast">{notice}</p>}
      {error && <p className="hp-toast is-error">{error}</p>}

      {!user ? (
        <HostAuthGate title="تقویم اقامتگاه" text="برای مدیریت نرخ روزها و بستن تاریخ‌ها وارد حساب کاربری شوید." />
      ) : loading ? (
        <p className="hp-sec-desc">در حال دریافت تقویم…</p>
      ) : data.listings.length === 0 ? (
        <p className="hp-sec-desc">هنوز اقامتگاهی ثبت نکرده‌اید.</p>
      ) : (
        <div className="hp-cal">
          <div className="hp-cal-top">
            <select
              className="input hp-cal-villa"
              value={activeVilla?.id ?? ""}
              onChange={(e) => {
                setVillaId(e.target.value);
                setSelected([]);
              }}
            >
              {data.listings.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} — {l.city}
                </option>
              ))}
            </select>
            <div className="hp-cal-nav">
              <button type="button" className="hp-outline-btn" onClick={() => setView((v) => startOfMonth(v).subtract(1, "month"))}>
                ماه قبل
              </button>
              <strong>
                {view.month.name} {faDigits(view.year)}
              </strong>
              <button type="button" className="hp-outline-btn" onClick={() => setView((v) => startOfMonth(v).add(1, "month"))}>
                ماه بعد
              </button>
            </div>
          </div>

          <div className="hp-cal-week">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="hp-cal-grid">
            {cells.map((date, index) => {
              if (!date) return <span key={`empty-${index}`} className="hp-cal-day is-empty" />;
              const key = ymdOf(date);
              const past = key < todayKey;
              const isBooked = booked.has(key);
              const isPending = !isBooked && pending.has(key);
              const isBlocked = blocked.has(key);
              const custom = rates[key];
              const price = activeVilla ? nightlyRateFor(activeVilla.price, activeVilla.discount, key, rates) : 0;
              const isSelected = selected.includes(key);
              return (
                <button
                  type="button"
                  key={key}
                  className={[
                    "hp-cal-day",
                    past ? "is-past" : "",
                    isSelected ? "is-selected" : "",
                    isBooked ? "is-booked" : "",
                    isPending ? "is-pending" : "",
                    isBlocked ? "is-blocked" : "",
                    custom ? "is-custom" : "",
                    key === todayKey ? "is-today" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  disabled={past || isBooked}
                  onClick={() => toggle(key, past || isBooked)}
                  title={isBooked ? "رزرو تأییدشده" : isPending ? "درخواست در انتظار" : isBlocked ? "بسته‌شده توسط شما" : undefined}
                >
                  <span className="hp-cal-num">{toFa(date.day)}</span>
                  {!past && !isBooked && (
                    <span className="hp-cal-price">
                      {custom ? <b>{toFa(custom)}</b> : toFa(price)}
                    </span>
                  )}
                  {isBooked && <span className="hp-cal-tag">رزرو</span>}
                  {isPending && <span className="hp-cal-tag is-pending">در انتظار</span>}
                  {isBlocked && <span className="hp-cal-tag is-blocked">بسته</span>}
                </button>
              );
            })}
          </div>

          <div className="hp-cal-legend">
            <span><i className="is-custom" /> نرخ خاص</span>
            <span><i className="is-booked" /> رزرو تأییدشده</span>
            <span><i className="is-pending" /> در انتظار تأیید</span>
            <span><i className="is-blocked" /> بسته‌شده</span>
          </div>

          <div className="hp-card hp-cal-editor">
            <h3 className="hp-card-title">ویرایش روزهای انتخاب‌شده</h3>
            <p className="hp-sec-desc">{selectedLabel} — روی روزها بزنید تا انتخاب یا حذف شوند.</p>
            <div className="hp-cal-actions">
              <label className="input-label hp-cal-price-input">
                قیمت هر شب (تومان)
                <input
                  className="input"
                  inputMode="numeric"
                  value={priceDraft}
                  onChange={(e) => setPriceDraft(e.target.value)}
                  placeholder="مثلاً ۴٬۵۰۰٬۰۰۰"
                />
              </label>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={savePrices}>
                ذخیرهٔ قیمت
              </button>
              <button type="button" className="btn btn-outline" disabled={busy} onClick={clearPrices}>
                حذف قیمت خاص
              </button>
              <button type="button" className="btn btn-outline" disabled={busy} onClick={() => blockDays("add")}>
                بستن روزها
              </button>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => blockDays("remove")}>
                آزاد کردن
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setSelected([])}>
                لغو انتخاب
              </button>
            </div>
            <p className="hp-count-note">
              نرخ پایهٔ این اقامتگاه {toFa(activeVilla?.price ?? 0)} تومان است؛ چهارشنبه و پنجشنبه ۲۰٪ بیشتر محاسبه می‌شود.
              نرخ‌های خاص روی صفحهٔ ویلا و مبلغ نهایی رزرو اعمال می‌شوند.
            </p>
          </div>
        </div>
      )}
    </HostShell>
  );
}
