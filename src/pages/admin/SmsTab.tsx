import { useEffect, useState } from "react";
import { ApiError, apiGet, apiPost } from "../../lib/api";
import { Card, Field } from "./shared";
import type { Notify } from "./controls";

type SmsConfig = {
  provider: string;
  hasKey: boolean;
  sender: string;
  template: string;
  devMode: boolean;
};

const PROVIDERS = [
  { id: "off", label: "غیرفعال (کد فقط در فایل sms.log پوشهٔ دادهٔ خصوصی پنل ثبت می‌شود)" },
  { id: "kavenegar", label: "کاوه‌نگار (Kavenegar)" },
  { id: "smsir", label: "sms.ir" },
  { id: "melipayamak", label: "ملی‌پیامک (Melipayamak)" },
];

const TEMPLATE_HINT: Record<string, string> = {
  kavenegar: "نام الگوی تأیید در کاوه‌نگار؛ مثلاً vilajour-otp (کد در متغیر token قرار می‌گیرد).",
  smsir: "شناسهٔ عددی الگوی تأیید در sms.ir؛ کد در پارامتر CODE قرار می‌گیرد.",
  melipayamak: "شناسهٔ عددی الگو (bodyId) در ملی‌پیامک؛ کد در آرگومان اول قرار می‌گیرد.",
};

/** راهنمای گام‌به‌گام هر سرویس؛ همان چیزی که پیش از خرید باید انجام شود. */
const SETUP_STEPS: Record<string, { site: string; steps: string[] }> = {
  kavenegar: {
    site: "kavenegar.com",
    steps: [
      "در سایت کاوه‌نگار ثبت‌نام کنید و از بخش «خدمات پیامکی» حساب را فعال و کمی اعتبار خریداری کنید.",
      "از بخش «کلیدهای API» یک کلید بسازید؛ این کلید فقط یک‌بار نمایش داده می‌شود.",
      "از بخش «الگوها» یک الگوی تأیید (Verify) با متغیر token بسازید، مثلاً: «کد ورود شما به ویلاجور: %token%» و تا تأیید شدن الگو صبر کنید.",
      "در همین صفحه سرویس را «کاوه‌نگار» بگذارید، کلید API را بچسبانید و نام الگو (مثل vilajour-otp) را در «کد/نام الگو» بنویسید.",
      "ذخیره کنید و با «ارسال پیامک آزمایشی» به شمارهٔ خودتان مطمئن شوید پیامک می‌رسد.",
    ],
  },
  smsir: {
    site: "sms.ir",
    steps: [
      "در sms.ir ثبت‌نام کنید، اعتبار بخرید و یک خط خدماتی بگیرید.",
      "از بخش «کلید API» کلید بسازید.",
      "یک الگوی تأیید (Verify) بسازید که پارامتر آن دقیقاً CODE باشد؛ شناسهٔ عددی الگو را بردارید و منتظر تأیید آن بمانید.",
      "سرویس را sms.ir بگذارید، کلید API و شناسهٔ عددی الگو را وارد کنید.",
      "ذخیره کنید و با «ارسال پیامک آزمایشی» تست بگیرید.",
    ],
  },
  melipayamak: {
    site: "melipayamak.com",
    steps: [
      "در ملی‌پیامک ثبت‌نام کنید و از بخش «وب‌سرویس اشتراکی» کلید بگیرید.",
      "یک الگو بسازید که کد در آرگومان اول آن قرار می‌گیرد؛ شناسهٔ عددی الگو (bodyId) را بردارید.",
      "سرویس را «ملی‌پیامک» بگذارید، کلید و شناسهٔ عددی bodyId را وارد کنید.",
      "ذخیره کنید و با «ارسال پیامک آزمایشی» تست بگیرید.",
    ],
  },
};

const EMPTY: SmsConfig = { provider: "off", hasKey: false, sender: "", template: "", devMode: false };

/**
 * «پیامک و ورود»: تنظیم سرویس پیامک برای کد یکبار مصرف ورود/ثبت‌نام و
 * بازیابی رمز عبور. کلید API فقط روی سرور ذخیره می‌شود و در سایت نمایش داده نمی‌شود.
 */
