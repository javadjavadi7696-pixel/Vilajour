import { useState } from "react";
import type { AppData } from "../../lib/data";
import type {
  HostField,
  HostStepSettings,
  SiteSettings,
} from "../../data/villas";
import { ApiError } from "../../lib/api";
import { HOST_STEPS, HOST_TEXT_ROWS, type HostTextRow } from "../../lib/hostStyle";
import { Card } from "./shared";
import { BoxControl, ResetButton, TextStyleControl, clone, type Notify } from "./controls";

/** تصویرهای مرحله‌ها که اندازه‌شان از پنل تنظیم می‌شود. */
const HOST_IMAGES: Record<string, { key: string; label: string }[]> = {
  s1: [{ key: "map", label: "نقشهٔ موقعیت مکانی" }],
  s3: [{ key: "photo", label: "تصویر آپلودشدهٔ اقامتگاه" }],
};

const HEAD_ROWS = HOST_TEXT_ROWS.filter((row) => row.step === "head");
const FOOT_ROWS = HOST_TEXT_ROWS.filter((row) => row.step === "foot");

const newId = () => `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * «میزبان شوید»: تنظیم متن‌ها، تصاویر و بخش‌های دلخواه هر یک از ۱۵ مرحلهٔ
 * ویزارد ثبت اقامتگاه. تنظیمات روی همهٔ بازدیدکنندگان صفحهٔ میزبان اعمال می‌شود.
 */
export function HostTab({
  content,
  onSave,
  notify,
}: {
  content: AppData;
  csrf: string;
  onSave: (texts: AppData["texts"], settings: SiteSettings) => Promise<void>;
  notify: Notify;
}) {
  const [settings, setSettings] = useState<SiteSettings>(() => clone(content.settings));
  const [busy, setBusy] = useState(false);

  const steps = settings.hostPage?.steps ?? {};

  const patchStep = (stepId: string, patch: Partial<HostStepSettings>) => {
    setSettings((current) => {
      const next = clone(current);
      const hostPage = { ...(next.hostPage ?? {}) };
      const stepList = { ...(hostPage.steps ?? {}) };
      stepList[stepId] = { ...(stepList[stepId] ?? {}), ...patch };
      hostPage.steps = stepList;
      next.hostPage = hostPage;
      return next;
    });
  };

  const patchText = (stepId: string, key: string, patch: Record<string, unknown>) => {
    const step = steps[stepId] ?? {};
    patchStep(stepId, {
      texts: { ...(step.texts ?? {}), [key]: { ...(step.texts?.[key] ?? {}), ...patch } },
    });
  };

  const patchImage = (stepId: string, key: string, patch: Record<string, unknown>) => {
    const step = steps[stepId] ?? {};
    patchStep(stepId, {
      images: { ...(step.images ?? {}), [key]: { ...(step.images?.[key] ?? {}), ...patch } },
    });
  };

  const patchField = (stepId: string, fieldId: string, patch: Partial<HostField>) => {
    const step = steps[stepId] ?? {};
    patchStep(stepId, {
      fields: (step.fields ?? []).map((field) => (field.id === fieldId ? { ...field, ...patch } : field)),
    });
  };

  const addField = (stepId: string, mode: HostField["mode"]) => {
    const step = steps[stepId] ?? {};
    const field: HostField =
      mode === "box"
        ? {
            id: newId(),
            mode,
            text: { text: "بخش جدید" },
            body: { text: "توضیحات این بخش را اینجا بنویسید" },
            box: {},
          }
        : {
            id: newId(),
            mode,
            text: { text: "گزینهٔ جدید" },
            selectBox: {},
            options: [],
          };
    patchStep(stepId, { fields: [...(step.fields ?? []), field] });
  };

  const removeField = (stepId: string, fieldId: string) => {
    const step = steps[stepId] ?? {};
    patchStep(stepId, { fields: (step.fields ?? []).filter((field) => field.id !== fieldId) });
  };

  const save = async () => {
    setBusy(true);
    try {
      await onSave(content.texts, settings);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "ذخیرهٔ تنظیمات میزبان شوید ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (
      !window.confirm(
        "همهٔ تنظیمات «میزبان شوید» به حالت اولیه برگردد؟ متن‌ها، اندازهٔ تصویرها و بخش‌های دلخواه مرحله‌ها پاک می‌شوند.",
      )
    ) {
      return;
    }
    const next = clone(settings);
    delete next.hostPage;
    setSettings(next);
    setBusy(true);
    try {
      await onSave(content.texts, next);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "بازگشت تنظیمات میزبان شوید ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const renderTextRows = (rows: HostTextRow[], stepId: string) => {
    const step = steps[stepId] ?? {};
    return rows.map((row) => (
      <TextStyleControl
        key={row.key}
        label={row.label}
        style={step.texts?.[row.key] ?? {}}
        onChange={(patch) => patchText(stepId, row.key, patch)}
        text={step.texts?.[row.key]?.text ?? ""}
        onText={(value) => patchText(stepId, row.key, { text: value })}
        textPlaceholder={row.placeholder ?? "پیش‌فرض سایت"}
        hideText={row.text !== true}
      />
    ));
  };

  return (
    <div className="admin-stack">
      <div className="home-savebar">
        <div>
          <strong>تنظیمات «میزبان شوید»</strong>
          <span>
            متن، اندازه، رنگ، فونت و حذف متن‌ها، اندازهٔ تصویرها (عرض، طول، گردی گوشه‌ها) و افزودن بخش
            دلخواه (کادر یا گزینه) به هر یک از ۱۵ مرحلهٔ ثبت اقامتگاه.
          </span>
        </div>
        <div className="admin-actions">
          <ResetButton onClick={reset} disabled={busy} />
          <button className="btn btn-primary btn-sm" type="button" onClick={save} disabled={busy}>
            {busy ? "در حال ذخیره…" : "ذخیرهٔ تغییرات"}
          </button>
        </div>
      </div>

      <Card title="سرصفحهٔ ویزارد" desc="برچسب، عنوان و زیرعنوان بالای مراحل ثبت اقامتگاه">
        {renderTextRows(HEAD_ROWS, "head")}
      </Card>

      {HOST_STEPS.map((meta, index) => {
        const step = steps[meta.id] ?? {};
        const rows = HOST_TEXT_ROWS.filter((row) => row.step === meta.id);
        const images = HOST_IMAGES[meta.id] ?? [];
        const fields = step.fields ?? [];

        return (
          <details className="admin-acc" key={meta.id} open={index === 0}>
            <summary>
              <span className="admin-acc-num">{(index + 1).toLocaleString("fa-IR")}</span>
              <strong>{meta.label}</strong>
              <span className="admin-acc-meta">
                {fields.length > 0 && `${fields.length.toLocaleString("fa-IR")} بخش دلخواه`}
              </span>
            </summary>

            <div className="admin-acc-body">
              {rows.map((row) => (
                <TextStyleControl
                  key={row.key}
                  label={row.label}
                  style={step.texts?.[row.key] ?? {}}
                  onChange={(patch) => patchText(meta.id, row.key, patch)}
                  text={step.texts?.[row.key]?.text ?? ""}
                  onText={(value) => patchText(meta.id, row.key, { text: value })}
                  textPlaceholder={row.placeholder ?? "پیش‌فرض سایت"}
                  hideText={row.text !== true}
                />
              ))}

              {images.map((image) => (
                <BoxControl
                  key={image.key}
                  label={`اندازهٔ ${image.label}`}
                  box={step.images?.[image.key] ?? {}}
                  onChange={(patch) => patchImage(meta.id, image.key, patch)}
                />
              ))}

              <div className="admin-fields">
                <div className="admin-fields-head">
                  <strong>افزودن بخش به این مرحله</strong>
                  <div className="admin-actions">
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => addField(meta.id, "box")}>
                      + کادر
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => addField(meta.id, "select")}
                    >
                      + گزینه
                    </button>
                  </div>
                </div>
                <p className="admin-hint">
                  «کادر» مثل بخش «درباره اقامتگاه» از متن، سایز کادر و متن داخل کادر ساخته می‌شود؛ «گزینه»
                  مثل بخش «فضای اقامتگاه» از متن بالای گزینه، کادر گزینه و اجزای گزینه.
                </p>

                {fields.length === 0 && <p className="admin-hint">هنوز بخشی به این مرحله اضافه نشده است.</p>}

                {fields.map((field, fieldIndex) => (
                  <div className="admin-field-card" key={field.id}>
                    <div className="admin-field-card-head">
                      <strong>
                        {field.mode === "box" ? "کادر" : "گزینه"} {fieldIndex + 1}
                      </strong>
                      <div className="admin-actions">
                        <select
                          className="input"
                          value={field.mode}
                          onChange={(event) =>
                            patchField(meta.id, field.id, {
                              mode: event.target.value as HostField["mode"],
                            })
                          }
                        >
                          <option value="box">کادر</option>
                          <option value="select">گزینه</option>
                        </select>
                        <button
                          type="button"
                          className="admin-icon-btn danger"
                          onClick={() => removeField(meta.id, field.id)}
                        >
                          حذف بخش
                        </button>
                      </div>
                    </div>

                    <TextStyleControl
                      label={field.mode === "box" ? "متن (عنوان کادر)" : "متن بالای گزینه"}
                      style={field.text ?? {}}
                      onChange={(patch) =>
                        patchField(meta.id, field.id, { text: { ...(field.text ?? {}), ...patch } })
                      }
                      text={field.text?.text ?? ""}
                      onText={(value) =>
                        patchField(meta.id, field.id, { text: { ...(field.text ?? {}), text: value } })
                      }
                      textPlaceholder="متن این بخش"
                    />

                    {field.mode === "box" ? (
                      <>
                        <TextStyleControl
                          label="متن داخل کادر (راهنمای کادر)"
                          style={field.body ?? {}}
                          onChange={(patch) =>
                            patchField(meta.id, field.id, { body: { ...(field.body ?? {}), ...patch } })
                          }
                          text={field.body?.text ?? ""}
                          onText={(value) =>
                            patchField(meta.id, field.id, { body: { ...(field.body ?? {}), text: value } })
                          }
                          textPlaceholder="متن داخل کادر"
                        />
                        <BoxControl
                          label="سایز کادر"
                          box={field.box ?? {}}
                          onChange={(patch) =>
                            patchField(meta.id, field.id, { box: { ...(field.box ?? {}), ...patch } })
                          }
                        />
                      </>
                    ) : (
                      <>
                        <BoxControl
                          label="سایز کادر گزینه"
                          box={field.selectBox ?? {}}
                          onChange={(patch) =>
                            patchField(meta.id, field.id, {
                              selectBox: { ...(field.selectBox ?? {}), ...patch },
                            })
                          }
                        />

                        <div className="admin-options">
                          <span className="admin-label">اجزای گزینه</span>
                          {(field.options ?? []).length === 0 && (
                            <p className="admin-hint">هنوز گزینه‌ای تعریف نشده است.</p>
                          )}
                          {(field.options ?? []).map((option) => (
                            <div className="admin-option-row" key={option.id}>
                              <input
                                className="input"
                                value={option.text}
                                placeholder="متن گزینه"
                                onChange={(event) =>
                                  patchField(meta.id, field.id, {
                                    options: (field.options ?? []).map((item) =>
                                      item.id === option.id ? { ...item, text: event.target.value } : item,
                                    ),
                                  })
                                }
                              />
                              <button
                                type="button"
                                className="admin-icon-btn danger"
                                onClick={() =>
                                  patchField(meta.id, field.id, {
                                    options: (field.options ?? []).filter((item) => item.id !== option.id),
                                  })
                                }
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              patchField(meta.id, field.id, {
                                options: [
                                  ...(field.options ?? []),
                                  { id: newId(), text: `گزینه ${(field.options?.length ?? 0) + 1}` },
                                ],
                              })
                            }
                          >
                            + افزودن جزء
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </details>
        );
      })}

      <Card title="فوتر ویزارد" desc="دکمه‌های قبلی و بعدی و متن مرحلهٔ جاری">
        {renderTextRows(FOOT_ROWS, "foot")}
      </Card>
    </div>
  );
}
