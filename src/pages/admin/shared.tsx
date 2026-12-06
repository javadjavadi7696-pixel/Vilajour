import type { ReactNode } from "react";

export type ToastState = { type: "success" | "error"; text: string } | null;

export function Card({
  title,
  desc,
  children,
  actions,
}: {
  title?: string;
  desc?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="admin-card">
      {(title || actions) && (
        <div className="admin-card-head">
          <div>
            {title && <h2>{title}</h2>}
            {desc && <p>{desc}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
  wide = false,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={`admin-field ${wide ? "wide" : ""}`}>
      <span className="admin-label">{label}</span>
      {children}
      {hint && <span className="admin-hint">{hint}</span>}
    </label>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  hint,
  dir,
  wide,
  min,
  max,
  step,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: "text" | "number" | "url" | "email" | "password" | "color";
  placeholder?: string;
  hint?: string;
  dir?: "ltr" | "rtl";
  wide?: boolean;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <Field label={label} hint={hint} wide={wide}>
      <input
        className="input"
        type={type}
        value={value}
        dir={dir}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  rows = 4,
  hint,
  wide = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  hint?: string;
  wide?: boolean;
}) {
  return (
    <Field label={label} hint={hint} wide={wide}>
      <textarea
        className="input admin-textarea"
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="admin-toggle">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export type RowField = {
  key: string;
  label: string;
  type?: "text" | "number" | "textarea" | "select";
  options?: { value: string; label: string }[];
  placeholder?: string;
  width?: string;
};

export function RowsEditor({
  items,
  fields,
  onChange,
  blank,
  addLabel = "افزودن ردیف",
}: {
  items: Record<string, unknown>[];
  fields: RowField[];
  onChange: (items: Record<string, unknown>[]) => void;
  blank: Record<string, unknown>;
  addLabel?: string;
}) {
  const update = (index: number, key: string, value: unknown) => {
    onChange(items.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item)));
  };

  return (
    <div className="admin-rows">
      <div className="admin-row admin-row-head" style={{ gridTemplateColumns: fields.map((f) => f.width ?? "1fr").join(" ") }}>
        {fields.map((field) => (
          <span key={field.key}>{field.label}</span>
        ))}
        <span />
      </div>
      {items.length === 0 && <p className="admin-hint">هنوز ردیفی ثبت نشده است.</p>}
      {items.map((item, index) => (
        <div
          key={index}
          className="admin-row"
          style={{ gridTemplateColumns: fields.map((f) => f.width ?? "1fr").join(" ") }}
        >
          {fields.map((field) => {
            const value = item[field.key];
            if (field.type === "textarea") {
              return (
                <textarea
                  key={field.key}
                  className="input admin-textarea"
                  rows={2}
                  value={String(value ?? "")}
                  placeholder={field.placeholder}
                  onChange={(event) => update(index, field.key, event.target.value)}
                />
              );
            }
            if (field.type === "select") {
              return (
                <select
                  key={field.key}
                  className="input"
                  value={String(value ?? "")}
                  onChange={(event) => update(index, field.key, event.target.value)}
                >
                  {(field.options ?? []).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              );
            }
            return (
              <input
                key={field.key}
                className="input"
                type={field.type === "number" ? "number" : "text"}
                value={String(value ?? "")}
                placeholder={field.placeholder}
                onChange={(event) =>
                  update(
                    index,
                    field.key,
                    field.type === "number" ? Number(event.target.value || 0) : event.target.value,
                  )
                }
              />
            );
          })}
          <button
            type="button"
            className="admin-icon-btn danger"
            title="حذف ردیف"
            onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
          >
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange([...items, { ...blank }])}>
        + {addLabel}
      </button>
    </div>
  );
}
