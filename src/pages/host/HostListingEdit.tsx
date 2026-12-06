import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { HostShell } from "../../components/HostShell";
import { HostAuthGate } from "../../components/HostAuthGate";
import { Icon } from "../../components/Icons";
import { ApiError, apiGet, apiPost, apiUpload } from "../../lib/api";
import { useStore } from "../../lib/store";
import { faDigits } from "../../lib/format";
import { CANCELLATION_POLICIES, POLICY_KEYS, policyInfo } from "../../lib/policy";

type HostVilla = {
  id: string;
  name?: string;
  city?: string;
  province?: string;
  area?: string;
  address?: string;
  type?: string;
  region?: string;
  price?: number;
  discount?: number;
  capacity?: number;
  bedrooms?: number;
  beds?: number;
  baths?: number;
  size?: number;
  images?: string[];
  amenities?: string[];
  rules?: string[];
  description?: string;
  instantBooking?: boolean;
  minNights?: number;
  cancellationPolicy?: string;
  extraGuestPrice?: number;
  extraGuestAfter?: number;
  lat?: number | null;
  lng?: number | null;
  status?: string;
  updatedAt?: string;
};

type IcalSource = { url: string; fetchedAt: number; days: number; error: string };
type IcalInfo = { ok: true; feedUrl: string; urls: string[]; sources: IcalSource[]; maxUrls: number };

const STATUS_LABEL: Record<string, string> = {
  active: "فعال",
  inactive: "غیرفعال",
  pending: "در انتظار تأیید",
  defect: "دارای نقص",
  draft: "پیش‌نویس",
};

