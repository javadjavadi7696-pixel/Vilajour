import { useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/Icons";
import { HostWizard } from "../components/HostWizard";

export function Host() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) return setError("نام و نام خانوادگی را کامل وارد کنید.");
    if (!/^09\d{9}$/.test(phone)) return setError("شماره موبایل معتبر وارد کنید.");
    if (city.trim().length < 2) return setError("شهر اقامتگاه را وارد کنید.");
    setError("");
    setSent(true);
  };

  return (
    <div className="host-page">
      <section className="host-hero">
        <div className="container host-hero-inner">
          <div>
            <span className="eyebrow">
              <Icon name="sparkle" size={14} filled /> میزبانی در ویلاجور
            </span>
            <h1>خانه‌ات را به مسافران اجاره بده</h1>
            <p>
              اگر خانه، ویلا یا سوئیت خالی داری، با ثبت رایگان در ویلاجور آن را به مسافران معرفی کن. تقویم،
              قیمت و قوانین خانه را خودت تعیین می‌کنی و مبلغ را با هماهنگی مهمان، هنگام ورود دریافت می‌کنی.
            </p>
            <div className="host-stats">
              <div>
                <strong>کمیسیون شفاف ۷٪</strong>
                <span>در ثبت اولیه</span>
              </div>
              <div>
                <strong>بررسی سریع</strong>
                <span>پس از تکمیل اطلاعات</span>
              </div>
              <div>
                <strong>۰ تومان</strong>
                <span>هزینه ثبت اولیه</span>
              </div>
            </div>
          </div>
          <div className="host-form-card">
            {sent ? (
              <div className="host-success">
                <div className="success-icon small">
                  <Icon name="check" size={24} />
                </div>
                <h3>درخواست شما ثبت شد</h3>
                <p>کارشناس ویلاجور در اولین فرصت برای تکمیل ثبت اقامتگاه با شما تماس می‌گیرد.</p>
                <Link to="/" className="btn btn-outline btn-block">
                  بازگشت به صفحه اصلی
                </Link>
              </div>
            ) : (
              <form onSubmit={submit} className="stack">
                <h3>ثبت درخواست میزبانی</h3>
                <label className="input-label">
                  نام و نام خانوادگی
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلا حسن رضایی" />
                </label>
                <label className="input-label">
                  شماره موبایل
                  <input
                    className="input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 11))}
                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                    inputMode="tel"
                    dir="ltr"
                  />
                </label>
                <label className="input-label">
                  شهر اقامتگاه
                  <input className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="مثلا رامسر" />
                </label>
                {error && <p className="form-error">{error}</p>}
                <button className="btn btn-primary btn-block" type="submit">
                  درخواست تماس
                </button>
                <p className="modal-note">این فرم نمایشی است و اطلاعات را جایی ارسال نمی‌کند.</p>
              </form>
            )}
          </div>
        </div>
      </section>

      <HostWizard />

      <section className="container section">
        <div className="section-head">
          <div>
            <h2 className="section-title">میزبانی در سه قدم</h2>
            <p className="section-sub">از ثبت اقامتگاه تا دریافت اولین پرداخت</p>
          </div>
        </div>
        <div className="host-steps">
          {[
            { t: "اقامتگاهت را ثبت کن", d: "عکس‌ها، امکانات، ظرفیت و موقعیت مکانی را در پنل میزبان وارد کن.", i: "home" },
            { t: "تقویم و قیمت را تعیین کن", d: "روزهای آزاد، قیمت هر شب، تخفیف‌ها و قوانین خانه با خودت است.", i: "calendar" },
            { t: "رزرو بگیر و درآمد داشته باش", d: "درخواست‌ها را تأیید کن؛ مبلغ رزرو را با هماهنگی مهمان هنگام ورود دریافت می‌کنی.", i: "card" },
          ].map((s, i) => (
            <article className="host-step" key={s.t}>
              <span className="step-num">{i + 1}</span>
              <span className="step-icon">
                <Icon name={s.i} size={22} />
              </span>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="host-benefits">
          {[
            { t: "پشتیبانی", d: "پشتیبانی روزانه برای ثبت و مدیریت اقامتگاه.", i: "shield" },
            { t: "کنترل کامل", d: "هر زمان اقامتگاه را از تقویم خارج یا قیمت را تغییر می‌دهی.", i: "sliders" },
            { t: "پرداخت شفاف", d: "مبلغ و شرایط پرداخت از قبل مشخص است؛ پرداخت با هماهنگی مهمان انجام می‌شود.", i: "card" },
          ].map((b) => (
            <div key={b.t} className="benefit">
              <Icon name={b.i} size={22} />
              <div>
                <strong>{b.t}</strong>
                <span>{b.d}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
