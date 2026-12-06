import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HostShell } from "../../components/HostShell";
import { Icon } from "../../components/Icons";
import { useStore } from "../../lib/store";
import { faDigits, toEnDigits } from "../../lib/format";

export function HostAccount() {
  const { profile, user, updateProfile, logout, setMode } = useStore();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name || user?.name || "");
  const [nationalId, setNationalId] = useState(profile.nationalId || "");
  const [iban, setIban] = useState(profile.iban || "");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const displayName = profile.name.trim() || user?.name || "مهمان";
  const displayPhone = profile.phone || user?.phone || "";

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 2400);
  };

  const save = () => {
    const cleanIban = toEnDigits(iban).replace(/\s+/g, "").toUpperCase();
    if (cleanIban && !/^IR\d{24}$/.test(cleanIban)) {
      setError("شماره شبا باید با IR شروع شود و ۲۴ رقم داشته باشد.");
      return;
    }
    const cleanNationalId = toEnDigits(nationalId).replace(/\D/g, "");
    if (cleanNationalId && !/^\d{10}$/.test(cleanNationalId)) {
      setError("کد ملی باید ۱۰ رقم باشد.");
      return;
    }
    setError("");
    setEditing(false);
    flash("در حال ذخیره…");
    void updateProfile({ name: name.trim(), nationalId: cleanNationalId, iban: cleanIban }).then((message) =>
      flash(message ?? "ذخیره شد"),
    );
  };

  const toGuest = () => {
    setMode("guest");
    navigate("/");
  };

  return (
    <HostShell
      title="حساب کاربری"
      active="account"
      plain
      action={
        <button type="button" className="hp-edit-btn" onClick={() => setEditing((v) => !v)}>
          <Icon name="pencil" size={16} />
          ویرایش
        </button>
      }
    >
      {notice && <p className="hp-toast">{notice}</p>}

      <div className="hp-acc-profile">
        <div className="hp-acc-avatar">
          {profile.avatar ? <img src={profile.avatar} alt={displayName} /> : <Icon name="user" size={64} />}
        </div>
        <div className="hp-acc-id">
          <strong>{displayName}</strong>
          {displayPhone && (
            <span className="hp-acc-phone" dir="ltr">
              {faDigits(displayPhone)}
            </span>
          )}
          <span>خوش آمدید</span>
        </div>
      </div>

      {editing && (
        <div className="hp-edit">
          <label>
            نام و نام خانوادگی
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="نام شما" />
          </label>
          <label>
            کد ملی
            <input
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value)}
              placeholder="۱۰ رقم"
              inputMode="numeric"
              dir="ltr"
            />
          </label>
          <label>
            شماره شبا (برای دریافت اجاره‌بها)
            <input
              value={iban}
              onChange={(e) => setIban(e.target.value)}
              placeholder="IR000000000000000000000000"
              dir="ltr"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <p className="hp-acc-note">
            تغییر شمارهٔ موبایل نیازمند تأیید پیامکی است و فعلاً از این صفحه ممکن نیست. مدارک هویتی لازم نیست؛ فقط نام،
            شماره تماس و کد ملی کافی است.
          </p>
          <div className="hp-edit-actions">
            <button type="button" className="hp-edit-save" onClick={save}>
              ذخیره
            </button>
            <button type="button" className="hp-edit-cancel" onClick={() => setEditing(false)}>
              انصراف
            </button>
          </div>
        </div>
      )}

      {!editing && (
        <div className="hp-card">
          <h3 className="hp-card-title">اطلاعات میزبان</h3>
          <div className="hp-fin-nums">
            <span>
              کد ملی <strong dir="ltr">{profile.nationalId ? faDigits(profile.nationalId) : "ثبت نشده"}</strong>
            </span>
            <span>
              شبا <strong dir="ltr">{profile.iban ? faDigits(profile.iban) : "ثبت نشده"}</strong>
            </span>
          </div>
          {!profile.iban && (
            <p className="hp-count-note">
              تا وقتی شبا ثبت نشود، مهمان فقط می‌تواند اجاره را در محل پرداخت کند و گزینهٔ واریز برایش فعال نمی‌شود.
            </p>
          )}
        </div>
      )}

      <div className="hp-acc-menu">
        <Link to="/host/finance" className="hp-acc-row">
          <Icon name="wallet" size={22} />
          <span className="hp-acc-label">مالی و تسویه</span>
          <span className="hp-acc-chev">
            <Icon name="chevron" size={17} />
          </span>
        </Link>

        <button type="button" className="hp-acc-row is-switch" onClick={toGuest}>
          <Icon name="swap" size={22} />
          <span className="hp-acc-label">تغییر به مهمان</span>
        </button>

        <Link to="/host/requests" className="hp-acc-row">
          <Icon name="mail" size={22} />
          <span className="hp-acc-label">پیام‌ها و درخواست‌ها</span>
          <span className="hp-acc-chev">
            <Icon name="chevron" size={17} />
          </span>
        </Link>

        <Link to="/support" className="hp-acc-row">
          <Icon name="headset" size={22} />
          <span className="hp-acc-label">ارتباط با پشتیبانی</span>
          <span className="hp-acc-chev">
            <Icon name="chevron" size={17} />
          </span>
        </Link>

        <Link to="/rules" className="hp-acc-row">
          <Icon name="rules" size={22} />
          <span className="hp-acc-label">قوانین و مقررات میزبان</span>
          <span className="hp-acc-chev">
            <Icon name="chevron" size={17} />
          </span>
        </Link>

        <Link to="/about" className="hp-acc-row">
          <Icon name="pin" size={22} />
          <span className="hp-acc-label">درباره ما</span>
          <span className="hp-acc-chev">
            <Icon name="chevron" size={17} />
          </span>
        </Link>

        <button
          type="button"
          className="hp-acc-row is-danger"
          onClick={() => {
            logout();
            setMode("guest");
            navigate("/");
          }}
        >
          <Icon name="logout" size={22} />
          <span className="hp-acc-label">خروج</span>
        </button>
      </div>
    </HostShell>
  );
}
