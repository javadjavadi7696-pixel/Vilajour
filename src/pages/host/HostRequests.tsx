import { useState } from "react";
import { HostShell, HostTabs, HostEmpty } from "../../components/HostShell";
import { HostAuthGate } from "../../components/HostAuthGate";
import { Icon } from "../../components/Icons";
import { ApiError, apiPost } from "../../lib/api";
import { BookingChat } from "../../components/BookingChat";
import { useHostOverview } from "../../lib/hostData";
import type { HostBooking } from "../../lib/hostData";
import { faDate } from "../../lib/date";
import { faDigits, money, toFa } from "../../lib/format";

const TABS = [
  { id: "all", label: "همه" },
  { id: "pending", label: "در انتظار پذیرش شما" },
  { id: "confirmed", label: "تأیید شده" },
];

const CANCEL_REASONS = [
  { id: "villa-booked", label: "ویلا توسط شخص دیگری رزرو شده" },
  { id: "dates-unavailable", label: "تاریخ درخواستی در دسترس نیست" },
  { id: "guest-info", label: "اطلاعات مهمان کامل یا معتبر نیست" },
  { id: "other", label: "سایر" },
] as const;

const CANCEL_REASON_LABEL: Record<string, string> = Object.fromEntries(
  CANCEL_REASONS.map((reason) => [reason.id, reason.label]),
);

export function HostRequests() {
  const [tab, setTab] = useState("all");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const [cancelFor, setCancelFor] = useState<HostBooking | null>(null);
  const [chatFor, setChatFor] = useState("");
  const [reason, setReason] = useState("villa-booked");
  const [customReason, setCustomReason] = useState("");
  const { data, loading, refresh, user } = useHostOverview();

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 3200);
  };

  const setStatus = async (booking: HostBooking, status: "confirmed" | "cancelled", reasonText = "") => {
    setBusy(booking.code);
    try {
      await apiPost("host_booking_status", { code: booking.code, status, reason: reasonText });
      await refresh();
      flash(status === "confirmed" ? "رزرو تأیید شد و تاریخ‌ها بسته شدند." : "درخواست لغو شد و تاریخ‌ها آزاد شدند.");
    } catch (error) {
      flash(error instanceof ApiError ? error.message : "به‌روزرسانی رزرو انجام نشد.");
    } finally {
      setBusy("");
    }
  };

  const askCancel = (booking: HostBooking) => {
    setReason("villa-booked");
    setCustomReason("");
    setCancelFor(booking);
  };

  const confirmCancel = async () => {
    if (!cancelFor) return;
    const target = cancelFor;
    const text = reason === "other" ? customReason.trim() : reason;
    setCancelFor(null);
    await setStatus(target, "cancelled", reason === "other" ? text : reason);
  };

  const list = data.requests.filter((b) => tab === "all" || b.status === tab);

  return (
    <HostShell title="درخواست‌ها" active="requests" tabs={<HostTabs tabs={TABS} value={tab} onChange={setTab} />}>
      {notice && <p className="hp-toast">{notice}</p>}

      {!user ? (
        <HostAuthGate title="درخواست‌های رزرو" text="برای دیدن درخواست‌های رزرو مهمانان وارد حساب کاربری شوید." />
      ) : loading ? (
        <p className="hp-sec-desc">در حال دریافت درخواست‌ها…</p>
      ) : list.length === 0 ? (
        <HostEmpty text="درخواست رزرو جدیدی ندارید" />
      ) : (
        <div className="hp-booking-list">
          {list.map((b) => (
            <article className="hp-book-card" key={b.code}>
              <div className="hp-book-head">
                <span className="hp-req-avatar">{b.name.charAt(0)}</span>
                <div>
                  <strong>{b.name}</strong>
                  <span dir="ltr">{faDigits(b.phone)}</span>
                </div>
                <span className={`hp-book-status is-${b.status}`}>
                  {b.status === "pending" ? "در انتظار پاسخ" : b.status === "confirmed" ? "تأیید شده" : "لغو شده"}
                </span>
              </div>
              <div className="hp-book-body">
                <p>
                  <Icon name="home" size={15} /> {b.villaTitle} · {b.city}
                </p>
                <p>
                  <Icon name="calendar" size={15} /> {faDate(b.checkIn)} تا {faDate(b.checkOut)} · {toFa(b.nights)} شب ·{" "}
                  {faDigits(b.guests)} مهمان
                </p>
                {b.note && (
                  <p>
                    <Icon name="chat" size={15} /> {b.note}
                  </p>
                )}
                {b.status === "cancelled" && b.cancelReason && (
                  <p className="hp-book-reason">
                    <Icon name="alert" size={15} /> دلیل لغو:{" "}
                    {CANCEL_REASON_LABEL[b.cancelReason] ?? b.cancelReason}
                  </p>
                )}
                <p className="hp-book-code">
                  کد: {b.code} · اجاره‌بها: {money(b.rent ?? b.total)} · روش پرداخت:{" "}
                  {b.payment === "transfer" ? "واریز به شبا" : "در محل"}
                </p>
                {chatFor === b.code && <BookingChat code={b.code} role="host" />}
              </div>
              <div className="hp-book-foot">
                <strong>{money(b.rent ?? b.total)}</strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setChatFor((current) => (current === b.code ? "" : b.code))}
                >
                  <Icon name="chat" size={15} /> {chatFor === b.code ? "بستن چت" : "چت با مهمان"}
                </button>
                {b.status === "pending" && (
                  <div className="hp-book-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busy === b.code}
                      onClick={() => void setStatus(b, "confirmed")}
                    >
                      تأیید رزرو
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={busy === b.code}
                      onClick={() => askCancel(b)}
                    >
                      رد درخواست
                    </button>
                  </div>
                )}
                {b.status === "confirmed" && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy === b.code}
                    onClick={() => askCancel(b)}
                  >
                    لغو رزرو
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {cancelFor && (
        <div className="hp-dialog">
          <button
            type="button"
            className="hp-dialog-backdrop"
            aria-label="بستن"
            onClick={() => setCancelFor(null)}
          />
          <div className="hp-dialog-card" role="dialog" aria-modal="true" aria-label="دلیل لغو رزرو">
            <div className="hp-dialog-head">
              <h3>دلیل لغو رزرو</h3>
              <button type="button" className="hp-dialog-close" aria-label="بستن" onClick={() => setCancelFor(null)}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <p className="hp-dialog-sub">
              {cancelFor.villaTitle} · {cancelFor.name} · {faDate(cancelFor.checkIn)} تا {faDate(cancelFor.checkOut)}
            </p>

            <div className="hp-reasons">
              {CANCEL_REASONS.map((item) => (
                <label key={item.id} className={`radio-card ${reason === item.id ? "checked" : ""}`}>
                  <input
                    type="radio"
                    name="cancel-reason"
                    checked={reason === item.id}
                    onChange={() => setReason(item.id)}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            {reason === "other" && (
              <label className="input-label">
                دلیل را بنویسید
                <input
                  className="input"
                  value={customReason}
                  maxLength={120}
                  placeholder="مثلاً تعمیرات اضطراری اقامتگاه"
                  onChange={(event) => setCustomReason(event.target.value)}
                />
              </label>
            )}

            <div className="hp-dialog-actions">
              <button type="button" className="btn btn-outline" onClick={() => setCancelFor(null)}>
                انصراف
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void confirmCancel()}
                disabled={reason === "other" && customReason.trim().length < 3}
              >
                ثبت لغو و آزادسازی تاریخ
              </button>
            </div>
          </div>
        </div>
      )}
    </HostShell>
  );
}