export function HostListingEdit() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { user, authReady } = useStore();
  const [villa, setVilla] = useState<HostVilla | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [amenityDraft, setAmenityDraft] = useState("");
  const [rulesText, setRulesText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [ical, setIcal] = useState<IcalInfo | null>(null);
  const [icalUrlsText, setIcalUrlsText] = useState("");
  const [icalBusy, setIcalBusy] = useState("");

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 3200);
  };

  const loadIcal = async () => {
    try {
      const result = await apiGet<IcalInfo>(`host_ical&id=${encodeURIComponent(id)}`);
      setIcal(result);
      setIcalUrlsText((result.urls ?? []).join("\n"));
    } catch {
      /* بخش تقویم اختیاری است و نباید ویرایش اقامتگاه را متوقف کند */
    }
  };

  useEffect(() => {
    if (!authReady || !user) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    apiGet<{ villa: HostVilla }>(`host_villa_get&id=${encodeURIComponent(id)}`)
      .then((result) => {
        if (!alive) return;
        setVilla(result.villa);
        setRulesText((result.villa.rules ?? []).join("\n"));
        setError("");
      })
      .catch((err) => {
        if (!alive) return;
        setError(err instanceof ApiError ? err.message : "دریافت اطلاعات اقامتگاه ممکن نشد.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [authReady, user, id]);

  useEffect(() => {
    if (!authReady || !user) return;
    void loadIcal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user, id]);

  const set = <K extends keyof HostVilla>(key: K, value: HostVilla[K]) => {
    setVilla((current) => (current ? { ...current, [key]: value } : current));
  };

  const num = (value: unknown) => Number(String(value ?? "").replace(/\D/g, "")) || 0;

  const upload = async (file: File | undefined) => {
    if (!file || !villa) return;
    setUploading(true);
    try {
      const result = await apiUpload(file);
      set("images", [...(villa.images ?? []), result.url]);
      flash("تصویر آپلود شد.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "آپلود تصویر ناموفق بود.");
    } finally {
      setUploading(false);
    }
  };

  const rotateIcal = async () => {
    if (!villa) return;
    if (
      !window.confirm(
        "لینک فعلی iCal باطل شود و لینک تازه ساخته شود؟ بعد از این کار باید لینک جدید را در Airbnb/Booking به‌روز کنید.",
      )
    ) {
      return;
    }
    setIcalBusy("rotate");
    setError("");
    try {
      const result = await apiPost<{ feedUrl: string }>("host_ical_regenerate", { id: villa.id });
      setIcal((current) => (current ? { ...current, feedUrl: result.feedUrl } : current));
      flash("لینک تازه ساخته شد؛ لینک قبلی دیگر کار نمی‌کند.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "ساخت لینک جدید ناموفق بود.");
    } finally {
      setIcalBusy("");
    }
  };

  const saveIcal = async (sync: boolean) => {
    if (!villa) return;
    const urls = icalUrlsText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    setIcalBusy(sync ? "sync" : "save");
    setError("");
    try {
      await apiPost("host_ical_save", { id: villa.id, urls });
      if (sync) {
        const result = await apiPost<{ sources: IcalSource[]; blocked: string[] }>("host_ical_sync", {
          id: villa.id,
        });
        flash(`همگام‌سازی انجام شد؛ ${faDigits((result.blocked ?? []).length)} روز مسدود شد.`);
      } else {
        flash("نشانی تقویم‌ها ذخیره شد.");
      }
      await loadIcal();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "ذخیره یا همگام‌سازی تقویم ناموفق بود.");
    } finally {
      setIcalBusy("");
    }
  };

  const save = async () => {
    if (!villa) return;
    setSaving(true);
    setError("");
    try {
      const rules = rulesText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      await apiPost("host_villa_update", {
        id: villa.id,
        title: villa.name ?? "",
        city: villa.city ?? "",
        province: villa.province ?? "",
        area: villa.area ?? "",
        address: villa.address ?? "",
        type: villa.type ?? "ویلا",
        region: villa.region ?? "",
        price: num(villa.price),
        discount: num(villa.discount),
        capacity: num(villa.capacity),
        bedrooms: num(villa.bedrooms),
        beds: num(villa.beds),
        baths: num(villa.baths),
        size: num(villa.size),
        photos: villa.images ?? [],
        amenities: villa.amenities ?? [],
        rules,
        description: villa.description ?? "",
        instantBooking: Boolean(villa.instantBooking),
        minNights: num(villa.minNights),
        cancellationPolicy: villa.cancellationPolicy ?? "moderate",
        extraGuestPrice: num(villa.extraGuestPrice),
        extraGuestAfter: num(villa.extraGuestAfter),
        lat: villa.lat ?? null,
        lng: villa.lng ?? null,
      });
      flash("تغییرات ذخیره شد.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "ذخیرهٔ تغییرات انجام نشد.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async () => {
    if (!villa) return;
    const next = villa.status === "active" ? "inactive" : "active";
    try {
      await apiPost("host_villa_status", { id: villa.id, status: next });
      set("status", next);
      flash(next === "active" ? "اقامتگاه فعال شد." : "اقامتگاه غیرفعال شد و از سایت برداشته شد.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تغییر وضعیت انجام نشد.");
    }
  };

  const remove = async () => {
    if (!villa) return;
    if (!window.confirm("این اقامتگاه برای همیشه حذف شود؟ این کار قابل بازگشت نیست.")) return;
    try {
      await apiPost("host_villa_delete", { id: villa.id });
      navigate("/host/listings");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "حذف اقامتگاه انجام نشد.");
    }
  };

  const addAmenity = () => {
    if (!villa) return;
    const value = amenityDraft.trim();
    if (!value) return;
    if (!(villa.amenities ?? []).includes(value)) {
      set("amenities", [...(villa.amenities ?? []), value]);
    }
    setAmenityDraft("");
  };

  const canToggle = villa?.status === "active" || villa?.status === "inactive";

  return (
    <HostShell
      title="ویرایش اقامتگاه"
      active="listings"
      action={
        <Link to="/host/listings" className="hp-outline-btn">
          بازگشت به فهرست
        </Link>
      }
    >
      {notice && <p className="hp-toast">{notice}</p>}
      {error && <p className="hp-toast is-error">{error}</p>}

      {!user ? (
        <HostAuthGate title="ویرایش اقامتگاه" text="برای ویرایش اقامتگاه وارد حساب کاربری شوید." />
      ) : loading ? (
        <p className="hp-sec-desc">در حال دریافت اطلاعات اقامتگاه…</p>
      ) : !villa ? (
        <p className="hp-sec-desc">اقامتگاهی با این شناسه پیدا نشد.</p>
      ) : (
        <div className="hp-edit">
          <section className="hp-card">
            <div className="hp-edit-head">
              <h3 className="hp-card-title">اطلاعات اصلی</h3>
              <span className={`hp-pin-badge is-${villa.status ?? "pending"}`}>
                {STATUS_LABEL[villa.status ?? "pending"] ?? villa.status}
              </span>
            </div>
            <div className="hp-edit-grid">
              <label className="input-label">
                نام اقامتگاه
                <input className="input" value={villa.name ?? ""} onChange={(e) => set("name", e.target.value)} />
              </label>
              <label className="input-label">
                شهر
                <input className="input" value={villa.city ?? ""} onChange={(e) => set("city", e.target.value)} />
              </label>
              <label className="input-label">
                استان
                <input className="input" value={villa.province ?? ""} onChange={(e) => set("province", e.target.value)} />
              </label>
              <label className="input-label">
                منطقه
                <input className="input" value={villa.region ?? ""} onChange={(e) => set("region", e.target.value)} />
              </label>
              <label className="input-label">
                نوع اقامتگاه
                <input className="input" value={villa.type ?? ""} onChange={(e) => set("type", e.target.value)} />
              </label>
              <label className="input-label">
                محله / محدوده
                <input className="input" value={villa.area ?? ""} onChange={(e) => set("area", e.target.value)} />
              </label>
              <label className="input-label hp-edit-wide">
                آدرس
                <input className="input" value={villa.address ?? ""} onChange={(e) => set("address", e.target.value)} />
              </label>
            </div>
            <label className="input-label">
              توضیحات
              <textarea
                className="input"
                rows={5}
                value={villa.description ?? ""}
                onChange={(e) => set("description", e.target.value)}
              />
            </label>
          </section>

          <section className="hp-card">
            <h3 className="hp-card-title">نرخ و ظرفیت</h3>
            <div className="hp-edit-grid">
              <label className="input-label">
                نرخ هر شب (تومان)
                <input className="input" value={faDigits(villa.price ?? 0)} onChange={(e) => set("price", num(e.target.value))} />
              </label>
              <label className="input-label">
                تخفیف (٪)
                <input className="input" value={faDigits(villa.discount ?? 0)} onChange={(e) => set("discount", num(e.target.value))} />
              </label>
              <label className="input-label">
                ظرفیت (نفر)
                <input className="input" value={faDigits(villa.capacity ?? 0)} onChange={(e) => set("capacity", num(e.target.value))} />
              </label>
              <label className="input-label">
                اتاق خواب
                <input className="input" value={faDigits(villa.bedrooms ?? 0)} onChange={(e) => set("bedrooms", num(e.target.value))} />
              </label>
              <label className="input-label">
                تعداد تخت
                <input className="input" value={faDigits(villa.beds ?? 0)} onChange={(e) => set("beds", num(e.target.value))} />
              </label>
              <label className="input-label">
                سرویس بهداشتی
                <input className="input" value={faDigits(villa.baths ?? 0)} onChange={(e) => set("baths", num(e.target.value))} />
              </label>
              <label className="input-label">
                متراژ (متر)
                <input className="input" value={faDigits(villa.size ?? 0)} onChange={(e) => set("size", num(e.target.value))} />
              </label>
              <label className="input-label">
                حداقل شب اقامت
                <input className="input" value={faDigits(villa.minNights ?? 1)} onChange={(e) => set("minNights", num(e.target.value))} />
              </label>
              <label className="input-label">
                هزینهٔ هر مهمان اضافه
                <input
                  className="input"
                  value={faDigits(villa.extraGuestPrice ?? 0)}
                  onChange={(e) => set("extraGuestPrice", num(e.target.value))}
                />
              </label>
              <label className="input-label">
                مهمان اضافه از نفر
                <input
                  className="input"
                  value={faDigits(villa.extraGuestAfter ?? 0)}
                  onChange={(e) => set("extraGuestAfter", num(e.target.value))}
                />
              </label>
            </div>
            <label className="hp-edit-check">
              <input
                type="checkbox"
                checked={Boolean(villa.instantBooking)}
                onChange={(e) => set("instantBooking", e.target.checked)}
              />
              رزرو فوری (بدون نیاز به تأیید میزبان)
            </label>
            <label className="input-label">
              سیاست لغو رزرو
              <select
                className="input"
                value={villa.cancellationPolicy ?? "moderate"}
                onChange={(e) => set("cancellationPolicy", e.target.value)}
              >
                {POLICY_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {CANCELLATION_POLICIES[key].label}
                  </option>
                ))}
              </select>
            </label>
            <p className="hp-count-note">{policyInfo(villa.cancellationPolicy).summary}</p>
          </section>

          <section className="hp-card">
            <h3 className="hp-card-title">تصاویر</h3>
            <p className="hp-sec-desc">تصویر اول به‌عنوان تصویر اصلی نمایش داده می‌شود.</p>
            <div className="hp-photo-grid">
              {(villa.images ?? []).map((src, index) => (
                <figure className="hp-photo" key={`${src}-${index}`}>
                  <img src={src} alt={`تصویر ${index + 1}`} />
                  {index === 0 ? (
                    <span className="hp-photo-cover">اصلی</span>
                  ) : (
                    <button
                      type="button"
                      className="hp-photo-btn"
                      onClick={() => {
                        const next = [...(villa.images ?? [])];
                        next.splice(index, 1);
                        set("images", [src, ...next]);
                      }}
                    >
                      اصلی کن
                    </button>
                  )}
                  <button
                    type="button"
                    className="hp-photo-del"
                    aria-label="حذف تصویر"
                    onClick={() => set("images", (villa.images ?? []).filter((_, i) => i !== index))}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </figure>
              ))}
            </div>
            <div className="hp-edit-actions">
              <label className="hp-outline-btn hp-upload-label">
                {uploading ? "در حال آپلود…" : "افزودن تصویر"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  hidden
                  onChange={(e) => {
                    void upload(e.target.files?.[0]);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
              <div className="hp-edit-inline">
                <input
                  className="input"
                  placeholder="یا نشانی تصویر (https://…)"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    const value = imageUrl.trim();
                    if (!value) return;
                    set("images", [...(villa.images ?? []), value]);
                    setImageUrl("");
                  }}
                >
                  افزودن
                </button>
              </div>
            </div>
          </section>

          <section className="hp-card">
            <h3 className="hp-card-title">امکانات</h3>
            <div className="hp-chips">
              {(villa.amenities ?? []).map((item) => (
                <span className="hp-chip" key={item}>
                  {item}
                  <button
                    type="button"
                    aria-label={`حذف ${item}`}
                    onClick={() => set("amenities", (villa.amenities ?? []).filter((a) => a !== item))}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </span>
              ))}
              {(villa.amenities ?? []).length === 0 && <span className="hp-sec-desc">هنوز امکانی ثبت نشده است.</span>}
            </div>
            <div className="hp-edit-inline">
              <input
                className="input"
                placeholder="مثلاً استخر، اینترنت WiFi…"
                value={amenityDraft}
                onChange={(e) => setAmenityDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addAmenity();
                  }
                }}
              />
              <button type="button" className="btn btn-outline btn-sm" onClick={addAmenity}>
                افزودن
              </button>
            </div>
          </section>

          <section className="hp-card">
            <h3 className="hp-card-title">مقررات اقامتگاه</h3>
            <p className="hp-sec-desc">هر مقرره در یک خط بنویسید.</p>
            <textarea className="input" rows={5} value={rulesText} onChange={(e) => setRulesText(e.target.value)} />
          </section>

          <section className="hp-card">
            <h3 className="hp-card-title">همگام‌سازی تقویم (Airbnb / Booking)</h3>
            <p className="hp-sec-desc">
              لینک خروجی ویلاجور را در Airbnb یا Booking وارد کنید تا رزروهای این‌جا آنجا هم بسته شوند؛
              و لینک iCal آن سرویس‌ها را این‌جا بگذارید تا تاریخ‌هایشان در تقویم شما مسدود شود.
            </p>
            {ical ? (
              <>
                <label className="input-label">
                  لینک خروجی (برای کپی در Airbnb/Booking)
                  <div className="hp-edit-inline">
                    <input
                      className="input"
                      dir="ltr"
                      readOnly
                      value={ical.feedUrl}
                      onFocus={(e) => e.currentTarget.select()}
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        void navigator.clipboard?.writeText(ical.feedUrl);
                        flash("لینک خروجی کپی شد.");
                      }}
                    >
                      کپی
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={icalBusy !== ""}
                      onClick={() => void rotateIcal()}
                    >
                      {icalBusy === "rotate" ? "در حال ساخت…" : "لینک جدید"}
                    </button>
                  </div>
                </label>
                <label className="input-label">
                  لینک‌های iCal بیرونی (هر خط یک لینک، حداکثر {faDigits(ical.maxUrls)} لینک)
                  <textarea
                    className="input"
                    dir="ltr"
                    rows={Math.max(2, (ical.urls?.length ?? 0) + 1)}
                    value={icalUrlsText}
                    onChange={(e) => setIcalUrlsText(e.target.value)}
                    placeholder="https://www.airbnb.com/calendar/ical/12345678.ics?s=..."
                  />
                </label>
                <div className="hp-edit-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={icalBusy !== ""}
                    onClick={() => void saveIcal(false)}
                  >
                    {icalBusy === "save" ? "در حال ذخیره…" : "ذخیرهٔ لینک‌ها"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={icalBusy !== ""}
                    onClick={() => void saveIcal(true)}
                  >
                    {icalBusy === "sync" ? "در حال همگام‌سازی…" : "ذخیره و همگام‌سازی"}
                  </button>
                </div>
                {ical.sources.length > 0 && (
                  <div className="hp-ical-sources">
                    {ical.sources.map((source) => (
                      <p className="hp-count-note" key={source.url}>
                        <span dir="ltr">{source.url}</span>
                        <br />
                        {source.error
                          ? `خطا: ${source.error}`
                          : `${faDigits(source.days)} روز مسدود`}
                        {source.fetchedAt > 0
                          ? ` · آخرین همگام‌سازی: ${new Date(source.fetchedAt * 1000).toLocaleString("fa-IR")}`
                          : " · هنوز همگام نشده"}
                      </p>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="hp-sec-desc">در حال دریافت تنظیمات تقویم…</p>
            )}
          </section>

          <section className="hp-card">
            <h3 className="hp-card-title">مدیریت اقامتگاه</h3>
            <div className="hp-edit-actions">
              <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void save()}>
                {saving ? "در حال ذخیره…" : "ذخیرهٔ تغییرات"}
              </button>
              {canToggle && (
                <button type="button" className="btn btn-outline" onClick={() => void toggleStatus()}>
                  {villa.status === "active" ? "غیرفعال کردن" : "فعال کردن"}
                </button>
              )}
              <button type="button" className="btn btn-ghost hp-danger" onClick={() => void remove()}>
                حذف اقامتگاه
              </button>
            </div>
            {!canToggle && villa.status === "pending" && (
              <p className="hp-sec-desc">
                این اقامتگاه در انتظار تأیید کارشناس است؛ پس از تأیید می‌توانید آن را فعال یا غیرفعال کنید.
              </p>
            )}
            <p className="hp-count-note">
              شناسهٔ اقامتگاه: {villa.id}
              {villa.updatedAt ? ` · آخرین ویرایش: ${new Date(villa.updatedAt).toLocaleDateString("fa-IR")}` : ""}
            </p>
          </section>
        </div>
      )}
    </HostShell>
  );
}
