import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Icon } from "./Icons";
import { HostFields } from "./HostFields";
import { useData } from "../lib/data";
import { HOST_STEPS, buildHostCss, hostText } from "../lib/hostStyle";
import { useStore } from "../lib/store";
import { ApiError, apiPost, apiUpload } from "../lib/api";
import { AuthModal } from "./Header";

/* مرکز پیش‌فرض نقشه: دزفول */
const CENTER: L.LatLngTuple = [32.3806, 48.4058];

/* پین قرمز نوک‌تیز؛ نوک پین دقیقاً روی نقطهٔ انتخاب‌شده می‌نشیند */
const pin = L.divIcon({
  className: "map-pin-leaflet",
  html: '<svg class="map-pin-leaflet__svg" data-ic="map.pin" width="30" height="40" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39.5C15 39.5 2 24 2 14.2 2 6.8 7.8 1.5 15 1.5S28 6.8 28 14.2C28 24 15 39.5 15 39.5Z" fill="#d81f26" stroke="#fff" stroke-width="2.6"/><circle cx="15" cy="14" r="4.6" fill="#fff"/></svg>',
  iconSize: [30, 40],
  iconAnchor: [15, 40],
});

const fa = (n: number | string) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

/** ارقام فارسی/عربی را به لاتین تبدیل و فقط عدد نگه می‌دارد */
const parseNum = (s: string) =>
  s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\D/g, "")
    .slice(0, 9);

/** عدد ذخیره‌شده را با جداکننده هزارگان و ارقام فارسی نمایش می‌دهد */
const showNum = (s: string) =>
  s ? fa(Number(s).toLocaleString("en-US")).replace(/,/g, "٬") : "";

const STEP_ICONS = [
  "map",
  "pin",
  "camera",
  "doc",
  "home",
  "users",
  "bed",
  "tv",
  "bath",
  "clock",
  "tag",
  "sparkle",
  "shield",
  "doc",
  "calendar",
];

const STEPS = HOST_STEPS.map((step, index) => ({
  ...step,
  icon: STEP_ICONS[index] ?? "home",
}));

/* شهرهای پرکاربرد برای حرکت سریع نقشه (بدون نیاز به اینترنت) */
const CITY_COORDS: { name: string; coord: L.LatLngTuple }[] = [
  { name: "دزفول", coord: [32.3806, 48.4058] },
  { name: "اندیمشک", coord: [32.4667, 48.35] },
  { name: "شوش", coord: [32.1942, 48.2436] },
  { name: "شوشتر", coord: [32.0456, 48.8567] },
  { name: "اهواز", coord: [31.3183, 48.6706] },
  { name: "آبادان", coord: [30.3392, 48.3043] },
  { name: "خرمشهر", coord: [30.4408, 48.1831] },
  { name: "بهبهان", coord: [30.5959, 50.2425] },
  { name: "مسجدسلیمان", coord: [31.9364, 49.3039] },
  { name: "ایذه", coord: [31.8322, 49.8672] },
  { name: "رامهرمز", coord: [31.2786, 49.6064] },
  { name: "باغملک", coord: [31.5236, 49.8817] },
  { name: "ماهشهر", coord: [30.5589, 49.1981] },
  { name: "هندیجان", coord: [30.2364, 49.7117] },
  { name: "تهران", coord: [35.6892, 51.389] },
  { name: "کرج", coord: [35.8355, 50.9915] },
  { name: "مشهد", coord: [36.2605, 59.6168] },
  { name: "اصفهان", coord: [32.6546, 51.668] },
  { name: "شیراز", coord: [29.5918, 52.5837] },
  { name: "تبریز", coord: [38.0962, 46.2738] },
  { name: "رشت", coord: [37.2808, 49.5832] },
  { name: "انزلی", coord: [37.4724, 49.4622] },
  { name: "ساری", coord: [36.5633, 53.0601] },
  { name: "رامسر", coord: [36.9299, 50.6567] },
  { name: "ماسال", coord: [37.3631, 49.1325] },
  { name: "نوشهر", coord: [36.6485, 51.4961] },
  { name: "کلاردشت", coord: [36.4933, 51.1667] },
  { name: "کیش", coord: [26.5572, 53.9803] },
  { name: "قشم", coord: [26.9492, 56.2691] },
  { name: "یزد", coord: [31.8974, 54.3569] },
  { name: "کرمان", coord: [30.2839, 57.0834] },
  { name: "همدان", coord: [34.7983, 48.5147] },
  { name: "کرمانشاه", coord: [34.3142, 47.065] },
  { name: "قم", coord: [34.6416, 50.8746] },
  { name: "بوشهر", coord: [28.9234, 50.8203] },
  { name: "بندرعباس", coord: [27.1832, 56.2666] },
  { name: "ارومیه", coord: [37.5527, 45.0761] },
  { name: "اردبیل", coord: [38.2498, 48.2933] },
  { name: "گرگان", coord: [36.8427, 54.4439] },
  { name: "خرم‌آباد", coord: [33.4878, 48.3558] },
  { name: "سمنان", coord: [35.5729, 53.3971] },
  { name: "زنجان", coord: [36.6764, 48.4963] },
];

const PROVINCES = [
  "آذربایجان شرقی",
  "آذربایجان غربی",
  "اردبیل",
  "اصفهان",
  "البرز",
  "ایلام",
  "بوشهر",
  "تهران",
  "چهارمحال و بختیاری",
  "خراسان جنوبی",
  "خراسان رضوی",
  "خراسان شمالی",
  "خوزستان",
  "زنجان",
  "سمنان",
  "سیستان و بلوچستان",
  "فارس",
  "قزوین",
  "قم",
  "کردستان",
  "کرمان",
  "کرمانشاه",
  "کهگیلویه و بویراحمد",
  "گلستان",
  "گیلان",
  "لرستان",
  "مازندران",
  "مرکزی",
  "هرمزگان",
  "همدان",
  "یزد",
];

const SPACE_TYPES = ["دربست", "نیمه دربست", "اتاق خصوصی", "اتاق مشترک"];
const STAY_TYPES = [
  "ویلایی",
  "آپارتمان",
  "سوئیت",
  "خانه روستایی",
  "کلبه",
  "اقامتگاه بومگردی",
  "هتل آپارتمان",
  "مهمان خانه",
  "چادر/خیمه",
  "هاستل",
  "کاروانسرا",
  "بوتیک هتل",
  "قایق",
];
const REGIONS = ["ساحلی", "جنگلی", "ییلاقی", "بیابانی", "شهری", "حومه شهر", "روستایی"];

const AMENITIES = [
  "مبلمان",
  "یخچال",
  "تلویزیون",
  "میز ناهار خوری",
  "سیستم گرمایشی",
  "سیستم سرمایشی",
  "پارکینگ",
  "آسانسور",
  "اینترنت WiFi",
  "توالات فرنگی",
  "توالات ایرانی",
  "استخر",
  "سونا",
  "جکوزی",
  "فوتبال دستی",
  "میز بیلیارد",
  "حمام/دوش",
  "کمد/دراور",
  "اجاق گاز",
  "وسایل آشپزخانه",
  "کباب پز",
  "جارو برقی",
  "ماشین لباسشویی",
  "اتو",
  "مایکروفر",
  "سشوار",
  "تلفن ثابت",
  "آب لوله کشی",
  "برق و روشنایی",
  "سرو غذا",
  "صبحانه رایگان",
  "سرایدار/نگهبان",
];

