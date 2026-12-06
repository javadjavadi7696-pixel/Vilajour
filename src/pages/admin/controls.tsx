import { useState } from "react";
import type { HomeBox, HomeImageBorder, HomeTextStyle, IconSpec } from "../../data/villas";
import { apiUpload } from "../../lib/api";
import { ICON_CHOICES } from "../../lib/iconStyle";
import { FONTS } from "../../lib/theme";
import { Icon } from "../../components/Icons";
import { Field } from "./shared";

export const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const PALETTE = [
  "#1c1c1c",
  "#ffffff",
  "#d81f26",
  "#f7c600",
  "#009688",
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#f97316",
  "#16a34a",
  "#0f766e",
  "#64748b",
];

const HEX = /^#[0-9a-fA-F]{6}$/;

export type Notify = (type: "success" | "error", text: string) => void;

/** کادر انتخاب رنگ: نمونهٔ رنگ + کد HEX + پالت آماده برای آزمایش رنگ‌های مختلف. */
export function ColorPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="home-color">
      <input
        type="color"
        value={HEX.test(value) ? value : "#1c1c1c"}
        onChange={(event) => onChange(event.target.value)}
        aria-label="انتخاب رنگ"
      />
      <input
        className="input"
        dir="ltr"
        value={value}
        placeholder="پیش‌فرض"
        onChange={(event) => onChange(event.target.value)}
      />
      <div className="home-swatches">
        {PALETTE.map((swatch) => (
          <button
            key={swatch}
            type="button"
            title={swatch}
            aria-label={swatch}
            className={value.toLowerCase() === swatch.toLowerCase() ? "active" : ""}
            style={{ background: swatch }}
            onClick={() => onChange(swatch)}
          />
        ))}
        <button type="button" className="home-swatch-reset" title="رنگ پیش‌فرض قالب" onClick={() => onChange("")}>
          ×
        </button>
      </div>
    </div>
  );
}

/** یک متن قابل تنظیم: محتوا، اندازه، فونت، رنگ و تیک نمایش/حذف. */
export function TextStyleControl({
  label,
  style,
  onChange,
  text,
  onText,
  textPlaceholder,
  hideText = false,
}: {
  label: string;
  style: HomeTextStyle;
  onChange: (patch: Partial<HomeTextStyle>) => void;
  text?: string;
  onText?: (value: string) => void;
  textPlaceholder?: string;
  hideText?: boolean;
}) {
  return (
    <div className={`home-el ${style.hidden ? "is-hidden" : ""}`}>
      <div className="home-el-head">
        <strong>{label}</strong>
        <label className="home-check">
          <input
            type="checkbox"
            checked={!style.hidden}
            onChange={(event) => onChange({ hidden: !event.target.checked })}
          />
          <span>نمایش در سایت</span>
        </label>
      </div>
      <div className="home-el-grid">
        {!hideText && onText && (
          <label className="home-field home-field-text">
            <span>متن</span>
            <input
              className="input"
              value={text ?? ""}
              placeholder={textPlaceholder}
              onChange={(event) => onText(event.target.value)}
            />
          </label>
        )}
        <label className="home-field">
          <span>اندازه (px)</span>
          <input
            className="input"
            type="number"
            min={0}
            max={200}
            value={style.size ?? 0}
            onChange={(event) => onChange({ size: Number(event.target.value || 0) })}
          />
        </label>
        <label className="home-field">
          <span>فونت</span>
          <select
            className="input"
            value={style.font ?? "vazir"}
            onChange={(event) => onChange({ font: event.target.value })}
          >
            {FONTS.map((font) => (
              <option key={font.value} value={font.value}>
                {font.label}
              </option>
            ))}
          </select>
        </label>
        <div className="home-field home-field-color">
          <span>رنگ</span>
          <ColorPicker value={style.color ?? ""} onChange={(value) => onChange({ color: value })} />
        </div>
      </div>
    </div>
  );
}

