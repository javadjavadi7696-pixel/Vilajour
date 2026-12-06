export type VillaType = "ویلا" | "کلبه" | "سوئیت" | "آپارتمان" | "خانه بوم‌گردی";
export type Region = "شمال" | "اطراف تهران" | "مرکز" | "جنوب" | "شمال غرب";

export type Review = { name: string; date: string; rating: number; text: string };
export type Article = { title: string; tag: string; author: string; image: string; readTime: string };
export type Destination = { label: string; tag: string; image: string; icon: string; count: number };
export type Platform = { plusCount: number; specialCount: number; lmdCount: number; totalApproved: string };

export type Host = {
  name: string;
  since: string;
  response: number;
  color: string;
};

export type Geo = { lat: number; lng: number };

export type SiteColors = {
  primary: string;
  secondary: string;
  accent: string;
  dark: string;
  cream: string;
};

/** اندازه، فونت و رنگ یک گروه از متن‌های سایت. مقدار ۰ یا رشتهٔ خالی یعنی «پیش‌فرض». */
export type TextStyle = {
  size: number;
  font: string;
  color: string;
};

export type TypographyKey =
  | "heroBadge"
  | "heroTitle"
  | "heroSubtitle"
  | "sectionTitle"
  | "sectionSub"
  | "cardText"
  | "buttons"
  | "hostTitle"
  | "hostText"
  | "lmdTitle"
  | "lmdSub"
  | "footerText";

export type Typography = Record<TypographyKey, TextStyle>;

export type SearchSettings = {
  destination: string;
  destinationPlaceholder: string;
  dateLabel: string;
  datePlaceholder: string;
  guestsLabel: string;
  button: string;
  width: number;
  height: number;
  radius: number;
  background: string;
  labelColor: string;
  labelSize: number;
  valueColor: string;
  valueSize: number;
  buttonColor: string;
  buttonTextColor: string;
};

export type MapSettings = {
  height: number;
  width: number;
  radius: number;
  zoom: number;
  buttonText: string;
};

export type HostSectionSettings = {
  image: string;
  background: string;
  textColor: string;
  titleSize: number;
  textSize: number;
};

export type LmdSettings = {
  title: string;
  sub: string;
  note: string;
  background: string;
  textColor: string;
  titleSize: number;
  subSize: number;
};

/** استایل یک متن در ویرایشگر صفحهٔ اصلی؛ خالی یعنی پیش‌فرض قالب. */
export type HomeTextStyle = {
  text?: string;
  size?: number;
  font?: string;
  color?: string;
  hidden?: boolean;
};

/** اندازهٔ کادر: عرض، طول (ارتفاع) و گردی گوشه‌ها به پیکسل. */
export type HomeBox = { width?: number; height?: number; radius?: number };

export type HomeCardSection = {
  title?: HomeTextStyle;
  sub?: HomeTextStyle;
  card?: HomeBox;
  /** حداقل قیمت شبانه (تومان) برای نمایش ویلا در این ردیف؛ صفر یعنی بدون محدودیت. */
  priceMin?: number;
  /** حداکثر قیمت شبانه (تومان) برای نمایش ویلا در این ردیف؛ صفر یعنی بدون محدودیت. */
  priceMax?: number;
  price?: HomeTextStyle;
  oldPrice?: HomeTextStyle;
  name?: HomeTextStyle;
  meta?: HomeTextStyle;
  rating?: HomeTextStyle;
};

export type HomeDestination = {
  text?: HomeTextStyle;
  image?: string;
  box?: HomeBox;
};

/** کادر رنگی دور تصویر: رنگ خط و ضخامت آن به پیکسل. */
export type HomeImageBorder = { color?: string; width?: number };

/** کارت‌های ردیف «ویلاهای لحظه آخری» که از پنل صفحهٔ اصلی تنظیم می‌شوند. */
export type HomeLastMinute = {
  title?: HomeTextStyle;
  sub?: HomeTextStyle;
  note?: HomeTextStyle;
  imageBorder?: HomeImageBorder;
  imageBox?: HomeBox;
  price?: HomeTextStyle;
  oldPrice?: HomeTextStyle;
  name?: HomeTextStyle;
  meta?: HomeTextStyle;
  rating?: HomeTextStyle;
};

/** کادر «میزبان شوید» در انتهای صفحهٔ اصلی. */
export type HomeHost = {
  box?: HomeBox;
  background?: string;
  image?: string;
  imageBox?: HomeBox;
  title?: HomeTextStyle;
  text?: HomeTextStyle;
  cta?: HomeTextStyle;
};

