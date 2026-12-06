import { useEffect, useState } from "react";
import { PriceCalendar } from "./PriceCalendar";
import { Icon } from "./Icons";
import { faDate } from "../lib/date";
import { COMMISSION_RATE, faDigits, money, nightsBetween, nightlyPrices, rangeTotals, toFa } from "../lib/format";

type Props = {
  open: boolean;
  onClose: () => void;
  price: number;
  discount?: number;
  capacity: number;
  minNights?: number;
  extraGuestPrice?: number;
  extraGuestAfter?: number;
  checkIn: string;
  checkOut: string;
  guests: number;
  onDatesChange: (checkIn: string, checkOut: string) => void;
  onGuestsChange: (guests: number) => void;
  onConfirm: () => void;
  blockedDates?: string[];
  rates?: Record<string, number>;
};

export function BookingSheet({
  open,
  onClose,
  price,
  discount,
  capacity,
  minNights,
  extraGuestPrice,
  extraGuestAfter,
  checkIn,
  checkOut,
  guests,
  onDatesChange,
  onGuestsChange,
  onConfirm,
  blockedDates = [],
  rates,
}: Props) {
  const [pane, setPane] = useState<"trip" | "guests">("trip");
  const [openCalendar, setOpenCalendar] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setPane("trip");
    setError("");
    setOpenCalendar(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("bsheet-lock");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("bsheet-lock");
    };
    // فقط با باز/بسته شدن برگه اجرا شود؛ تغییر تاریخ‌ها نباید آن را ریست کند.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const bill = rangeTotals(nightlyPrices(price, discount, checkIn, checkOut, rates));
  const extraAfter = Math.max(1, extraGuestAfter ?? capacity);
  const extraRate = extraGuestPrice && extraGuestPrice > 0 ? extraGuestPrice : 0;
  const extraGuests = extraRate > 0 ? Math.max(0, guests - extraAfter) : 0;
  const extraFee = extraGuests * extraRate;
  // هزینهٔ نفر اضافه هم به اجاره‌بها (سهم میزبان) اضافه می‌شود و کارمزد از آن گرفته می‌شود.
  const rentTotal = bill.rent + extraFee;
  const commissionTotal = Math.round((rentTotal * COMMISSION_RATE) / 1000) * 1000;
  // اگر میزبان نرخ مهمان اضافه نگذاشته، سرور بیش از ظرفیت را نمی‌پذیرد؛ UI هم همان سقف را نشان دهد.
  const maxGuests = capacity + (extraRate > 0 ? 4 : 0);
  const ready = nights > 0 && guests > 0;

  const submit = () => {
    if (!checkIn || !checkOut || nights < 1) {
      setError("اول تاریخ ورود و خروج را انتخاب کنید.");
      setPane("trip");
      setOpenCalendar(true);
      return;
    }
    onConfirm();
  };

  return (
    <div className="bsheet" role="dialog" aria-modal="true" aria-label="درخواست رزرو">
      <button type="button" className="bsheet-backdrop" aria-label="بستن" onClick={onClose} />
      <div className="bsheet-panel">
        <div className="bsheet-head">
          <button
            type="button"
            className="bsheet-close"
            aria-label={pane === "guests" ? "بازگشت" : "بستن"}
            onClick={pane === "guests" ? () => setPane("trip") : onClose}
          >
            <Icon name={pane === "guests" ? "chevronLeft" : "close"} size={20} />
          </button>
          <strong>{pane === "guests" ? "تعداد نفرات" : "تاریخ سفر"}</strong>
          <span className="bsheet-head-spacer" />
        </div>

        {pane === "guests" ? (
          <div className="bsheet-body">
            <ul className="bsheet-guests">
              {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => (
                <li key={n}>
                  <button
                    type="button"
                    className={`bsheet-guest ${guests === n ? "is-active" : ""}`}
                    onClick={() => {
                      onGuestsChange(n);
                      setError("");
                      setPane("trip");
                    }}
                  >
                    <span>
                      {n <= capacity
                        ? `${faDigits(n)} نفر`
                        : `${faDigits(capacity)} نفر + ${faDigits(n - capacity)} نفر اضافه`}
                    </span>
                    {guests === n && <Icon name="check" size={18} />}
                  </button>
                </li>
              ))}
            </ul>
            <p className="bsheet-hint">تا ۱ کودک زیر ۵ سال در صورتحساب لحاظ نمی‌گردد.</p>
          </div>
        ) : (
          <div className="bsheet-body">
            <div className="bsheet-dates">
              <button
                type="button"
                className={`bsheet-date ${openCalendar ? "is-active" : ""} ${checkIn ? "has-value" : ""}`}
                onClick={() => setOpenCalendar(true)}
              >
                <span className="bsheet-date-label">ورود</span>
                <span className="bsheet-date-value">
                  {checkIn ? faDate(checkIn, "D MMMM YYYY") : "تاریخ ورود"}
                </span>
              </button>
              <button
                type="button"
                className={`bsheet-date ${checkOut ? "has-value" : ""}`}
                onClick={() => setOpenCalendar(true)}
              >
                <span className="bsheet-date-label">خروج</span>
                <span className="bsheet-date-value">
                  {checkOut ? faDate(checkOut, "D MMMM YYYY") : "تاریخ خروج"}
                </span>
              </button>
            </div>

            {openCalendar && (
              <PriceCalendar
                dense
                price={price}
                discount={discount}
                minNights={minNights}
                extraGuestPrice={extraGuestPrice}
                extraGuestAfter={extraAfter}
                capacity={capacity}
                blockedDates={blockedDates}
                rates={rates}
                checkIn={checkIn}
                checkOut={checkOut}
                onChange={(a, b) => {
                  onDatesChange(a, b);
                  setError("");
                  if (a && b) setOpenCalendar(false);
                }}
              />
            )}

            <div className="bsheet-guests-field">
              <span className="bsheet-date-label">تعداد نفرات</span>
              <button type="button" className="bsheet-select" onClick={() => setPane("guests")}>
                <span className={guests > 0 ? "" : "is-placeholder"}>
                  {guests > 0 ? `${faDigits(guests)} نفر` : "تعداد نفرات را مشخص کنید"}
                </span>
                <Icon name="chevron" size={18} />
              </button>
              <p className="bsheet-hint">تا ۱ کودک زیر ۵ سال در صورتحساب لحاظ نمی‌گردد.</p>
            </div>

            {ready && (
              <div className="bsheet-bill">
                <div className="bsheet-bill-row">
                  <span>
                    {toFa(nights)} شب (میانگین هر شب {money(bill.perNight)})
                  </span>
                  <span>{money(bill.rent)}</span>
                </div>
                {extraFee > 0 && (
                  <div className="bsheet-bill-row">
                    <span>هزینهٔ {faDigits(extraGuests)} مهمان اضافه</span>
                    <span>{money(extraFee)}</span>
                  </div>
                )}
                <div className="bsheet-bill-row is-strong">
                  <span>اجاره‌بها - {toFa(nights)} شب (پرداخت به میزبان)</span>
                  <span>{money(rentTotal)}</span>
                </div>
                <div className="bsheet-bill-row">
                  <span className="bsheet-bill-label">
                    کارمزد سایت (۷٪) - پس از تأیید میزبان
                    <Icon name="info" size={14} />
                  </span>
                  <span>{money(commissionTotal)}</span>
                </div>
                <div className="bsheet-bill-total">
                  <span>جمع کل (اجاره + کارمزد سایت)</span>
                  <span>{money(rentTotal + commissionTotal)}</span>
                </div>
              </div>
            )}

            {error && <p className="bsheet-error">{error}</p>}

            <button type="button" className="btn btn-primary bsheet-submit" onClick={submit}>
              ثبت درخواست رزرو (رایگان)
            </button>
            <p className="bsheet-chat">
              <Icon name="chat" size={16} /> با امکان چت آنلاین با میزبان
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