/** اندازه و رنگ یک آیکون. */
/** انتخاب خود آیکون از میان همهٔ آیکون‌های سایت. */
export function IconPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (name: string) => void;
}) {
  const current = ICON_CHOICES.find((item) => item.name === value);
  return (
    <div className="icon-pick">
      <div className="icon-pick-head">
        <span className="home-box-title">{label}</span>
        <span className="icon-pick-now">
          <Icon name={value || "home"} size={18} />
          {current ? current.label : "پیش‌فرض قالب"}
        </span>
      </div>
      <div className="icon-pick-grid" role="listbox" aria-label={label}>
        <button
          type="button"
          role="option"
          aria-selected={value === ""}
          className={`icon-pick-btn icon-pick-default${value === "" ? " active" : ""}`}
          title="پیش‌فرض قالب"
          onClick={() => onChange("")}
        >
          پیش‌فرض
        </button>
        {ICON_CHOICES.map((choice) => (
          <button
            key={choice.name}
            type="button"
            role="option"
            aria-selected={value === choice.name}
            className={`icon-pick-btn${value === choice.name ? " active" : ""}`}
            title={choice.label}
            aria-label={choice.label}
            onClick={() => onChange(choice.name)}
          >
            <Icon name={choice.name} size={19} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function IconStyleControl({
  label,
  icon,
  onChange,
  withPicker = true,
}: {
  label: string;
  icon: IconSpec;
  onChange: (patch: Partial<IconSpec>) => void;
  withPicker?: boolean;
}) {
  return (
    <div className={`home-box ${icon.hidden ? "is-hidden" : ""}`}>
      <div className="home-el-head">
        <span className="home-box-title">{label}</span>
        <label className="home-check">
          <input
            type="checkbox"
            checked={!icon.hidden}
            onChange={(event) => onChange({ hidden: !event.target.checked })}
          />
          <span>نمایش در سایت</span>
        </label>
      </div>
      {withPicker && (
        <IconPicker
          label="انتخاب آیکون"
          value={icon.name ?? ""}
          onChange={(name) => onChange({ name })}
        />
      )}
      <div className="home-box-fields">
        <label>
          <span>اندازه (px)</span>
          <input
            className="input"
            type="number"
            min={0}
            max={200}
            value={icon.size ?? 0}
            onChange={(event) => onChange({ size: Number(event.target.value || 0) })}
          />
        </label>
        <div className="home-field home-field-color">
          <span>رنگ آیکون</span>
          <ColorPicker value={icon.color ?? ""} onChange={(value) => onChange({ color: value })} />
        </div>
      </div>
      <p className="admin-hint">۰ یعنی اندازه و رنگ پیش‌فرض قالب.</p>
    </div>
  );
}

/** دکمهٔ بازگشت یک بخش به تنظیمات اولیه. */
export function ResetButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      className="btn btn-outline btn-sm admin-reset"
      onClick={onClick}
      disabled={disabled}
    >
      بازگشت به تنظیمات اولیه
    </button>
  );
}

/** اندازهٔ کادر: عرض، طول و گردی گوشه‌ها. */
export function BoxControl({
  label,
  box,
  onChange,
}: {
  label: string;
  box: HomeBox;
  onChange: (patch: Partial<HomeBox>) => void;
}) {
  return (
    <div className="home-box">
      <span className="home-box-title">{label}</span>
      <div className="home-box-fields">
        <label>
          <span>عرض (px)</span>
          <input
            className="input"
            type="number"
            min={0}
            value={box.width ?? 0}
            onChange={(event) => onChange({ width: Number(event.target.value || 0) })}
          />
        </label>
        <label>
          <span>طول (px)</span>
          <input
            className="input"
            type="number"
            min={0}
            value={box.height ?? 0}
            onChange={(event) => onChange({ height: Number(event.target.value || 0) })}
          />
        </label>
        <label>
          <span>گردی گوشه‌ها (px)</span>
          <input
            className="input"
            type="number"
            min={0}
            value={box.radius ?? 0}
            onChange={(event) => onChange({ radius: Number(event.target.value || 0) })}
          />
        </label>
      </div>
      <p className="admin-hint">۰ یعنی اندازهٔ پیش‌فرض قالب.</p>
    </div>
  );
}

/** کادر رنگی دور تصویر: رنگ و ضخامت. */
export function BorderControl({
  label,
  border,
  onChange,
}: {
  label: string;
  border: HomeImageBorder;
  onChange: (patch: Partial<HomeImageBorder>) => void;
}) {
  return (
    <div className="home-box">
      <span className="home-box-title">{label}</span>
      <div className="home-color-grid">
        <Field label="رنگ کادر">
          <ColorPicker value={border.color ?? ""} onChange={(value) => onChange({ color: value })} />
        </Field>
        <Field label="ضخامت کادر (px)">
          <input
            className="input"
            type="number"
            min={0}
            max={30}
            value={border.width ?? 0}
            onChange={(event) => onChange({ width: Number(event.target.value || 0) })}
          />
        </Field>
      </div>
      <p className="admin-hint">ضخامت ۰ یعنی بدون کادر رنگی.</p>
    </div>
  );
}

export function ImageField({
  label,
  value,
  onChange,
  csrf,
  notify,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  csrf: string;
  notify: Notify;
  hint?: string;
}) {
  const [busy, setBusy] = useState(false);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const result = await apiUpload(file, csrf);
      onChange(result.url);
      notify("success", "تصویر آپلود شد؛ برای اعمال، ذخیره کنید.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "آپلود تصویر ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="home-image">
      <div className="home-image-preview">
        {value ? <img src={value} alt={label} /> : <span>تصویری انتخاب نشده</span>}
      </div>
      <div className="home-image-side">
        <strong className="home-image-title">{label}</strong>
        <div className="home-image-actions">
          <label className="btn btn-outline btn-sm admin-upload">
            {busy ? "در حال آپلود…" : "آپلود تصویر"}
            <input
              type="file"
              hidden
              accept="image/png,image/jpeg,image/webp,image/gif"
              disabled={busy}
              onChange={(event) => upload(event.target.files?.[0])}
            />
          </label>
          {value && (
            <button type="button" className="admin-icon-btn danger" onClick={() => onChange("")}>
              حذف تصویر
            </button>
          )}
        </div>
        <input
          className="input"
          dir="ltr"
          value={value}
          placeholder="/img/hero.jpg"
          onChange={(event) => onChange(event.target.value)}
        />
        {hint && <p className="admin-hint">{hint}</p>}
      </div>
    </div>
  );
}
