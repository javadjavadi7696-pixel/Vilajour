import type {
  HomeBox,
  HomeCardSection,
  HomeDestination,
  HomeHost,
  HomeImageBorder,
  HomeLastMinute,
  HomeMagazine,
  HomeReviews,
  HomeSettings,
  HomeTextStyle,
  SiteSettings,
  TextStyle,
  TypographyKey,
} from "../data/villas";

/** فونت‌های قابل انتخاب در پنل. مقدار هر گزینه یک font-family امن است. */
export const FONTS: { value: string; label: string; stack: string }[] = [
  {
    value: "vazir",
    label: "وزیرمتن (پیش‌فرض سایت)",
    stack: '"Vazirmatn Variable", "Vazirmatn", Tahoma, sans-serif',
  },
  { value: "sahel", label: "ساحل", stack: 'Sahel, "Vazirmatn Variable", Tahoma, sans-serif' },
  { value: "shabnam", label: "شبنم", stack: 'Shabnam, "Vazirmatn Variable", Tahoma, sans-serif' },
  {
    value: "lalezar",
    label: "لاله‌زار (نمایشی و تیتر)",
    stack: 'Lalezar, "Vazirmatn Variable", Tahoma, sans-serif',
  },
  { value: "tahoma", label: "تاهوما", stack: "Tahoma, Arial, sans-serif" },
  { value: "system", label: "فونت سیستم", stack: "system-ui, -apple-system, Segoe UI, sans-serif" },
  { value: "serif", label: "سریف (سنتی)", stack: '"Noto Naskh Arabic", "Times New Roman", serif' },
];

export function fontStack(id: unknown): string {
  const found = FONTS.find((font) => font.value === id);
  return found ? found.stack : FONTS[0].stack;
}

const num = (value: unknown, fallback = 0): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

const color = (value: unknown): string =>
  typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : "";