export function SmsTab({ notify }: { notify: Notify }) {
  const [config, setConfig] = useState<SmsConfig>(EMPTY);
  const [apiKey, setApiKey] = useState("");
  const [testPhone, setTestPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    let alive = true;
    apiGet<{ config: SmsConfig }>("sms_config")
      .then((result) => {
        if (alive) setConfig({ ...EMPTY, ...result.config });
      })
      .catch((err) => notify("error", err instanceof ApiError ? err.message : "دریافت تنظیمات پیامک ناموفق بود."))
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [notify]);

  const patch = (next: Partial<SmsConfig>) => setConfig((current) => ({ ...current, ...next }));

  const save = async () => {
    if (config.provider !== "off") {
      if (!config.hasKey && apiKey.trim() === "") {
        notify("error", "کلید API را از پنل سرویس پیامک بگیرید و اینجا وارد کنید.");
        return;
      }
      if (config.template.trim() === "") {
        notify("error", "کد/نام الگو خالی است؛ بدون الگوی تأییدشده پیامک ارسال نمی‌شود.");
        return;
      }
      if (config.provider !== "kavenegar" && !/^\d+$/.test(config.template.trim())) {
        notify("error", "برای این سرویس، «کد/نام الگو» باید شناسهٔ عددی الگو باشد.");
        return;
      }
    }
    setBusy(true);
    try {
      const result = await apiPost<{ config: SmsConfig }>("sms_config_save", { ...config, apiKey });
      setConfig({ ...EMPTY, ...result.config });
      setApiKey("");
      notify("success", "تنظیمات پیامک ذخیره شد.");
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "ذخیرهٔ تنظیمات پیامک ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    if (!/^09\d{9}$/.test(testPhone)) {
      notify("error", "شماره موبایل معتبر وارد کنید. نمونه: ۰۹۱۲۳۴۵۶۷۸۹");
      return;
    }
    setTesting(true);
    try {
      await apiPost("sms_test", { phone: testPhone });
      notify("success", "پیامک آزمایشی ارسال شد؛ رسیدن آن را روی گوشی بررسی کنید.");
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "ارسال پیامک آزمایشی ناموفق بود.");
    } finally {
      setTesting(false);
    }
  };

  const guide = SETUP_STEPS[config.provider];

  return (
    <>
      <Card
        title="راه‌اندازی در چند قدم"
        desc="برای اینکه کد ورود واقعاً پیامک شود، اول باید در یکی از سرویس‌های زیر حساب و الگوی تأییدشده داشته باشید."
      >
        {guide ? (
          <ol className="admin-steps">
            {guide.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        ) : (
          <p className="admin-hint">
            یکی از سرویس‌های کاوه‌نگار، sms.ir یا ملی‌پیامک را انتخاب کنید تا مراحل دقیق راه‌اندازی همین‌جا نمایش داده
            شود. هر سه سرویس ایرانی‌اند و پرداختشان ریالی است.
          </p>
        )}
        <p className="admin-hint">
          هزینهٔ هر پیامک کد ورود از اعتبار همان پنل کم می‌شود؛ نرخ ارسال در خود سایت محدود شده است (۵ کد در ساعت برای
          هر شماره و ۲۰ کد در ساعت از هر اتصال) تا اعتبار بی‌دلیل مصرف نشود.
        </p>
      </Card>

      <Card
        title="ورود با کد یکبار مصرف (OTP)"
        desc="کاربران با شمارهٔ موبایل و کد ۶ رقمی وارد می‌شوند یا حساب می‌سازند؛ ورود با رمز عبور هم به‌عنوان گزینهٔ دوم باقی می‌ماند."
      >
        {loading ? (
          <p className="admin-hint">در حال دریافت تنظیمات…</p>
        ) : (
          <div className="admin-form-grid">
            <Field label="سرویس پیامک" hint="برای شروع، کاوه‌نگار یا sms.ir را انتخاب و کلید API را از پنل همان سرویس بگیرید.">
              <select className="input" value={config.provider} onChange={(event) => patch({ provider: event.target.value })}>
                {PROVIDERS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="کلید API"
              hint={
                config.hasKey
                  ? "کلید ذخیره شده است؛ برای تغییر، کلید جدید را وارد و ذخیره کنید. برای حفظ کلید فعلی خالی بگذارید."
                  : "کلید سرویس پیامک؛ فقط روی سرور ذخیره می‌شود."
              }
            >
              <input
                className="input"
                dir="ltr"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder={config.hasKey ? "•••••••• (ذخیره شده)" : "کلید API"}
                autoComplete="off"
              />
            </Field>

            <Field label="کد/نام الگو" hint={TEMPLATE_HINT[config.provider] ?? "پس از انتخاب سرویس، توضیح این فیلد نمایش داده می‌شود."}>
              <input
                className="input"
                dir="ltr"
                value={config.template}
                onChange={(event) => patch({ template: event.target.value })}
                placeholder="template / bodyId"
              />
            </Field>

            <Field label="شمارهٔ خط فرستنده (اختیاری)" hint="برای سرویس‌هایی که خط اختصاصی لازم دارند؛ در الگوهای تأیید معمولاً لازم نیست.">
              <input
                className="input"
                dir="ltr"
                value={config.sender}
                onChange={(event) => patch({ sender: event.target.value })}
                placeholder="10004346"
              />
            </Field>

            <Field label="حالت آزمایشی" hint="فقط روی نسخهٔ محلی (localhost) اثر دارد و کد را برمی‌گرداند؛ روی سایت اصلی کاری نمی‌کند. بعد از اتصال سرویس واقعی خاموش بماند.">
              <label className="admin-switch">
                <input
                  type="checkbox"
                  checked={config.devMode}
                  onChange={(event) => patch({ devMode: event.target.checked })}
                />
                <span>کد یکبار مصرف در پاسخ API برگردانده شود</span>
              </label>
            </Field>

            <div className="admin-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void save()} disabled={busy}>
                {busy ? "در حال ذخیره…" : "ذخیرهٔ تنظیمات پیامک"}
              </button>
            </div>
          </div>
        )}
      </Card>

      <Card title="ارسال پیامک آزمایشی" desc="پس از ذخیرهٔ کلید و الگو، با این بخش مطمئن شوید پیامک روی گوشی می‌رسد.">
        <div className="admin-form-grid">
          <Field label="شمارهٔ موبایل گیرنده">
            <input
              className="input"
              dir="ltr"
              value={testPhone}
              onChange={(event) => setTestPhone(event.target.value.replace(/[^\d]/g, "").slice(0, 11))}
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
            />
          </Field>
          <div className="admin-actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => void sendTest()} disabled={testing}>
              {testing ? "در حال ارسال…" : "ارسال پیامک آزمایشی"}
            </button>
          </div>
        </div>
        <p className="admin-hint">
          اگر پیامک آزمایشی نرسید، کد خطا را در همین پیام ببینید: کلید، شناسهٔ الگو و شارژ پنل پیامک را بررسی کنید.
        </p>
      </Card>
    </>
  );
}
