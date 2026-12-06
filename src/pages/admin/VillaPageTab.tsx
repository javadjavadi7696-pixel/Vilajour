import { useState } from "react";
import type { AppData } from "../../lib/data";
import type { HomeTextStyle, SiteSettings, VillaPageSettings, VillaPageTextKey } from "../../data/villas";
import { ApiError } from "../../lib/api";
import { VILLA_TEXT_GROUPS, VILLA_TEXT_ROWS } from "../../lib/villaStyle";
import { Card, Field } from "./shared";
import { ResetButton, TextStyleControl, clone, type Notify } from "./controls";

/**
 * «تنظیمات ویلا»: تنظیم کلی همهٔ متن‌ها و اندازه‌های صفحهٔ جزئیات ویلا.
 * این تنظیمات روی تمام ویلاها اعمال می‌شود و تنظیم اختصاصی هر ویلا (در فرم همان ویلا)
 * اولویت دارد.
 */
export function VillaPageTab({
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

  const page: VillaPageSettings = settings.villaPage ?? {};

  const patchTexts = (key: VillaPageTextKey, patch: Partial<HomeTextStyle>) => {
    setSettings((current) => {
      const next = clone(current);
      const texts = { ...(next.villaPage?.texts ?? {}) };
      texts[key] = { ...(texts[key] ?? {}), ...patch };
      next.villaPage = { ...(next.villaPage ?? {}), texts };
      return next;
    });
  };

  const patchPage = (patch: Partial<VillaPageSettings>) => {
    setSettings((current) => ({
      ...current,
      villaPage: { ...(current.villaPage ?? {}), ...patch },
    }));
  };

  const patchCalendar = (patch: NonNullable<VillaPageSettings["calendar"]>) => {
    setSettings((current) => ({
      ...current,
      villaPage: {
        ...(current.villaPage ?? {}),
        calendar: { ...(current.villaPage?.calendar ?? {}), ...patch },
      },
    }));
  };

  const save = async () => {
    setBusy(true);
    try {
      await onSave(content.texts, settings);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "ذخیرهٔ تنظیمات ویلا ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (
      !window.confirm(
        "همهٔ تنظیمات صفحهٔ ویلا به حالت اولیه برگردد؟ متن‌ها، اندازه‌های تقویم و نقشه پیش‌فرض می‌شوند.",
      )
    ) {
      return;
    }
    const next = clone(settings);
    delete next.villaPage;
    setSettings(next);
    setBusy(true);
    try {
      await onSave(content.texts, next);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "بازگشت تنظیمات ویلا ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-stack">
      <div className="home-savebar">
        <div>
          <strong>تنظیمات ویلا (برای همهٔ ویلاها)</strong>
          <span>
            متن، اندازه، رنگ، فونت و حذف هر بخش صفحهٔ ویلا، اندازهٔ خانه‌های تقویم، اعداد و قیمت‌ها و
            اندازهٔ نقشه. خالی یا صفر یعنی پیش‌فرض قالب.
          </span>
        </div>
        <div className="admin-actions">
          <ResetButton onClick={reset} disabled={busy} />
          <button className="btn btn-primary btn-sm" type="button" onClick={save} disabled={busy}>
            {busy ? "در حال ذخیره…" : "ذخیرهٔ تغییرات"}
          </button>
        </div>
      </div>

      {VILLA_TEXT_GROUPS.map((group) => (
        <Card
          key={group}
          title={group}
          desc="متن‌های این بخش، از بالا به پایین صفحهٔ ویلا"
        >
          {VILLA_TEXT_ROWS.filter((row) => row.group === group).map((row) => (
            <TextStyleControl
              key={row.key}
              label={row.label}
              style={page.texts?.[row.key] ?? {}}
              onChange={(patch) => patchTexts(row.key, patch)}
              text={page.texts?.[row.key]?.text ?? ""}
              onText={(value) => patchTexts(row.key, { text: value })}
              textPlaceholder={row.placeholder ?? "پیش‌فرض سایت"}
              hideText={row.text !== true}
            />
          ))}
        </Card>
      ))}

      <Card
        title="تقویم"
        desc="اندازهٔ خانه‌های تقویم (عرض، ارتفاع، گردی گوشه) و اندازه، رنگ و فونت اعداد روزها و قیمت هر شب"
      >
        <Field label="عرض خانه‌های تقویم (px)">
          <input
            className="input"
            type="number"
            min={0}
            max={200}
            value={page.calendar?.cellWidth ?? 0}
            onChange={(event) => patchCalendar({ cellWidth: Number(event.target.value || 0) })}
          />
        </Field>

        <Field label="ارتفاع خانه‌های تقویم (px)">
          <input
            className="input"
            type="number"
            min={0}
            max={200}
            value={page.calendar?.cellSize ?? 0}
            onChange={(event) => patchCalendar({ cellSize: Number(event.target.value || 0) })}
          />
        </Field>

        <Field label="گردی گوشه‌های خانه‌ها (px)">
          <input
            className="input"
            type="number"
            min={0}
            max={200}
            value={page.calendar?.radius ?? 0}
            onChange={(event) => patchCalendar({ radius: Number(event.target.value || 0) })}
          />
        </Field>

        <p className="admin-hint">
          صفر یعنی پیش‌فرض قالب: عرض ۴۶، ارتفاع ۵۶ و گردی گوشه ۸ پیکسل. اندازهٔ عدد روز و قیمت را در
          دو بخش زیر تنظیم کنید.
        </p>

        <TextStyleControl
          label="اعداد روزها"
          style={page.calendar?.day ?? {}}
          onChange={(patch) => patchCalendar({ day: { ...(page.calendar?.day ?? {}), ...patch } })}
          hideText
        />

        <TextStyleControl
          label="قیمت هر شب"
          style={page.calendar?.price ?? {}}
          onChange={(patch) => patchCalendar({ price: { ...(page.calendar?.price ?? {}), ...patch } })}
          hideText
        />
      </Card>

      <Card title="نقشه" desc="ارتفاع نقشهٔ صفحهٔ ویلا (عرض ۸۰۰، ارتفاع ۴۰۰ و گردی گوشه ۲۰ در وسط صفحه)">
        <Field label="ارتفاع نقشه (px)">
          <input
            className="input"
            type="number"
            min={0}
            max={1200}
            value={page.map?.height ?? 0}
            onChange={(event) =>
              patchPage({ map: { height: Number(event.target.value || 0) } })
            }
          />
        </Field>
        <p className="admin-hint">۰ یعنی ارتفاع پیش‌فرض قالب (۴۰۰ پیکسل). عرض ۸۰۰، ارتفاع ۴۰۰ و گردی گوشه ۲۰ در وسط صفحه اعمال می‌شود.</p>
      </Card>
    </div>
  );
}
