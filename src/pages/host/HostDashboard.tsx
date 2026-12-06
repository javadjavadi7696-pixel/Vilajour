import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { HostShell } from "../../components/HostShell";
import { HostAuthGate } from "../../components/HostAuthGate";
import { Icon } from "../../components/Icons";
import { useStore } from "../../lib/store";
import { useHostOverview } from "../../lib/hostData";
import { faDate } from "../../lib/date";
import { faDigits, money, toFa } from "../../lib/format";

export function HostDashboard() {
  const { profile, user } = useStore();
  const { data, loading, error } = useHostOverview();
  const stats = data.stats;

  const rate = Math.round((stats.commissionRate || 0.07) * 100);
  const statsRows = [
    { label: "درآمد ناخالص تأییدشده", value: money(stats.income), icon: "wallet" },
    { label: `کمیسیون ویلاجور (${faDigits(rate)}٪)`, value: money(stats.commission), icon: "tag" },
    { label: "درآمد خالص شما", value: money(stats.netIncome), icon: "check" },
    { label: "کل رزروها", value: `${faDigits(stats.total)} رزرو`, icon: "calendar" },
    { label: "رزروهای پذیرش شده", value: `${faDigits(stats.confirmed)} پذیرش`, icon: "check" },
    { label: "رزروهای رد شده", value: `${faDigits(stats.cancelled)} رد شده`, icon: "close" },
    { label: "اقامتگاه‌های فعال", value: `${faDigits(stats.activeListings)} عدد`, icon: "home" },
    { label: "در انتظار تأیید", value: `${faDigits(stats.pendingListings)} عدد`, icon: "help" },
  ];

  const values = [
    profile.name || user?.name || "",
    profile.phone || user?.phone || "",
    profile.email,
    profile.avatar,
    profile.gender,
    profile.nationalId,
    profile.passport,
    profile.docName,
    profile.about,
  ];
  const filled = values.filter((v) => String(v).trim().length > 0).length;
  const overall = Math.round((filled / values.length) * 100);

  const percent = (list: string[]) =>
    Math.round((list.filter((v) => String(v).trim().length > 0).length / list.length) * 100);

  const personal = percent([
    profile.name || user?.name || "",
    profile.phone || user?.phone || "",
    profile.email,
    profile.avatar,
  ]);
  const extra = percent([profile.about, profile.gender, profile.nationalId, profile.passport, profile.docName]);
  const financial = 0;

  const progress = [
    { label: "اطلاعات فردی", value: personal },
    { label: "اطلاعات تکمیلی", value: extra },
    { label: "اطلاعات مالی", value: financial },
  ];

  return (
    <HostShell title="داشبورد" active="dashboard">
      <h2 className="hp-dash-title">داشبورد میزبان</h2>

      {!user ? (
        <HostAuthGate
          title="برای ورود به پنل میزبان حساب کاربری لازم است"
          text="وارد شوید یا ثبت‌نام کنید تا بتوانید اقامتگاه ثبت کنید، درخواست‌های رزرو را ببینید و تقویم خود را مدیریت کنید."
        />
      ) : (
        <>
          {error && <p className="hp-toast">{error}</p>}

          <section className="hp-card">
            <h3 className="hp-card-title">گزارش عملکرد شما</h3>
            {loading ? (
              <p className="hp-sec-desc">در حال دریافت اطلاعات…</p>
            ) : (
              <ul className="hp-stats">
                {statsRows.map((s) => (
                  <li key={s.label}>
                    <span className="hp-stat-label">
                      <Icon name={s.icon} size={18} />
                      {s.label}
                    </span>
                    <strong>{s.value}</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {data.requests.length > 0 && (
            <section className="hp-card">
              <div className="hp-sec-head">
                <h3>درخواست‌های در انتظار شما</h3>
                <Link to="/host/requests" className="hp-sec-link">
                  مدیریت
                  <Icon name="chevron" size={15} />
                </Link>
              </div>
              <ul className="hp-req-mini">
                {data.requests.slice(0, 3).map((request) => (
                  <li key={request.code}>
                    <span className="hp-req-avatar">{request.name.charAt(0)}</span>
                    <div>
                      <strong>{request.name}</strong>
                      <span>
                        {request.villaTitle} · {faDate(request.checkIn, "D MMM")} تا {faDate(request.checkOut, "D MMM")}
                      </span>
                    </div>
                    <span className="hp-req-total">{money(request.total)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="hp-card">
            <div className="hp-sec-head">
              <h3>مالی و تسویه</h3>
              <Link to="/host/finance" className="hp-sec-link">
                جزئیات
                <Icon name="chevron" size={15} />
              </Link>
            </div>
            <p className="hp-sec-desc">
              کمیسیون ویلاجور {faDigits(rate)}٪ از اجاره‌بهای هر رزرو تأییدشده است و از مبلغ تسویهٔ شما کسر می‌شود.
            </p>
          </section>

          <section className="hp-card hp-complete">
            <h3 className="hp-card-title hp-complete-title">تکمیل اطلاعات</h3>
            <p className="hp-complete-desc">
              اطلاعات کاربری خود را تکمیل کنید و شانس دریافت رزرو برای اقامتگاهتان را بالا ببرید.
            </p>

            <div className="hp-ring-row">
              <span className="hp-ring" style={{ "--pct": `${overall}%` } as CSSProperties} aria-label={`${overall} درصد`}>
                <span>{faDigits(overall)}٪</span>
              </span>
              <span className="hp-ring-text">از پروفایل شما کامل شده</span>
            </div>

            <div className="hp-progress-list">
              {progress.map((p) => (
                <Link key={p.label} to="/account" className="hp-progress-row">
                  <span className="hp-progress-label">{p.label}</span>
                  <span className="hp-bar-track">
                    <span className="hp-bar-fill" style={{ width: `${p.value}%` }} />
                  </span>
                  <span className="hp-progress-side">
                    <Icon name="pencil" size={14} />
                    {faDigits(p.value)}٪ ویرایش
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section className="hp-card">
            <div className="hp-sec-head">
              <h3>اقامتگاه‌های شما</h3>
              <Link to="/host/listings" className="hp-sec-link">
                نمایش همه
                <Icon name="chevron" size={15} />
              </Link>
            </div>
            <p className="hp-sec-desc">
              {stats.listings > 0
                ? `${toFa(stats.listings)} اقامتگاه ثبت کرده‌اید؛ ${toFa(stats.activeListings)} فعال و ${toFa(stats.pendingListings)} در انتظار تأیید است.`
                : "هنوز اقامتگاهی ثبت نکرده‌اید. با ثبت اقامتگاه، می‌توانید رزرو دریافت کنید."}
            </p>
            <Link to="/host/new" className="btn btn-outline btn-sm">
              افزودن اقامتگاه جدید
            </Link>
          </section>
        </>
      )}
    </HostShell>
  );
}
