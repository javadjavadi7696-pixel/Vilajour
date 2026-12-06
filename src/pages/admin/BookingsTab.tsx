import { useCallback, useEffect, useState } from "react";
import { ApiError, apiGet, apiPost } from "../../lib/api";
import { Card } from "./shared";
import { faDate } from "../../lib/date";
import { faDigits, money } from "../../lib/format";

type AdminBooking = {
  code: string;
  villaTitle: string;
  city: string;
  name: string;
  phone: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  rent?: number;
  commission?: number;
  commissionStatus?: "unpaid" | "awaiting" | "paid";
  commissionRef?: string;
  total: number;
  status: "pending" | "confirmed" | "cancelled";
  payment?: "onsite" | "transfer" | "online";
  createdAt: string;
  refundPercent?: number;
  refundAmount?: number;
  refundSettledAmount?: number;
  refundSettledAt?: string;
  refundNote?: string;
};

const COMMISSION_LABEL: Record<string, string> = {
  unpaid: "پرداخت‌نشده",
  awaiting: "در انتظار تأیید",
  paid: "پرداخت شده",
};

/** بررسی واریز کارمزد ۷٪ و مدیریت وضعیت رزروها. */
export function BookingsTab({
  csrf,
  notify,
}: {
  csrf: string;
  notify: (kind: "success" | "error", text: string) => void;
}) {
  const [list, setList] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [filter, setFilter] = useState<"awaiting" | "all">("awaiting");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    try {
      const result = await apiGet<{ bookings: AdminBooking[] }>("bookings");
      const sorted = [...(result.bookings ?? [])].sort((a, b) =>
        String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")),
      );
      setList(sorted);
    } catch (error) {
      notify("error", error instanceof ApiError ? error.message : "دریافت رزروها ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (code: string, status: "paid" | "reject") => {
    setBusy(code);
    try {
      await apiPost("booking_commission_confirm", { code, status }, csrf);
      await load();
      notify("success", status === "paid" ? "پرداخت کارمزد تأیید شد و رزرو کامل شد." : "پرداخت کارمزد رد شد.");
    } catch (error) {
      notify("error", error instanceof ApiError ? error.message : "ثبت نتیجه ناموفق بود.");
    } finally {
      setBusy("");
    }
  };

  const settleRefund = async (booking: AdminBooking) => {
    const suggested = String(booking.refundAmount ?? booking.rent ?? booking.total ?? 0);
    const entered = window.prompt("مبلغ بازپرداختی که واقعاً به مهمان برگشت (تومان):", suggested);
    if (entered === null) return;
    const amount = Number(entered.replace(/[^\d]/g, ""));
    if (!Number.isFinite(amount) || amount < 0) {
      notify("error", "مبلغ بازپرداخت معتبر نیست.");
      return;
    }
    const note = window.prompt("توضیح بازپرداخت (اختیاری): شمارهٔ پیگیری یا روش برگشت", booking.refundNote ?? "") ?? "";
    setBusy(booking.code);
    try {
      await apiPost("booking_refund", { code: booking.code, amount, note }, csrf);
      await load();
      notify("success", "بازپرداخت ثبت شد.");
    } catch (error) {
      notify("error", error instanceof ApiError ? error.message : "ثبت بازپرداخت ناموفق بود.");
    } finally {
      setBusy("");
    }
  };

  const shown = list.filter((b) => filter === "all" || b.commissionStatus === "awaiting");
  const term = query.trim().toLowerCase();
  const filtered = term
    ? shown.filter((b) =>
        [b.code, b.villaTitle, b.city, b.name, b.phone].some((value) =>
          String(value ?? "").toLowerCase().includes(term),
        ),
      )
    : shown;
  const pageSize = 20;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [query, filter]);

  const exportCsv = () => {
    const header = [
      "کد",
      "اقامتگاه",
      "شهر",
      "مهمان",
      "موبایل",
      "ورود",
      "خروج",
      "شب",
      "اجاره‌بها",
      "کارمزد ۷٪",
      "وضعیت رزرو",
      "وضعیت کارمزد",
      "شماره پیگیری",
      "تاریخ ثبت",
    ];
    const rows = filtered.map((b) => {
      const rent = b.rent ?? b.total;
      const commission = b.commission ?? Math.round(rent * 0.07);
      return [
        b.code,
        b.villaTitle,
        b.city,
        b.name,
        b.phone,
        b.checkIn,
        b.checkOut,
        String(b.nights),
        String(rent),
        String(commission),
        b.status === "confirmed" ? "تأییدشده" : b.status === "cancelled" ? "لغوشده" : "در انتظار",
        COMMISSION_LABEL[b.commissionStatus ?? "unpaid"],
        b.commissionRef ?? "",
        b.createdAt,
      ];
    });
    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((cell) => {
            const text = String(cell ?? "");
            // جلوگیری از اجرای فرمول در اکسل (CSV injection).
            const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
            return `"${safe.replace(/"/g, '""')}"`;
          })
          .join(","),
      )
      .join("\r\n");
    // BOM تا اکسل فارسی را درست نشان دهد.
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card
      title="رزروها و کارمزد ۷٪"
      desc="پس از تأیید میزبان، مهمان کارمزد ۷٪ سایت را واریز و شماره پیگیری را ثبت می‌کند. پس از بررسی واریز، پرداخت را اینجا تأیید کنید تا رزرو کامل شود."
    >
      <div className="admin-actions">
        <button type="button" className={filter === "awaiting" ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm"} onClick={() => setFilter("awaiting")}>
          در انتظار تأیید
        </button>
        <button type="button" className={filter === "all" ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm"} onClick={() => setFilter("all")}>
          همهٔ رزروها
        </button>
        <input
          className="input admin-search"
          placeholder="جستجو در کد، اقامتگاه، مهمان یا موبایل…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={exportCsv}
          disabled={filtered.length === 0}
        >
          خروجی CSV
        </button>
      </div>

      {loading ? (
        <p className="admin-hint">در حال دریافت رزروها…</p>
      ) : filtered.length === 0 ? (
        <p className="admin-hint">موردی برای نمایش نیست.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>کد</th>
                <th>اقامتگاه / مهمان</th>
                <th>تاریخ</th>
                <th>اجاره‌بها</th>
                <th>کارمزد ۷٪</th>
                <th>وضعیت رزرو</th>
                <th>کارمزد</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {paged.map((b) => {
                const rent = b.rent ?? b.total;
                const commission = b.commission ?? Math.round(rent * 0.07);
                return (
                  <tr key={b.code}>
                    <td dir="ltr">{b.code}</td>
                    <td>
                      {b.villaTitle}
                      <br />
                      <small>
                        {b.name} · <span dir="ltr">{faDigits(b.phone)}</span>
                      </small>
                    </td>
                    <td>
                      {faDate(b.checkIn)}
                      <br />
                      <small>
                        {faDate(b.checkOut)} · {faDigits(b.nights)} شب
                      </small>
                    </td>
                    <td>{money(rent)}</td>
                    <td>
                      {money(commission)}
                      {b.commissionRef ? (
                        <>
                          <br />
                          <small dir="ltr">{faDigits(b.commissionRef)}</small>
                        </>
                      ) : null}
                    </td>
                    <td>
                      {b.status === "confirmed" ? "تأییدشده" : b.status === "cancelled" ? "لغوشده" : "در انتظار"}
                      {b.status === "cancelled" && b.refundAmount ? (
                        <>
                          <br />
                          <small>
                            بازگشت {money(b.refundAmount)} ({faDigits(b.refundPercent ?? 0)}٪)
                            {b.refundSettledAmount ? ` · تسویه ${money(b.refundSettledAmount)}` : " · تسویه‌نشده"}
                          </small>
                        </>
                      ) : null}
                    </td>
                    <td>{COMMISSION_LABEL[b.commissionStatus ?? "unpaid"]}</td>
                    <td>
                      {b.commissionStatus === "awaiting" ? (
                        <div className="admin-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busy === b.code}
                            onClick={() => void decide(b.code, "paid")}
                          >
                            تأیید واریز
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={busy === b.code}
                            onClick={() => void decide(b.code, "reject")}
                          >
                            رد
                          </button>
                        </div>
                      ) : b.status === "cancelled" && (b.refundAmount ?? 0) > 0 ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={busy === b.code}
                          onClick={() => void settleRefund(b)}
                        >
                          {b.refundSettledAmount ? "ویرایش بازپرداخت" : "ثبت بازپرداخت"}
                        </button>
                      ) : b.commissionStatus === "paid" ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={busy === b.code}
                          onClick={() => void decide(b.code, "reject")}
                        >
                          برگشت به پرداخت‌نشده
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="admin-actions admin-pager">
            <span className="admin-hint">{faDigits(filtered.length)} رزرو</span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              قبلی
            </button>
            <span className="admin-hint">
              صفحهٔ {faDigits(currentPage)} از {faDigits(pageCount)}
            </span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={currentPage >= pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              بعدی
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
