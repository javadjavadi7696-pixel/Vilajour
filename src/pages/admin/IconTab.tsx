import { useState } from "react";
import type { AppData } from "../../lib/data";
import type { IconItem, IconSpec, HomeBox, SiteSettings } from "../../data/villas";
import { ApiError } from "../../lib/api";
import { ICON_GROUPS, ICON_ROWS, type IconRow } from "../../lib/iconStyle";
import { Card } from "./shared";
import {
  BoxControl,
  IconPicker,
  IconStyleControl,
  ImageField,
  ResetButton,
  TextStyleControl,
  clone,
  type Notify,
} from "./controls";

/**
 * «آیکون»: تنظیم آیکون سایت، آیکون‌ها و متن‌های سربرگ، منوی حساب کاربری،
 * کارت‌های اطمینان صفحهٔ اصلی، فوتر و پین نقشه؛ به ترتیب از بالای سایت به پایین.
 * تنظیمات برای همهٔ بازدیدکنندگان سایت اعمال می‌شود.
 */
export function IconTab({
  content,
  csrf,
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

  const page = settings.iconPage ?? {};

  const patchItem = (key: string, patch: Partial<IconItem>) => {
    setSettings((current) => {
      const next = clone(current);
      const iconPage = { ...(next.iconPage ?? {}) };
      const items = { ...(iconPage.items ?? {}) };
      items[key] = { ...(items[key] ?? {}), ...patch };
      iconPage.items = items;
      next.iconPage = iconPage;
      return next;
    });
  };

  const patchText = (key: string, patch: Record<string, unknown>) => {
    const item = page.items?.[key] ?? {};
    patchItem(key, { text: { ...(item.text ?? {}), ...patch } });
  };

  const patchIcon = (key: string, patch: Partial<IconSpec>) => {
    const item = page.items?.[key] ?? {};
    patchItem(key, { icon: { ...(item.icon ?? {}), ...patch } });
  };

  const patchBox = (key: string, patch: Partial<HomeBox>) => {
    setSettings((current) => {
      const next = clone(current);
      const iconPage = { ...(next.iconPage ?? {}) };
      const boxes = { ...(iconPage.boxes ?? {}) };
      boxes[key] = { ...(boxes[key] ?? {}), ...patch };
      iconPage.boxes = boxes;
      next.iconPage = iconPage;
      return next;
    });
  };

  const save = async () => {
    setBusy(true);
    try {
      await onSave(content.texts, settings);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "ذخیرهٔ تنظیمات آیکون ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!window.confirm("همهٔ تنظیمات بخش «آیکون» به حالت اولیه برگردد؟ آیکون و متن‌ها پیش‌فرض می‌شوند و تغییرات ذخیره می‌شود.")) {
      return;
    }
    const next = clone(settings);
    delete next.iconPage;
    setSettings(next);
    setBusy(true);
    try {
      await onSave(content.texts, next);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "بازگشت تنظیمات آیکون ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const textControl = (row: IconRow) => {
    const style = page.items?.[row.key]?.text ?? {};
    return (
      <TextStyleControl
        label={row.label}
        style={style}
        onChange={(patch) => patchText(row.key, patch)}
        text={style.text ?? ""}
        onText={(value) => patchText(row.key, { text: value })}
        textPlaceholder={row.placeholder ?? "پیش‌فرض سایت"}
        hideText={row.text !== true}
      />
    );
  };

  const iconControl = (row: IconRow) => (
    <IconStyleControl
      label={`اندازه و رنگ ${row.label}`}
      icon={page.items?.[row.key]?.icon ?? {}}
      onChange={(patch) => patchIcon(row.key, patch)}
      withPicker={row.key !== "map.pin"}
    />
  );

  const groups = ICON_GROUPS.filter((group) => group.id !== "brand");

  return (
    <div className="admin-stack">
      <div className="home-savebar">
        <div>
          <strong>تنظیمات «آیکون»</strong>
          <span>
            آیکون سایت، اندازه و گردی گوشه‌ها، متن نام سایت و آیکون/متن هر بخش از بالای سایت تا پایین:
            سربرگ، کارت‌های اطمینان صفحهٔ اصلی، منوی حساب کاربری، فوتر و پین نقشه.
          </span>
        </div>
        <div className="admin-actions">
          <ResetButton onClick={reset} disabled={busy} />
          <button className="btn btn-primary btn-sm" type="button" onClick={save} disabled={busy}>
            {busy ? "در حال ذخیره…" : "ذخیرهٔ تغییرات"}
          </button>
        </div>
      </div>

      <Card title="آیکون سایت (لوگو) و متن آن" desc="تصویر یا شکل آیکون سایت در سربرگ و فوتر، اندازه و گردی گوشه‌ها و متن نام سایت کنار آن">
        <ImageField
          label="تصویر آیکون سایت"
          value={settings.logo ?? ""}
          onChange={(value) => setSettings((current) => ({ ...current, logo: value }))}
          csrf={csrf}
          notify={notify}
          hint="اگر خالی باشد، لوگوی پیش‌فرض سایت (خانهٔ زرد) نمایش داده می‌شود."
        />
        <IconPicker
          label="شکل آیکون سایت (اگر تصویر لوگو خالی باشد)"
          value={page.items?.["brand.mark"]?.icon?.name ?? ""}
          onChange={(name) => patchIcon("brand.mark", { name })}
        />
        <BoxControl
          label="اندازهٔ آیکون سایت (عرض، طول، گردی گوشه‌ها)"
          box={page.boxes?.["brand.mark"] ?? {}}
          onChange={(patch) => patchBox("brand.mark", patch)}
        />
        {ICON_ROWS.filter((row) => row.group === "brand").map(textControl)}
      </Card>

      {groups.map((group, index) => {
        const rows = ICON_ROWS.filter((row) => row.group === group.id);
        return (
          <details className="admin-acc" key={group.id} open={index === 0}>
            <summary>
              <strong>{group.label}</strong>
              <span className="admin-acc-meta">{rows.length.toLocaleString("fa-IR")} مورد</span>
            </summary>
            <div className="admin-acc-body">
              <p className="admin-hint">{group.desc}</p>
              {rows.map((row) => (
                <div className="admin-icon-item" key={row.key}>
                  {row.text && textControl(row)}
                  {row.icon && iconControl(row)}
                </div>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}
