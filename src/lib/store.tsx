import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ApiError, apiGet, apiPost, setCsrfToken } from "./api";

export type Booking = {
  code: string;
  userId?: string;
  villaId: string;
  villaTitle: string;
  city: string;
  image: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  total: number;
  /** اجاره‌بها؛ کل مبلغی که به میزبان تعلق دارد. */
  rent?: number;
  /** کارمزد ۷٪ سایت که مهمان پس از تأیید میزبان پرداخت می‌کند. */
  commission?: number;
  /** هزینهٔ مهمان‌های بیشتر از ظرفیت (اگر میزبان نرخ گذاشته باشد). */
  extraGuestFee?: number;
  extraGuests?: number;
  commissionStatus?: "unpaid" | "awaiting" | "paid";
  commissionRef?: string;
  cancellationPolicy?: string;
  refundPercent?: number;
  refundAmount?: number;
  cancelledBy?: "guest" | "host";
  hostName?: string;
  hostIban?: string;
  name: string;
  phone: string;
  note?: string;
  payment: "online" | "onsite" | "transfer";
  status?: "pending" | "confirmed" | "cancelled";
  /** دلیل لغو یا رد رزرو که میزبان ثبت می‌کند. */
  cancelReason?: string;
  /** توکن دسترسی به صفحهٔ تأیید؛ فقط برای مهمان همان رزرو برگردانده می‌شود. */
  accessToken?: string;
  createdAt: string;
};

export type SearchState = {
  city: string;
  checkIn: string;
  checkOut: string;
  guests: number;
};

export type User = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  avatar?: string;
  host?: boolean;
  hasPassword?: boolean;
} | null;

export type Profile = {
  name: string;
  phone: string;
  email: string;
  nationalId: string;
  iban: string;
  passport: string;
  gender: string;
  about: string;
  language: string;
  avatar: string;
  docName: string;
};

export const emptyProfile: Profile = {
  name: "",
  phone: "",
  email: "",
  nationalId: "",
  iban: "",
  passport: "",
  gender: "",
  about: "",
  language: "فارسی",
  avatar: "",
  docName: "",
};

export type Lang = "fa" | "ar" | "en";
export type Mode = "guest" | "host";

type ServerUser = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  nationalId?: string;
  iban?: string;
  passport?: string;
  gender?: string;
  about?: string;
  language?: string;
  avatar?: string;
  docName?: string;
  host?: boolean;
  hasPassword?: boolean;
  favorites?: string[];
};

type LoginInput = {
  mode: "login" | "register";
  name?: string;
  phone: string;
  password: string;
};

export type OtpPurpose = "login" | "register" | "reset";

export type OtpRequestResult =
  | { ok: true; registered: boolean; devCode: string | null; retryAfter: number; message: string }
  | { ok: false; error: string };

export type OtpVerifyInput = {
  phone: string;
  code: string;
  purpose: OtpPurpose;
  name?: string;
  password?: string;
};

type Store = {
  mode: Mode;
  setMode: (m: Mode) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  profile: Profile;
  updateProfile: (patch: Partial<Profile>) => Promise<string | null>;
  search: SearchState;
  setSearch: (s: Partial<SearchState>) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  bookings: Booking[];
  addBooking: (b: Booking) => void;
  refreshBookings: () => Promise<void>;
  user: User;
  authReady: boolean;
  login: (input: LoginInput) => Promise<string | null>;
  requestOtp: (phone: string, purpose: OtpPurpose) => Promise<OtpRequestResult>;
  verifyOtp: (input: OtpVerifyInput) => Promise<string | null>;
  logout: () => Promise<void>;
};

const initialSearch: SearchState = { city: "", checkIn: "", checkOut: "", guests: 2 };

