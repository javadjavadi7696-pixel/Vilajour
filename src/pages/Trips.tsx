import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../lib/store";
import { useData } from "../lib/data";
import { VillaCard } from "../components/VillaCard";
import { faDate } from "../lib/date";
import { faDigits, money, toFa } from "../lib/format";
import { policyInfo } from "../lib/policy";
import { Icon } from "../components/Icons";
import { ApiError, apiPost } from "../lib/api";

const STATUS_LABEL: Record<string, { text: string; cls: string }> = {
  pending: { text: "در انتظار تأیید میزبان", cls: "badge-soft" },
  confirmed: { text: "تأیید شده", cls: "badge-green" },
  cancelled: { text: "لغو شده", cls: "badge-soft" },
};

export function Trips() {
  const { bookings, refreshBookings, user } = useStore();
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (user) void refreshBookings();
  }, [user, refreshBookings]);

  const cancel = async (code: string) => {
    if (!window.confirm("این رزرو لغو شود؟")) return;
    try {
      await apiPost("booking_cancel", { code });
      await refreshBookings();
      setNotice("رزرو لغو شد.");
    } catch (error) {
      setNotice(error instanceof ApiError ? error.message : "لغو رزرو انجام نشد.");
    }
    window.setTimeout(() => setNotice(""), 3200);
  };

  return (
    <div className="container page-pad">
      <div className="section-head">
        <div>
          <h1 className="section-title">سفرهای من</h1>
          <p className="section-sub">
            {user ? "رزروهای ثبت‌شده روی حساب کاربری شما" : "رزروهای ثبت‌شده روی این دستگاه — برای دیدن سفرها از هر دستگاه وارد شوید"}
          </p>
        </div>
      </div>

      {notice && <p className="hp-toast">{notice}</p>}

      {bookings.length === 0 ? (
        <div className="empty-state">
          <Icon name="calendar" size={30} />
          <h3>هنوز رزروی ثبت نکرده‌اید</h3>
          <p>اقامتگاه بعدی‌ات را پیدا کن و با خیال راحت رزرو کن.</p>
          <Link to="/search" className="btn btn-primary">
            جست‌وجوی اقامتگاه
          </Link>
        </div>
      ) : (
        <div className="trips">
          {bookings.map((b) => {
            const status = STATUS_LABEL[b.status ?? "pending"] ?? STATUS_LABEL.pending;
            const cancellable = (b.status ?? "pending") !== "cancelled" && new Date(b.checkIn) > new Date();
            return (
              <article key={b.code} className="trip-card">
                {b.image ? <img src={b.image} alt={b.villaTitle} /> : <div className="trip-img-empty" />}
                <div className="trip-body">
                  <span className={`badge ${status.cls}`}>
                    <Icon name={b.status === "confirmed" ? "check" : b.status === "cancelled" ? "close" : "clock"} size={12} />{" "}
                    {status.text} · {b.payment === "transfer" ? "واریز به شبای میزبان" : "پرداخت در محل"}
                  </span>
                  {b.status === "confirmed" && (
                    <span className={`badge ${b.commissionStatus === "paid" ? "badge-green" : "badge-soft"}`}>
                      کارمزد سایت: {b.commissionStatus === "paid" ? "پرداخت شده" : b.commissionStatus === "awaiting" ? "در انتظار تأیید" : "پرداخت‌نشده"}
                    </span>
                  )}
                  <h3>
                    <Link to={`/villa/${b.villaId}`}>{b.villaTitle}</Link>
                  </h3>
                  <p className="card-meta">
                    <Icon name="pin" size={13} /> {b.city}
                  </p>
                  <p className="trip-dates">
                    <Icon name="calendar" size={14} /> {faDate(b.checkIn)} تا {faDate(b.checkOut)} ·{" "}
                    {toFa(b.nights)} شب · {faDigits(b.guests)} مهمان
                  </p>
                  <p className="trip-code">
                    کد پیگیری: <span dir="ltr">{b.code}</span>
                  </p>
                </div>
                <div className="trip-side">
                  <strong>{money(b.rent ?? b.total)}</strong>
                  {b.commission ? <span className="trip-code">+ {money(b.commission)} کارمزد</span> : null}
                  <span className="trip-code">سیاست لغو: {policyInfo(b.cancellationPolicy).label}</span>
                  <Link to={`/confirmation/${b.code}`} className="btn btn-outline btn-sm">
                    جزئیات
                  </Link>
                  {cancellable && (
                    <button type="button" className="btn btn-ghost btn-sm trip-cancel" onClick={() => void cancel(b.code)}>
                      لغو رزرو
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Favorites() {
  const { favorites } = useStore();
  const { villas: VILLAS } = useData();
  const list = VILLAS.filter((v) => favorites.includes(v.id));

  return (
    <div className="container page-pad">
      <div className="section-head">
        <div>
          <h1 className="section-title">علاقه‌مندی‌ها</h1>
          <p className="section-sub">{toFa(list.length)} اقامتگاه ذخیره شده</p>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="empty-state">
          <Icon name="heart" size={30} />
          <h3>لیست علاقه‌مندی‌های شما خالی است</h3>
          <p>با زدن آیکون قلب روی هر اقامتگاه، اینجا ذخیره می‌شود.</p>
          <Link to="/search" className="btn btn-primary">
            جست‌وجوی اقامتگاه
          </Link>
        </div>
      ) : (
        <div className="grid villas">
          {list.map((v) => (
            <VillaCard key={v.id} villa={v} />
          ))}
        </div>
      )}
    </div>
  );
}
