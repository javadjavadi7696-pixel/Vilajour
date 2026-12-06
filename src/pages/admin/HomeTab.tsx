import { useState } from "react";
import type { AppData } from "../../lib/data";
import type {
  HomeBox,
  HomeCardSection,
  HomeDestination,
  HomeImageBorder,
  HomeTextStyle,
  SiteSettings,
} from "../../data/villas";
import { ApiError } from "../../lib/api";
import { HOME_PRICE_DEFAULTS, homeOf } from "../../lib/home";
import { Card, Field, TextInput } from "./shared";
import {
  BorderControl,
  BoxControl,
  ColorPicker,
  ImageField,
  ResetButton,
  TextStyleControl,
  clone,
  type Notify,
} from "./controls";

const CARD_SECTIONS = [
  { key: "premium", label: "ویلاهای ممتاز", title: "premium", sub: "premiumSub" },
  { key: "budget", label: "ویلاهای اقتصادی", title: "budget", sub: "budgetSub" },
  { key: "luxury", label: "ویلاهای لوکس و مجلل", title: "luxury", sub: "luxurySub" },
] as const;

const DESTINATIONS = [
  { key: "guard", label: "ویلاهای نگهبان ۲۴ ساعته" },
  { key: "pool", label: "ویلاهای استخر آب گرم" },
  { key: "bbq", label: "ویلاهای باربیکیو" },
  { key: "scenic", label: "ویلاهای فضای سبز" },
] as const;

