import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { useData } from "../lib/data";

export const SITE_URL = "https://vilajour.ir";
const SITE_NAME = "ویلاجور";

/**
 * نشانی پایهٔ سایت برای canonical و og:url.
 * مقدار ذخیره‌شده در پنل فقط وقتی پذیرفته می‌شود که همان میزبان فعلی باشد؛
 * در غیر این صورت دامنه‌ای که صفحه از آن باز شده استفاده می‌شود تا canonical
 * هرگز به دامنهٔ از کار افتاده اشاره نکند.
 */
function resolveSiteUrl(configured?: string): string {
  const clean = (configured ?? "").trim().replace(/\/+$/, "");
  const host = window.location.hostname.toLowerCase();
  const local =
    host === "localhost" || host === "127.0.0.1" || /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
  if (clean) {
    try {
      const configuredHost = new URL(clean).hostname.toLowerCase();
      if (
        configuredHost === host ||
        configuredHost === `www.${host}` ||
        host === `www.${configuredHost}`
      ) {
        return clean;
      }
    } catch {
      /* مقدار نامعتبر؛ از دامنهٔ فعلی استفاده می‌شود */
    }
  }
  if (!local) return window.location.origin;
  return clean || SITE_URL;
}

type PageSeo = {
  title: string;
  description: string;
  image: string;
  type?: "website" | "article";
};

const DEFAULT_IMAGE = "/img/hero.jpg";

