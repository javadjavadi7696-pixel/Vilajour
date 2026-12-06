const BASE = "/api/index.php";

let csrfToken = "";

/** توکن CSRF نشست؛ از پاسخ action=session گرفته می‌شود. */
export function setCsrfToken(token?: string | null) {
  if (token) csrfToken = token;
}

async function ensureCsrf(): Promise<string> {
  if (csrfToken) return csrfToken;
  try {
    const response = await fetch(`${BASE}?action=session`, {
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    const data = (await response.json()) as { csrf?: string };
    if (data?.csrf) csrfToken = data.csrf;
  } catch {
    /* بدون سرور، درخواست تغییردهنده نیز شکست می‌خورد */
  }
  return csrfToken;
}

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;
  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

async function parse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new ApiError("پاسخ سرور قابل خواندن نیست. آیا PHP روی هاست فعال است؟", response.status);
  }
  const payload = data as { ok?: boolean; error?: string } & Record<string, unknown>;
  if (!response.ok || payload?.ok === false) {
    throw new ApiError(payload?.error || "درخواست به سرور ناموفق بود.", response.status, payload ?? {});
  }
  return data as T;
}

export function apiGet<T>(query: string, headers?: Record<string, string>): Promise<T> {
  // پارامترهای بعد از «&» باید خام بمانند؛ فقط نام اکشن encode می‌شود.
  const [action, ...params] = query.split("&");
  const rest = params.length ? `&${params.join("&")}` : "";
  return fetch(`${BASE}?action=${encodeURIComponent(action)}${rest}`, {
    credentials: "same-origin",
    cache: "no-store",
    headers: { Accept: "application/json", ...(headers ?? {}) },
  }).then((response) => parse<T>(response));
}

export async function apiPost<T>(action: string, payload: unknown, csrf?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const token = csrf || (await ensureCsrf());
  if (token) headers["X-CSRF-Token"] = token;
  const response = await fetch(`${BASE}?action=${encodeURIComponent(action)}`, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers,
    body: JSON.stringify(payload ?? {}),
  });
  return parse<T>(response);
}

export async function apiUpload(file: File, csrf?: string | null): Promise<{ ok: true; url: string }> {
  const form = new FormData();
  form.append("file", file);
  const token = csrf || (await ensureCsrf());
  if (token) form.append("_csrf", token);
  return fetch(`${BASE}?action=upload`, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { Accept: "application/json" },
    body: form,
  }).then((response) => parse<{ ok: true; url: string }>(response));
}
