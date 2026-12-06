export type CancellationPolicy = "flexible" | "moderate" | "strict";

type PolicyInfo = {
  label: string;
  summary: string;
  lines: string[];
};

/** سه سیاست لغو رزرو که میزبان برای هر اقامتگاه انتخاب می‌کند. */
export const CANCELLATION_POLICIES: Record<CancellationPolicy, PolicyInfo> = {
  flexible: {
    label: "انعطاف‌پذیر",
    summary: "تا ۷۲ ساعت قبل از ورود کل اجاره‌بها برمی‌گردد؛ بین ۷۲ تا ۲۴ ساعت ۵۰٪ و بعد از آن قابل بازگشت نیست.",
    lines: [
      "تا ۷۲ ساعت قبل از ورود: بازگشت کامل اجاره‌بها",
      "از ۷۲ تا ۲۴ ساعت قبل از ورود: بازگشت ۵۰٪ اجاره‌بها",
      "کمتر از ۲۴ ساعت قبل از ورود: قابل بازگشت نیست",
    ],
  },
  moderate: {
    label: "متوسط",
    summary: "تا ۷ روز قبل از ورود کل اجاره‌بها برمی‌گردد؛ بین ۷ تا ۳ روز ۵۰٪ و کمتر از ۳ روز قابل بازگشت نیست.",
    lines: [
      "تا ۷ روز قبل از ورود: بازگشت کامل اجاره‌بها",
      "از ۷ تا ۳ روز قبل از ورود: بازگشت ۵۰٪ اجاره‌بها",
      "کمتر از ۳ روز قبل از ورود: قابل بازگشت نیست",
    ],
  },
  strict: {
    label: "سخت‌گیرانه",
    summary: "تا ۱۴ روز قبل از ورود کل اجاره‌بها برمی‌گردد؛ بین ۱۴ تا ۷ روز ۵۰٪ و کمتر از ۷ روز قابل بازگشت نیست.",
    lines: [
      "تا ۱۴ روز قبل از ورود: بازگشت کامل اجاره‌بها",
      "از ۱۴ تا ۷ روز قبل از ورود: بازگشت ۵۰٪ اجاره‌بها",
      "کمتر از ۷ روز قبل از ورود: قابل بازگشت نیست",
    ],
  },
};

export const POLICY_KEYS: CancellationPolicy[] = ["flexible", "moderate", "strict"];

export function policyInfo(key?: string): PolicyInfo {
  return CANCELLATION_POLICIES[(key as CancellationPolicy) in CANCELLATION_POLICIES ? (key as CancellationPolicy) : "moderate"];
}
