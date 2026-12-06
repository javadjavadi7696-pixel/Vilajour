import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useStore } from "../lib/store";
import type { Booking } from "../lib/store";
import { useData } from "../lib/data";
import { faDate } from "../lib/date";
import { faDigits, isoDay, money, toFa } from "../lib/format";
import { policyInfo } from "../lib/policy";
import { Icon } from "../components/Icons";
import { BookingChat } from "../components/BookingChat";
import { ApiError, apiGet, apiPost } from "../lib/api";

const STATUS_TEXT: Record<string, string> = {
  pending: "در انتظار تأیید میزبان",
  confirmed: "تأیید شده توسط میزبان",
  cancelled: "لغو شده",
};

const CANCEL_REASON_TEXT: Record<string, string> = {
  "villa-booked": "ویلا توسط شخص دیگری رزرو شده",
  "dates-unavailable": "تاریخ درخواستی در دسترس نیست",
  "guest-info": "اطلاعات مهمان کامل یا معتبر نیست",
};

const reasonLabel = (reason?: string) => (reason ? CANCEL_REASON_TEXT[reason] ?? reason : "");

const COMMISSION_TEXT: Record<string, string> = {
  unpaid: "پرداخت‌نشده",
  awaiting: "در انتظار تأیید پشتیبانی",
  paid: "پرداخت شده",
};

