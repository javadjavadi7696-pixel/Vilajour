import { useState } from "react";
import { HostShell, HostEmpty } from "../../components/HostShell";
import { HostAuthGate } from "../../components/HostAuthGate";
import { Icon } from "../../components/Icons";
import { ApiError, apiPost } from "../../lib/api";
import { BookingChat } from "../../components/BookingChat";
import { datesBetween, useHostOverview } from "../../lib/hostData";
import { faDate } from "../../lib/date";
import { faDigits, money, toFa } from "../../lib/format";

export function HostReservations() {
  const [notice, setNotice] = useState("");
  const [open, setOpen] = useState(false);
  const [villaId, setVillaId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [chatFor, setChatFor] = useState("");
  const { data, loading, refresh, user } = useHostOverview();

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 3200);
  };

  const activeVilla = villaId || data.listings[0]?.id || "";
  const blockedCount = Object.values(data.blocks).reduce((sum, dates) => sum + dates.length, 0);

  const block = async (mode: "add" | "remove") => {
    if (!activeVilla) return flash("ابتدا یک اقامتگاه ثبت کنید.");
    const dates = datesBetween(from, to);
    if (!dates.length) return flash("بازهٔ تاریخ را درست انتخاب کنید.");
    setBusy(true);
    try {
      await apiPost("host_block", { villaId: activeVilla, dates, mode });
      await refresh();
      flash(mode === "add" ? "تاریخ‌ها مسدود شدند." : "تاریخ‌ها آزاد شدند.");
      setFrom("");
      setTo("");
    } catch (error) {
      flash(error instanceof ApiError ? error.message : "به‌روزرسانی تقویم انجام نشد.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (code: string) => {
    if (!window.confirm("این رزرو لغو شود؟")) return;
    try {
      await apiPost("host_booking_status", { code, status: "cancelled" });
      await refresh();
      flash("رزرو لغو شد و تاریخ آزاد شد.");
    } catch (error) {
      flash(error instanceof ApiError ? error.message : "لغو رزرو انجام نشد.");
    }
  };

  return (
    <HostShell
      title="رزروها"
      active="reservations"
      action={
        user ? (
          <button type="button" className="hp-outline-btn" onClick={() => setOpen((v) => !v)}>
            تقویم ورود و خروج
          </button>
        ) : undefined
      }
    >
      {notice && <p className="hp-toast">{notice}</p>}

      {!user ? (
        <HostAuthGate title="رزروهای اقامتگاه‌ها" text="برای دیدن رزروهای قطعی و مدیریت تقویم وارد حساب کاربری شوید." />
      ) : (
        <>
          {open && (
            <section className="hp-card hp-block-card">
              <h3 className="hp-card-title">مسدود کردن تاریخ‌ها</h3>
              <p className="hp-sec-desc">
                روزهایی را که نمی‌خواهید رزرو شوند ببندید؛ این روزها در تقویم مهمان به‌صورت «رزرو» نمایش داده می‌شوند.
              </p>
              <div className="hp-block-form">
                <label className="input-label">
                  اقامتگاه
                  <select className="input" value={activeVilla} onChange={(e) => setVillaId(e.target.value)}>
                    {data.listings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="input-label">
                  از تاریخ
                  <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                </label>
                <label className="input-label">
                  تا تاریخ
                  <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                </label>
              </div>
              <div className="hp-book-actions">
                <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void block("add")}>
                  مسدود کن
                </button>
                <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void block("remove")}>
                  آزاد کن
                </button>
              </div>
              <p className="hp-count-note">
                {faDigits(blockedCount)} روز بسته‌شده در اقامتگاه‌های شما
              </p>
            </section>
          )}

          {loading ? (
            <p className="hp-sec-desc">در حال دریافت رزروها…</p>
          ) : data.reservations.length === 0 ? (
            <HostEmpty text="رزرو تأییدشده‌ای ندارید" />
          ) : (
            <div className="hp-booking-list">
              {data.reservations.map((b) => (
                <article className="hp-book-card" key={b.code}>
                  <div className="hp-book-head">
                    <span className="hp-req-avatar">{b.name.charAt(0)}</span>
                    <div>
                      <strong>{b.name}</strong>
                      <span dir="ltr">{faDigits(b.phone)}</span>
                    </div>
                    <span className="hp-book-status is-confirmed">تأیید شده</span>
                  </div>
                  <div className="hp-book-body">
                    <p>
                      <Icon name="home" size={15} /> {b.villaTitle} · {b.city}
                    </p>
                    <p>
                      <Icon name="calendar" size={15} /> {faDate(b.checkIn)} تا {faDate(b.checkOut)} · {toFa(b.nights)} شب ·{" "}
                      {faDigits(b.guests)} مهمان
                    </p>
                    <p className="hp-book-code">
                      کد: {b.code} · اجاره‌بها: {money(b.rent ?? b.total)} · کارمزد ۷٪: {money(b.commission ?? 0)} ({
                        b.commissionStatus === "paid"
                          ? "تأیید شده"
                          : b.commissionStatus === "awaiting"
                            ? "در انتظار تأیید"
                            : "پرداخت‌نشده"
                      })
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
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => void cancel(b.code)}>
                      لغو رزرو
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </HostShell>
  );
}
