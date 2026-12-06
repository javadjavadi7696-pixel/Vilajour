import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "../components/Icons";
import { useStore } from "../lib/store";
import { faDigits } from "../lib/format";
import { ApiError, apiPost } from "../lib/api";

type FieldProps = {
  label: string;
  value: string;
  placeholder: string;
  options?: string[];
  dir?: "ltr";
  onSave: (v: string) => void;
  locked?: boolean;
  note?: string;
};

function AccountField({ label, value, placeholder, options, dir, onSave, locked = false, note }: FieldProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  const save = () => {
    onSave(draft.trim());
    setEditing(false);
  };

  return (
    <div className={`acc-row ${editing ? "editing" : ""}`}>
      <div className="acc-row-main">
        <span className="acc-label">{label}</span>
        {editing ? (
          options ? (
            <select className="acc-input" value={draft} onChange={(e) => setDraft(e.target.value)}>
              {options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ) : (
            <input
              className="acc-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={placeholder}
              dir={dir}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
                if (e.key === "Escape") setEditing(false);
              }}
            />
          )
        ) : (
          <span className={`acc-value ${value ? "" : "muted"}`}>{value || placeholder}</span>
        )}
        {note && <span className="acc-locked-note">{note}</span>}
      </div>
      <div className="acc-row-actions">
        {editing ? (
          <>
            <button className="acc-save" onClick={save}>
              ذخیره
            </button>
            <button className="acc-icon-btn" onClick={() => setEditing(false)} aria-label="انصراف">
              <Icon name="close" size={16} />
            </button>
          </>
        ) : locked ? null : (
          <button
            className="acc-icon-btn"
            onClick={() => {
              setDraft(value);
              setEditing(true);
            }}
            aria-label={`ویرایش ${label}`}
          >
            <Icon name="pencil" size={17} />
          </button>
        )}
      </div>
    </div>
  );
}

function readAvatar(file: File, done: (data: string) => void) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const size = 256;
    const scale = Math.min(size / img.width, size / img.height, 1);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    done(canvas.toDataURL("image/jpeg", 0.82));
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
}

