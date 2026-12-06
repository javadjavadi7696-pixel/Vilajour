import { useState } from "react";
import type { HostField } from "../data/villas";
import { hostBoxStyle, hostTextStyle } from "../lib/hostStyle";

/**
 * بخش‌های دلخواهی که از پنل «میزبان شوید» به هر مرحله اضافه می‌شوند.
 * حالت «کادر» مثل بخش «درباره اقامتگاه» و حالت «گزینه» مثل بخش «فضای اقامتگاه» است.
 */
export function HostFields({ fields }: { fields: HostField[] }) {
  const [values, setValues] = useState<Record<string, string>>({});

  if (!fields.length) return null;

  const set = (id: string, value: string) => setValues((prev) => ({ ...prev, [id]: value }));

  return (
    <div className="wiz-custom">
      {fields.map((field) =>
        field.mode === "select" ? (
          <label key={field.id} className="input-label wiz-field wiz-custom-select">
            <span style={hostTextStyle(field.text)}>{field.text?.text || "انتخاب کنید"}</span>
            <select
              className="input"
              style={hostBoxStyle(field.selectBox)}
              value={values[field.id] ?? ""}
              onChange={(event) => set(field.id, event.target.value)}
            >
              <option value="">انتخاب کنید</option>
              {(field.options ?? []).map((option) => (
                <option key={option.id} value={option.text}>
                  {option.text}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div key={field.id} className="wiz-custom-box" style={hostBoxStyle(field.box)}>
            {field.text?.text && <strong style={hostTextStyle(field.text)}>{field.text.text}</strong>}
            <textarea
              className="input textarea wiz-custom-textarea"
              style={hostTextStyle(field.body)}
              value={values[field.id] ?? ""}
              onChange={(event) => set(field.id, event.target.value)}
              placeholder={field.body?.text || "توضیحات خود را اینجا بنویسید"}
            />
          </div>
        ),
      )}
    </div>
  );
}