export function HomeTab({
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

  const home = homeOf(settings);

  /** خواندن یک استایل تودرتو با مسیر نقطه‌ای مثل «premium.title». */
  const pick = <T,>(path: string): T => {
    let node: unknown = home;
    for (const part of path.split(".")) {
      if (!node || typeof node !== "object") return {} as T;
      node = (node as Record<string, unknown>)[part];
    }
    return (node ?? {}) as T;
  };

  const styleAt = (path: string) => pick<HomeTextStyle>(path);
  const boxAt = (path: string) => pick<HomeBox>(path);
  const sectionAt = (key: string) => pick<HomeCardSection>(key);
  const destAt = (key: string) => pick<HomeDestination | undefined>(`destinations.${key}`) ?? {};

  /** به‌روزرسانی هر مقدار تودرتو در تنظیمات صفحهٔ اصلی. */
  const patchHome = (path: string, patch: Record<string, unknown>) => {
    setSettings((current) => {
      const next = clone(current);
      if (!next.home) next.home = {};
      const parts = path.split(".");
      let node = next.home as unknown as Record<string, unknown>;
      for (const part of parts.slice(0, -1)) {
        const child = node[part];
        const copy = child && typeof child === "object" ? { ...(child as Record<string, unknown>) } : {};
        node[part] = copy;
        node = copy;
      }
      const leaf = parts[parts.length - 1];
      const previous = node[leaf];
      node[leaf] = {
        ...(previous && typeof previous === "object" ? (previous as Record<string, unknown>) : {}),
        ...patch,
      };
      return next;
    });
  };

  const save = async () => {
    setBusy(true);
    try {
      await onSave(content.texts, settings);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "ذخیرهٔ تنظیمات صفحهٔ اصلی ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (
      !window.confirm(
        "همهٔ تنظیمات صفحهٔ اصلی به حالت اولیه برگردد؟ متن‌ها، اندازه‌ها، رنگ‌ها و تصویر هیرو پیش‌فرض می‌شوند.",
      )
    ) {
      return;
    }
    const next = clone(settings);
    delete next.home;
    next.heroImage = "";
    setSettings(next);
    setBusy(true);
    try {
      await onSave(content.texts, next);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "بازگشت تنظیمات صفحهٔ اصلی ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const textOf = (path: string, fallback: string) => styleAt(path).text ?? fallback;

  return (
    <div className="admin-stack">
      <div className="home-savebar">
        <div>
          <strong>تنظیمات صفحهٔ اصلی</strong>
          <span>تغییرات را ذخیره کنید تا روی سایت اعمال شود.</span>
        </div>
        <div className="admin-actions">
          <ResetButton onClick={reset} disabled={busy} />
          <button className="btn btn-primary btn-sm" type="button" onClick={save} disabled={busy}>
            {busy ? "در حال ذخیره…" : "ذخیرهٔ تغییرات"}
          </button>
        </div>
      </div>

      <Card
        title="تصویر و متن اصلی صفحه"
        desc="تصویر هیرو، متن اصلی، برچسب بالای عنوان، برچسب پایین عنوان، متن لیبل و تصویر لیبل"
      >
        <ImageField
          label="تصویر صفحهٔ اصلی"
          value={settings.heroImage}
          onChange={(value) => setSettings((current) => ({ ...current, heroImage: value }))}
          csrf={csrf}
          notify={notify}
          hint="اگر خالی باشد، تصویر پیش‌فرض /img/hero.jpg نمایش داده می‌شود."
        />

        <TextStyleControl
          label="متن اصلی"
          style={styleAt("hero.title")}
          onChange={(patch) => patchHome("hero.title", patch)}
          text={textOf("hero.title", content.texts.heroTitle)}
          onText={(value) => patchHome("hero.title", { text: value })}
        />
        <TextStyleControl
          label="برچسب بالای عنوان"
          style={styleAt("hero.badge")}
          onChange={(patch) => patchHome("hero.badge", patch)}
          text={textOf("hero.badge", content.texts.heroBadge)}
          onText={(value) => patchHome("hero.badge", { text: value })}
        />
        <TextStyleControl
          label="برچسب پایین عنوان"
          style={styleAt("hero.subtitle")}
          onChange={(patch) => patchHome("hero.subtitle", patch)}
          text={textOf("hero.subtitle", content.texts.heroSubtitle)}
          onText={(value) => patchHome("hero.subtitle", { text: value })}
        />
        <TextStyleControl
          label="متن لیبل"
          style={styleAt("hero.labelText")}
          onChange={(patch) => patchHome("hero.labelText", patch)}
          text={textOf("hero.labelText", "")}
          onText={(value) => patchHome("hero.labelText", { text: value })}
          textPlaceholder="مثلاً: اقامتگاه‌های منتخب"
        />
        <ImageField
          label="تصویر لیبل"
          value={home.hero?.labelImage ?? ""}
          onChange={(value) => patchHome("hero", { labelImage: value })}
          csrf={csrf}
          notify={notify}
          hint="کنار متن لیبل، بالای عنوان اصلی نمایش داده می‌شود. خالی یعنی بدون تصویر."
        />
      </Card>

      <Card
        title="باکس جست‌وجو (جست‌وجوی اپل)"
        desc="اندازهٔ کادر، برچسب‌ها و متن‌های راهنما، متن دکمه و رنگ دکمه و آیکون آن"
      >
        <BoxControl label="اندازهٔ کادر جست‌وجو" box={boxAt("search.box")} onChange={(patch) => patchHome("search.box", patch)} />

        <div className="home-el-list">
          <TextStyleControl
            label="برچسب مقصد"
            style={styleAt("search.destinationLabel")}
            onChange={(patch) => patchHome("search.destinationLabel", patch)}
            text={textOf("search.destinationLabel", settings.search.destination)}
            onText={(value) => patchHome("search.destinationLabel", { text: value })}
          />
          <TextStyleControl
            label="متن راهنمای مقصد"
            style={styleAt("search.destinationPlaceholder")}
            onChange={(patch) => patchHome("search.destinationPlaceholder", patch)}
            text={textOf("search.destinationPlaceholder", settings.search.destinationPlaceholder)}
            onText={(value) => patchHome("search.destinationPlaceholder", { text: value })}
          />
          <TextStyleControl
            label="برچسب تاریخ"
            style={styleAt("search.dateLabel")}
            onChange={(patch) => patchHome("search.dateLabel", patch)}
            text={textOf("search.dateLabel", settings.search.dateLabel)}
            onText={(value) => patchHome("search.dateLabel", { text: value })}
          />
          <TextStyleControl
            label="متن راهنمای تاریخ"
            style={styleAt("search.datePlaceholder")}
            onChange={(patch) => patchHome("search.datePlaceholder", patch)}
            text={textOf("search.datePlaceholder", settings.search.datePlaceholder)}
            onText={(value) => patchHome("search.datePlaceholder", { text: value })}
          />
          <TextStyleControl
            label="برچسب مسافر"
            style={styleAt("search.guestsLabel")}
            onChange={(patch) => patchHome("search.guestsLabel", patch)}
            text={textOf("search.guestsLabel", settings.search.guestsLabel)}
            onText={(value) => patchHome("search.guestsLabel", { text: value })}
          />
          <TextStyleControl
            label="متن راهنمای مسافر"
            style={styleAt("search.guestsPlaceholder")}
            onChange={(patch) => patchHome("search.guestsPlaceholder", patch)}
            text={textOf("search.guestsPlaceholder", "مسافر")}
            onText={(value) => patchHome("search.guestsPlaceholder", { text: value })}
          />
          <TextStyleControl
            label="متن دکمه"
            style={styleAt("search.button")}
            onChange={(patch) => patchHome("search.button", patch)}
            text={textOf("search.button", settings.search.button)}
            onText={(value) => patchHome("search.button", { text: value })}
          />
        </div>

        <div className="home-color-grid">
          <Field label="رنگ دکمه">
            <ColorPicker
              value={home.search?.buttonColor ?? ""}
              onChange={(value) => patchHome("search", { buttonColor: value })}
            />
          </Field>
          <Field label="رنگ آیکون دکمه">
            <ColorPicker
              value={home.search?.buttonIconColor ?? ""}
              onChange={(value) => patchHome("search", { buttonIconColor: value })}
            />
          </Field>
        </div>
      </Card>

      <Card title="مقاصد پرطرفدار" desc="عنوان بخش، کارت «ویلا با پرداخت اقساطی» و چهار کارت مقصد">
        <TextStyleControl
          label="متن مقاصد پرطرفدار"
          style={styleAt("destinations.title")}
          onChange={(patch) => patchHome("destinations.title", patch)}
          text={textOf("destinations.title", content.texts.sections.destinations)}
          onText={(value) => patchHome("destinations.title", { text: value })}
        />

        <div className="home-subcard">
          <h3 className="admin-subtitle">ویلا با پرداخت اقساطی</h3>
          <label className="home-check home-section-toggle">
            <input
              type="checkbox"
              checked={home.destinations?.installment?.text?.hidden === false}
              onChange={(event) =>
                patchHome("destinations.installment.text", { hidden: !event.target.checked })
              }
            />
            <span>نمایش کارت «پرداخت اقساطی» در سایت</span>
          </label>
          <p className="admin-hint">
            این کارت فقط وقتی نمایش داده می‌شود که پرداخت اقساطی واقعاً فعال باشد؛ پیش‌فرض خاموش است تا خدمتی
            که وجود ندارد تبلیغ نشود. کارت بالای چهار مقصد و به اندازهٔ دو کارت نمایش داده می‌شود.
          </p>
          <ImageField
            label="تصویر کارت اقساطی"
            value={home.destinations?.installment?.image ?? ""}
            onChange={(value) => patchHome("destinations.installment", { image: value })}
            csrf={csrf}
            notify={notify}
            hint="خالی یعنی تصویر /img/v1.jpg."
          />
          <TextStyleControl
            label="متن کارت اقساطی"
            style={styleAt("destinations.installment.text")}
            onChange={(patch) => patchHome("destinations.installment.text", patch)}
            text={textOf("destinations.installment.text", "ویلا با پرداخت اقساطی")}
            onText={(value) => patchHome("destinations.installment.text", { text: value })}
          />
        </div>

        {DESTINATIONS.map((item) => {
          const data = destAt(item.key);
          return (
            <div className="home-subcard" key={item.key}>
              <h3 className="admin-subtitle">{item.label}</h3>
              <ImageField
                label="تصویر"
                value={data.image ?? ""}
                onChange={(value) => patchHome(`destinations.${item.key}`, { image: value })}
                csrf={csrf}
                notify={notify}
                hint="خالی یعنی تصویر پیش‌فرض همین مقصد."
              />
              <TextStyleControl
                label="متن"
                style={styleAt(`destinations.${item.key}.text`)}
                onChange={(patch) => patchHome(`destinations.${item.key}.text`, patch)}
                text={textOf(`destinations.${item.key}.text`, item.label)}
                onText={(value) => patchHome(`destinations.${item.key}.text`, { text: value })}
              />
              <BoxControl
                label="اندازهٔ کادر"
                box={boxAt(`destinations.${item.key}.box`)}
                onChange={(patch) => patchHome(`destinations.${item.key}.box`, patch)}
              />
            </div>
          );
        })}
      </Card>

      <Card title="کادر نقشه" desc="متن عنوان، توضیح زیر آن و اندازهٔ کادر نقشهٔ اقامتگاه‌های دوروبر">
        <TextStyleControl
          label="متن اقامتگاه‌های دور و ور"
          style={styleAt("map.title")}
          onChange={(patch) => patchHome("map.title", patch)}
          text={textOf("map.title", "اقامتگاه‌های دوروبر")}
          onText={(value) => patchHome("map.title", { text: value })}
        />
        <TextStyleControl
          label="توضیح زیر اقامتگاه‌های دور و ور"
          style={styleAt("map.sub")}
          onChange={(patch) => patchHome("map.sub", patch)}
          text={textOf("map.sub", "اقامتگاه‌های نزدیک رو در نقشه پیدا کن")}
          onText={(value) => patchHome("map.sub", { text: value })}
        />
        <BoxControl label="اندازهٔ کادر نقشه" box={boxAt("map.box")} onChange={(patch) => patchHome("map.box", patch)} />
      </Card>

      {CARD_SECTIONS.map((section) => (
        <Card
          key={section.key}
          title={section.label}
          desc="بازهٔ قیمت ویلاهای این ردیف، عنوان و توضیح بخش، اندازهٔ کادر هر ویلا، قیمت، قیمت تخفیف‌خورده، نام ویلا، مشخصات و نظرات"
        >
          <div className="home-el-divider">بازهٔ قیمت این ردیف</div>
          <div className="home-color-grid">
            <Field label="از قیمت (تومان)" hint="ویلاهایی با قیمت شبانه از این عدد به بالا">
              <input
                className="input"
                type="number"
                dir="ltr"
                min={0}
                step={1000}
                placeholder="بدون محدودیت"
                value={(sectionAt(section.key).priceMin ?? HOME_PRICE_DEFAULTS[section.key].min) || ""}
                onChange={(event) =>
                  patchHome(section.key, { priceMin: Number(event.target.value || 0) })
                }
              />
            </Field>
            <Field label="تا قیمت (تومان)" hint="خالی یعنی بدون سقف قیمت">
              <input
                className="input"
                type="number"
                dir="ltr"
                min={0}
                step={1000}
                placeholder="بدون محدودیت"
                value={(sectionAt(section.key).priceMax ?? HOME_PRICE_DEFAULTS[section.key].max) || ""}
                onChange={(event) =>
                  patchHome(section.key, { priceMax: Number(event.target.value || 0) })
                }
              />
            </Field>
          </div>
          <p className="admin-hint">
            ویلاهایی که قیمت هر شبشان در این بازه باشد، در همین ردیف نمایش داده می‌شوند. مثال: از ۱۰٬۰۰۰ تا
            ۵٬۰۰۰٬۰۰۰ تومان برای ردیف اقتصادی.
          </p>
          <TextStyleControl
            label="متن عنوان بخش"
            style={styleAt(`${section.key}.title`)}
            onChange={(patch) => patchHome(`${section.key}.title`, patch)}
            text={textOf(`${section.key}.title`, content.texts.sections[section.title])}
            onText={(value) => patchHome(`${section.key}.title`, { text: value })}
          />
          <TextStyleControl
            label="توضیح زیر عنوان"
            style={styleAt(`${section.key}.sub`)}
            onChange={(patch) => patchHome(`${section.key}.sub`, patch)}
            text={textOf(`${section.key}.sub`, content.texts.sections[section.sub])}
            onText={(value) => patchHome(`${section.key}.sub`, { text: value })}
          />
          <BoxControl
            label="اندازهٔ کادر هر ویلا"
            box={boxAt(`${section.key}.card`)}
            onChange={(patch) => patchHome(`${section.key}.card`, patch)}
          />

          <div className="home-el-divider">اطلاعات داخل کارت ویلا</div>
          <TextStyleControl
            label="قیمت روی ویلا"
            style={styleAt(`${section.key}.price`)}
            onChange={(patch) => patchHome(`${section.key}.price`, patch)}
            hideText
          />
          <TextStyleControl
            label="قیمت تخفیف‌خورده (خط‌خورده)"
            style={styleAt(`${section.key}.oldPrice`)}
            onChange={(patch) => patchHome(`${section.key}.oldPrice`, patch)}
            hideText
          />
          <TextStyleControl
            label="متن زیر تصویر ویلا (نام)"
            style={styleAt(`${section.key}.name`)}
            onChange={(patch) => patchHome(`${section.key}.name`, patch)}
            hideText
          />
          <TextStyleControl
            label="اطلاعات زیر نام ویلا"
            style={styleAt(`${section.key}.meta`)}
            onChange={(patch) => patchHome(`${section.key}.meta`, patch)}
            hideText
          />
          <TextStyleControl
            label="نظرات زیر اطلاعات ویلا"
            style={styleAt(`${section.key}.rating`)}
            onChange={(patch) => patchHome(`${section.key}.rating`, patch)}
            hideText
          />
        </Card>
      ))}

      <Card
        title="ویلاهای لحظه آخری"
        desc="متن عنوان و راهنما، کادر رنگی دور تصویر، اندازهٔ تصویر هر ویلا، قیمت، قیمت تخفیف‌خورده، نام، اطلاعات و نظرات"
      >
        <TextStyleControl
          label="متن عنوان"
          style={styleAt("lastMinute.title")}
          onChange={(patch) => patchHome("lastMinute.title", patch)}
          text={textOf("lastMinute.title", settings.lmd.title)}
          onText={(value) => patchHome("lastMinute.title", { text: value })}
        />
        <TextStyleControl
          label="متن راهنما"
          style={styleAt("lastMinute.sub")}
          onChange={(patch) => patchHome("lastMinute.sub", patch)}
          text={textOf("lastMinute.sub", settings.lmd.sub)}
          onText={(value) => patchHome("lastMinute.sub", { text: value })}
        />
        <TextStyleControl
          label="متن پایین کارت‌ها"
          style={styleAt("lastMinute.note")}
          onChange={(patch) => patchHome("lastMinute.note", patch)}
          text={textOf("lastMinute.note", settings.lmd.note)}
          onText={(value) => patchHome("lastMinute.note", { text: value })}
        />

        <BorderControl
          label="کادر رنگی دور تصویر"
          border={pick<HomeImageBorder>("lastMinute.imageBorder")}
          onChange={(patch) => patchHome("lastMinute.imageBorder", patch)}
        />
        <BoxControl
          label="اندازهٔ کادر تصویر هر ویلا"
          box={boxAt("lastMinute.imageBox")}
          onChange={(patch) => patchHome("lastMinute.imageBox", patch)}
        />

        <div className="home-el-divider">اطلاعات داخل کارت ویلا</div>
        <TextStyleControl
          label="قیمت روی هر ویلا"
          style={styleAt("lastMinute.price")}
          onChange={(patch) => patchHome("lastMinute.price", patch)}
          hideText
        />
        <TextStyleControl
          label="قیمت تخفیف‌خورده (خط‌خورده)"
          style={styleAt("lastMinute.oldPrice")}
          onChange={(patch) => patchHome("lastMinute.oldPrice", patch)}
          hideText
        />
        <TextStyleControl
          label="متن زیر تصویر ویلا"
          style={styleAt("lastMinute.name")}
          onChange={(patch) => patchHome("lastMinute.name", patch)}
          text={textOf("lastMinute.name", "")}
          onText={(value) => patchHome("lastMinute.name", { text: value })}
          textPlaceholder="خالی = نام واقعی هر ویلا"
        />
        <TextStyleControl
          label="اطلاعات زیر متن تصویر"
          style={styleAt("lastMinute.meta")}
          onChange={(patch) => patchHome("lastMinute.meta", patch)}
          text={textOf("lastMinute.meta", "")}
          onText={(value) => patchHome("lastMinute.meta", { text: value })}
          textPlaceholder="خالی = خواب، متراژ و ظرفیت هر ویلا"
        />
        <TextStyleControl
          label="نظرات زیر اطلاعات ویلا"
          style={styleAt("lastMinute.rating")}
          onChange={(patch) => patchHome("lastMinute.rating", patch)}
          text={textOf("lastMinute.rating", "")}
          onText={(value) => patchHome("lastMinute.rating", { text: value })}
          textPlaceholder="خالی = امتیاز و تعداد نظرات هر ویلا"
        />
      </Card>

      <Card title="کادر میزبان شوید" desc="اندازه و رنگ کادر، تصویر داخل کادر، متن میزبان و توضیح زیر آن">
        <ImageField
          label="تصویر کادر"
          value={home.host?.image ?? ""}
          onChange={(value) => patchHome("host", { image: value })}
          csrf={csrf}
          notify={notify}
          hint="خالی یعنی تصویر بخش میزبان در تنظیمات سایت."
        />
        <BoxControl
          label="اندازهٔ کادر"
          box={boxAt("host.box")}
          onChange={(patch) => patchHome("host.box", patch)}
        />
        <div className="home-color-grid">
          <Field label="رنگ کادر">
            <ColorPicker
              value={home.host?.background ?? ""}
              onChange={(value) => patchHome("host", { background: value })}
            />
          </Field>
        </div>
        <BoxControl
          label="اندازهٔ تصویر داخل کادر"
          box={boxAt("host.imageBox")}
          onChange={(patch) => patchHome("host.imageBox", patch)}
        />
        <TextStyleControl
          label="متن میزبان شوید"
          style={styleAt("host.title")}
          onChange={(patch) => patchHome("host.title", patch)}
          text={textOf("host.title", content.texts.sections.host)}
          onText={(value) => patchHome("host.title", { text: value })}
        />
        <TextStyleControl
          label="توضیح زیر متن میزبان شوید"
          style={styleAt("host.text")}
          onChange={(patch) => patchHome("host.text", patch)}
          text={textOf("host.text", content.texts.sections.hostText)}
          onText={(value) => patchHome("host.text", { text: value })}
        />
        <TextStyleControl
          label="کادر توضیحات بیشتر (دکمه)"
          style={styleAt("host.cta")}
          onChange={(patch) => patchHome("host.cta", patch)}
          text={textOf("host.cta", content.texts.sections.hostCta)}
          onText={(value) => patchHome("host.cta", { text: value })}
        />
      </Card>

      <Card title="نظر کاربران" desc="با تیک بالا می‌توانید کل این قسمت را از صفحه حذف کنید">
        <label className="home-check home-section-toggle">
          <input
            type="checkbox"
            checked={home.reviews?.hidden !== true}
            onChange={(event) => patchHome("reviews", { hidden: !event.target.checked })}
          />
          <span>نمایش کل قسمت «نظر کاربران» در سایت</span>
        </label>
        <TextStyleControl
          label="متن نظر کاربران"
          style={styleAt("reviews.title")}
          onChange={(patch) => patchHome("reviews.title", patch)}
          text={textOf("reviews.title", content.texts.sections.reviews)}
          onText={(value) => patchHome("reviews.title", { text: value })}
        />
        <TextStyleControl
          label="متن زیر نظر کاربران"
          style={styleAt("reviews.sub")}
          onChange={(patch) => patchHome("reviews.sub", patch)}
          text={textOf("reviews.sub", content.texts.sections.reviewsSub)}
          onText={(value) => patchHome("reviews.sub", { text: value })}
        />
      </Card>

      <Card
        title="محله ویلاجور (مجله)"
        desc="این قسمت مثل ردیف ویلاها افقی حرکت می‌کند: عنوان، توضیح، اندازهٔ کادر هر مجله، متن داخل مجله و کادر زرد بالای آن"
      >
        <label className="home-check home-section-toggle">
          <input
            type="checkbox"
            checked={home.magazine?.hidden !== true}
            onChange={(event) => patchHome("magazine", { hidden: !event.target.checked })}
          />
          <span>نمایش کل قسمت «محله ویلاجور» در سایت</span>
        </label>
        <TextStyleControl
          label="متن مجله ویلاجور"
          style={styleAt("magazine.title")}
          onChange={(patch) => patchHome("magazine.title", patch)}
          text={textOf("magazine.title", content.texts.sections.articles)}
          onText={(value) => patchHome("magazine.title", { text: value })}
        />
        <TextStyleControl
          label="توضیح زیر مجله ویلاجور"
          style={styleAt("magazine.sub")}
          onChange={(patch) => patchHome("magazine.sub", patch)}
          text={textOf("magazine.sub", content.texts.sections.articlesSub)}
          onText={(value) => patchHome("magazine.sub", { text: value })}
        />
        <BoxControl
          label="اندازهٔ کادر هر مجله"
          box={boxAt("magazine.card")}
          onChange={(patch) => patchHome("magazine.card", patch)}
        />

        <div className="home-el-divider">اطلاعات داخل هر مجله</div>
        <TextStyleControl
          label="توضیح داخل هر مجله"
          style={styleAt("magazine.itemTitle")}
          onChange={(patch) => patchHome("magazine.itemTitle", patch)}
          text={textOf("magazine.itemTitle", "")}
          onText={(value) => patchHome("magazine.itemTitle", { text: value })}
          textPlaceholder="خالی = عنوان هر مقاله"
        />
        <TextStyleControl
          label="جمله زیر توضیح هر مجله"
          style={styleAt("magazine.itemMeta")}
          onChange={(patch) => patchHome("magazine.itemMeta", patch)}
          text={textOf("magazine.itemMeta", "")}
          onText={(value) => patchHome("magazine.itemMeta", { text: value })}
          textPlaceholder="خالی = نویسنده و زمان مطالعه هر مقاله"
        />
        <TextStyleControl
          label="کادر زرد بالای هر مجله"
          style={styleAt("magazine.badge")}
          onChange={(patch) => patchHome("magazine.badge", patch)}
          text={textOf("magazine.badge", "")}
          onText={(value) => patchHome("magazine.badge", { text: value })}
          textPlaceholder="خالی = برچسب هر مقاله"
        />
      </Card>

      <Card
        title="اطلاعات تماس و شبکه‌های اجتماعی"
        desc="این اطلاعات در فوتر، صفحهٔ پشتیبانی و دکمهٔ تماس صفحهٔ اصلی نمایش داده می‌شود. هر مورد را خالی بگذارید، همان مورد در سایت نمایش داده نمی‌شود."
      >
        <TextInput
          label="شمارهٔ تلفن (نمایشی)"
          value={settings.phone}
          onChange={(value) => setSettings((current) => ({ ...current, phone: value }))}
          placeholder="۰۲۱-۱۲۳۴۵۶۷۸"
          hint="اگر خالی باشد، لینک تماس تلفنی در سایت نمایش داده نمی‌شود."
        />
        <TextInput
          label="شمارهٔ تلفن برای لینک تماس (بدون فاصله)"
          value={settings.phoneHref}
          onChange={(value) => setSettings((current) => ({ ...current, phoneHref: value }))}
          dir="ltr"
          placeholder="02112345678"
          hint="برای هر دو مورد تلفن، مقدار لازم است؛ در غیر این صورت دکمهٔ تماس پنهان می‌شود."
        />
        <TextInput
          label="ایمیل"
          value={settings.email}
          onChange={(value) => setSettings((current) => ({ ...current, email: value }))}
          type="email"
          dir="ltr"
          placeholder="info@example.com"
        />
        <TextInput
          label="آدرس"
          value={settings.address}
          onChange={(value) => setSettings((current) => ({ ...current, address: value }))}
          wide
          placeholder="تهران، …"
        />
        <TextInput
          label="اینستاگرام"
          value={settings.instagram}
          onChange={(value) => setSettings((current) => ({ ...current, instagram: value }))}
          dir="ltr"
          placeholder="https://instagram.com/…"
        />
        <TextInput
          label="تلگرام"
          value={settings.telegram}
          onChange={(value) => setSettings((current) => ({ ...current, telegram: value }))}
          dir="ltr"
          placeholder="https://t.me/…"
        />
        <TextInput
          label="واتس‌اپ"
          value={settings.whatsapp}
          onChange={(value) => setSettings((current) => ({ ...current, whatsapp: value }))}
          dir="ltr"
          placeholder="https://wa.me/…"
        />
        <TextInput
          label="آپر"
          value={settings.aparat}
          onChange={(value) => setSettings((current) => ({ ...current, aparat: value }))}
          dir="ltr"
          placeholder="https://aparat.com/…"
        />
        <TextInput
          label="شماره شبای سایت (دریافت کارمزد ۷٪)"
          value={settings.platformIban ?? ""}
          onChange={(value) => setSettings((current) => ({ ...current, platformIban: value }))}
          dir="ltr"
          placeholder="IR000000000000000000000000"
          hint="مهمان پس از تأیید میزبان، کارمزد ۷٪ را به این حساب واریز می‌کند."
        />
        <TextInput
          label="نام صاحب حساب سایت"
          value={settings.platformAccountName ?? ""}
          onChange={(value) => setSettings((current) => ({ ...current, platformAccountName: value }))}
          placeholder="نام و نام خانوادگی"
        />
      </Card>

      <div className="home-savebar bottom">
        <div>
          <strong>پایان تنظیمات صفحهٔ اصلی</strong>
          <span>برای اعمال روی سایت، تغییرات را ذخیره کنید.</span>
        </div>
        <button className="btn btn-primary btn-sm" type="button" onClick={save} disabled={busy}>
          {busy ? "در حال ذخیره…" : "ذخیرهٔ تغییرات"}
        </button>
      </div>
    </div>
  );
}