/** بخش «نظر کاربران»؛ با hidden کل بخش از صفحه حذف می‌شود. */
export type HomeReviews = {
  hidden?: boolean;
  title?: HomeTextStyle;
  sub?: HomeTextStyle;
};

/** بخش «مجله ویلاجور» که مثل ردیف ویلاها افقی حرکت می‌کند. */
export type HomeMagazine = {
  hidden?: boolean;
  title?: HomeTextStyle;
  sub?: HomeTextStyle;
  card?: HomeBox;
  itemTitle?: HomeTextStyle;
  itemMeta?: HomeTextStyle;
  badge?: HomeTextStyle;
};

/** تنظیمات کامل صفحهٔ اصلی که از پنل مدیریت ذخیره می‌شود. */
export type HomeSettings = {
  hero?: {
    title?: HomeTextStyle;
    badge?: HomeTextStyle;
    subtitle?: HomeTextStyle;
    labelText?: HomeTextStyle;
    labelImage?: string;
  };
  search?: {
    box?: HomeBox;
    destinationLabel?: HomeTextStyle;
    destinationPlaceholder?: HomeTextStyle;
    dateLabel?: HomeTextStyle;
    datePlaceholder?: HomeTextStyle;
    guestsLabel?: HomeTextStyle;
    guestsPlaceholder?: HomeTextStyle;
    button?: HomeTextStyle;
    buttonIconColor?: string;
    buttonColor?: string;
  };
  destinations?: {
    title?: HomeTextStyle;
    installment?: HomeDestination;
    guard?: HomeDestination;
    pool?: HomeDestination;
    scenic?: HomeDestination;
    bbq?: HomeDestination;
  };
  map?: { title?: HomeTextStyle; sub?: HomeTextStyle; box?: HomeBox };
  premium?: HomeCardSection;
  budget?: HomeCardSection;
  luxury?: HomeCardSection;
  lastMinute?: HomeLastMinute;
  host?: HomeHost;
  reviews?: HomeReviews;
  magazine?: HomeMagazine;
};

/** یک بخش دلخواه که پنل «میزبان شوید» به هر مرحله اضافه می‌کند. */
export type HostFieldMode = "box" | "select";

export type HostField = {
  id: string;
  /** box: کادر متنی (مثل «درباره اقامتگاه») — select: گزینهٔ انتخابی (مثل «فضای اقامتگاه») */
  mode: HostFieldMode;
  /** در حالت کادر: عنوان کادر؛ در حالت گزینه: متن بالای گزینه */
  text?: HomeTextStyle;
  /** در حالت کادر: متن داخل کادر (راهنمای کادر) */
  body?: HomeTextStyle;
  /** سایز کادر (عرض، طول، گردی گوشه‌ها) */
  box?: HomeBox;
  /** در حالت گزینه: سایز کادر گزینه */
  selectBox?: HomeBox;
  /** در حالت گزینه: اجزای گزینه */
  options?: { id: string; text: string }[];
};

/** تنظیمات یک مرحله از ویزارد «میزبان شوید». */
export type HostStepSettings = {
  texts?: Record<string, HomeTextStyle>;
  images?: Record<string, HomeBox>;
  fields?: HostField[];
};

/** تنظیمات کلی صفحهٔ «میزبان شوید» که از پنل مدیریت ذخیره می‌شود. */
export type HostPageSettings = {
  /** کلید هر مرحله با شمارهٔ آن: s1 تا s15 */
  steps?: Record<string, HostStepSettings>;
};

/** اندازه و رنگ یک آیکون در بخش «آیکون» پنل. */
export type IconSpec = {
  size?: number;
  color?: string;
  hidden?: boolean;
  /** نام آیکون انتخاب‌شده از فهرست آیکون‌های سایت؛ خالی یعنی آیکون پیش‌فرض همان مورد. */
  name?: string;
};

/** یک آیکون یا متن کنار آن در بخش «آیکون» پنل. */
export type IconItem = {
  text?: HomeTextStyle;
  icon?: IconSpec;
};

/**
 * تنظیمات بخش «آیکون»: آیکون سایت، آیکون‌های سربرگ، منوی حساب کاربری،
 * کارت‌های اطمینان، فوتر و پین نقشه. هر کلید مثل «header.menu» است و
 * مقدارش متن/آیکون همان مورد را تنظیم می‌کند.
 */
export type IconPageSettings = {
  items?: Record<string, IconItem>;
  boxes?: Record<string, HomeBox>;
};