const HYGIENE = [
  "تعویض روبالشی و روتختی (برای هر میهمان جدید)",
  "تعویض ملحفه (برای هر میهمان جدید)",
  "شارژ کاغذ توالت",
  "مایع ظرفشویی",
  "شارژ مایع دستشویی یا صابون",
  "مواد ضدفونی کننده",
];

/* همهٔ ۲۴ ساعت شبانه‌روز، تا میزبان هر ساعتی را که خواست انتخاب کند */
const HOURS = Array.from({ length: 24 }, (_, h) => `${fa(String(h).padStart(2, "0"))}:۰۰`);
const CHECK_IN_TIMES = [...HOURS, "نامحدود"];
const CHECK_OUT_TIMES = HOURS;

const SAFETY = [
  "کمک‌های اولیه",
  "کپسول اطفاحریق",
  "سیستم اعلام/اطفا حریق",
  "راهنمای ایمنی",
  "حلقه نجات استخر",
];

const RULES = [
  {
    key: "pets",
    label: "همراه داشتن حیوان خانگی",
    note: "ورود حیوان خانگی (سگ، گربه، …) به شرط رعایت کامل نظافت مجاز است و داخل ساختمان باید در باکس مخصوص نگهداری شود.",
  },
  {
    key: "parties",
    label: "برگزاری جشن و پخش موزیک",
    note: "برگزاری جشن کوچک با هماهنگی میزبان امکان‌پذیر است.",
  },
  { key: "smoking", label: "استعمال دخانیات (سیگار، قلیان و…) در فضای داخلی ساختمان" },
  {
    key: "foreignGuests",
    label: "پذیرش مهمان خارجی",
    note: "رزرو برای مهمانان خارجی شامل ملیت‌هایی همچون عرب، ترک و همه ملیت‌های غیر ایرانی، مجاز است.",
  },
  {
    key: "singles",
    label: "اجاره اقامتگاه به جمع مجرد",
    note: "اجاره اقامتگاه به گروه‌های مجرد (بدون همراهی خانواده) مجاز است یا خیر.",
  },
] as const;

const CANCEL_POLICIES = [
  {
    key: "easy",
    title: "سیاست سهلگیرانه",
    text: "تا ۷۲ ساعت قبل از ورود: بازگشت کامل اجاره‌بها. از ۷۲ تا ۲۴ ساعت قبل از ورود: بازگشت ۵۰٪ اجاره‌بها. کمتر از ۲۴ ساعت قبل از ورود: قابل بازگشت نیست. (همین متن در صفحهٔ رزرو به مهمان نشان داده می‌شود.)",
  },
  {
    key: "balanced",
    title: "متوسط (توصیه‌شده — بازگشت کامل تا ۷ روز قبل)",
    text: "تا ۷ روز قبل از ورود: بازگشت کامل اجاره‌بها. از ۷ تا ۳ روز قبل از ورود: بازگشت ۵۰٪ اجاره‌بها. کمتر از ۳ روز قبل از ورود: قابل بازگشت نیست. (همین متن در صفحهٔ رزرو به مهمان نشان داده می‌شود.)",
  },
  {
    key: "strict",
    title: "سخت‌گیرانه (بازگشت کامل تا ۱۴ روز قبل)",
    text: "تا ۱۴ روز قبل از ورود: بازگشت کامل اجاره‌بها. از ۱۴ تا ۷ روز قبل از ورود: بازگشت ۵۰٪ اجاره‌بها. کمتر از ۷ روز قبل از ورود: قابل بازگشت نیست. (همین متن در صفحهٔ رزرو به مهمان نشان داده می‌شود.)",
  },
] as const;

/** کلیدهای سیاست لغو در ویزارد به کلیدهای مشترک سیاست در سرور و صفحهٔ ویلا نگاشت می‌شوند. */
const CANCEL_POLICY_KEYS: Record<string, string> = {
  easy: "flexible",
  balanced: "moderate",
  strict: "strict",
};

const SEASONS = [
  { key: "autumn", label: "فصل پاییز" },
  { key: "spring", label: "فصل بهار" },
  { key: "summer", label: "فصل تابستان" },
  { key: "winter", label: "فصل زمستان" },
];

const PRICE_FIELDS = [
  { key: "mid", label: "وسط هفته" },
  { key: "weekend", label: "آخر هفته و تعطیلات عادی" },
  { key: "peak", label: "ایام پیک" },
] as const;

const DISCOUNTS = ["بدون تخفیف", "۵٪", "۱۰٪", "۱۵٪", "۲۰٪", "۲۵٪", "۳۰٪"];
const MID_STAYS = ["۳ شب و بیشتر", "۵ شب و بیشتر", "۷ شب و بیشتر"];
const LONG_STAYS = ["۱۰ شب و بیشتر", "۱۴ شب و بیشتر", "۲۰ شب و بیشتر"];

const BED_TYPES = [
  { key: "single", label: "تخت یک نفره" },
  { key: "two", label: "تخت دو نفره" },
  { key: "traditional", label: "رخت خواب سنتی" },
  { key: "sofa", label: "مبل تخت خواب شو" },
] as const;

type BedCounts = { single: number; two: number; traditional: number; sofa: number };
const emptyBeds = (): BedCounts => ({ single: 0, two: 0, traditional: 0, sofa: 0 });

type Photo = { id: string; name: string; url: string; file?: File };

const normalize = (s: string) =>
  s
    .trim()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[‌\s]+/g, " ")
    .toLowerCase();

