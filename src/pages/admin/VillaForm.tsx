import { useState } from "react";
import type { HomeTextStyle, Region, Review, Villa, VillaPageTextKey, VillaType } from "../../data/villas";
import { apiUpload } from "../../lib/api";
import { VILLA_TEXT_GROUPS, VILLA_TEXT_ROWS } from "../../lib/villaStyle";
import { TextStyleControl } from "./controls";
import { Field, RowsEditor, TextArea, TextInput, Toggle } from "./shared";

const TYPES: VillaType[] = ["ویلا", "کلبه", "سوئیت", "آپارتمان", "خانه بوم‌گردی"];
const REGIONS: Region[] = ["شمال", "اطراف تهران", "مرکز", "جنوب", "شمال غرب"];

export function VillaForm({
  villa,
  isNew,
  amenities,
  existingIds,
  csrf,
  saving,
  onSave,
  onCancel,
  notify,
}: {
  villa: Villa;
  isNew: boolean;
  amenities: Record<string, { label: string; icon: string }>;
  existingIds: string[];
  csrf: string;
  saving: boolean;
  onSave: (villa: Villa) => void;
  onCancel: () => void;
  notify: (type: "success" | "error", text: string) => void;
}) {
  // ویلایی که میزبان ثبت می‌کند ممکن است بعضی فیلدهای آرایه‌ای را نداشته باشد؛
  // فرم ویرایش نباید به همین دلیل از کار بیفتد.
  const [form, setForm] = useState<Villa>(() => ({
    ...villa,
    amenities: Array.isArray(villa.amenities) ? villa.amenities : [],
    features: Array.isArray(villa.features) ? villa.features : [],
    rules: Array.isArray(villa.rules) ? villa.rules : [],
    images: Array.isArray(villa.images) ? villa.images : [],
    reviews: Array.isArray(villa.reviews) ? villa.reviews : [],
    host: {
      name: villa.host?.name ?? "",
      since: villa.host?.since ?? "۱۴۰۵",
      response: villa.host?.response ?? 100,
      color: villa.host?.color ?? "#caa53d",
    },
  }));
  const [geoLat, setGeoLat] = useState(villa.geo?.lat?.toString() ?? "");
  const [geoLng, setGeoLng] = useState(villa.geo?.lng?.toString() ?? "");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  const set = <K extends keyof Villa>(key: K, value: Villa[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const toggleIn = (key: "amenities" | "features", value: string) => {
    const list = form[key] ?? [];
    set(key, list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const result = await apiUpload(file, csrf);
      set("images", [...form.images, result.url]);
      notify("success", "تصویر آپلود شد.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "آپلود تصویر ناموفق بود.");
    } finally {
      setUploading(false);
    }
  };

  /** آپلود و جای‌گذاری مستقیم روی یکی از تصاویر فعلی (ویرایش تصویر). */
  const replaceImage = async (index: number, file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const result = await apiUpload(file, csrf);
      const next = [...form.images];
      next[index] = result.url;
      set("images", next);
      notify("success", "تصویر جایگزین شد.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "آپلود تصویر ناموفق بود.");
    } finally {
      setUploading(false);
    }
  };

  const setImageAt = (index: number, value: string) => {
    set("images", form.images.map((image, itemIndex) => (itemIndex === index ? value : image)));
  };

  const addImageUrl = () => {
    const url = imageUrl.trim();
    if (!url) return;
    set("images", [...form.images, url]);
    setImageUrl("");
  };

  const moveToMain = (index: number) => {
    const next = [...form.images];
    const [picked] = next.splice(index, 1);
    set("images", [picked, ...next]);
  };

  /** تنظیم متن/اندازه/فونت/رنگ/حذف برای هر بخش از صفحهٔ جزئیات ویلا. */
  const patchStyle = (key: VillaPageTextKey, patch: Partial<HomeTextStyle>) => {
    setForm((current) => ({
      ...current,
      style: { ...current.style, [key]: { ...(current.style?.[key] ?? {}), ...patch } },
    }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const id = form.id.trim();
    const name = form.name.trim();

    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) {
      return setError("شناسه فقط می‌تواند شامل حروف لاتین، عدد، خط تیره و زیرخط باشد.");
    }
    if (existingIds.some((existing) => existing === id && existing !== villa.id)) {
      return setError("این شناسه قبلاً برای ویلای دیگری استفاده شده است.");
    }
    if (name.length < 3) {
      return setError("نام ویلا باید حداقل ۳ کاراکتر باشد.");
    }
    if (!form.city.trim() || !form.province.trim()) {
      return setError("شهر و استان را وارد کنید.");
    }
    if (form.images.filter((image) => image.trim() !== "").length === 0) {
      return setError("حداقل یک تصویر برای ویلا لازم است.");
    }

    const lat = Number(geoLat);
    const lng = Number(geoLng);
    const geo =
      geoLat.trim() !== "" && geoLng.trim() !== "" && Number.isFinite(lat) && Number.isFinite(lng)
        ? { lat, lng }
        : undefined;

    setError("");
    onSave({
      ...form,
      id,
      slug: form.slug.trim() || `villa-${id}`,
      name,
      price: Math.max(0, Math.round(form.price)),
      discount: Math.min(90, Math.max(0, Math.round(form.discount))),
      capacity: Math.max(1, Math.round(form.capacity)),
      bedrooms: Math.max(0, Math.round(form.bedrooms)),
      beds: Math.max(1, Math.round(form.beds)),
      baths: Math.max(1, Math.round(form.baths)),
      size: Math.max(1, Math.round(form.size)),
      rating: Math.min(5, Math.max(0, form.rating)),
      reviewCount: Math.max(0, Math.round(form.reviewCount)),
      minNights: Math.max(1, Math.round(form.minNights ?? 2)),
      extraGuestPrice: Math.max(0, Math.round(form.extraGuestPrice ?? 0)),
      extraGuestAfter: Math.max(1, Math.round(form.extraGuestAfter ?? form.capacity ?? 1)),
      images: form.images.map((image) => image.trim()).filter(Boolean),
      rules: form.rules.map((rule) => rule.trim()).filter(Boolean),
      features: form.features.map((feature) => feature.trim()).filter(Boolean),
      instantBooking: Boolean(form.instantBooking),
      plus: Boolean(form.plus),
      geo,
      host: {
        ...form.host,
        name: form.host.name.trim() || "میزبان ویلاجور",
        response: Math.min(100, Math.max(0, form.host.response)),
      },
    });
  };

  return (
    <div className="admin-modal-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-label={isNew ? "افزودن ویلا" : "ویرایش ویلا"}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="admin-modal-head">
          <div>
            <h2>{isNew ? "افزودن ویلای جدید" : `ویرایش ${villa.name}`}</h2>
            <p className="admin-hint">همهٔ تغییرات پس از ذخیره بلافاصله روی سایت دیده می‌شوند.</p>
          </div>
          <button type="button" className="admin-icon-btn" onClick={onCancel} aria-label="بستن">
            ✕
          </button>
        </header>

        <form onSubmit={submit} className="admin-modal-body">
          <section className="admin-form-section">
            <h3>تصویر اصلی و گالری تصاویر</h3>
            <p className="admin-hint">
              اولین تصویر، تصویر اصلی بالای صفحهٔ ویلا است. هر تصویر را می‌توانید مستقیم ویرایش کنید،
              جایگزین کنید یا به‌عنوان تصویر اصلی بگذارید.
            </p>
            <div className="villa-main-image">
              {form.images[0] ? <img src={form.images[0]} alt="" /> : <span>تصویری انتخاب نشده</span>}
              <span className="villa-main-tag">تصویر اصلی</span>
            </div>
            <div className="villa-image-grid">
              {form.images.map((image, index) => (
                <div key={index} className={`villa-image-card ${index === 0 ? "is-main" : ""}`}>
                  <div className="villa-image-preview">
                    {image ? <img src={image} alt="" /> : <span>بدون تصویر</span>}
                  </div>
                  <input
                    className="input"
                    dir="ltr"
                    value={image}
                    placeholder="/uploads/image.jpg"
                    onChange={(event) => setImageAt(index, event.target.value)}
                  />
                  <div className="villa-image-actions">
                    <label className="btn btn-outline btn-xs admin-upload">
                      آپلود
                      <input
                        type="file"
                        hidden
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        disabled={uploading}
                        onChange={(event) => replaceImage(index, event.target.files?.[0])}
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      disabled={index === 0}
                      onClick={() => moveToMain(index)}
                    >
                      تصویر اصلی
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn danger"
                      title="حذف تصویر"
                      onClick={() => set("images", form.images.filter((_, itemIndex) => itemIndex !== index))}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="villa-image-add">
              <input
                className="input"
                dir="ltr"
                value={imageUrl}
                placeholder="/img/hero.jpg"
                onChange={(event) => setImageUrl(event.target.value)}
              />
              <button type="button" className="btn btn-outline btn-sm" onClick={addImageUrl}>
                افزودن آدرس تصویر
              </button>
              <label className="btn btn-primary btn-sm admin-upload">
                {uploading ? "در حال آپلود…" : "آپلود تصویر جدید"}
                <input
                  type="file"
                  hidden
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploading}
                  onChange={(event) => upload(event.target.files?.[0])}
                />
              </label>
            </div>
            <p className="admin-hint">حداکثر ۶ مگابایت؛ JPG، PNG، WEBP یا GIF</p>
          </section>

          <section className="admin-form-section">
            <div className="villa-style-head">
              <h3>متن‌های صفحهٔ ویلا</h3>
              <button
                type="button"
                className="admin-icon-btn danger"
                onClick={() => setForm((current) => ({ ...current, style: undefined }))}
              >
                بازنشانی استایل‌ها
              </button>
            </div>
            <p className="admin-hint">
              همهٔ متن‌های صفحهٔ این ویلا: متن، اندازه، فونت، رنگ و تیک نمایش/حذف. تغییرات فقط برای همین ویلا
              و پس از ذخیره روی سایت اعمال می‌شود.
            </p>
            {VILLA_TEXT_GROUPS.map((group) => (
              <div className="villa-style-group" key={group}>
                <h4 className="villa-style-group-title">{group}</h4>
                <div className="home-el-list">
                  {VILLA_TEXT_ROWS.filter((row) => row.group === group).map((row) => (
                    <TextStyleControl
                      key={row.key}
                      label={row.label}
                      style={form.style?.[row.key] ?? {}}
                      onChange={(patch) => patchStyle(row.key, patch)}
                      text={form.style?.[row.key]?.text ?? ""}
                      onText={row.text ? (value) => patchStyle(row.key, { text: value }) : undefined}
                      textPlaceholder={row.placeholder}
                      hideText={!row.text}
                    />
                  ))}
                </div>
              </div>
            ))}
          </section>

          <section className="admin-form-section">
            <h3>اطلاعات اصلی</h3>
            <div className="admin-form-grid">
              <TextInput label="شناسه (در URL)" value={form.id} onChange={(value) => set("id", value)} dir="ltr" hint="مثلاً 32 — در آدرس /villa/32 استفاده می‌شود" />
              <TextInput label="نامک (slug)" value={form.slug} onChange={(value) => set("slug", value)} dir="ltr" />
              <TextInput label="نام ویلا" value={form.name} onChange={(value) => set("name", value)} wide />
              <Field label="نوع اقامتگاه">
                <select className="input" value={form.type} onChange={(event) => set("type", event.target.value as VillaType)}>
                  {TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </Field>
              <TextInput label="شهر" value={form.city} onChange={(value) => set("city", value)} />
              <TextInput label="استان" value={form.province} onChange={(value) => set("province", value)} />
              <Field label="منطقه">
                <select
                  className="input"
                  value={form.region}
                  onChange={(event) => set("region", event.target.value as Region)}
                >
                  {REGIONS.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </Field>
              <TextInput label="محله / منطقه" value={form.area ?? ""} onChange={(value) => set("area", value)} />
            </div>
            <TextArea
              label="توضیحات"
              value={form.description}
              onChange={(value) => set("description", value)}
              rows={5}
            />
          </section>

          <section className="admin-form-section">
            <h3>قیمت و ظرفیت</h3>
            <div className="admin-form-grid four">
              <TextInput label="قیمت هر شب (تومان)" type="number" value={form.price} onChange={(value) => set("price", Number(value))} />
              <TextInput label="تخفیف (٪)" type="number" min={0} max={90} value={form.discount} onChange={(value) => set("discount", Number(value))} />
              <TextInput label="ظرفیت (نفر)" type="number" value={form.capacity} onChange={(value) => set("capacity", Number(value))} />
              <TextInput label="تعداد اتاق خواب" type="number" value={form.bedrooms} onChange={(value) => set("bedrooms", Number(value))} />
              <TextInput label="تعداد تخت" type="number" value={form.beds} onChange={(value) => set("beds", Number(value))} />
              <TextInput label="سرویس بهداشتی" type="number" value={form.baths} onChange={(value) => set("baths", Number(value))} />
              <TextInput label="متراژ (متر مربع)" type="number" value={form.size} onChange={(value) => set("size", Number(value))} />
              <TextInput label="امتیاز (از ۵)" type="number" step={0.1} value={form.rating} onChange={(value) => set("rating", Number(value))} />
              <TextInput label="تعداد نظرات" type="number" value={form.reviewCount} onChange={(value) => set("reviewCount", Number(value))} />
              <TextInput
                label="حداقل اقامت (شب)"
                type="number"
                min={1}
                value={form.minNights ?? 2}
                onChange={(value) => set("minNights", Number(value))}
              />
              <TextInput
                label="هزینهٔ هر مهمان اضافه (تومان)"
                type="number"
                value={form.extraGuestPrice ?? 0}
                onChange={(value) => set("extraGuestPrice", Number(value))}
              />
              <TextInput
                label="مهمان اضافه از این تعداد نفر به بعد"
                type="number"
                min={1}
                value={form.extraGuestAfter ?? form.capacity}
                onChange={(value) => set("extraGuestAfter", Number(value))}
                hint="این سه مورد زیر تقویم صفحهٔ ویلا نمایش داده می‌شود."
                wide
              />
            </div>
            <div className="admin-inline">
              <Toggle label="رزرو فوری" checked={form.instantBooking} onChange={(checked) => set("instantBooking", checked)} />
              <Toggle label="اقامتگاه ممتاز" checked={Boolean(form.plus)} onChange={(checked) => set("plus", checked)} />
            </div>
          </section>

          <section className="admin-form-section">
            <h3>امکانات</h3>
            <div className="admin-checks">
              {Object.entries(amenities).map(([key, amenity]) => (
                <label key={key} className="admin-check">
                  <input
                    type="checkbox"
                    checked={form.amenities.includes(key)}
                    onChange={() => toggleIn("amenities", key)}
                  />
                  <span>{amenity.label}</span>
                </label>
              ))}
            </div>
            <TextArea
              label="ویژگی‌ها (هر خط یک کلید؛ مثلاً pool، scenic، instant)"
              value={form.features.join("\n")}
              onChange={(value) => set("features", value.split("\n"))}
              rows={3}
            />
            <TextArea
              label="مقررات اقامتگاه (هر خط یک مورد)"
              value={form.rules.join("\n")}
              onChange={(value) => set("rules", value.split("\n"))}
              rows={4}
            />
          </section>

          <section className="admin-form-section">
            <h3>نظرات مهمانان این ویلا</h3>
            <p className="admin-hint">
              نظراتی که اینجا ثبت می‌کنید فقط در صفحهٔ همین ویلا نمایش داده می‌شود. اگر خالی باشد، نظرات
              عمومی سایت نشان داده می‌شود.
            </p>
            <RowsEditor
              items={(form.reviews ?? []) as unknown as Record<string, unknown>[]}
              onChange={(items) => set("reviews", items as unknown as Review[])}
              blank={{ name: "", date: "", rating: 5, text: "" }}
              addLabel="افزودن نظر"
              fields={[
                { key: "name", label: "نام مهمان", width: "1.2fr" },
                { key: "date", label: "تاریخ", width: "0.9fr" },
                { key: "rating", label: "امتیاز (۱ تا ۵)", type: "number", width: "0.7fr" },
                { key: "text", label: "متن نظر", type: "textarea", width: "3fr" },
              ]}
            />
          </section>

          <section className="admin-form-section">
            <h3>میزبان و موقعیت</h3>
            <div className="admin-form-grid">
              <TextInput
                label="نام میزبان"
                value={form.host.name}
                onChange={(value) => set("host", { ...form.host, name: value })}
              />
              <TextInput
                label="میزبان از سال"
                value={form.host.since}
                onChange={(value) => set("host", { ...form.host, since: value })}
              />
              <TextInput
                label="درصد پاسخ‌گویی"
                type="number"
                min={0}
                max={100}
                value={form.host.response}
                onChange={(value) => set("host", { ...form.host, response: Number(value) })}
              />
              <TextInput
                label="رنگ آواتار"
                type="color"
                value={form.host.color}
                onChange={(value) => set("host", { ...form.host, color: value })}
              />
              <TextInput label="عرض جغرافیایی" value={geoLat} onChange={setGeoLat} dir="ltr" />
              <TextInput label="طول جغرافیایی" value={geoLng} onChange={setGeoLng} dir="ltr" />
            </div>
          </section>

          {error && <p className="form-error">{error}</p>}

          <footer className="admin-modal-foot">
            <button type="button" className="btn btn-outline" onClick={onCancel} disabled={saving}>
              انصراف
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "در حال ذخیره…" : "ذخیرهٔ ویلا"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
