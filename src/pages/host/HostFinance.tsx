import { Link } from "react-router-dom";
import { HostShell, HostEmpty } from "../../components/HostShell";
import { HostAuthGate } from "../../components/HostAuthGate";
import { Icon } from "../../components/Icons";
import { useHostOverview } from "../../lib/hostData";
import { faDate } from "../../lib/date";
import { faDigits, money, toFa } from "../../lib/format";

export function HostFinance() {
  const { data, loading, user } = useHostOverview();
  const stats = data.stats;
  const rate = Math.round((stats.commissionRate || 0.07) * 100);

  return (
    <HostShell title="مالی و تسویه" active="dashboard">
      {!user ? (
        <HostAuthGate title="گزارش مالی میزبان" text="برای دیدن درآمد، کمیسیون و مبلغ تسویه وارد حساب کاربری شوید." />
      ) : loading ? (
        <p className="hp-sec-desc">در حال محاسبهٔ گزارش مالی…</p>
      ) : (
        <>
          <section className="hp-card">
            <h3 className="hp-card-title">خلاصهٔ مالی</h3>
            <ul className="hp-stats">
              <li>
                <span className="hp-stat-label">
                  <Icon name="wallet" size={18} /> کل اجاره‌بهای رزروها
                </span>
                <strong>{money(stats.income)}</strong>
              </li>
              <li>
                <span className="hp-stat-label">
                  <Icon name="tag" size={18} /> کارمزد {faDigits(rate)}٪ سایت (سهم مهمان)
                </span>
                <strong>{money(stats.commission)}</strong>
              </li>
              <li>
                <span className="hp-stat-label">
                  <Icon name="check" size={18} /> کارمزد تأییدشده / در انتظار
                </span>
                <strong>
                  {money(stats.commissionPaid ?? 0)} / {money(stats.commissionPending ?? 0)}
                </strong>
              </li>
              <li>
                <span className="hp-stat-label">
                  <Icon name="wallet" size={18} /> سهم شما (کل اجاره‌بها)
                </span>
                <strong>{money(stats.netIncome)}</strong>
              </li>
              <li>
                <span className="hp-stat-label">
                  <Icon name="calendar" size={18} /> رزروهای تأییدشده
                </span>
                <strong>{faDigits(stats.confirmed)} رزرو</strong>
              </li>
            </ul>
            <p className="hp-count-note">
              کل اجاره‌بها به میزبان تعلق دارد و کارمزد {faDigits(rate)}٪ سایت جداگانه از مهمان دریافت می‌شود؛ این کارمزد از
              مبلغ شما کسر نمی‌شود. شماره شبای خود را در «حساب کاربری» ثبت کنید تا مهمان بتواند اجاره را واریز کند.
            </p>
          </section>

          <section className="hp-card">
            <div className="hp-sec-head">
              <h3>ریز رزروهای تأییدشده</h3>
              <Link to="/host/reservations" className="hp-sec-link">
                رزروها
                <Icon name="chevron" size={15} />
              </Link>
            </div>
            {data.reservations.length === 0 ? (
              <HostEmpty text="هنوز رزرو تأییدشده‌ای ندارید" />
            ) : (
              <div className="hp-fin-list">
                {data.reservations.map((b) => {
                  const rent = b.rent ?? b.total;
                  const commission = b.commission ?? Math.round(rent * (stats.commissionRate || 0.07));
                  const payout = b.payout ?? rent;
                  const commissionLabel =
                    b.commissionStatus === "paid"
                      ? "پرداخت شده"
                      : b.commissionStatus === "awaiting"
                        ? "در انتظار تأیید"
                        : "پرداخت‌نشده";
                  return (
                    <article className="hp-fin-row" key={b.code}>
                      <div className="hp-fin-head">
                        <strong>{b.villaTitle}</strong>
                        <span className="hp-book-code">{b.code}</span>
                      </div>
                      <p className="hp-sec-desc">
                        {faDate(b.checkIn)} تا {faDate(b.checkOut)} · {toFa(b.nights)} شب · مهمان: {b.name}
                      </p>
                      <div className="hp-fin-nums">
                        <span>
                          اجاره‌بها <strong>{money(rent)}</strong>
                        </span>
                        <span>
                          کارمزد {faDigits(rate)}٪ (مهمان) <strong>{money(commission)}</strong> · {commissionLabel}
                        </span>
                        <span className="is-net">
                          سهم شما <strong>{money(payout)}</strong>
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </HostShell>
  );
}
