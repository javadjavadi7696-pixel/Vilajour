import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useData } from "../lib/data";
import { DateRange, GuestsField } from "../components/SearchBox";
import { Icon } from "../components/Icons";
import { useStore } from "../lib/store";
import { faDate } from "../lib/date";
import { faDigits, money, nightsBetween, toEnDigits, toFa, totals } from "../lib/format";
import { ApiError, apiGet, apiPost } from "../lib/api";
import { policyInfo } from "../lib/policy";
import type { Booking } from "../lib/store";

const STAGES = ["اطلاعات رزرو", "مقررات", "ثبت رزرو"] as const;

export function Checkout() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { addBooking, user } = useStore();
  const data = useData();
  const villa = data.villas.find((v) => v.id === id);

  const [stage, setStage] = useState(0);
  const [editing, setEditing] = useState(false);
  const [checkIn, setCheckIn] = useState(params.get("in") ?? "");
  const [checkOut, setCheckOut] = useState(params.get("out") ?? "");
  const [guests, setGuests] = useState(Number(params.get("guests") ?? 2));
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [note, setNote] = useState("");
  const [showGuest, setShowGuest] = useState(!user?.name || !user?.phone);
  // اجاره به میزبان پرداخت می‌شود: یا واریز به شبای او یا در محل.
  const [payment, setPayment] = useState<"transfer" | "onsite">("onsite");
  const [canTransfer, setCanTransfer] = useState(false);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [quote, setQuote] = useState<{
    perNight: number;
    rent: number;
    commission: number;
    total: number;
    extraGuest?: number;
    extraGuests?: number;
  } | null>(null);

  const nights = useMemo(
    () => (checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0),
    [checkIn, checkOut],
  );

  // مبلغ نمایشی از سرور گرفته می‌شود تا با مبلغ ثبت‌شده یکی باشد.
  // این هوک‌ها باید پیش از بازگشت شرطی اجرا شوند؛ وگرنه ترتیب هوک‌ها می‌شکند.
  useEffect(() => {
    setQuote(null);
    if (!villa || nights < 1) return;
    let alive = true;
    apiGet<{ amount: { perNight: number; rent: number; commission: number; total: number; extraGuest?: number; extraGuests?: number; breakdown?: { date: string; price: number }[] } }>(
      `quote&villaId=${encodeURIComponent(villa.id)}&nights=${nights}&guests=${guests}&checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`,
    )
      .then((result) => {
        if (alive && result.amount) setQuote(result.amount);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [villa?.id, nights, guests, checkIn, checkOut]);

  // تنها می‌دانیم میزبان شبا دارد یا نه؛ خود شماره پس از ثبت رزرو در صفحهٔ رزرو دیده می‌شود.
  useEffect(() => {
    if (!villa) return;
    let alive = true;
    apiGet<{ hasHostIban?: boolean; hostIban?: string }>(`payment_info&villaId=${encodeURIComponent(villa.id)}`)
      .then((result) => {
        if (!alive) return;
        const available = Boolean(result.hasHostIban || (result.hostIban ?? "").trim());
        setCanTransfer(available);
        if (available) setPayment("transfer");
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [villa?.id]);

  if (!villa) {
    return (
      <div className="container empty-state page-pad">
        <Icon name="home" size={30} />
        <h3>این اقامتگاه پیدا نشد</h3>
        <Link to="/search" className="btn btn-primary">
          بازگشت به جست‌وجو
        </Link>
      </div>
    );
  }

  const bill = totals(villa.price, villa.discount, Math.max(nights, 1));

  const commission = quote?.commission ?? bill.commission;
  const rentAmount = quote?.rent ?? bill.rent;
  const shown = {
    perNight: quote?.perNight ?? bill.perNight,
    rent: rentAmount,
    commission,
    total: rentAmount + commission,
    extraGuest: quote?.extraGuest ?? 0,
    extraGuests: quote?.extraGuests ?? 0,
  };
  const policy = policyInfo(villa.cancellationPolicy);

  const goStage = (next: number) => {
    setError("");
    setStage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validateTrip = () => {
    if (!checkIn || !checkOut || nights < 1) {
      setError("تاریخ ورود و خروج را انتخاب کنید.");
      return false;
    }
    return true;
  };

  const validateGuest = () => {
    if (name.trim().length < 3) {
      setShowGuest(true);
      setError("نام و نام خانوادگی مهمان اصلی را کامل وارد کنید.");
      return false;
    }
    if (!/^09\d{9}$/.test(toEnDigits(phone).replace(/\s|-/g, ""))) {
      setShowGuest(true);
      setError("شماره موبایل معتبر وارد کنید (مثال: ۰۹۱۲۳۴۵۶۷۸۹).");
      return false;
    }
    return true;
  };

  const nextFromInfo = () => {
    if (!validateTrip() || !validateGuest()) return;
    goStage(1);
  };

  const submit = async () => {
    if (!validateTrip() || !validateGuest()) {
      goStage(0);
      return;
    }
    if (!agree) {
      setError("پذیرش قوانین اقامتگاه و سیاست لغو رزرو الزامی است.");
      return;
    }

    setError("");
    setSubmitting(true);

    const draft: Booking = {
      code: "",
      villaId: villa.id,
      villaTitle: villa.name,
      city: villa.city,
      image: villa.images[0],
      checkIn,
      checkOut,
      nights,
      guests,
      total: shown.rent,
      rent: shown.rent,
      commission: shown.commission,
      name: name.trim(),
      phone: toEnDigits(phone).replace(/\s|-/g, ""),
      note,
      payment,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    try {
      // ثبت واقعی روی سرور: درخواست با وضعیت «در انتظار تأیید میزبان» ذخیره می‌شود.
      const result = await apiPost<{ code: string; token?: string; booking: Booking }>("booking", draft);
      const saved: Booking = {
        ...(result.booking ?? { ...draft, code: result.code ?? "" }),
        accessToken: result.token,
      };
      addBooking(saved);
      navigate(`/confirmation/${saved.code}${result.token ? `#t=${result.token}` : ""}`);
    } catch (err) {
      setSubmitting(false);
      setError(
        err instanceof ApiError
          ? err.message
          : "ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.",
      );
    }
  };

  return (
    <div className="container booking-page">
      <div className="steps">
        {STAGES.map((label, index) => (
          <span key={label} className={`step ${index === stage ? "active" : ""} ${index < stage ? "done" : ""}`}>
            {index < stage ? <Icon name="check" size={13} /> : null} {toFa(index + 1)}. {label}
          </span>
        ))}
      </div>

      <div className="booking-layout">
        <div>
          <section className="panel checkout-villa">
            <img src={villa.images[0]} alt={villa.name} />
            <div>
              <span className="card-type">{villa.type}</span>
              <h2>{villa.name}</h2>
              <p className="checkout-villa-meta">
                <Icon name="pin" size={13} />
                {villa.area ? `${villa.area}، ` : ""}{villa.city} · {villa.province}
              </p>
            </div>
          </section>

          {stage === 0 && (
            <>
              <section className="panel">
                <div className="booking-sum-head">
                  <h2>اطلاعات رزرو</h2>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setEditing((value) => !value)}
                  >
                    <Icon name="pencil" size={15} /> {editing ? "بستن ویرایش" : "ویرایش"}
                  </button>
                </div>

                <div className="booking-trip">
                  <div className="booking-trip-date">
                    <span>ورود</span>
                    <strong>{checkIn ? faDate(checkIn, "D MMMM YYYY") : "انتخاب نشده"}</strong>
                  </div>
                  <span className="booking-trip-arrow" aria-hidden="true">
                    <Icon name="chevronLeft" size={16} />
                  </span>
                  <div className="booking-trip-date">
                    <span>خروج</span>
                    <strong>{checkOut ? faDate(checkOut, "D MMMM YYYY") : "انتخاب نشده"}</strong>
                  </div>
                </div>
                <p className="booking-trip-meta">
                  {guests > 0 ? `${faDigits(guests)} نفر` : "تعداد نفرات"} به مدت{" "}
                  {nights > 0 ? `${toFa(nights)} شب` : "—"}
                </p>

                {editing && (
                  <div className="panel-fields booking-edit-fields">
                    <DateRange
                      checkIn={checkIn}
                      checkOut={checkOut}
                      onChange={(a, b) => {
                        setCheckIn(a);
                        setCheckOut(b);
                      }}
                    />
                    <GuestsField guests={guests} onChange={setGuests} />
                  </div>
                )}

                <div className="booking-total-strip">
                  <span>اجاره‌بها + کارمزد سایت</span>
                  <strong>{money(shown.total)}</strong>
                </div>
              </section>

              <section className="panel">
                <button
                  type="button"
                  className="booking-guest-toggle"
                  onClick={() => setShowGuest((value) => !value)}
                  aria-expanded={showGuest}
                >
                  <span>
                    رزرو برای فرد دیگر
                    <small>{name ? `به نام ${name}` : "اطلاعات مهمان اصلی"}</small>
                  </span>
                  <Icon name={showGuest ? "chevron" : "chevronLeft"} size={18} />
                </button>

                {showGuest && (
                  <div className="booking-guest-fields">
                    <div className="form-grid">
                      <label className="input-label">
                        نام و نام خانوادگی
                        <input
                          className="input"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="مثلا سارا کریمی"
                        />
                      </label>
                      <label className="input-label">
                        شماره موبایل
                        <input
                          className="input"
                          value={phone}
                          onChange={(e) =>
                            setPhone(toEnDigits(e.target.value).replace(/[^\d]/g, "").slice(0, 11))
                          }
                          placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                          inputMode="tel"
                          dir="ltr"
                        />
                      </label>
                    </div>
                  </div>
                )}

                <label className="input-label booking-note">
                  پیام برای میزبان (اختیاری)
                  <textarea
                    className="input textarea"
                    value={note}
                    onChange={(e) => setNote(e.target.value.slice(0, 400))}
                    placeholder="ساعت تقریبی ورود، تعداد کودکان، درخواست ویژه…"
                  />
                </label>
              </section>

              <section className="panel">
                <h2>روش پرداخت اجاره‌بها</h2>
                <label className={`radio-card ${payment === "transfer" ? "checked" : ""}${canTransfer ? "" : " is-disabled"}`}>
                  <input
                    type="radio"
                    name="payment"
                    checked={payment === "transfer"}
                    disabled={!canTransfer}
                    onChange={() => setPayment("transfer")}
                  />
                  <span className="radio-icon">
                    <Icon name="card" size={20} />
                  </span>
                  <span>
                    <strong>واریز به حساب میزبان</strong>
                    <small>
                      {canTransfer
                        ? "اجاره‌بها را به شبای میزبان واریز می‌کنید؛ شمارهٔ شبا پس از ثبت درخواست در صفحهٔ رزرو نمایش داده می‌شود."
                        : "میزبان هنوز شماره شبا ثبت نکرده است؛ فعلاً فقط پرداخت در محل ممکن است."}
                    </small>
                  </span>
                </label>
                <label className={`radio-card ${payment === "onsite" ? "checked" : ""}`}>
                  <input
                    type="radio"
                    name="payment"
                    checked={payment === "onsite"}
                    onChange={() => setPayment("onsite")}
                  />
                  <span className="radio-icon">
                    <Icon name="home" size={20} />
                  </span>
                  <span>
                    <strong>پرداخت در محل اقامتگاه</strong>
                    <small>با هماهنگی میزبان، اجاره‌بها را هنگام ورود پرداخت می‌کنید.</small>
                  </span>
                </label>
                <p className="panel-hint muted">
                  کارمزد ۷٪ سایت جزو اجاره‌بها نیست و پس از تأیید میزبان، جداگانه از شما دریافت می‌شود.
                </p>
              </section>

              {error && <p className="form-error">{error}</p>}

              <div className="booking-actions">
                <Link to={`/villa/${villa.id}`} className="btn btn-outline">
                  بازگشت
                </Link>
                <button type="button" className="btn btn-primary" onClick={nextFromInfo}>
                  تأیید و ادامه <Icon name="chevronLeft" size={16} />
                </button>
              </div>
            </>
          )}

          {stage === 1 && (
            <>
              <section className="panel">
                <h2>مقررات اقامتگاه</h2>
                {villa.rules.length > 0 ? (
                  <ul className="checkout-rules">
                    {villa.rules.map((rule) => (
                      <li key={rule}>
                        <Icon name="alert" size={15} /> {rule}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="panel-hint muted">مقررات خاصی برای این اقامتگاه ثبت نشده است.</p>
                )}
              </section>

              <section className="panel">
                <h2>سیاست لغو رزرو ({policy.label})</h2>
                <ul className="checkout-rules">
                  {policy.lines.map((line) => (
                    <li key={line}>
                      <Icon name="alert" size={15} /> {line}
                    </li>
                  ))}
                </ul>
                <label className="check terms">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                  <span>قوانین اقامتگاه و سیاست لغو رزرو را خوانده‌ام و می‌پذیرم.</span>
                </label>
              </section>

              {error && <p className="form-error">{error}</p>}

              <div className="booking-actions">
                <button type="button" className="btn btn-outline" onClick={() => goStage(0)}>
                  بازگشت
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (!agree) return setError("پذیرش قوانین اقامتگاه و سیاست لغو رزرو الزامی است.");
                    goStage(2);
                  }}
                >
                  تأیید و ادامه <Icon name="chevronLeft" size={16} />
                </button>
              </div>
            </>
          )}

          {stage === 2 && (
            <>
              <section className="panel">
                <h2>ثبت درخواست رزرو</h2>
                <p className="panel-hint">
                  {villa.instantBooking
                    ? "این اقامتگاه رزرو فوری دارد؛ پس از ثبت، رزرو شما همان لحظه تأیید می‌شود و فقط پرداخت کارمزد ۷٪ سایت باقی می‌ماند."
                    : "این اطلاعات برای میزبان ارسال می‌شود. میزبان درخواست را تأیید می‌کند یا در صورت رزرو بودن ویلا توسط شخص دیگر، آن را لغو می‌کند."}
                </p>

                <div className="booking-recap">
                  <div className="bill-row">
                    <span>اقامتگاه</span>
                    <span>{villa.name}</span>
                  </div>
                  <div className="bill-row">
                    <span>ورود و خروج</span>
                    <span>
                      {faDate(checkIn)} تا {faDate(checkOut)}
                    </span>
                  </div>
                  <div className="bill-row">
                    <span>مدت اقامت</span>
                    <span>{toFa(nights)} شب</span>
                  </div>
                  <div className="bill-row">
                    <span>تعداد مهمان</span>
                    <span>{faDigits(guests)} نفر</span>
                  </div>
                  {shown.extraGuest > 0 && (
                    <div className="bill-row">
                      <span>هزینهٔ {faDigits(shown.extraGuests)} مهمان اضافه</span>
                      <span>{money(shown.extraGuest)}</span>
                    </div>
                  )}
                  <div className="bill-row">
                    <span>مهمان اصلی</span>
                    <span>{name.trim()}</span>
                  </div>
                  <div className="bill-row">
                    <span>شماره موبایل</span>
                    <span dir="ltr">{faDigits(phone)}</span>
                  </div>
                  {note.trim() && (
                    <div className="bill-row">
                      <span>پیام برای میزبان</span>
                      <span>{note.trim()}</span>
                    </div>
                  )}
                  <div className="bill-row">
                    <span>روش پرداخت اجاره</span>
                    <span>{payment === "transfer" ? "واریز به شبای میزبان" : "در محل اقامتگاه"}</span>
                  </div>
                  <div className="bill-row">
                    <span>اجاره‌بها (به میزبان)</span>
                    <span>{money(shown.rent)}</span>
                  </div>
                  <div className="bill-row">
                    <span>کارمزد سایت ۷٪ (پس از تأیید میزبان)</span>
                    <span>{money(shown.commission)}</span>
                  </div>
                  <div className="bill-row total">
                    <span>جمع کل</span>
                    <span>{money(shown.total)}</span>
                  </div>
                </div>
              </section>

              {error && <p className="form-error">{error}</p>}

              <div className="booking-actions">
                <button type="button" className="btn btn-outline" onClick={() => goStage(1)}>
                  بازگشت
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void submit()}
                  disabled={submitting}
                >
                  {submitting ? "در حال ارسال…" : "ارسال درخواست به میزبان"}
                </button>
              </div>
            </>
          )}

        </div>

      </div>
    </div>
  );
}