/** مراحل ثبت اقامتگاه (ویزارد میزبان) */
export function HostWizard() {
  const { settings } = useData();
  const { user } = useStore();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitNote, setSubmitNote] = useState("");

  /** تنظیمات همین مرحله از پنل «میزبان شوید» */
  const stepCfg = settings.hostPage?.steps?.[HOST_STEPS[step]?.id ?? "s1"];
  const ht = (key: string, fallback: string) => hostText(stepCfg, key, fallback);

  /* مرحله ۱ */
  const [cityQuery, setCityQuery] = useState("");
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [searching, setSearching] = useState(false);
  const [cityMsg, setCityMsg] = useState("");

  /* مرحله ۲ */
  const [province, setProvince] = useState("خوزستان");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");

  /* مرحله ۳ */
  const [photos, setPhotos] = useState<Photo[]>([]);

  /* مرحله ۴ */
  const [about, setAbout] = useState("");

  /* مرحله ۵ */
  const [spaceType, setSpaceType] = useState("");
  const [stayType, setStayType] = useState("");
  const [region, setRegion] = useState("");

  /* مرحله ۶ */
  const [capacity, setCapacity] = useState(1);
  const [maxCapacity, setMaxCapacity] = useState(1);
  const [landArea, setLandArea] = useState("");
  const [floorArea, setFloorArea] = useState("");

  /* مرحله ۷ */
  const [rooms, setRooms] = useState<BedCounts[]>([]);
  const [shared, setShared] = useState<BedCounts>(emptyBeds());
  const [sharedOpen, setSharedOpen] = useState(false);
  const [bedNotes, setBedNotes] = useState("");

  /* مرحله ۸ */
  const [amenities, setAmenities] = useState<string[]>([]);
  const [otherAmenities, setOtherAmenities] = useState("");

  /* مرحله ۹ */
  const [hygiene, setHygiene] = useState<string[]>([]);
  const [otherHygiene, setOtherHygiene] = useState("");

  /* مرحله ۱۰ */
  const [minNights, setMinNights] = useState(1);
  const [checkInFrom, setCheckInFrom] = useState("۱۴:۰۰");
  const [checkInTo, setCheckInTo] = useState("نامحدود");
  const [checkOut, setCheckOut] = useState("۱۲:۰۰");

  /* مرحله ۱۱ */
  const [nowruzRate, setNowruzRate] = useState("");
  const [prices, setPrices] = useState<Record<string, Record<string, string>>>({});
  const [openSeason, setOpenSeason] = useState<string | null>("autumn");
  const [extraGuestRate, setExtraGuestRate] = useState("");

  /* مرحله ۱۲ */
  const [midStay, setMidStay] = useState(MID_STAYS[0]);
  const [midDiscount, setMidDiscount] = useState(DISCOUNTS[0]);
  const [longStay, setLongStay] = useState(LONG_STAYS[0]);
  const [longDiscount, setLongDiscount] = useState(DISCOUNTS[0]);

  /* مرحله ۱۳ */
  const [safety, setSafety] = useState<string[]>([]);
  const [otherSafety, setOtherSafety] = useState("");

  /* مرحله ۱۴ */
  const [rules, setRules] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(RULES.map((r) => [r.key, true])),
  );
  const [otherRules, setOtherRules] = useState("");

  /* مرحله ۱۵ */
  const [cancelPolicy, setCancelPolicy] = useState<string>(CANCEL_POLICIES[1].key);

  const mapHost = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<Photo[]>([]);
  photosRef.current = photos;

  useEffect(() => {
    return () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
  }, []);

  useEffect(() => {
    if (done || step !== 0 || !mapHost.current) return;

    const map = L.map(mapHost.current, {
      center: loc ? [loc.lat, loc.lng] : CENTER,
      zoom: loc ? 15 : 12,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
    }).addTo(map);

    if (loc) markerRef.current = L.marker([loc.lat, loc.lng], { icon: pin }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      setLoc({ lat: e.latlng.lat, lng: e.latlng.lng });
      setError("");
      if (markerRef.current) markerRef.current.setLatLng(e.latlng);
      else markerRef.current = L.marker(e.latlng, { icon: pin }).addTo(map);
    });

    const resize = () => map.invalidateSize();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // فقط هنگام ورود به این مرحله ساخته می‌شود
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, done]);

  /* دکمهٔ «برو روی شهر»: نقشه را روی شهر وارد شده می‌برد */
  const gotoCity = async () => {
    const q = cityQuery.trim();
    if (q.length < 2) {
      setCityMsg("نام شهر را کامل بنویسید.");
      return;
    }
    const key = normalize(q);
    const local =
      CITY_COORDS.find((c) => normalize(c.name) === key) ??
      CITY_COORDS.find((c) => normalize(c.name).includes(key) || key.includes(normalize(c.name)));

    let found: L.LatLngTuple | null = local ? local.coord : null;

    if (!found) {
      setSearching(true);
      setCityMsg("");
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ir&accept-language=fa&q=${encodeURIComponent(q)}`,
        );
        const list = await res.json();
        if (Array.isArray(list) && list[0]) found = [Number(list[0].lat), Number(list[0].lon)];
      } catch {
        /* بدون اینترنت فقط شهرهای فهرست محلی کار می‌کنند */
      }
      setSearching(false);
    }

    if (!found) {
      setCityMsg("این شهر پیدا نشد؛ نقشه را دستی جابه‌جا کنید و موقعیت را ثبت کنید.");
      return;
    }

    mapRef.current?.setView(found, 13, { animate: true });
    setCity(cityQuery.trim());
    setCityMsg("");
    setError("");
  };

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const room = 20 - photos.length;
    const next: Photo[] = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, room)
      .map((f) => ({
        id: `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 7)}`,
        name: f.name,
        url: URL.createObjectURL(f),
        file: f,
      }));
    setPhotos((p) => [...p, ...next]);
    setError("");
  };

  const removePhoto = (id: string) => {
    setPhotos((p) => {
      const target = p.find((x) => x.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return p.filter((x) => x.id !== id);
    });
  };

  const setRoomCount = (n: number) =>
    setRooms((prev) => {
      const next = prev.slice(0, n);
      while (next.length < n) next.push(emptyBeds());
      return next;
    });

  const bump = (list: BedCounts[], index: number, key: keyof BedCounts, delta: number) =>
    list.map((room, i) => (i === index ? { ...room, [key]: Math.max(0, room[key] + delta) } : room));

  const totalBeds = rooms.reduce(
    (sum, r) => sum + r.single + r.two * 2 + r.traditional + r.sofa * 2,
    shared.single + shared.two * 2 + shared.traditional + shared.sofa * 2,
  );

  /** نرخ شب از اولین قیمت واردشده در جدول نرخ‌ها */
  const villaPrice = () => {
    for (const season of ["autumn", "spring", "summer", "winter"]) {
      const row = prices[season] ?? {};
      for (const field of ["mid", "weekend", "peak"]) {
        const value = Number(parseNum(row[field] ?? ""));
        if (value > 0) return value;
      }
    }
    return Number(parseNum(nowruzRate));
  };

  /** ارسال واقعی اقامتگاه: بارگذاری تصاویر و ثبت در پنل مدیریت برای بررسی */
  const submitVilla = async () => {
    if (!user) {
      setAuthOpen(true);
      setError("برای ثبت اقامتگاه ابتدا وارد حساب کاربری شوید.");
      return;
    }
    const price = villaPrice();
    if (!price) {
      setError("نرخ شب (وسط هفته یا نوروز) را در مرحلهٔ نرخ‌گذاری وارد کنید.");
      return;
    }
    if (!photos.length) {
      setError("حداقل یک تصویر از اقامتگاه لازم است.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSubmitNote("در حال بارگذاری تصاویر…");
    try {
      const urls: string[] = [];
      for (const [index, photo] of photos.entries()) {
        setSubmitNote(`بارگذاری تصویر ${fa(index + 1)} از ${fa(photos.length)}…`);
        if (photo.file) {
          const uploaded = await apiUpload(photo.file);
          urls.push(uploaded.url);
        } else if (/^(https?:|\/uploads\/)/.test(photo.url)) {
          urls.push(photo.url);
        }
      }
      if (!urls.length) throw new Error("بارگذاری تصاویر انجام نشد؛ دوباره تلاش کنید.");

      const ruleList: string[] = RULES.filter((rule) => rules[rule.key]).map((rule) => rule.label);
      if (otherRules.trim()) ruleList.push(otherRules.trim());
      const amenityList = [...amenities];
      if (otherAmenities.trim()) amenityList.push(otherAmenities.trim());

      setSubmitNote("در حال ثبت اقامتگاه…");
      await apiPost("host_villa_create", {
        title: `${stayType || spaceType || "اقامتگاه"} ${city}`.trim(),
        city,
        province,
        area: cityQuery,
        address,
        lat: loc?.lat ?? null,
        lng: loc?.lng ?? null,
        type: stayType || spaceType || "ویلا",
        region,
        price,
        discount: Number(parseNum(midDiscount.replace("%", ""))) || 0,
        capacity: maxCapacity,
        bedrooms: rooms.length,
        beds: Math.max(totalBeds, 1),
        baths: Math.max(1, rooms.length),
        size: Number(parseNum(floorArea)) || 0,
        photos: urls,
        amenities: amenityList,
        rules: ruleList,
        description: about,
        instantBooking: false,
        minNights,
        cancellationPolicy: CANCEL_POLICY_KEYS[cancelPolicy] ?? "moderate",
        extraGuestPrice: Number(parseNum(extraGuestRate)) || 0,
        extraGuestAfter: maxCapacity,
      });
      setSubmitNote("");
      setDone(true);
    } catch (err) {
      setSubmitNote("");
      setError(
        err instanceof ApiError
          ? err.message
          : "ثبت اقامتگاه انجام نشد. اتصال اینترنت و ورود حساب کاربری را بررسی کنید.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const goNext = () => {
    if (step === 0) {
      if (cityQuery.trim().length < 2) return setError("شهر اقامتگاه را جستجو و انتخاب کنید.");
      if (!loc) return setError("موقعیت دقیق اقامتگاه را روی نقشه انتخاب کنید.");
      if (!city) setCity(cityQuery.trim());
    }
    if (step === 1) {
      if (city.trim().length < 2) return setError("شهر اقامتگاه را وارد کنید.");
      if (address.trim().length < 15)
        return setError("آدرس دقیق را کامل‌تر بنویسید؛ مهمان باید با همین آدرس اقامتگاه را پیدا کند.");
    }
    if (step === 2) {
      if (photos.length === 0) return setError("حداقل یک تصویر از اقامتگاه آپلود کنید.");
    }
    if (step === 3) {
      if (about.trim().length < 30) return setError("توضیحات اقامتگاه را کامل‌تر بنویسید.");
    }
    if (step === 4) {
      if (!spaceType) return setError("فضای اقامتگاه را انتخاب کنید.");
      if (!stayType) return setError("نوع اقامتگاه را انتخاب کنید.");
      if (!region) return setError("منطقهٔ اقامتگاه را انتخاب کنید.");
    }
    if (step === STEPS.length - 1) {
      void submitVilla();
      return;
    }
    setError("");
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const toggleItem = (list: string[], set: (v: string[]) => void, value: string) =>
    set(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

  const setPrice = (season: string, field: string, value: string) =>
    setPrices((prev) => ({ ...prev, [season]: { ...(prev[season] ?? {}), [field]: value } }));

  const reset = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
    setAbout("");
    setAddress("");
    setCity("");
    setCityQuery("");
    setCityMsg("");
    setLoc(null);
    setSpaceType("");
    setStayType("");
    setRegion("");
    setCapacity(1);
    setMaxCapacity(1);
    setLandArea("");
    setFloorArea("");
    setRooms([]);
    setShared(emptyBeds());
    setSharedOpen(false);
    setBedNotes("");
    setAmenities([]);
    setOtherAmenities("");
    setHygiene([]);
    setOtherHygiene("");
    setMinNights(1);
    setCheckInFrom("۱۴:۰۰");
    setCheckInTo("نامحدود");
    setCheckOut("۱۲:۰۰");
    setNowruzRate("");
    setPrices({});
    setOpenSeason("autumn");
    setExtraGuestRate("");
    setMidStay(MID_STAYS[0]);
    setMidDiscount(DISCOUNTS[0]);
    setLongStay(LONG_STAYS[0]);
    setLongDiscount(DISCOUNTS[0]);
    setSafety([]);
    setOtherSafety("");
    setRules(Object.fromEntries(RULES.map((r) => [r.key, true])));
    setOtherRules("");
    setCancelPolicy(CANCEL_POLICIES[1].key);
    setStep(0);
    setError("");
    setDone(false);
  };

  return (
    <section className="container section host-wizard-section">
      <style>{buildHostCss(settings)}</style>
      <div className="host-wizard">
        <div className="wiz-head">
          <span className="wiz-eyebrow">
            <Icon name="home" size={14} /> {ht("head.eyebrow", "ثبت اقامتگاه")}
          </span>
          <h2>{done ? "اقامتگاه شما ثبت شد" : ht("head.title", "مراحل ثبت اقامتگاه")}</h2>
          <p>
            {done
              ? "کارشناس ویلاجور برای بررسی و انتشار اقامتگاه با شما تماس می‌گیرد."
              : ht("head.sub", `${fa(STEPS.length)} قدم تا انتشار اقامتگاه شما در ویلاجور`)}
          </p>

          <ol className="wiz-steps">
            {STEPS.map((s, i) => (
              <li
                key={s.label}
                className={`wiz-step${i === step && !done ? " active" : ""}${done || i < step ? " done" : ""}`}
              >
                <span className="wiz-step-num">
                  {done || i < step ? <Icon name="check" size={15} /> : fa(i + 1)}
                </span>
                <span className="wiz-step-label">
                  <span className="wiz-label-full">{s.label}</span>
                  <span className="wiz-label-short">{s.short}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        {done ? (
          <div className="wiz-body">
            <div className="wiz-done">
              <div className="success-icon small">
                <Icon name="check" size={24} />
              </div>
              <h3>اطلاعات اقامتگاه ثبت شد</h3>
              <p>
                اقامتگاه شما در پنل مدیریت ثبت شد و پس از بررسی تصاویر و اطلاعات، منتشر می‌شود. وضعیت آن را در
                بخش اقامتگاه‌های پنل میزبان ببینید.
              </p>
              <ul className="wiz-summary">
                <li>
                  <span>موقعیت مکانی</span>
                  <strong>
                    {city || cityQuery} · {province}
                  </strong>
                </li>
                <li>
                  <span>مختصات</span>
                  <strong dir="ltr">
                    {loc ? `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}` : "—"}
                  </strong>
                </li>
                <li>
                  <span>آدرس</span>
                  <strong>{address}</strong>
                </li>
                <li>
                  <span>تصاویر</span>
                  <strong>{fa(photos.length)} تصویر</strong>
                </li>
                <li>
                  <span>توضیحات</span>
                  <strong>{about}</strong>
                </li>
                <li>
                  <span>نوع اقامتگاه</span>
                  <strong>
                    {stayType || "—"}
                    {spaceType ? ` · ${spaceType}` : ""}
                    {region ? ` · ${region}` : ""}
                  </strong>
                </li>
                <li>
                  <span>ظرفیت</span>
                  <strong>
                    {fa(capacity)} تا {fa(maxCapacity)} نفر
                    {landArea ? ` · زمین ${fa(landArea)} متر` : ""}
                    {floorArea ? ` · زیربنا ${fa(floorArea)} متر` : ""}
                  </strong>
                </li>
                <li>
                  <span>فضای خواب</span>
                  <strong>
                    {fa(rooms.length)} اتاق خواب
                    {totalBeds > 0 ? ` · ${fa(totalBeds)} نفر تخت` : ""}
                  </strong>
                </li>
                <li>
                  <span>امکانات</span>
                  <strong>
                    {amenities.length > 0 ? `${fa(amenities.length)} مورد` : "—"}
                    {otherAmenities ? ` · ${otherAmenities}` : ""}
                  </strong>
                </li>
                <li>
                  <span>اقلام بهداشتی</span>
                  <strong>
                    {hygiene.length > 0 ? `${fa(hygiene.length)} مورد` : "—"}
                    {otherHygiene ? ` · ${otherHygiene}` : ""}
                  </strong>
                </li>
                <li>
                  <span>تحویل و تخلیه</span>
                  <strong>
                    {checkInFrom} تا {checkInTo} · تخلیه {checkOut} · حداقل {fa(minNights)} شب
                  </strong>
                </li>
                <li>
                  <span>اجاره‌بها</span>
                  <strong>
                    {nowruzRate ? `نوروز ${nowruzRate} تومان` : "—"}
                    {extraGuestRate ? ` · نفر اضافه ${extraGuestRate} تومان` : ""}
                  </strong>
                </li>
                <li>
                  <span>تخفیف رزرو</span>
                  <strong>
                    {midDiscount !== DISCOUNTS[0] ? `${midStay}: ${midDiscount}` : "بدون تخفیف میان مدت"}
                    {longDiscount !== DISCOUNTS[0] ? ` · ${longStay}: ${longDiscount}` : ""}
                  </strong>
                </li>
                <li>
                  <span>امکانات ایمنی</span>
                  <strong>
                    {safety.length > 0 ? `${fa(safety.length)} مورد` : "—"}
                    {otherSafety ? ` · ${otherSafety}` : ""}
                  </strong>
                </li>
                <li>
                  <span>مقررات اقامتگاه</span>
                  <strong>
                    مجاز:{" "}
                    {RULES.filter((r) => rules[r.key])
                      .map((r) => r.label)
                      .join("، ") || "—"}
                    {RULES.some((r) => !rules[r.key]) &&
                      ` · ممنوع: ${RULES.filter((r) => !rules[r.key])
                        .map((r) => r.label)
                        .join("، ")}`}
                    {otherRules ? ` · ${otherRules}` : ""}
                  </strong>
                </li>
                <li>
                  <span>سیاست لغو</span>
                  <strong>{CANCEL_POLICIES.find((p) => p.key === cancelPolicy)?.title}</strong>
                </li>
              </ul>
              <a className="btn btn-primary" href="/host/listings">
                مشاهده اقامتگاه‌های من
              </a>
              <button type="button" className="btn btn-outline" onClick={reset}>
                ثبت اقامتگاه دیگر
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="wiz-body" data-hstep={HOST_STEPS[step]?.id ?? "s1"}>
              {step === 0 && (
                <>
                  <h3>{ht("s1.title", "انتخاب شهر و موقعیت مکانی")}</h3>
                  <p>
                    {ht(
                      "s1.intro",
                      "ابتدا نام شهر خود را بنویسید و دکمهٔ «برو روی شهر» را بزنید تا نقشه به آن شهر برود؛ سپس موقعیت دقیق اقامتگاه را روی نقشه کلیک کنید.",
                    )}
                  </p>

                  <div className="wiz-warn">
                    <Icon name="alert" size={20} />
                    <div>
                      <strong>{ht("s1.warnTitle", "لوکیشن را به دقت وارد کنید!")}</strong>
                      <span>
                        {ht(
                          "s1.warnText",
                          "لوکیشن ثبت شده بعد از رزرو برای مهمان شما ارسال می‌شود. مغایرت در لوکیشن باعث سردرگمی مهمان و لغو رزرو می‌شود.",
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="wiz-map-card">
                    <div className="wiz-search-row">
                      <label className="wiz-search">
                        <Icon name="pin" size={18} />
                        <input
                          value={cityQuery}
                          onChange={(e) => setCityQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void gotoCity();
                            }
                          }}
                          placeholder="جستجوی شهر"
                          aria-label="شهر اقامتگاه"
                        />
                      </label>
                      <button
                        type="button"
                        className="wiz-search-btn"
                        onClick={() => void gotoCity()}
                        disabled={searching}
                      >
                        {searching ? "در حال جستجو…" : "برو روی شهر"}
                      </button>
                    </div>
                    {cityMsg && <p className="wiz-search-msg">{cityMsg}</p>}
                    <div ref={mapHost} className="wiz-map" role="application" aria-label="انتخاب موقعیت اقامتگاه روی نقشه" />
                    <span className="wiz-map-hint">{ht("s1.mapHint", "برای ثبت موقعیت، روی نقشه کلیک کنید")}</span>
                  </div>

                  {loc && (
                    <span className="wiz-coords">
                      <Icon name="check" size={14} /> موقعیت ثبت شد · {loc.lat.toFixed(4)}،{" "}
                      {loc.lng.toFixed(4)}
                    </span>
                  )}
                </>
              )}

              {step === 1 && (
                <>
                  <h3>{ht("s2.title", "آدرس اقامتگاه")}</h3>
                  <p>{ht("s2.intro", "آدرس اقامتگاه را با جزئیات کامل وارد کنید تا مهمان بتواند آن را پیدا کند.")}</p>

                  <div className="wiz-grid">
                    <label className="input-label">
                      استان
                      <select className="input" value={province} onChange={(e) => setProvince(e.target.value)}>
                        {PROVINCES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="input-label">
                      شهر
                      <input
                        className="input"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="مثلا دزفول"
                      />
                    </label>
                  </div>

                  <label className="input-label wiz-field">
                    آدرس دقیق
                    <textarea
                      className="input textarea wiz-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      maxLength={250}
                      placeholder="خیابان، کوچه، پلاک و نشانه‌های مسیر"
                    />
                    <span className="wiz-count">{fa(address.length)} از ۲۵۰ حرف</span>
                  </label>

                  <p className="wiz-help">
                    {ht(
                      "s2.help",
                      "آدرس اقامتگاه خود را با جزئیات کامل وارد کنید به نحوی که مهمانان بتوانند اقامتگاه شما را پیدا کنند. آدرس فقط پس از قطعی شدن رزرو برای مهمانان ارسال می‌شود.",
                    )}
                  </p>
                </>
              )}

              {step === 2 && (
                <>
                  <h3>{ht("s3.title", "تصاویر اقامتگاه را آپلود کنید")}</h3>
                  <p>
                    {ht(
                      "s3.intro",
                      "ارائه تصاویر زیبا و واقعی از اقامتگاه شما می‌تواند نقش بسیار مهمی در جلب نظر مهمانان ایفا نماید. لذا:",
                    )}
                  </p>

                  <ul className="wiz-hints">
                    <li>حداقل ۱۰ عکس باکیفیت، از پذیرایی، اتاق خواب‌ها، آشپزخانه، سرویس بهداشتی، حیاط و نمای ساختمان آپلود کنید.</li>
                    <li>ترجیحاً از تصاویر افقی (Landscape) استفاده کنید.</li>
                    <li>از آپلود تصاویر «اسکرین شات» اجتناب کنید.</li>
                  </ul>

                  <label className="wiz-drop">
                    <span className="wiz-drop-icon">
                      <Icon name="camera" size={26} />
                    </span>
                    <span className="wiz-drop-text">{ht("s3.drop", "انتخاب تصویر +")}</span>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={(e) => {
                        addFiles(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>

                  {photos.length > 0 && (
                    <>
                      <div className="wiz-photos">
                        {photos.map((p) => (
                          <figure key={p.id} className="wiz-photo">
                            <img src={p.url} alt={p.name} />
                            <button type="button" onClick={() => removePhoto(p.id)} aria-label={`حذف ${p.name}`}>
                              <Icon name="close" size={14} />
                            </button>
                          </figure>
                        ))}
                      </div>
                      <span className="wiz-photos-count">{fa(photos.length)} تصویر انتخاب شده</span>
                    </>
                  )}
                </>
              )}

              {step === 3 && (
                <>
                  <h3>{ht("s4.title", "درباره اقامتگاه")}</h3>

                  <label className="input-label wiz-field">
                    <textarea
                      className="input textarea wiz-about"
                      value={about}
                      onChange={(e) => setAbout(e.target.value)}
                      maxLength={1000}
                      placeholder="اقامتگاه خود را برای مهمان توصیف کنید"
                    />
                    <span className="wiz-count">{fa(about.length)} از ۱۰۰۰ حرف</span>
                  </label>

                  <p className="wiz-help">
                    {ht(
                      "s4.help",
                      "در اینجا نکاتی را که میهمان شما باید بداند بنویسید، از نقاط قوت و ضعف اقامتگاه، بعنوان مثال از تعداد زیاد پله‌ها که برای سالمندان مناسب نیست و ورودی تنگ پارکینگ، از چشم انداز زیبای منزل یا از جاذبه‌های گردشگری اطراف همچون ساحل دریا/رودخانه/کوهستان/ اماکن تاریخی/بازار محلی بگویید و فاصله اقامتگاه از هر یک را بنویسید. وجود فروشگاههای مواد غذایی و نانوایی در مجاورت منزل خود را مشخص کنید. از حال و هوای محله و رفتار احتمالی همسایه‌ها بنویسید. هر آنچه میهمان شما لازم است بداند را اینجا بنویسید.",
                    )}
                  </p>
                </>
              )}

              {step === 4 && (
                <>
                  <h3>{ht("s5.title", "فضای اقامتگاه")}</h3>
                  <p>
                    {ht(
                      "s5.intro",
                      "مشخص کنید اقامتگاه شما چه فضایی است، چه نوع اقامتگاهی است و در چه منطقه‌ای قرار دارد.",
                    )}
                  </p>

                  <label className="input-label wiz-field">
                    فضای اقامتگاه
                    <select className="input" value={spaceType} onChange={(e) => setSpaceType(e.target.value)}>
                      <option value="">فضای اقامتگاه خود را انتخاب کنید</option>
                      {SPACE_TYPES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="input-label wiz-field">
                    نوع اقامتگاه
                    <select className="input" value={stayType} onChange={(e) => setStayType(e.target.value)}>
                      <option value="">نوع اقامتگاه خود را انتخاب کنید</option>
                      {STAY_TYPES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="input-label wiz-field">
                    منطقه اقامتگاه
                    <select className="input" value={region} onChange={(e) => setRegion(e.target.value)}>
                      <option value="">منطقه اقامتگاه خود را انتخاب کنید</option>
                      {REGIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {step === 5 && (
                <>
                  <h3>{ht("s6.title", "ظرفیت اقامتگاه")}</h3>

                  <div className="wiz-row">
                    <span className="wiz-row-label">ظرفیت استاندارد</span>
                    <div className="wiz-stepper">
                      <button
                        type="button"
                        aria-label="کاهش ظرفیت استاندارد"
                        onClick={() => {
                          const n = Math.max(1, capacity - 1);
                          setCapacity(n);
                          if (maxCapacity < n) setMaxCapacity(n);
                        }}
                        disabled={capacity <= 1}
                      >
                        −
                      </button>
                      <span>{fa(capacity)} نفر</span>
                      <button
                        type="button"
                        aria-label="افزایش ظرفیت استاندارد"
                        onClick={() => {
                          const n = Math.min(30, capacity + 1);
                          setCapacity(n);
                          if (maxCapacity < n) setMaxCapacity(n);
                        }}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="wiz-row">
                    <span className="wiz-row-label">حداکثر ظرفیت</span>
                    <div className="wiz-stepper">
                      <button
                        type="button"
                        aria-label="کاهش حداکثر ظرفیت"
                        onClick={() => setMaxCapacity((n) => Math.max(capacity, n - 1))}
                        disabled={maxCapacity <= capacity}
                      >
                        −
                      </button>
                      <span>{fa(maxCapacity)} نفر</span>
                      <button
                        type="button"
                        aria-label="افزایش حداکثر ظرفیت"
                        onClick={() => setMaxCapacity((n) => Math.min(30, n + 1))}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <label className="input-label wiz-field">
                    متراژ زمین و محوطه اقامتگاه
                    <input
                      className="input"
                      inputMode="numeric"
                      value={showNum(landArea)}
                      onChange={(e) => setLandArea(parseNum(e.target.value).slice(0, 5))}
                      placeholder="متر"
                    />
                  </label>

                  <label className="input-label wiz-field">
                    متراژ زیربنای اقامتگاه
                    <input
                      className="input"
                      inputMode="numeric"
                      value={showNum(floorArea)}
                      onChange={(e) => setFloorArea(parseNum(e.target.value).slice(0, 5))}
                      placeholder="متر"
                    />
                  </label>
                </>
              )}

              {step === 6 && (
                <>
                  <h3>{ht("s7.title", "فضای خواب")}</h3>

                  <div className="wiz-row">
                    <span className="wiz-row-label">تعداد اتاق خواب</span>
                    <div className="wiz-stepper">
                      <button
                        type="button"
                        aria-label="کاهش تعداد اتاق خواب"
                        onClick={() => setRoomCount(Math.max(0, rooms.length - 1))}
                        disabled={rooms.length === 0}
                      >
                        −
                      </button>
                      <span>{rooms.length === 0 ? "فاقد اتاق خواب" : `${fa(rooms.length)} اتاق`}</span>
                      <button
                        type="button"
                        aria-label="افزایش تعداد اتاق خواب"
                        onClick={() => setRoomCount(Math.min(10, rooms.length + 1))}
                        disabled={rooms.length >= 10}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {rooms.map((room, i) => (
                    <div className="wiz-room" key={i}>
                      <div className="wiz-room-head">
                        <strong>اتاق {fa(i + 1)}</strong>
                        <span>
                          {room.single + room.two + room.traditional + room.sofa === 0
                            ? "تخت خواب ندارد"
                            : `${fa(room.single + room.two + room.traditional + room.sofa)} تخت`}
                        </span>
                      </div>
                      {BED_TYPES.map((b) => (
                        <div className="wiz-bed-row" key={b.key}>
                          <span>{b.label}</span>
                          <div className="wiz-stepper small">
                            <button
                              type="button"
                              aria-label={`کاهش ${b.label}`}
                              onClick={() => setRooms((prev) => bump(prev, i, b.key, -1))}
                              disabled={room[b.key] === 0}
                            >
                              −
                            </button>
                            <span>{fa(room[b.key])}</span>
                            <button
                              type="button"
                              aria-label={`افزایش ${b.label}`}
                              onClick={() => setRooms((prev) => bump(prev, i, b.key, 1))}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}

                  <div className="wiz-room">
                    <div className="wiz-room-head">
                      <strong>فضای مشترک</strong>
                      {!sharedOpen && (
                        <button type="button" className="wiz-bed-add" onClick={() => setSharedOpen(true)}>
                          افزودن تخت
                        </button>
                      )}
                      {sharedOpen && (
                        <button type="button" className="wiz-bed-close" onClick={() => setSharedOpen(false)}>
                          بستن
                        </button>
                      )}
                    </div>
                    {sharedOpen ? (
                      BED_TYPES.map((b) => (
                        <div className="wiz-bed-row" key={b.key}>
                          <span>{b.label}</span>
                          <div className="wiz-stepper small">
                            <button
                              type="button"
                              aria-label={`کاهش ${b.label} فضای مشترک`}
                              onClick={() =>
                                setShared((s) => ({ ...s, [b.key]: Math.max(0, s[b.key] - 1) }))
                              }
                              disabled={shared[b.key] === 0}
                            >
                              −
                            </button>
                            <span>{fa(shared[b.key])}</span>
                            <button
                              type="button"
                              aria-label={`افزایش ${b.label} فضای مشترک`}
                              onClick={() => setShared((s) => ({ ...s, [b.key]: s[b.key] + 1 }))}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="wiz-room-note">{ht("s7.roomNote", "تخت خواب ندارد")}</p>
                    )}
                  </div>

                  <label className="input-label wiz-field">
                    توضیحات فضای خواب
                    <textarea
                      className="input textarea wiz-bed-notes"
                      value={bedNotes}
                      onChange={(e) => setBedNotes(e.target.value)}
                      maxLength={250}
                      placeholder="توضیحات فضای خواب"
                    />
                    <span className="wiz-count">{fa(bedNotes.length)} از ۲۵۰ حرف</span>
                  </label>

                  <p className="wiz-help">
                    {ht(
                      "s7.help",
                      "در این قسمت می‌توانید توضیحات تکمیلی درباره امکانات و شرایط مهیا شده برای خواب میهمانان را ارائه کنید.",
                    )}
                  </p>
                </>
              )}

              {step === 7 && (
                <>
                  <h3>{ht("s8.title", "امکانات")}</h3>
                  <p>{ht("s8.intro", "امکانات و تجهیزات موجود در اقامتگاه خود را مشخص کنید.")}</p>

                  <div className="wiz-checks">
                    {AMENITIES.map((a) => (
                      <label key={a} className={`wiz-check${amenities.includes(a) ? " on" : ""}`}>
                        <input
                          type="checkbox"
                          checked={amenities.includes(a)}
                          onChange={() => toggleItem(amenities, setAmenities, a)}
                        />
                        <span className="wiz-check-box" aria-hidden="true">
                          {amenities.includes(a) && <Icon name="check" size={13} />}
                        </span>
                        <span className="wiz-check-text">{a}</span>
                      </label>
                    ))}
                  </div>

                  <label className="input-label wiz-field">
                    سایر امکانات
                    <input
                      className="input"
                      value={otherAmenities}
                      onChange={(e) => setOtherAmenities(e.target.value)}
                      placeholder="سایر امکانات"
                    />
                  </label>
                </>
              )}

              {step === 8 && (
                <>
                  <h3>{ht("s9.title", "اقلام بهداشتی")}</h3>
                  <p>{ht("s9.intro", "اقلام بهداشتی که برای میهمانان تأمین می‌کنید را مشخص کنید.")}</p>

                  <div className="wiz-checks one">
                    {HYGIENE.map((h) => (
                      <label key={h} className={`wiz-check${hygiene.includes(h) ? " on" : ""}`}>
                        <input
                          type="checkbox"
                          checked={hygiene.includes(h)}
                          onChange={() => toggleItem(hygiene, setHygiene, h)}
                        />
                        <span className="wiz-check-box" aria-hidden="true">
                          {hygiene.includes(h) && <Icon name="check" size={13} />}
                        </span>
                        <span className="wiz-check-text">{h}</span>
                      </label>
                    ))}
                  </div>

                  <label className="input-label wiz-field">
                    سایر موارد
                    <input
                      className="input"
                      value={otherHygiene}
                      onChange={(e) => setOtherHygiene(e.target.value)}
                      placeholder="سایر موارد"
                    />
                  </label>
                </>
              )}

              {step === 9 && (
                <>
                  <h3>{ht("s10.title", "ساعات تحویل و تخلیه")}</h3>

                  <div className="wiz-row">
                    <span className="wiz-row-label">حداقل مدت رزرو</span>
                    <div className="wiz-stepper">
                      <button
                        type="button"
                        aria-label="کاهش حداقل مدت رزرو"
                        onClick={() => setMinNights((n) => Math.max(1, n - 1))}
                        disabled={minNights <= 1}
                      >
                        −
                      </button>
                      <span>{fa(minNights)} شب</span>
                      <button
                        type="button"
                        aria-label="افزایش حداقل مدت رزرو"
                        onClick={() => setMinNights((n) => Math.min(30, n + 1))}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <p className="wiz-help">
                    {ht(
                      "s10.help",
                      "با تعیین حداقل مدت رزرو، درخواست‌های کوتاه‌تر از مقدار تعیین شده امکان ثبت نخواهند داشت. بنابراین تنظیم این گزینه موجب کاهش تعداد رزروهای شما می‌شود!",
                    )}
                  </p>

                  <div className="wiz-grid">
                    <label className="input-label">
                      زمان تحویل از
                      <select className="input" value={checkInFrom} onChange={(e) => setCheckInFrom(e.target.value)}>
                        {CHECK_IN_TIMES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="input-label">
                      تا
                      <select className="input" value={checkInTo} onChange={(e) => setCheckInTo(e.target.value)}>
                        {CHECK_IN_TIMES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {checkInTo === "نامحدود" && (
                    <div className="wiz-info">
                      <Icon name="info" size={20} />
                      <div>
                        <strong>{ht("s10.infoTitle", "تحویل سریع فعال شد.")}</strong>
                        <span>
                          {ht(
                            "s10.infoText",
                            "پس از تأیید اطلاعات، اقامتگاه در سریع‌ترین زمان منتشر می‌شود. کاربران می‌توانند در «رزرو شبانه‌ای» از نیمه شب تا ۴ صبح درخواست رزرو ثبت کنند.",
                          )}
                        </span>
                      </div>
                    </div>
                  )}

                  <label className="input-label wiz-field">
                    زمان تخلیه
                    <select className="input" value={checkOut} onChange={(e) => setCheckOut(e.target.value)}>
                      {CHECK_OUT_TIMES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {step === 10 && (
                <>
                  <h3>{ht("s11.title", "اجاره‌بها")}</h3>

                  <label className="input-label wiz-field">
                    نرخ تعطیلات نوروز
                    <input
                      className="input"
                      inputMode="numeric"
                      value={showNum(nowruzRate)}
                      onChange={(e) => setNowruzRate(parseNum(e.target.value))}
                      placeholder="تومان"
                    />
                  </label>

                  {SEASONS.map((season) => {
                    const open = openSeason === season.key;
                    return (
                      <div className={`wiz-accordion${open ? " open" : ""}`} key={season.key}>
                        <button
                          type="button"
                          className="wiz-season-head"
                          onClick={() => setOpenSeason(open ? null : season.key)}
                          aria-expanded={open}
                        >
                          <span>{season.label}</span>
                          <Icon name="chevron" size={16} className={open ? "wiz-chevron up" : "wiz-chevron"} />
                        </button>
                        {open && (
                          <div className="wiz-season-body">
                            {PRICE_FIELDS.map((f) => (
                              <label className="input-label wiz-field" key={f.key}>
                                {f.label}
                                <input
                                  className="input"
                                  inputMode="numeric"
                                  value={showNum(prices[season.key]?.[f.key] ?? "")}
                                  onChange={(e) => setPrice(season.key, f.key, parseNum(e.target.value))}
                                  placeholder="تومان"
                                />
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <label className="input-label wiz-field">
                    نرخ نفر اضافه
                    <input
                      className="input"
                      inputMode="numeric"
                      value={showNum(extraGuestRate)}
                      onChange={(e) => setExtraGuestRate(parseNum(e.target.value))}
                      placeholder="تومان"
                    />
                  </label>
                </>
              )}

              {step === 11 && (
                <>
                  <h3>{ht("s12.title", "تخفیف رزرو چند روزه")}</h3>
                  <p>
                    {ht(
                      "s12.intro",
                      "با اختصاص تخفیف برای رزروهای چند روزه، باعث طلایی‌تر شدن مدت رزرو مهمانان خود شوید.",
                    )}
                  </p>

                  <h4 className="wiz-sub">تخفیف رزرو میان مدت</h4>
                  <div className="wiz-grid">
                    <label className="input-label">
                      رزرو از
                      <select className="input" value={midStay} onChange={(e) => setMidStay(e.target.value)}>
                        {MID_STAYS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="input-label">
                      تخفیف
                      <select className="input" value={midDiscount} onChange={(e) => setMidDiscount(e.target.value)}>
                        {DISCOUNTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <h4 className="wiz-sub">تخفیف رزرو بلند مدت</h4>
                  <div className="wiz-grid">
                    <label className="input-label">
                      رزرو از
                      <select className="input" value={longStay} onChange={(e) => setLongStay(e.target.value)}>
                        {LONG_STAYS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="input-label">
                      تخفیف
                      <select className="input" value={longDiscount} onChange={(e) => setLongDiscount(e.target.value)}>
                        {DISCOUNTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </>
              )}

              {step === 12 && (
                <>
                  <h3>{ht("s13.title", "امکانات ایمنی")}</h3>
                  <p>{ht("s13.intro", "امکانات ایمنی موجود در اقامتگاه خود را مشخص کنید.")}</p>

                  <div className="wiz-checks one">
                    {SAFETY.map((s) => (
                      <label key={s} className={`wiz-check${safety.includes(s) ? " on" : ""}`}>
                        <input
                          type="checkbox"
                          checked={safety.includes(s)}
                          onChange={() => toggleItem(safety, setSafety, s)}
                        />
                        <span className="wiz-check-box" aria-hidden="true">
                          {safety.includes(s) && <Icon name="check" size={13} />}
                        </span>
                        <span className="wiz-check-text">{s}</span>
                      </label>
                    ))}
                  </div>

                  <label className="input-label wiz-field">
                    افزودن موارد بیشتر
                    <textarea
                      className="input textarea wiz-bed-notes"
                      value={otherSafety}
                      onChange={(e) => setOtherSafety(e.target.value)}
                      maxLength={250}
                      placeholder="سایر امکانات ایمنی"
                    />
                  </label>
                </>
              )}

              {step === 13 && (
                <>
                  <h3>{ht("s14.title", "مقررات اقامتگاه")}</h3>
                  <p>{ht("s14.intro", "برای هر مورد مشخص کنید مجاز است یا ممنوع.")}</p>

                  <div className="wiz-rules">
                    {RULES.map((r) => (
                      <div className="wiz-rule" key={r.key}>
                        <div className="wiz-rule-head">
                          <span className="wiz-rule-label">{r.label}</span>
                          <div className="wiz-seg" role="group" aria-label={r.label}>
                            <button
                              type="button"
                              className={rules[r.key] ? "on" : ""}
                              aria-pressed={rules[r.key]}
                              onClick={() => setRules((prev) => ({ ...prev, [r.key]: true }))}
                            >
                              مجاز
                            </button>
                            <button
                              type="button"
                              className={!rules[r.key] ? "on" : ""}
                              aria-pressed={!rules[r.key]}
                              onClick={() => setRules((prev) => ({ ...prev, [r.key]: false }))}
                            >
                              ممنوع
                            </button>
                          </div>
                        </div>
                        {"note" in r && r.note && (
                          <p className="wiz-rule-note">
                            <span>توضیحات:</span> {r.note}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <label className="input-label wiz-field">
                    افزودن مقررات بیشتر
                    <textarea
                      className="input textarea wiz-bed-notes"
                      value={otherRules}
                      onChange={(e) => setOtherRules(e.target.value)}
                      maxLength={250}
                      placeholder="سایر مقررات اقامتگاه"
                    />
                  </label>
                </>
              )}

              {step === 14 && (
                <>
                  <h3>{ht("s15.title", "مقررات لغو رزرو")}</h3>
                  <p>
                    {ht(
                      "s15.intro",
                      "مقررات سه‌گانه لغو رزرو را مطالعه کنید و سپس سیاست لغو مناسب شرایط اقامتگاه خود را از میان ۳ گزینه زیر، انتخاب کنید:",
                    )}
                  </p>

                  <div className="wiz-cancels">
                    {CANCEL_POLICIES.map((p) => (
                      <label key={p.key} className={`wiz-cancel${cancelPolicy === p.key ? " on" : ""}`}>
                        <input
                          type="radio"
                          name="cancel-policy"
                          checked={cancelPolicy === p.key}
                          onChange={() => setCancelPolicy(p.key)}
                        />
                        <span className="wiz-cancel-radio" aria-hidden="true" />
                        <span className="wiz-cancel-body">
                          <strong>{p.title}</strong>
                          <span>{p.text}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </>
              )}

              <HostFields fields={stepCfg?.fields ?? []} />

              {error && <p className="form-error">{error}</p>}
            </div>

            <div className="wiz-footer">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setError("");
                  setStep((s) => Math.max(s - 1, 0));
                }}
                disabled={step === 0}
              >
                {ht("foot.prev", "قبلی")}
              </button>
              <span className="wiz-progress">
                مرحله {fa(step + 1)} از {fa(STEPS.length)}
              </span>
              {submitNote && <span className="wiz-progress">{submitNote}</span>}
              <button type="button" className="btn btn-dark" onClick={goNext} disabled={submitting}>
                {submitting
                  ? "در حال ارسال…"
                  : step === STEPS.length - 1
                    ? ht("foot.next", "ثبت اقامتگاه")
                    : ht("foot.next", "بعدی")}
              </button>
            </div>
          </>
        )}
      </div>
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </section>
  );
}