const imageUrl = (value: unknown): string => {
  if (typeof value !== "string") return "";
  const url = value.trim();
  if (url === "" || url.length > 500) return "";
  return /^[^"'\n\r()\\]+$/.test(url) ? url : "";
};

/** هر گروه از متن‌ها به کدام انتخابگرهای سایت اعمال می‌شود. */
const TYPE_TARGETS: Record<TypographyKey, string> = {
  heroBadge: ".hero-tag",
  heroTitle: ".hero-brand h1",
  heroSubtitle: ".hero-brand p",
  sectionTitle: ".section-title, .nearby-card h2, .villa-block h2, .seo-box h2",
  sectionSub: ".section-sub, .nearby-card p, .villa-block .description, .seo-box p",
  cardText: ".villa-card, .dest-card, .mag-card",
  buttons: ".btn",
  hostTitle: ".host-banner h2",
  hostText: ".host-banner p",
  lmdTitle: ".lmd-title",
  lmdSub: ".lmd-sub",
  footerText: ".footer",
};

export const TYPOGRAPHY_ROWS: { key: TypographyKey; label: string }[] = [
  { key: "heroTitle", label: "عنوان اصلی صفحه (هیرو)" },
  { key: "heroSubtitle", label: "زیرعنوان هیرو" },
  { key: "heroBadge", label: "برچسب بالای هیرو" },
  { key: "sectionTitle", label: "عنوان بخش‌ها" },
  { key: "sectionSub", label: "توضیح بخش‌ها" },
  { key: "cardText", label: "متن کارت‌ها" },
  { key: "buttons", label: "دکمه‌ها" },
  { key: "hostTitle", label: "عنوان بخش میزبان" },
  { key: "hostText", label: "متن بخش میزبان" },
  { key: "lmdTitle", label: "عنوان لحظه آخری" },
  { key: "lmdSub", label: "توضیح لحظه آخری" },
  { key: "footerText", label: "متن فوتر" },
];

function typographyRules(settings: SiteSettings): string[] {
  const rules: string[] = [];
  const typography = (settings.typography ?? {}) as Partial<Record<TypographyKey, TextStyle>>;

  for (const [key, selector] of Object.entries(TYPE_TARGETS) as [TypographyKey, string][]) {
    const style = typography[key];
    if (!style) continue;

    const decls: string[] = [];
    const size = num(style.size);
    if (size > 0) decls.push(`font-size:${Math.min(120, Math.round(size))}px!important`);
    if (style.font) decls.push(`font-family:${fontStack(style.font)}!important`);
    const textColor = color(style.color);
    if (textColor) decls.push(`color:${textColor}!important`);

    if (decls.length) rules.push(`${selector}{${decls.join(";")}}`);
  }

  return rules;
}

function searchRules(settings: SiteSettings): string[] {
  const search = settings.search;
  if (!search) return [];

  const rules: string[] = [];
  const width = num(search.width);
  if (width >= 320) rules.push(`.hero-search-wrap{max-width:${Math.round(width)}px}`);

  const box: string[] = [];
  const bg = color(search.background);
  if (bg) box.push(`background:${bg}!important`);
  const radius = num(search.radius, -1);
  if (radius >= 0) box.push(`border-radius:${Math.min(999, Math.round(radius))}px!important`);
  if (box.length) rules.push(`.searchbox{${box.join(";")}}`);

  const height = num(search.height);
  if (height > 0) {
    const h = Math.min(120, Math.round(height));
    rules.push(`.searchbox .field{min-height:${h}px}`);
    rules.push(`.searchbox .search-submit{width:${h}px;height:${h}px}`);
  }

  if (search.labelColor || num(search.labelSize) > 0) {
    const decls: string[] = [];
    const labelColor = color(search.labelColor);
    if (labelColor) decls.push(`color:${labelColor}!important`);
    if (num(search.labelSize) > 0) decls.push(`font-size:${Math.round(num(search.labelSize))}px!important`);
    rules.push(`.searchbox .field-label{${decls.join(";")}}`);
  }

  if (search.valueColor || num(search.valueSize) > 0) {
    const decls: string[] = [];
    const valueColor = color(search.valueColor);
    if (valueColor) decls.push(`color:${valueColor}!important`);
    if (num(search.valueSize) > 0) decls.push(`font-size:${Math.round(num(search.valueSize))}px!important`);
    rules.push(`.searchbox .field-value,.searchbox .field-input,.searchbox .field-select{${decls.join(";")}}`);
  }

  const buttonColor = color(search.buttonColor);
  const buttonText = color(search.buttonTextColor);
  if (buttonColor || buttonText) {
    const decls: string[] = [];
    if (buttonColor) decls.push(`background:${buttonColor}!important`);
    if (buttonText) decls.push(`color:${buttonText}!important`);
    rules.push(`.search-submit{${decls.join(";")}}`);
  }

  return rules;
}

function mapRules(settings: SiteSettings): string[] {
  const map = settings.map;
  if (!map) return [];

  const rules: string[] = [];
  const decls: string[] = [];
  const height = num(map.height);
  const radius = num(map.radius, -1);
  if (radius >= 0) decls.push(`border-radius:${Math.min(60, Math.round(radius))}px!important`);
  const width = num(map.width);
  if (width >= 240) decls.push(`max-width:${Math.round(width)}px;margin-inline:auto`);
  if (decls.length) rules.push(`.map-illustration{${decls.join(";")}}`);
  /* ارتفاع ثابت فقط روی دسکتاپ؛ در موبایل ارتفاع خودکار می‌ماند تا نقشه سرریز نکند */
  if (height > 0) {
    rules.push(
      `@media (min-width:1025px){.map-illustration{height:${Math.min(900, Math.round(height))}px!important}}`,
    );
  }

  return rules;
}

function hostRules(settings: SiteSettings): string[] {
  const host = settings.hostSection;
  if (!host) return [];

  const rules: string[] = [];
  const background = color(host.background);
  const textColor = color(host.textColor);

  if (background) rules.push(`.host-banner{background:${background}!important}`);

  const titleDecls: string[] = [];
  if (textColor) titleDecls.push(`color:${textColor}!important`);
  if (num(host.titleSize) > 0) titleDecls.push(`font-size:${Math.round(num(host.titleSize))}px!important`);
  if (titleDecls.length) rules.push(`.host-banner h2{${titleDecls.join(";")}}`);

  const textDecls: string[] = [];
  if (textColor) textDecls.push(`color:${textColor}!important`);
  if (num(host.textSize) > 0) textDecls.push(`font-size:${Math.round(num(host.textSize))}px!important`);
  if (textDecls.length) rules.push(`.host-banner p{${textDecls.join(";")}}`);

  return rules;
}

function lmdRules(settings: SiteSettings): string[] {
  const lmd = settings.lmd;
  if (!lmd) return [];

  const rules: string[] = [];
  const background = color(lmd.background);
  const textColor = color(lmd.textColor);

  if (background) rules.push(`.lmd-panel{background:${background}!important}`);
  if (textColor) rules.push(`.lmd-panel,.lmd-title,.lmd-sub,.lmd-note{color:${textColor}!important}`);
  if (num(lmd.titleSize) > 0) rules.push(`.lmd-title{font-size:${Math.round(num(lmd.titleSize))}px!important}`);
  if (num(lmd.subSize) > 0) rules.push(`.lmd-sub{font-size:${Math.round(num(lmd.subSize))}px!important}`);

  return rules;
}

/* ------------------------------------------------------------------ */
/*                 تنظیمات دقیق صفحهٔ اصلی (پنل «صفحه اصلی»)            */
/* ------------------------------------------------------------------ */

const clampPx = (value: unknown, max = 240): number => {
  const size = num(value);
  if (size <= 0) return 0;
  return Math.min(max, Math.round(size));
};

function textRule(selector: string, style?: HomeTextStyle): string[] {
  if (!style) return [];
  if (style.hidden) return [`${selector}{display:none!important}`];
  const decls: string[] = [];
  const size = clampPx(style.size);
  if (size) decls.push(`font-size:${size}px!important`);
  if (style.font) decls.push(`font-family:${fontStack(style.font)}!important`);
  const tone = color(style.color);
  if (tone) decls.push(`color:${tone}!important`);
  return decls.length ? [`${selector}{${decls.join(";")}}`] : [];
}

function hiddenRule(selector: string, style?: HomeTextStyle): string[] {
  return style?.hidden ? [`${selector}{display:none!important}`] : [];
}

function boxRule(selector: string, box?: HomeBox, opts: { radius?: boolean } = {}): string[] {
  if (!box) return [];
  const decls: string[] = [];
  const width = clampPx(box.width, 4000);
  if (width) decls.push(`width:${width}px!important;max-width:100%!important`);
  const height = clampPx(box.height, 4000);
  if (height) decls.push(`height:${height}px!important`);
  if (opts.radius !== false && typeof box.radius === "number" && box.radius >= 0) {
    decls.push(`border-radius:${Math.min(999, Math.round(box.radius))}px!important`);
  }
  return decls.length ? [`${selector}{${decls.join(";")}}`] : [];
}

function homeCardRules(scope: string, card?: HomeCardSection): string[] {
  if (!card) return [];
  const rules: string[] = [];
  rules.push(...textRule(`${scope} .section-title`, card.title));
  rules.push(...textRule(`${scope} .section-sub`, card.sub));

  const box = card.card;
  if (box) {
    const width = clampPx(box.width, 2000);
    if (width >= 120) {
      rules.push(`${scope} .rail-item{flex:0 0 ${width}px!important;max-width:${width}px!important}`);
    }
    const height = clampPx(box.height, 3000);
    if (height) rules.push(`${scope} .card-media{height:${height}px!important;aspect-ratio:auto!important}`);
    if (typeof box.radius === "number" && box.radius >= 0) {
      rules.push(`${scope} .card-media{border-radius:${Math.min(999, Math.round(box.radius))}px!important}`);
    }
  }

  rules.push(...hiddenRule(`${scope} .card-price-overlay`, card.price));
  rules.push(...textRule(`${scope} .price-now`, card.price));
  rules.push(...hiddenRule(`${scope} .price-old`, card.oldPrice));
  rules.push(...textRule(`${scope} .price-old`, card.oldPrice));
  rules.push(...hiddenRule(`${scope} .card-title`, card.name));
  rules.push(...textRule(`${scope} .card-title`, card.name));
  rules.push(...hiddenRule(`${scope} .card-specs`, card.meta));
  rules.push(...textRule(`${scope} .card-specs`, card.meta));
  rules.push(...hiddenRule(`${scope} .rating`, card.rating));
  rules.push(...textRule(`${scope} .rating, ${scope} .rating-count`, card.rating));

  return rules;
}

function homeDestinationRules(scope: string, key: string, dest?: HomeDestination): string[] {
  if (!dest) return [];
  const card = `${scope} .dest-card[data-dest="${key}"]`;
  const rules: string[] = [];
  rules.push(...hiddenRule(card, dest.text));
  rules.push(...textRule(`${card} .dest-label`, dest.text));
  rules.push(...boxRule(card, dest.box));
  return rules;
}

/** کادر رنگی دور تصویر کارت‌ها (حلقهٔ داخلی که چیدمان را به هم نمی‌زند). */
function imageBorderRule(selector: string, border?: HomeImageBorder): string[] {
  if (!border) return [];
  const tone = color(border.color);
  const width = clampPx(border.width, 30);
  if (!tone && !width) return [];
  return [`${selector}{box-shadow:inset 0 0 0 ${width || 3}px ${tone || "#f7c600"}!important}`];
}

function homeLastMinuteRules(lmd?: HomeLastMinute): string[] {
  if (!lmd) return [];
  const scope = ".home-sec-lmd";
  const rules: string[] = [];

  rules.push(...hiddenRule(`${scope} .lmd-title`, lmd.title));
  rules.push(...textRule(`${scope} .lmd-title`, lmd.title));
  rules.push(...hiddenRule(`${scope} .lmd-sub`, lmd.sub));
  rules.push(...textRule(`${scope} .lmd-sub`, lmd.sub));
  rules.push(...hiddenRule(`${scope} .lmd-note`, lmd.note));
  rules.push(...textRule(`${scope} .lmd-note`, lmd.note));

  rules.push(...imageBorderRule(`${scope} .card-media`, lmd.imageBorder));

  const box = lmd.imageBox;
  if (box) {
    const width = clampPx(box.width, 2000);
    if (width >= 120) {
      rules.push(`${scope} .rail-item{flex:0 0 ${width}px!important;max-width:${width}px!important}`);
    }
    const height = clampPx(box.height, 3000);
    if (height) {
      rules.push(`${scope} .card-media{height:${height}px!important}`);
      rules.push(`${scope} .card-media img{height:100%!important;aspect-ratio:auto!important}`);
    }
    if (typeof box.radius === "number" && box.radius >= 0) {
      rules.push(`${scope} .card-media{border-radius:${Math.min(999, Math.round(box.radius))}px!important}`);
    }
  }

  rules.push(...hiddenRule(`${scope} .card-price-overlay`, lmd.price));
  rules.push(...textRule(`${scope} .price-now`, lmd.price));
  rules.push(...hiddenRule(`${scope} .price-row`, lmd.oldPrice));
  rules.push(...textRule(`${scope} .price-old`, lmd.oldPrice));
  rules.push(...hiddenRule(`${scope} .card-title`, lmd.name));
  rules.push(...textRule(`${scope} .card-title`, lmd.name));
  rules.push(...hiddenRule(`${scope} .card-specs`, lmd.meta));
  rules.push(...textRule(`${scope} .card-specs`, lmd.meta));
  rules.push(...hiddenRule(`${scope} .card-body .rating`, lmd.rating));
  rules.push(...textRule(`${scope} .card-body .rating, ${scope} .rating-count`, lmd.rating));

  return rules;
}

function homeHostRules(host?: HomeHost): string[] {
  if (!host) return [];
  const scope = ".home-sec-host";
  const rules: string[] = [];

  const panel: string[] = [];
  const background = color(host.background);
  if (background) panel.push(`background:${background}!important`);
  const width = clampPx(host.box?.width, 4000);
  if (width >= 320) panel.push(`max-width:${width}px;margin-inline:auto`);
  const height = clampPx(host.box?.height, 4000);
  if (height) panel.push(`min-height:${height}px`);
  if (typeof host.box?.radius === "number" && host.box.radius >= 0) {
    panel.push(`border-radius:${Math.min(999, Math.round(host.box.radius))}px!important`);
  }
  if (panel.length) rules.push(`${scope} .host-banner{${panel.join(";")}}`);

  const image = host.imageBox;
  if (image) {
    const imageWidth = clampPx(image.width, 3000);
    const imageHeight = clampPx(image.height, 3000);
    const decls: string[] = [];
    if (imageWidth >= 120) decls.push(`width:${imageWidth}px!important;max-width:100%!important`);
    if (imageHeight) decls.push(`height:${imageHeight}px!important;aspect-ratio:auto!important`);
    if (typeof image.radius === "number" && image.radius >= 0) {
      decls.push(`border-radius:${Math.min(999, Math.round(image.radius))}px!important`);
    }
    if (decls.length) rules.push(`${scope} .host-media img{${decls.join(";")}}`);
  }

  rules.push(...hiddenRule(`${scope} .host-banner h2`, host.title));
  rules.push(...textRule(`${scope} .host-banner h2`, host.title));
  rules.push(...hiddenRule(`${scope} .host-banner p`, host.text));
  rules.push(...textRule(`${scope} .host-banner p`, host.text));
  rules.push(...hiddenRule(`${scope} .host-media .btn`, host.cta));
  rules.push(...textRule(`${scope} .host-media .btn`, host.cta));

  return rules;
}

function homeReviewsRules(reviews?: HomeReviews): string[] {
  if (!reviews) return [];
  const scope = ".home-sec-reviews";
  const rules: string[] = [];
  rules.push(...hiddenRule(`${scope} .section-title`, reviews.title));
  rules.push(...textRule(`${scope} .section-title`, reviews.title));
  rules.push(...hiddenRule(`${scope} .section-sub`, reviews.sub));
  rules.push(...textRule(`${scope} .section-sub`, reviews.sub));
  return rules;
}

function homeMagazineRules(mag?: HomeMagazine): string[] {
  if (!mag) return [];
  const scope = ".home-sec-mag";
  const rules: string[] = [];

  rules.push(...hiddenRule(`${scope} .section-title`, mag.title));
  rules.push(...textRule(`${scope} .section-title`, mag.title));
  rules.push(...hiddenRule(`${scope} .section-sub`, mag.sub));
  rules.push(...textRule(`${scope} .section-sub`, mag.sub));

  const box = mag.card;
  if (box) {
    const width = clampPx(box.width, 2000);
    if (width >= 120) {
      rules.push(`${scope} .rail-item{flex:0 0 ${width}px!important;max-width:${width}px!important}`);
    }
    const height = clampPx(box.height, 3000);
    if (height) rules.push(`${scope} .mag-card, ${scope} .mag-body{min-height:${height}px!important}`);
    if (typeof box.radius === "number" && box.radius >= 0) {
      rules.push(`${scope} .mag-card{border-radius:${Math.min(999, Math.round(box.radius))}px!important}`);
    }
  }

  rules.push(...hiddenRule(`${scope} .mag-title`, mag.itemTitle));
  rules.push(...textRule(`${scope} .mag-title`, mag.itemTitle));
  rules.push(...hiddenRule(`${scope} .mag-author`, mag.itemMeta));
  rules.push(...textRule(`${scope} .mag-author`, mag.itemMeta));
  rules.push(...hiddenRule(`${scope} .mag-tag`, mag.badge));
  rules.push(...textRule(`${scope} .mag-tag`, mag.badge));

  return rules;
}

function homeRules(settings: SiteSettings): string[] {
  const home: HomeSettings = settings.home ?? {};
  const rules: string[] = [];

  /* هیرو */
  const hero = home.hero ?? {};
  rules.push(...hiddenRule(".hero .hero-brand h1", hero.title));
  rules.push(...textRule(".hero .hero-brand h1", hero.title));
  rules.push(...hiddenRule(".hero .hero-tag", hero.badge));
  rules.push(...textRule(".hero .hero-tag", hero.badge));
  rules.push(...hiddenRule(".hero .hero-brand p", hero.subtitle));
  rules.push(...textRule(".hero .hero-brand p", hero.subtitle));
  rules.push(...hiddenRule(".hero .hero-label", hero.labelText));
  rules.push(...textRule(".hero .hero-label span", hero.labelText));

  /* جست‌وجو */
  const search = home.search ?? {};
  const box = search.box;
  if (box) {
    const width = clampPx(box.width, 2000);
    if (width >= 320) rules.push(`.hero-search-wrap{max-width:${width}px;margin-inline:auto}`);
    const height = clampPx(box.height, 160);
    if (height >= 56) {
      rules.push(`.home-page .home-search{min-height:${height}px!important}`);
      rules.push(`.home-page .home-search .field{min-height:${Math.max(44, height - 16)}px}`);
    }
    if (typeof box.radius === "number" && box.radius >= 0) {
      rules.push(
        `.home-page .home-search{border-radius:${Math.min(999, Math.round(box.radius))}px!important}`,
      );
    }
  }

  rules.push(...hiddenRule(".home-search .field-destination .field-label", search.destinationLabel));
  rules.push(...textRule(".home-search .field-destination .field-label", search.destinationLabel));
  rules.push(...textRule(".home-search .field-destination .field-input", search.destinationPlaceholder));
  rules.push(...textRule(".home-search .field-destination .field-input::placeholder", search.destinationPlaceholder));

  rules.push(...hiddenRule(".home-search .field-date .field-label", search.dateLabel));
  rules.push(...textRule(".home-search .field-date .field-label", search.dateLabel));
  rules.push(...textRule(".home-search .field-date .field-value", search.datePlaceholder));

  rules.push(...hiddenRule(".home-search .field-guests .field-label", search.guestsLabel));
  rules.push(...textRule(".home-search .field-guests .field-label", search.guestsLabel));
  rules.push(...textRule(".home-search .field-guests .field-select", search.guestsPlaceholder));

  rules.push(...textRule(".home-search .search-submit", search.button));
  const buttonBg = color(search.buttonColor);
  if (buttonBg) rules.push(`.home-search .search-submit{background:${buttonBg}!important}`);
  const iconColor = color(search.buttonIconColor);
  if (iconColor) rules.push(`.home-search .search-submit svg{color:${iconColor}!important}`);

  /* مقاصد پرطرفدار */
  const destinations = home.destinations ?? {};
  rules.push(...textRule(".home-sec-dest .section-title", destinations.title));
  for (const key of ["guard", "pool", "scenic", "bbq"] as const) {
    rules.push(...homeDestinationRules(".home-sec-dest", key, destinations[key]));
  }
  rules.push(...hiddenRule(".dest-featured", destinations.installment?.text));
  rules.push(...textRule(".dest-card-installment .dest-label", destinations.installment?.text));

  /* نقشه */
  const map = home.map ?? {};
  rules.push(...hiddenRule(".home-sec-map .nearby-card h2", map.title));
  rules.push(...textRule(".home-sec-map .nearby-card h2", map.title));
  rules.push(...hiddenRule(".home-sec-map .nearby-card p", map.sub));
  rules.push(...textRule(".home-sec-map .nearby-card p", map.sub));
  if (clampPx(map.box?.width, 4000) >= 320) {
    rules.push(".home-sec-map .nearby-card{max-width:none!important}");
  }
  rules.push(...boxRule(".home-sec-map .map-illustration", map.box, { radius: true }));

  /* ردیف‌های ویلا */
  rules.push(...homeCardRules(".home-sec-premium", home.premium));
  rules.push(...homeCardRules(".home-sec-budget", home.budget));
  rules.push(...homeCardRules(".home-sec-luxury", home.luxury));

  /* لحظه آخری، میزبان، نظر کاربران و مجله */
  rules.push(...homeLastMinuteRules(home.lastMinute));
  rules.push(...homeHostRules(home.host));
  rules.push(...homeReviewsRules(home.reviews));
  rules.push(...homeMagazineRules(home.magazine));

  return rules;
}

/** CSS نهاییِ تنظیمات ظاهری که در هد سایت تزریق می‌شود. */
export function buildThemeCss(settings: SiteSettings): string {
  const rules: string[] = [];

  const hero = imageUrl(settings.heroImage);
  if (hero) rules.push(`.hero-bg{background-image:url("${hero}")!important}`);

  rules.push(...typographyRules(settings));
  rules.push(...searchRules(settings));
  rules.push(...mapRules(settings));
  rules.push(...hostRules(settings));
  rules.push(...lmdRules(settings));
  rules.push(...homeRules(settings));

  return rules.join("\n");
}