export function Account() {
  const { profile, updateProfile, user, logout } = useStore();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const nationalCardRef = useRef<HTMLInputElement>(null);
  const [showFiles, setShowFiles] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [passOld, setPassOld] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [passMsg, setPassMsg] = useState("");
  const [notice, setNotice] = useState("");
  // کاربری که همین حالا اولین رمز را تعیین کرده، بدون نیاز به بارگذاری مجدد وارد حالت «تغییر رمز» می‌شود.
  const [hasLocalPassword, setHasLocalPassword] = useState(false);

  const name = profile.name.trim() || user?.name || "مهمان";
  const hasPassword = Boolean(user?.hasPassword || hasLocalPassword);
  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 2200);
  };

  const saveIdentity = (patch: Partial<typeof profile>) => {
    flash("در حال ذخیره…");
    void updateProfile(patch).then((message) => flash(message ?? "ذخیره شد"));
  };

  const onAvatarPick = (file?: File | null) => {
    if (!file) return;
    readAvatar(file, (data) => saveIdentity({ avatar: data }));
  };

  const removeAccount = async () => {
    if (!window.confirm("حساب کاربری و اطلاعات آن حذف شود؟ این کار قابل بازگشت نیست.")) return;
    if (user) {
      // کاربرانی که با کد پیامکی وارد شده‌اند رمز عبور ندارند و نباید پشت این مرحله گیر کنند.
      let password = "";
      if (user.hasPassword) {
        const entered = window.prompt("برای تأیید حذف حساب، رمز عبور خود را وارد کنید:");
        if (!entered) return;
        password = entered;
      }
      try {
        await apiPost("user_delete", { password });
      } catch (error) {
        flash(error instanceof ApiError ? error.message : "حذف حساب انجام نشد.");
        return;
      }
    }
    await logout();
    navigate("/");
  };

  const logoutAll = async () => {
    if (!window.confirm("از همهٔ دستگاه‌ها خارج شوید؟ برای ورود دوباره باید رمز یا کد پیامکی وارد کنید.")) return;
    try {
      await apiPost("user_logout_all", {});
    } catch (error) {
      flash(error instanceof ApiError ? error.message : "خروج انجام نشد.");
      return;
    }
    await logout();
    navigate("/");
  };

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pass.length < 6) return setPassMsg("رمز عبور باید حداقل ۶ کاراکتر باشد.");
    if (pass !== pass2) return setPassMsg("تکرار رمز عبور مطابقت ندارد.");
    if (!user) return setPassMsg("برای تغییر رمز ابتدا وارد حساب کاربری شوید.");
    try {
      await apiPost("user_password", { current: passOld, password: pass });
      if (!user.hasPassword) setHasLocalPassword(true);
      setPassMsg("رمز عبور با موفقیت ذخیره شد.");
      setPassOld("");
      setPass("");
      setPass2("");
    } catch (error) {
      setPassMsg(error instanceof ApiError ? error.message : "تغییر رمز انجام نشد.");
    }
  };

  return (
    <div className="account-page">
      <div className="account-hero">
        <div className="container">
          <nav className="account-crumb" aria-label="مسیر صفحه">
            <Link to="/">ویلاجور</Link>
            <Icon name="chevronLeft" size={13} />
            <span>حساب کاربری</span>
          </nav>
        </div>
        <div className="account-hero-pattern" aria-hidden="true" />
      </div>

      <div className="container account-body">
        <div className="account-avatar-wrap">
          <div className="account-avatar">
            {profile.avatar ? <img src={profile.avatar} alt={name} /> : <Icon name="user" size={72} />}
          </div>
          <button
            className="account-avatar-add"
            onClick={() => fileRef.current?.click()}
            aria-label="افزودن عکس حساب کاربری"
          >
            <Icon name="plus" size={18} />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => onAvatarPick(e.target.files?.[0])}
          />
        </div>

        <div className="account-name-row">
          <h1 className="account-name">{name}</h1>
          {user?.phone ? <span className="account-phone" dir="ltr">{faDigits(user.phone)}</span> : null}
        </div>

        {notice && <p className="acc-toast">{notice}</p>}

        {!user && (
          <div className="acc-guest">
            <Icon name="info" size={17} />
            <span>برای ذخیره‌ی دائمی اطلاعات و مشاهده سفرها، از منوی بالا وارد حساب کاربری شوید.</span>
          </div>
        )}

        <section className="account-card">
          <AccountField
            label="نام و نام خانوادگی"
            value={profile.name}
            placeholder="نام خود را وارد کنید"
            onSave={(v) => saveIdentity({ name: v })}
          />
          <AccountField
            label="شماره موبایل"
            value={profile.phone}
            placeholder="۰۹۱۲۳۴۵۶۷۸۹"
            dir="ltr"
            locked
            note="تغییر شماره نیازمند تأیید پیامکی است و فعلاً از این صفحه ممکن نیست."
            onSave={() => {}}
          />
          <AccountField
            label="آدرس ایمیل"
            value={profile.email}
            placeholder="example@mail.com"
            dir="ltr"
            onSave={(v) => saveIdentity({ email: v })}
          />
          <AccountField
            label="کد ملی و تصویر کارت ملی"
            value={profile.nationalId}
            placeholder="کد ملی ۱۰ رقمی"
            dir="ltr"
            onSave={(v) => saveIdentity({ nationalId: v.replace(/[^\d]/g, "").slice(0, 10) })}
          />
          <AccountField
            label="شماره پاسپورت"
            value={profile.passport}
            placeholder="برای مهمانان خارجی"
            dir="ltr"
            onSave={(v) => saveIdentity({ passport: v })}
          />
          <AccountField
            label="جنسیت"
            value={profile.gender}
            placeholder="ثبت نشده"
            options={["مرد", "زن"]}
            onSave={(v) => saveIdentity({ gender: v })}
          />
          <AccountField
            label="درباره خودتان"
            value={profile.about}
            placeholder="چند خط درباره خودتان بنویسید"
            onSave={(v) => saveIdentity({ about: v })}
          />

          <div className="acc-files">
            <button className="acc-files-head" onClick={() => setShowFiles((v) => !v)} aria-expanded={showFiles}>
              <span>بارگذاری فایل</span>
              <Icon name="chevron" size={17} className={showFiles ? "acc-chev open" : "acc-chev"} />
            </button>
            {showFiles && (
              <div className="acc-files-body">
                <p className="acc-files-hint">تصویر کارت ملی یا مدارک هویتی را بارگذاری کنید (JPG یا PDF).</p>
                <button className="acc-upload" onClick={() => nationalCardRef.current?.click()}>
                  <Icon name="doc" size={18} />
                  <span>{profile.docName || "انتخاب فایل"}</span>
                </button>
                <input
                  ref={nationalCardRef}
                  type="file"
                  accept="image/*,application/pdf"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) saveIdentity({ docName: f.name });
                  }}
                />
              </div>
            )}
          </div>
        </section>

        <div className="account-actions">
          <button className="btn btn-outline" onClick={() => setPassOpen((v) => !v)}>
            <Icon name="lock" size={16} /> {hasPassword ? "تغییر رمز عبور" : "تعیین رمز عبور"}
          </button>
          <button className="btn btn-outline" onClick={() => void logoutAll()}>
            <Icon name="logout" size={16} /> خروج از همهٔ دستگاه‌ها
          </button>
          <button className="btn acc-delete" onClick={removeAccount}>
            <Icon name="trash" size={16} /> حذف حساب کاربری
          </button>
        </div>

        {passOpen && (
          <form className="account-card acc-pass" onSubmit={submitPassword}>
            <h2>{hasPassword ? "تغییر رمز عبور" : "تعیین رمز عبور"}</h2>
            {!hasPassword && (
              <p className="acc-pass-msg">
                حساب شما با کد پیامکی ساخته شده و هنوز رمز عبور ندارد؛ با تعیین رمز می‌توانید بعداً بدون پیامک وارد شوید.
              </p>
            )}
            <div className="form-grid">
              {hasPassword && (
                <label className="input-label">
                  رمز عبور فعلی
                  <input
                    className="input"
                    type="password"
                    value={passOld}
                    onChange={(e) => setPassOld(e.target.value)}
                    autoComplete="current-password"
                  />
                </label>
              )}
              <label className="input-label">
                رمز عبور جدید
                <input
                  className="input"
                  type="password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  autoComplete="new-password"
                />
              </label>
              <label className="input-label">
                تکرار رمز عبور
                <input
                  className="input"
                  type="password"
                  value={pass2}
                  onChange={(e) => setPass2(e.target.value)}
                  autoComplete="new-password"
                />
              </label>
            </div>
            {passMsg && <p className="acc-pass-msg">{passMsg}</p>}
            <button className="btn btn-primary" type="submit">
              ذخیره رمز عبور
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