export type SiteSettings = {
  siteName: string;
  logo: string;
  heroImage: string;
  baseUrl?: string;
  phone: string;
  phoneHref: string;
  email: string;
  address: string;
  instagram: string;
  telegram: string;
  aparat: string;
  whatsapp: string;
  colors: SiteColors;
  typography: Typography;
  search: SearchSettings;
  map: MapSettings;
  hostSection: HostSectionSettings;
  lmd: LmdSettings;
  home?: HomeSettings;
  villaPage?: VillaPageSettings;
  hostPage?: HostPageSettings;
  iconPage?: IconPageSettings;
  metaTitle: string;
  metaDescription: string;
  /** شبای سایت برای دریافت کارمزد ۷٪ */
  platformIban?: string;
  /** نام صاحب حساب سایت */
  platformAccountName?: string;
};

export type SiteTexts = {
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  sections: {
    destinations: string;
    premium: string;
    premiumSub: string;
    budget: string;
    budgetSub: string;
    luxury: string;
    luxurySub: string;
    amenities: string;
    reviews: string;
    reviewsSub: string;
    articles: string;
    articlesSub: string;
    host: string;
    hostText: string;
    hostCta: string;
  };
  seo: { title: string; text1: string; text2: string };
  footer: { about: string; copyright: string };
};

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export type BookingRecord = {
  code: string;
  villaId: string;
  villaTitle: string;
  city: string;
  image: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  total: number;
  /** اجاره‌بها (کل مبلغی که به میزبان تعلق دارد) */
  rent?: number;
  /** کارمزد ۷٪ سایت که مهمان پس از تأیید میزبان پرداخت می‌کند */
  commission?: number;
  commissionStatus?: "unpaid" | "awaiting" | "paid";
  cancellationPolicy?: string;
  refundPercent?: number;
  refundAmount?: number;
  cancelledBy?: "guest" | "host";
  name: string;
  phone: string;
  note?: string;
  payment: "online" | "onsite" | "transfer";
  status: BookingStatus;
  createdAt: string;
  updatedAt?: string;
};

/** کلید هر متن قابل تنظیم در صفحهٔ جزئیات ویلا. */
export type VillaPageTextKey =
  | "breadcrumb"
  | "badges"
  | "title"
  | "meta"
  | "favorite"
  | "subnav"
  | "specs"
  | "aboutTitle"
  | "aboutText"
  | "bedroomsTitle"
  | "bedroomItem"
  | "amenitiesTitle"
  | "amenityItem"
  | "priceTitle"
  | "priceRow"
  | "rulesTitle"
  | "ruleItem"
  | "cancelTitle"
  | "cancelItem"
  | "calendarTitle"
  | "calendarIntro"
  | "mapTitle"
  | "mapAccessTitle"
  | "mapItem"
  | "mapLabel"
  | "hostTitle"
  | "hostMeta"
  | "hostVerified"
  | "hostChat"
  | "assistTitle"
  | "assistText"
  | "reviewsTitle"
  | "reviewItem"
  | "similarTitle"
  | "similarLink"
  | "reserveButton";

/** تنظیمات ظاهری متن‌های صفحهٔ هر ویلا؛ خالی یعنی پیش‌فرض قالب. */
export type VillaPageStyle = Partial<Record<VillaPageTextKey, HomeTextStyle>>;

/**
 * تنظیمات کلی صفحهٔ ویلا که از پنل مدیریت اعمال می‌شود و روی همهٔ ویلاها اثر دارد.
 * خالی بودن هر مقدار یعنی همان پیش‌فرض قالب.
 */
export type VillaPageSettings = {
  texts?: VillaPageStyle;
  calendar?: {
    /** عرض خانه‌های تقویم به پیکسل. */
    cellWidth?: number;
    /** ارتفاع خانه‌های تقویم به پیکسل. */
    cellSize?: number;
    /** گردی گوشه‌های خانه‌های تقویم به پیکسل. */
    radius?: number;
    /** اعداد روزها. */
    day?: HomeTextStyle;
    /** قیمت هر شب. */
    price?: HomeTextStyle;
  };
  map?: { height?: number };
};