export function Confirmation() {
  const { code = "" } = useParams();
  const { settings } = useData();
  // توکن در hash نگه داشته می‌شود تا در لاگ سرور و Referer ثبت نشود؛ اما فقط
  // یک‌بار خوانده و در state می‌ماند. خواندن دوباره از hash بعد از پاک‌شدن آن
  // (افکت پایین) باعث می‌شد چت/لغو/پرداخت برای مهمان بدون حساب ۴۰۱ بگیرد.
  const [token] = useState(() => {
    if (typeof window === "undefined") return "";
    const fromHash = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("t");
    return fromHash ?? new URLSearchParams(window.location.search).get("t") ?? "";
  });
  const { bookings, user } = useStore();
  const local = bookings.find((b) => b.code === code);
  const [remote, setRemote] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(!local);
  const [refCode, setRefCode] = useState("");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [chatOpen, setChatOpen] = useState(false);

  const booking = remote ?? local;
  const chatToken = token || booking?.accessToken || "";

  useEffect(() => {
    if (!code) return;
    let alive = true;
    apiGet<{ booking: Booking }>(
      `booking_by_code&code=${encodeURIComponent(code)}`,
      token ? { "X-Booking-Token": token } : undefined,
    )
      .then((result) => {
        if (alive && result.booking) setRemote(result.booking);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [code, token]);

  // توکن فقط در حافظه می‌ماند؛ آدرس تمیز می‌شود تا در تاریخچه/کپی لینک باقی نماند.
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  if (!booking) {
    return (
      <div className="container empty-state page-pad">
        {loading ? (
          <>
            <Icon name="search" size={30} />
            <h3>در حال دریافت رزرو…</h3>
          </>
        ) : (
          <>
            <Icon name="search" size={30} />
            <h3>این رزرو پیدا نشد</h3>
            <p>کد پیگیری را بررسی کنید یا از صفحهٔ سفرهای من رزروهایتان را ببینید.</p>
            <Link to="/trips" className="btn btn-primary">
              سفرهای من
            </Link>
          </>
        )}
      </div>
    );
  }

  const status = booking.status ?? "pending";
  const cancelled = status === "cancelled";
  const pending = status === "pending";
  const confirmed = status === "confirmed";
  const reason = reasonLabel(booking.cancelReason);
  const rent = booking.rent ?? booking.total;
  const commission = booking.commission ?? 0;
  const commissionStatus = booking.commissionStatus ?? "unpaid";
  const policy = policyInfo(booking.cancellationPolicy);
  const platformIban = settings.platformIban ?? "";

  const cancelBooking = async () => {
    if (!window.confirm("این رزرو لغو شود؟ این کار قابل بازگشت نیست.")) return;
    setCancelling(true);
    setCancelError("");
    try {
      const result = await apiPost<{ booking: Booking }>("booking_cancel", {
        code: booking.code,
        token: chatToken,
      });
      if (result.booking) setRemote(result.booking);
    } catch (error) {
      setCancelError(error instanceof ApiError ? error.message : "لغو رزرو انجام نشد.");
    } finally {
      setCancelling(false);
    }
  };

  const payCommission = async () => {
    setPaying(true);
    setPayError("");
    try {
      const result = await apiPost<{ booking: Booking }>("booking_commission_pay", {
        code: booking.code,
        token: chatToken,
        ref: refCode.trim(),
      });
      if (result.booking) setRemote(result.booking);
      setRefCode("");
    } catch (error) {
      setPayError(error instanceof ApiError ? error.message : "ثبت پرداخت انجام نشد.");
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="container confirmation">
      <div className={`success-icon${cancelled ? " is-cancelled" : ""}`}>
        <Icon name={cancelled ? "close" : confirmed ? "check" : "clock"} size={34} />
      </div>
      <h1>
        {cancelled
          ? "این رزرو لغو شده است"
          : pending
            ? "درخواست شما برای میزبان ارسال شد"
            : commissionStatus === "paid"
              ? "رزرو شما کامل شد 🎉"
              : "رزرو شما تأیید شد 🎉"}
      </h1>
      <p className="confirmation-sub">
        {cancelled
          ? "این رزرو لغو شده و تاریخ‌های آن آزاد شده است."
          : pending
            ? "اطلاعات مهمان، تاریخ‌ها و پیام شما برای میزبان ارسال شد؛ پس از بررسی، رزرو را تأیید یا لغو می‌کند."
            : commissionStatus === "paid"
              ? "میزبان رزرو را تأیید کرد و کارمزد سایت هم پرداخت شد؛ رزرو نهایی است."
              : "میزبان رزرو را تأیید کرد؛ برای کامل شدن رزرو، کارمزد ۷٪ سایت را پرداخت کنید."}
      </p>

      {cancelled && (
        <div className="confirmation-reason">
          <Icon name="alert" size={18} />
          <span>
            <strong>دلیل لغو:</strong> {reason || (booking.cancelledBy === "guest" ? "لغو توسط مهمان" : "این رزرو لغو شده است.")}
            {typeof booking.refundAmount === "number" && booking.refundAmount > 0 && (
              <>
                {" "}· مبلغ بازگشتی طبق سیاست «{policy.label}»: {money(booking.refundAmount)}
              </>
            )}
          </span>
        </div>
      )}

      <div className="code-box">
        <span>کد پیگیری رزرو</span>
        <strong dir="ltr">{booking.code}</strong>
      </div>

      <div className="confirmation-card">
        {booking.image ? <img src={booking.image} alt={booking.villaTitle} /> : <div className="trip-img-empty" />}
        <div>
          <h3>{booking.villaTitle}</h3>
          <p className="summary-loc">
            <Icon name="pin" size={14} /> {booking.city}
          </p>
          <div className="confirmation-rows">
            <div className="bill-row">
              <span>وضعیت</span>
              <span>{STATUS_TEXT[status] ?? STATUS_TEXT.pending}</span>
            </div>
            <div className="bill-row">
              <span>ورود</span>
              <span>{faDate(booking.checkIn)}</span>
            </div>
            <div className="bill-row">
              <span>خروج</span>
              <span>{faDate(booking.checkOut)}</span>
            </div>
            <div className="bill-row">
              <span>مدت اقامت</span>
              <span>
                {toFa(booking.nights)} شب · {faDigits(booking.guests)} مهمان
              </span>
            </div>
            <div className="bill-row">
              <span>مهمان اصلی</span>
              <span>{booking.name}</span>
            </div>
            <div className="bill-row">
              <span>شماره موبایل</span>
              <span dir="ltr">{faDigits(booking.phone)}</span>
            </div>
            {booking.note && (
              <div className="bill-row">
                <span>پیام برای میزبان</span>
                <span>{booking.note}</span>
              </div>
            )}
            {(booking.extraGuestFee ?? 0) > 0 && (
              <div className="bill-row">
                <span>هزینهٔ {faDigits(booking.extraGuests ?? 0)} مهمان اضافه</span>
                <span>{money(booking.extraGuestFee ?? 0)}</span>
              </div>
            )}
            <div className="bill-row">
              <span>اجاره‌بها (به میزبان)</span>
              <span>{money(rent)}</span>
            </div>
            <div className="bill-row">
              <span>کارمزد سایت (۷٪)</span>
              <span>{money(commission)}</span>
            </div>
            <div className="bill-row">
              <span>روش پرداخت اجاره</span>
              <span>{booking.payment === "transfer" ? "واریز به شبای میزبان" : "در محل اقامتگاه"}</span>
            </div>
            {booking.payment === "transfer" && booking.hostIban && (
              <div className="bill-row">
                <span>شبای میزبان</span>
                <span dir="ltr">{faDigits(booking.hostIban)}</span>
              </div>
            )}
            <div className="bill-row">
              <span>سیاست لغو رزرو</span>
              <span>{policy.label}</span>
            </div>
          </div>
        </div>
      </div>

      {!cancelled &&
        (pending || confirmed) &&
        // همان قاعدهٔ سرور: تا وقتی تاریخ ورود (به وقت تهران) امروز یا گذشته نباشد.
        isoDay(booking.checkIn) >
          new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(new Date()) && (
          <section className="panel">
            <h2>لغو رزرو</h2>
            <p className="panel-hint muted">
              تا پیش از تاریخ ورود می‌توانید این رزرو را لغو کنید. مبلغ بازگشتی طبق سیاست «{policy.label}»
              محاسبه و پس از لغو نمایش داده می‌شود.
            </p>
            {cancelError && <p className="form-error">{cancelError}</p>}
            <button
              type="button"
              className="btn btn-outline"
              disabled={cancelling}
              onClick={() => void cancelBooking()}
            >
              {cancelling ? "در حال لغو…" : "لغو این رزرو"}
            </button>
          </section>
        )}

      {confirmed && (
        <section className={`panel commission-card is-${commissionStatus}`}>
          <h2>
            <Icon name="wallet" size={18} /> کارمزد ۷٪ سایت
          </h2>
          <p className="panel-hint">
            {commissionStatus === "paid"
              ? "کارمزد این رزرو پرداخت و تأیید شده است؛ رزرو کامل است."
              : commissionStatus === "awaiting"
                ? "پرداخت شما ثبت شد و در انتظار تأیید پشتیبانی است. پس از تأیید، رزرو کامل می‌شود."
                : "برای کامل شدن رزرو، مبلغ کارمزد سایت را واریز کنید و شماره پیگیری را ثبت کنید."}
          </p>

          <div className="commission-amount">
            <span>مبلغ کارمزد</span>
            <strong>{money(commission)}</strong>
          </div>

          <div className="bill-row">
            <span>وضعیت پرداخت</span>
            <span>{COMMISSION_TEXT[commissionStatus] ?? COMMISSION_TEXT.unpaid}</span>
          </div>

          {commissionStatus === "unpaid" && (
            <>
              <div className="bill-row">
                <span>شبای سایت</span>
                <span dir="ltr">{platformIban ? faDigits(platformIban) : "از پشتیبانی بگیرید"}</span>
              </div>
              {settings.platformAccountName && (
                <div className="bill-row">
                  <span>صاحب حساب</span>
                  <span>{settings.platformAccountName}</span>
                </div>
              )}
              <label className="input-label">
                شماره پیگیری واریز (اختیاری)
                <input
                  className="input"
                  value={refCode}
                  maxLength={60}
                  placeholder="مثلاً شماره پیگیری بانک"
                  onChange={(event) => setRefCode(event.target.value)}
                />
              </label>
              {payError && <p className="form-error">{payError}</p>}
              <button type="button" className="btn btn-primary" disabled={paying} onClick={() => void payCommission()}>
                {paying ? "در حال ثبت…" : "پرداخت کردم"}
              </button>
              {!platformIban && (
                <p className="panel-hint muted">
                  شماره شبای سایت هنوز در تنظیمات ثبت نشده است؛ برای هماهنگی پرداخت با پشتیبانی تماس بگیرید.
                </p>
              )}
            </>
          )}

          {commissionStatus === "awaiting" && booking.commissionRef && (
            <div className="bill-row">
              <span>شماره پیگیری ثبت‌شده</span>
              <span dir="ltr">{faDigits(booking.commissionRef)}</span>
            </div>
          )}
        </section>
      )}

      {!cancelled && (
        <>
          <div className="confirmation-note">
            <Icon name="chat" size={18} />
            <p>
              {pending
                ? "نتیجهٔ بررسی میزبان را با همین کد پیگیری در «سفرهای من» ببینید. اگر ویلا توسط مهمان دیگری رزرو شده باشد، میزبان درخواست را لغو و دلیل آن را ثبت می‌کند."
                : "جزئیات این رزرو با همین کد پیگیری در «سفرهای من» قابل مشاهده است."}
            </p>
          </div>

          <section className="panel">
            <div className="booking-sum-head">
              <h2>گفت‌وگو با میزبان</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setChatOpen((value) => !value)}>
                <Icon name="chat" size={15} /> {chatOpen ? "بستن چت" : "باز کردن چت"}
              </button>
            </div>
            <p className="panel-hint muted">
              {user
                ? "پیام‌های این رزرو فقط برای شما و میزبان قابل مشاهده است."
                : "این چت به همین رزرو وابسته است؛ لینک صفحه را در جای امن نگه دارید."}
            </p>
          </section>

          <BookingChat code={booking.code} token={chatToken} role="guest" open={chatOpen} />
        </>
      )}

      <div className="btn-row">
        <Link to="/trips" className="btn btn-primary">
          مشاهده سفرهای من
        </Link>
        <Link to="/search" className="btn btn-outline">
          جست‌وجوی اقامتگاه دیگر
        </Link>
      </div>
    </div>
  );
}