function pageSeo(pathname: string, city: string | null): PageSeo {
  if (pathname.startsWith("/booking/")) {
    return {
      title: "تکمیل رزرو | ویلاجور",
      description:
        "اطلاعات سفر و پرداخت را وارد کنید تا رزرو اقامتگاه شما نهایی شود؛ قیمت شفاف و پشتیبانی هر روز.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname.startsWith("/confirmation/")) {
    return {
      title: "رزرو تأیید شد | ویلاجور",
      description:
        "رزرو اقامتگاه شما با موفقیت تأیید شد؛ کد رزرو، جزئیات اقامت و اطلاعات تماس میزبان را اینجا ببینید.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/") {
    return {
      title: "ویلاجور | اجاره ویلا و اقامتگاه در سراسر ایران",
      description:
        "رزرو آنلاین ویلا، کلبه و اقامتگاه در سراسر ایران؛ با میزبان‌های تأییدشده، قیمت شفاف و رزرو مطمئن.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/search") {
    return {
      title: city ? `اجاره ویلا و اقامتگاه در ${city} | ویلاجور` : "جست‌وجوی اقامتگاه | ویلاجور",
      description: city
        ? `ویلا، کلبه و سوئیت‌های قابل رزرو در ${city} با قیمت شفاف، امکانات کامل و رزرو آنلاین.`
        : "جست‌وجوی ویلا، کلبه و سوئیت در سراسر ایران بر اساس شهر، تاریخ، تعداد مهمان و امکانات.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/account") {
    return {
      title: "حساب کاربری من | ویلاجور",
      description:
        "مدیریت حساب کاربری ویلاجور؛ اطلاعات شخصی، رزروها، علاقه‌مندی‌ها و تنظیمات حساب شما.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/reviews") {
    return {
      title: "نظرات من | ویلاجور",
      description: "نظرات و امتیازهایی که برای اقامتگاه‌های ویلاجور ثبت کرده‌اید.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/support") {
    return {
      title: "پشتیبانی ویلاجور | تماس و راهنمایی",
      description:
        "پشتیبانی ویلاجور برای رزرو، پرداخت و اقامت؛ پاسخ سریع به پرسش‌ها و پیگیری مشکلات.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/host") {
    return {
      title: "میزبان شوید | ثبت رایگان اقامتگاه در ویلاجور",
      description:
        "اقامتگاه خود را رایگان در ویلاجور ثبت کنید؛ از ثبت تا انتشار و دریافت رزرو، تیم ویلاجور همراه شماست.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/favorites") {
    return {
      title: "علاقه‌مندی‌های من | ویلاجور",
      description: "اقامتگاه‌های ذخیره‌شدهٔ شما در ویلاجور برای مقایسه و رزرو بعدی.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/trips") {
    return {
      title: "سفرهای من | ویلاجور",
      description: "رزروها و سفرهای شما در ویلاجور؛ مشاهده جزئیات و مدیریت رزروها.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/app") {
    return {
      title: "نصب اپلیکیشن ویلاجور | رزرو ویلا در موبایل",
      description: "اپلیکیشن ویلاجور را نصب کنید و اقامتگاه‌های سراسر ایران را از موبایل رزرو کنید.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/magazine") {
    return {
      title: "مجله ویلاجور | راهنمای سفر و اقامت",
      description:
        "مقاله‌های ویلاجور دربارهٔ سفر، اقامتگاه و انتخاب ویلا و کلبه در ایران؛ راهنماهای کوتاه و کاربردی برای سفر بعدی شما.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname.startsWith("/magazine/")) {
    return {
      title: "مجله ویلاجور | راهنمای سفر و اقامت",
      description: "راهنمای سفر، انتخاب اقامتگاه و نکته‌های رزرو در مجلهٔ ویلاجور.",
      image: DEFAULT_IMAGE,
      type: "article",
    };
  }
  if (pathname === "/privacy") {
    return {
      title: "حریم خصوصی | ویلاجور",
      description: "چه اطلاعاتی در ویلاجور ذخیره می‌شود، چرا و چگونه از آن محافظت می‌کنیم.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/about") {
    return {
      title: "درباره ما | ویلاجور",
      description: "داستان ویلاجور، تیم و اهداف ما برای ساده‌تر کردن اجارهٔ ویلا و اقامتگاه.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/faq") {
    return {
      title: "سوالات متداول | ویلاجور",
      description: "پاسخ پرتکرارترین پرسش‌های مهمانان و میزبانان ویلاجور.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/guide") {
    return {
      title: "راهنمای رزرو و میزبانی | ویلاجور",
      description: "آموزش کامل رزرو، پرداخت و مدیریت اقامتگاه در ویلاجور.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/guarantee") {
    return {
      title: "ضمانت تحویل | ویلاجور",
      description: "تضمین تحویل اقامتگاه مطابق اطلاعات ثبت‌شده و بازگشت وجه در صورت تخلف.",
      image: DEFAULT_IMAGE,
    };
  }
  if (pathname === "/rules") {
    return {
      title: "قوانین و مقررات | ویلاجور",
      description: "شرایط استفاده، رزرو و لغو رزرو در ویلاجور.",
      image: DEFAULT_IMAGE,
    };
  }
  return {
    title: "ویلاجور | اجاره ویلا و اقامتگاه در سراسر ایران",
    description:
      "رزرو آنلاین ویلا، کلبه و اقامتگاه در سراسر ایران؛ با میزبان‌های تأییدشده، قیمت شفاف و رزرو مطمئن.",
    image: DEFAULT_IMAGE,
  };
}

export function Seo() {
  const { pathname, search } = useLocation();
  const data = useData();
  const normalized = pathname !== "/" ? pathname.replace(/\/+$/, "") : "/";

  const villaMatch = normalized.match(/^\/villa\/([^/]+)$/);
  const villa = villaMatch
    ? data.villas.find((v) => v.id === villaMatch[1] || v.slug === villaMatch[1])
    : undefined;

  const siteUrl = resolveSiteUrl(data.settings.baseUrl);
  const city = new URLSearchParams(search).get("city");
  const base = villa
    ? {
        title: `${villa.name} | اجاره ${villa.type} در ${villa.city} - ویلاجور`,
        description: `${villa.description.slice(0, 150)}… ظرفیت ${villa.capacity} نفر، ${villa.bedrooms} اتاق خواب. رزرو آنلاین در ویلاجور.`,
        image: villa.images[0] ?? DEFAULT_IMAGE,
        type: "article" as const,
      }
    : pageSeo(normalized, city);

  const isAdminPage = normalized === "/admin" || normalized.startsWith("/admin/");
  // صفحات تراکنشی و حساب کاربری نباید ایندکس شوند.
  const isPrivatePage =
    isAdminPage || /^\/(booking|confirmation|account|trips|favorites|reviews)(\/|$)/.test(normalized);
  const title = isAdminPage ? `پنل مدیریت | ${data.settings.siteName || SITE_NAME}` : base.title;
  const description = base.description;
  const cityQuery = normalized === "/search" && city ? `?city=${encodeURIComponent(city)}` : "";
  // اگر ویلا با نامک باز شده باشد، canonical به نشانی شناسه‌ای یکسان می‌شود
  // تا یک اقامتگاه دو آدرس ایندکس‌شده نداشته باشد.
  const canonicalPath = villa ? `/villa/${villa.id}` : normalized === "/" ? "/" : normalized;
  const canonical = `${siteUrl}${canonicalPath}${cityQuery}`;
  const image = base.image.startsWith("http") ? base.image : `${siteUrl}${base.image}`;

  const amenityFeatures = villa
    ? villa.amenities.map((key) => ({
        "@type": "LocationFeatureSpecification",
        name: data.amenities[key]?.label ?? key,
        value: true,
      }))
    : [];

  const lodging = villa
    ? {
        "@context": "https://schema.org",
        "@type": "LodgingBusiness",
        name: villa.name,
        description: villa.description,
        url: canonical,
        image: villa.images.map((src) => (src.startsWith("http") ? src : `${siteUrl}${src}`)),
        priceRange: `${villa.price.toLocaleString("en-US")} IRR / شب`,
        address: {
          "@type": "PostalAddress",
          addressLocality: villa.city,
          addressRegion: villa.province,
          addressCountry: "IR",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: villa.geo?.lat ?? 32.3806,
          longitude: villa.geo?.lng ?? 48.4058,
        },
        amenityFeature: amenityFeatures,
        numberOfRooms: villa.bedrooms,
        occupancy: {
          "@type": "QuantitativeValue",
          maxValue: villa.capacity,
        },
      }
    : null;

  const breadcrumb = villa
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "صفحه اصلی", item: `${siteUrl}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: `اجاره ویلا در ${villa.city}`,
            item: `${siteUrl}/search?city=${encodeURIComponent(villa.city)}`,
          },
          { "@type": "ListItem", position: 3, name: villa.name, item: canonical },
        ],
      }
    : null;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      {pathname === "/" && <link rel="preload" as="image" href={image} fetchPriority="high" />}
      <meta property="og:site_name" content={data.settings.siteName || SITE_NAME} />
      <meta property="og:locale" content="fa_IR" />
      <meta property="og:type" content={base.type ?? "website"} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={image} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      {isPrivatePage && <meta name="robots" content="noindex, nofollow" />}
      {lodging && (
        <script type="application/ld+json">{JSON.stringify(lodging)}</script>
      )}
      {breadcrumb && (
        <script type="application/ld+json">{JSON.stringify(breadcrumb)}</script>
      )}
    </Helmet>
  );
}