const Ctx = createContext<Store | null>(null);

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** رزروهای همین دستگاه را با فهرست سرور یکی می‌کند؛ رزرو سرور اولویت دارد. */
function mergeBookings(local: Booking[], server: Booking[]): Booking[] {
  const map = new Map<string, Booking>();
  for (const booking of local) {
    if (booking.code) map.set(booking.code, booking);
  }
  for (const booking of server) {
    if (booking.code) map.set(booking.code, booking);
  }
  return [...map.values()].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

const errorText = (error: unknown) =>
  error instanceof ApiError ? error.message : "ارتباط با سرور برقرار نشد؛ دوباره تلاش کنید.";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [search, setSearchState] = useState<SearchState>(() => read("jg.search", initialSearch));
  const [favorites, setFavorites] = useState<string[]>(() => read("jg.favorites", []));
  const [bookings, setBookings] = useState<Booking[]>(() => read("jg.bookings", []));
  const [user, setUser] = useState<User>(() => read<User>("jg.user", null));
  const [authReady, setAuthReady] = useState(false);
  const [lang, setLangState] = useState<Lang>(() => read<Lang>("jg.lang", "fa"));
  const [mode, setModeState] = useState<Mode>(() => read<Mode>("jg.mode", "guest"));
  const [profile, setProfile] = useState<Profile>(() => ({ ...emptyProfile, ...read<Partial<Profile>>("jg.profile", {}) }));

  useEffect(() => localStorage.setItem("jg.search", JSON.stringify(search)), [search]);
  useEffect(() => localStorage.setItem("jg.favorites", JSON.stringify(favorites)), [favorites]);
  useEffect(() => localStorage.setItem("jg.bookings", JSON.stringify(bookings)), [bookings]);
  useEffect(() => localStorage.setItem("jg.user", JSON.stringify(user)), [user]);
  useEffect(() => localStorage.setItem("jg.lang", JSON.stringify(lang)), [lang]);
  useEffect(() => localStorage.setItem("jg.mode", JSON.stringify(mode)), [mode]);
  useEffect(() => localStorage.setItem("jg.profile", JSON.stringify(profile)), [profile]);

  const applyUser = useCallback((server: ServerUser) => {
    setUser({
      id: server.id,
      name: server.name,
      phone: server.phone,
      email: server.email ?? "",
      avatar: server.avatar ?? "",
      host: Boolean(server.host),
      hasPassword: Boolean(server.hasPassword),
    });
    setProfile((prev) => ({
      ...prev,
      name: server.name || prev.name,
      phone: server.phone || prev.phone,
      email: server.email ?? prev.email,
      nationalId: server.nationalId ?? prev.nationalId,
      iban: server.iban ?? prev.iban,
      passport: server.passport ?? prev.passport,
      gender: server.gender ?? prev.gender,
      about: server.about ?? prev.about,
      language: server.language || prev.language,
      avatar: server.avatar ?? prev.avatar,
      docName: server.docName ?? prev.docName,
    }));
    // علاقه‌مندی‌های ذخیره‌شده روی همین دستگاه هم حفظ می‌شوند (مثلاً پیش از ورود).
    if (Array.isArray(server.favorites)) {
      const serverFavorites = server.favorites;
      setFavorites((prev) => Array.from(new Set([...serverFavorites, ...prev])));
    }
  }, []);

  const refreshBookings = useCallback(async () => {
    try {
      const result = await apiGet<{ bookings: Booking[] }>("my_bookings");
      const fresh = Array.isArray(result.bookings) ? result.bookings : [];
      setBookings((prev) => mergeBookings(prev, fresh));
    } catch {
      /* بدون حساب کاربری یا سرور، رزروهای همین دستگاه نمایش داده می‌شود */
    }
  }, []);

  // همگام‌سازی نشست، سفرها و علاقه‌مندی‌ها با سرور در شروع
  useEffect(() => {
    let alive = true;
    apiGet<{ user: ServerUser | null; csrf?: string }>("session")
      .then(async (result) => {
        if (!alive) return;
        setCsrfToken(result.csrf);
        if (result.user) {
          applyUser(result.user);
          const list = await apiGet<{ bookings: Booking[] }>("my_bookings").catch(() => ({ bookings: [] }));
          const fresh = Array.isArray(list.bookings) ? list.bookings : [];
          if (alive) setBookings((prev) => mergeBookings(prev, fresh));
        } else {
          // نشست روی سرور وجود ندارد: فقط وضعیت حساب پاک می‌شود.
          // رزروها و علاقه‌مندی‌های مهمانِ همین دستگاه باید باقی بمانند.
          setUser(null);
          setProfile(emptyProfile);
        }
      })
      .catch(() => {
        /* آفلاین یا بدون PHP */
      })
      .finally(() => {
        if (alive) setAuthReady(true);
      });
    return () => {
      alive = false;
    };
  }, [applyUser]);

  const setSearch = useCallback(
    (patch: Partial<SearchState>) => setSearchState((prev) => ({ ...prev, ...patch })),
    [],
  );

  const setLang = useCallback((value: Lang) => setLangState(value), []);
  const setMode = useCallback((value: Mode) => setModeState(value), []);

  const toggleFavorite = useCallback(
    (id: string) => {
      setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
      if (user) {
        apiPost<{ favorites: string[] }>("favorite_toggle", { villaId: id })
          .then((result) => {
            if (Array.isArray(result.favorites)) setFavorites(result.favorites);
          })
          .catch(() => {
            /* در حالت آفلاین فقط روی همین دستگاه ذخیره می‌شود */
          });
      }
    },
    [user],
  );

  const addBooking = useCallback((b: Booking) => setBookings((prev) => [b, ...prev.filter((x) => x.code !== b.code)]), []);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>): Promise<string | null> => {
      setProfile((prev) => ({ ...prev, ...patch }));
      if (!user) return null;
      try {
        const result = await apiPost<{ user: ServerUser }>("profile_save", patch);
        applyUser(result.user);
        return null;
      } catch (error) {
        return errorText(error);
      }
    },
    [applyUser, user],
  );

  const login = useCallback(
    async (input: LoginInput): Promise<string | null> => {
      try {
        const result = await apiPost<{ user: ServerUser; csrf?: string }>(
          input.mode === "register" ? "user_register" : "user_login",
          {
            name: input.name ?? "",
            phone: input.phone,
            password: input.password,
          },
        );
        setCsrfToken(result.csrf);
        applyUser(result.user);
        await refreshBookings();
        return null;
      } catch (error) {
        return errorText(error);
      }
    },
    [applyUser, refreshBookings],
  );

  const requestOtp = useCallback(
    async (phone: string, purpose: OtpPurpose): Promise<OtpRequestResult> => {
      try {
        const result = await apiPost<{
          registered: boolean;
          devCode: string | null;
          retryAfter: number;
          message: string;
        }>("otp_request", { phone, purpose });
        return {
          ok: true,
          registered: Boolean(result.registered),
          devCode: result.devCode ?? null,
          retryAfter: Number(result.retryAfter) || 60,
          message: result.message || "کد تأیید پیامک شد.",
        };
      } catch (error) {
        return { ok: false, error: errorText(error) };
      }
    },
    [],
  );

  const verifyOtp = useCallback(
    async (input: OtpVerifyInput): Promise<string | null> => {
      try {
        const result = await apiPost<{ user: ServerUser; csrf?: string }>("otp_verify", {
          phone: input.phone,
          code: input.code,
          purpose: input.purpose,
          name: input.name ?? "",
          password: input.password ?? "",
        });
        setCsrfToken(result.csrf);
        applyUser(result.user);
        await refreshBookings();
        return null;
      } catch (error) {
        return errorText(error);
      }
    },
    [applyUser, refreshBookings],
  );

  const logout = useCallback(async () => {
    await apiPost("user_logout", {}).catch(() => undefined);
    setUser(null);
    setProfile(emptyProfile);
    setBookings([]);
    setFavorites([]);
  }, []);

  const value = useMemo(
    () => ({
      search,
      setSearch,
      favorites,
      toggleFavorite,
      bookings,
      addBooking,
      refreshBookings,
      user,
      authReady,
      login,
      requestOtp,
      verifyOtp,
      logout,
      profile,
      updateProfile,
      lang,
      setLang,
      mode,
      setMode,
    }),
    [
      search,
      setSearch,
      favorites,
      toggleFavorite,
      bookings,
      addBooking,
      refreshBookings,
      user,
      authReady,
      login,
      requestOtp,
      verifyOtp,
      logout,
      profile,
      updateProfile,
      lang,
      setLang,
      mode,
      setMode,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