export type Villa = {
  id: string;
  slug: string;
  name: string;
  type: VillaType;
  city: string;
  province: string;
  region: Region;
  area?: string;
  price: number;
  discount: number;
  capacity: number;
  bedrooms: number;
  beds: number;
  baths: number;
  size: number;
  rating: number;
  reviewCount: number;
  amenities: string[];
  features: string[];
  rules: string[];
  description: string;
  images: string[];
  host: Host;
  instantBooking: boolean;
  /** حداقل تعداد شب اقامت؛ پیش‌فرض ۱ شب (هم‌خوان با سرور) */
  minNights?: number;
  /** هزینهٔ هر مهمان اضافه (تومان) */
  extraGuestPrice?: number;
  /** هزینهٔ مهمان اضافه از این تعداد نفر به بعد؛ پیش‌فرض ظرفیت ویلا */
  extraGuestAfter?: number;
  /** سیاست لغو رزرو این اقامتگاه (flexible | moderate | strict) */
  cancellationPolicy?: string;
  plus?: boolean;
  geo?: Geo;
  /** نظرات ثبت‌شده برای همین ویلا؛ اگر خالی باشد نظرات عمومی سایت نمایش داده می‌شود. */
  reviews?: Review[];
  /** استایل متن‌های صفحهٔ جزئیات همین ویلا (از پنل «ویلاها»). */
  style?: VillaPageStyle;
  /** وضعیت انتشار؛ `pending` یعنی ثبت‌شده توسط میزبان و در انتظار تأیید کارشناس. */
  status?: string;
  /** شناسهٔ میزبانِ ثبت‌کننده (برای ویلاهایی که از پنل میزبان اضافه شده‌اند). */
  hostId?: string;
  createdAt?: string;
  updatedAt?: string;
};

/**
 * داده‌های ویلاها تنها در فایل `src/data/villas.json` نگهداری می‌شود.
 * برای افزودن، حذف یا ویرایش ویلا فقط همان فایل را تغییر دهید و دوباره build بگیرید.
 */

export const AMENITIES: Record<string, { label: string; icon: string }> = {
  pool: { label: "استخر", icon: "pool" },
  heatedPool: { label: "استخر آب گرم", icon: "pool" },
  jacuzzi: { label: "جکوزی", icon: "pool" },
  wifi: { label: "اینترنت وای‌فای", icon: "wifi" },
  kitchen: { label: "آشپزخانه کامل", icon: "kitchen" },
  bbq: { label: "باربیکیو", icon: "bbq" },
  parking: { label: "پارکینگ", icon: "car" },
  ac: { label: "کولر و بخاری", icon: "snow" },
  tv: { label: "تلویزیون", icon: "tv" },
  view: { label: "منظره جنگل", icon: "tree" },
  sea: { label: "منظره دریا", icon: "wave" },
  pets: { label: "مجاز به همراه حیوان", icon: "paw" },
  breakfast: { label: "صبحانه محلی", icon: "coffee" },
  billiard: { label: "بیلیارد", icon: "ball" },
  playground: { label: "زمین بازی کودکان", icon: "kids" },
};

export const CITIES = [
  "ماسال",
  "رامسر",
  "لاهیجان",
  "چابکسر",
  "رشت",
  "بندر انزلی",
  "محمودآباد",
  "کردان",
  "دماوند",
  "کاشان",
  "اصفهان",
  "شیراز",
  "کیش",
  "قشم",
];

export const QUICK_SEARCHES = [
  { label: "کلبه", count: 3290, tag: "cottage" },
  { label: "ویلا استخردار", count: 3331, tag: "pool" },
  { label: "خوش منظره", count: 4483, tag: "scenic" },
  { label: "لب آب", count: 1257, tag: "waterfront" },
  { label: "رزرو فوری", count: 4546, tag: "instant" },
  { label: "کلبه سوئیسی", count: 1981, tag: "swiss" },
];

export const REGIONS: { label: string; region: Region; sub: string }[] = [
  { label: "اجاره ویلا شمال", region: "شمال", sub: "بهترین ویلاهای گیلان، مازندران و گلستان" },
  { label: "اجاره ویلا اطراف تهران", region: "اطراف تهران", sub: "ویلاهای کردان، دماوند، شهریار و سایر مناطق اطراف تهران" },
  { label: "اجاره سوئیت و اقامتگاه در مرکز", region: "مرکز", sub: "اقامتگاه‌های شیراز، اصفهان، کاشان، یزد و کرمان" },
  { label: "اجاره سوئیت و اقامتگاه در جنوب", region: "جنوب", sub: "اقامتگاه‌های کیش، قشم، بوشهر، بندرعباس و چابهار" },
];

export const PLATFORM = {
  plusCount: 11783,
  specialCount: 820,
  lmdCount: 3425,
  totalApproved: "۱۲ هزار",
};

export const LMD_CITIES = [
  "همه شهرها",
  "ماسال",
  "مشهد",
  "رامسر",
  "بندر انزلی",
  "سوادکوه",
  "رشت",
  "قشم",
  "کردان",
];

