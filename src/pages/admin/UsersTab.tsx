import { useCallback, useEffect, useState } from "react";
import { ApiError, apiGet, apiPost } from "../../lib/api";
import { Card } from "./shared";
import { faDate } from "../../lib/date";
import { faDigits } from "../../lib/format";

type AdminUser = {
  id: string;
  name: string;
  phone: string;
  host: boolean;
  hasPassword: boolean;
  createdAt: string;
  favorites: number;
};

type AdminReview = {
  id: string;
  villaId: string;
  villaTitle?: string;
  userId?: string;
  name: string;
  rating: number;
  text: string;
  createdAt: string;
};

type BackupFile = {
  name: string;
  size: number;
  at: string;
};

type AuditEvent = {
  at: string;
  action: string;
  ip: string;
  user: string;
  meta?: Record<string, unknown>;
};

type ErrorLog = {
  at: string;
  level: string;
  message: string;
  uri?: string;
  context?: Record<string, unknown>;
};

/** کاربران، نظرات و آخرین رویدادهای پنل؛ پیش‌تر هیچ‌کدام در پنل دیده نمی‌شدند. */
export function UsersTab({
  csrf,
  notify,
}: {
  csrf: string;
  notify: (kind: "success" | "error", text: string) => void;
}) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [backups, setBackups] = useState<BackupFile[]>([]);
  const [logs, setLogs] = useState<ErrorLog[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [u, r, a, b, l] = await Promise.all([
        apiGet<{ users: AdminUser[] }>("admin_users"),
        apiGet<{ reviews: AdminReview[] }>("admin_reviews"),
        apiGet<{ events: AuditEvent[] }>("admin_audit"),
        apiGet<{ backups: BackupFile[] }>("admin_backups"),
        apiGet<{ logs: ErrorLog[] }>("admin_logs"),
      ]);
      setUsers(u.users ?? []);
      setReviews(r.reviews ?? []);
      setEvents(a.events ?? []);
      setBackups(b.backups ?? []);
      setLogs(l.logs ?? []);
    } catch (error) {
      notify("error", error instanceof ApiError ? error.message : "دریافت اطلاعات ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const removeReview = async (review: AdminReview) => {
    if (!window.confirm("این نظر برای همیشه حذف شود؟")) return;
    setBusy(review.id);
    try {
      await apiPost("admin_review_delete", { id: review.id }, csrf);
      setReviews((list) => list.filter((item) => item.id !== review.id));
      notify("success", "نظر حذف شد.");
    } catch (error) {
      notify("error", error instanceof ApiError ? error.message : "حذف نظر ناموفق بود.");
    } finally {
      setBusy("");
    }
  };

  const clearLogs = async () => {
    if (!window.confirm("فایل گزارش خطا پاک شود؟")) return;
    try {
      await apiPost("admin_logs_clear", {}, csrf);
      setLogs([]);
      notify("success", "گزارش خطاها پاک شد.");
    } catch (error) {
      notify("error", error instanceof ApiError ? error.message : "پاک کردن گزارش ناموفق بود.");
    }
  };

  const q = query.trim();
  const filteredUsers = q
    ? users.filter((u) => u.name.includes(q) || u.phone.includes(q) || u.id.includes(q))
    : users;

  return (
    <div className="stack">
      <Card title="کاربران" desc="فهرست حساب‌های ساخته‌شده؛ شماره، نقش میزبان و تاریخ عضویت.">
        <label className="input-label">
          جست‌وجو
          <input
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="نام یا شمارهٔ موبایل"
          />
        </label>
        {loading ? (
          <p className="admin-hint">در حال دریافت…</p>
        ) : filteredUsers.length === 0 ? (
          <p className="admin-hint">کاربری پیدا نشد.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>نام</th>
                  <th>موبایل</th>
                  <th>نقش</th>
                  <th>رمز</th>
                  <th>علاقه‌مندی</th>
                  <th>عضویت</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.slice(0, 200).map((u) => (
                  <tr key={u.id}>
                    <td>{u.name || "بدون نام"}</td>
                    <td dir="ltr">{faDigits(u.phone)}</td>
                    <td>{u.host ? "میزبان" : "مهمان"}</td>
                    <td>{u.hasPassword ? "دارد" : "با پیامک"}</td>
                    <td>{faDigits(u.favorites)}</td>
                    <td>{u.createdAt ? faDate(u.createdAt.slice(0, 10)) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="نظرات کاربران" desc="نظرات تأییدشدهٔ مهمانان؛ نظر نامناسب را حذف کنید.">
        {reviews.length === 0 ? (
          <p className="admin-hint">هنوز نظری ثبت نشده است.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>اقامتگاه</th>
                  <th>نویسنده</th>
                  <th>امتیاز</th>
                  <th>متن</th>
                  <th>تاریخ</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {reviews.map((r) => (
                  <tr key={r.id}>
                    <td>{r.villaTitle || r.villaId}</td>
                    <td>{r.name}</td>
                    <td>{faDigits(r.rating)}</td>
                    <td className="admin-review-text">{r.text}</td>
                    <td>{r.createdAt ? faDate(r.createdAt.slice(0, 10)) : "—"}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={busy === r.id}
                        onClick={() => void removeReview(r)}
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="پشتیبان‌های داده" desc="نسخهٔ خودکار فایل‌های داده پیش از هر ذخیره؛ برای دانلود روی نام فایل بزنید.">
        {backups.length === 0 ? (
          <p className="admin-hint">هنوز پشتیبانی ساخته نشده است.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>فایل</th>
                  <th>حجم</th>
                  <th>تاریخ</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {backups.slice(0, 20).map((file) => (
                  <tr key={file.name}>
                    <td dir="ltr">{file.name}</td>
                    <td>{faDigits(Math.max(1, Math.round(file.size / 1024)))} کیلوبایت</td>
                    <td dir="ltr">{file.at.replace("T", " ").slice(0, 16)}</td>
                    <td>
                      <a
                        className="btn btn-outline btn-sm"
                        href={`/api/index.php?action=admin_backup_download&file=${encodeURIComponent(file.name)}`}
                      >
                        دانلود
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="گزارش خطاها" desc="خطاها و هشدارهای PHP سرور (آخرین ۳۰۰ مورد)؛ برای پایش و رفع مشکل.">
        <div className="hp-edit-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void load()}>
            به‌روزرسانی
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void clearLogs()} disabled={logs.length === 0}>
            پاک کردن گزارش
          </button>
        </div>
        {logs.length === 0 ? (
          <p className="admin-hint">خطایی ثبت نشده است.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>زمان</th>
                  <th>سطح</th>
                  <th>پیام</th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 100).map((log, index) => (
                  <tr key={`${log.at}-${index}`}>
                    <td dir="ltr">{log.at.replace("T", " ").slice(0, 16)}</td>
                    <td dir="ltr">{log.level}</td>
                    <td className="admin-review-text">
                      {log.message}
                      {log.uri ? <span dir="ltr"> — {log.uri}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="رویدادهای اخیر" desc="آخرین ۲۰۰ عملیات ثبت‌شده در audit.log.">
        {events.length === 0 ? (
          <p className="admin-hint">رویدادی ثبت نشده است.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>زمان</th>
                  <th>عملیات</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {events.slice(0, 100).map((event, index) => (
                  <tr key={`${event.at}-${index}`}>
                    <td dir="ltr">{event.at.replace("T", " ").slice(0, 16)}</td>
                    <td dir="ltr">{event.action}</td>
                    <td dir="ltr">{event.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
