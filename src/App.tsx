import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Header } from "./components/Header";
import { Seo } from "./components/Seo";
import { Footer } from "./components/Footer";
import { Home } from "./pages/Home";
const Search = lazy(() => import("./pages/Search").then((m) => ({ default: m.Search })));
const VillaPage = lazy(() => import("./pages/Villa").then((m) => ({ default: m.VillaPage })));
const Checkout = lazy(() => import("./pages/Checkout").then((m) => ({ default: m.Checkout })));
const Confirmation = lazy(() => import("./pages/Confirmation").then((m) => ({ default: m.Confirmation })));
const Trips = lazy(() => import("./pages/Trips").then((m) => ({ default: m.Trips })));
const Favorites = lazy(() => import("./pages/Trips").then((m) => ({ default: m.Favorites })));
const Host = lazy(() => import("./pages/Host").then((m) => ({ default: m.Host })));
const Account = lazy(() => import("./pages/Account").then((m) => ({ default: m.Account })));
const HostDashboard = lazy(() => import("./pages/host/HostDashboard").then((m) => ({ default: m.HostDashboard })));
const HostListings = lazy(() => import("./pages/host/HostListings").then((m) => ({ default: m.HostListings })));
const HostRequests = lazy(() => import("./pages/host/HostRequests").then((m) => ({ default: m.HostRequests })));
const HostReservations = lazy(() => import("./pages/host/HostReservations").then((m) => ({ default: m.HostReservations })));
const HostAccount = lazy(() => import("./pages/host/HostAccount").then((m) => ({ default: m.HostAccount })));
const HostNew = lazy(() => import("./pages/host/HostNew").then((m) => ({ default: m.HostNew })));
const HostListingEdit = lazy(() => import("./pages/host/HostListingEdit").then((m) => ({ default: m.HostListingEdit })));
const HostCalendar = lazy(() => import("./pages/host/HostCalendar").then((m) => ({ default: m.HostCalendar })));
const HostFinance = lazy(() => import("./pages/host/HostFinance").then((m) => ({ default: m.HostFinance })));
import { useStore } from "./lib/store";
const Reviews = lazy(() => import("./pages/Reviews").then((m) => ({ default: m.Reviews })));
const Support = lazy(() => import("./pages/Support").then((m) => ({ default: m.Support })));
const Magazine = lazy(() => import("./pages/Magazine").then((m) => ({ default: m.Magazine })));
const MagazineArticle = lazy(() => import("./pages/Magazine").then((m) => ({ default: m.MagazineArticlePage })));
const Privacy = lazy(() => import("./pages/Info").then((m) => ({ default: m.Privacy })));
const About = lazy(() => import("./pages/Info").then((m) => ({ default: m.About })));
const Faq = lazy(() => import("./pages/Info").then((m) => ({ default: m.Faq })));
const Guide = lazy(() => import("./pages/Info").then((m) => ({ default: m.Guide })));
const Guarantee = lazy(() => import("./pages/Info").then((m) => ({ default: m.Guarantee })));
const Rules = lazy(() => import("./pages/Info").then((m) => ({ default: m.Rules })));
const NotFound = lazy(() => import("./pages/NotFound").then((m) => ({ default: m.NotFound })));
const Install = lazy(() => import("./pages/Install").then((m) => ({ default: m.Install })));
const Admin = lazy(() => import("./pages/admin/Admin").then((m) => ({ default: m.Admin })));
import { Branding } from "./components/Branding";

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    // لینک‌هایی مثل «/rules#cancel» باید تا بخش موردنظر اسکرول شوند؛
    // پیش‌تر همیشه به بالای صفحه برمی‌گشتیم و لنگر نادیده می‌ماند.
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const timer = window.setTimeout(() => {
        const target = id ? document.getElementById(id) : null;
        if (target) {
          target.scrollIntoView({ block: "start", behavior: "smooth" });
        } else {
          window.scrollTo({ top: 0 });
        }
      }, 80);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, search, hash]);
  return null;
}

function HostIndex() {
  const { mode } = useStore();
  return mode === "host" ? <HostDashboard /> : <Host />;
}

function AccountRoute() {
  const { mode } = useStore();
  return mode === "host" ? <HostAccount /> : <Account />;
}

export default function App() {
  const { pathname } = useLocation();
  const { mode } = useStore();
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  // پنل میزبان فقط در مسیرهای خودش (‎/host و ‎/account) جای سربرگ و فوتر عمومی را می‌گیرد.
  // صفحات عمومی مثل خانه، جست‌وجو و ویلا همیشه سربرگ، لوگو و فوتر خودشان را دارند؛
  // وگرنه کاربری که یک‌بار حالت «میزبان» را انتخاب کرده، صفحهٔ اصلی را بدون لوگو می‌دید.
  const hostArea = /^\/(host|account)(\/|$)/.test(pathname);
  const hostPanel = mode === "host" && hostArea && !isAdmin;

  return (
    <>
      <a href="#main-content" className="skip-link">
        پرش به محتوای اصلی
      </a>
      <Seo />
      <ScrollToTop />
      <Branding />
      {!isAdmin && !hostPanel && <Header />}
      <main id="main-content">
        <Suspense fallback={<div className="container page-pad" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/villa/:id" element={<VillaPage />} />
          <Route path="/booking/:id" element={<Checkout />} />
          <Route path="/confirmation/:code" element={<Confirmation />} />
          <Route path="/trips" element={<Trips />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/host" element={<HostIndex />} />
          <Route path="/host/listings" element={<HostListings />} />
          <Route path="/host/new" element={<HostNew />} />
          <Route path="/host/listings/:id/edit" element={<HostListingEdit />} />
          <Route path="/host/calendar" element={<HostCalendar />} />
          <Route path="/host/finance" element={<HostFinance />} />
          <Route path="/host/requests" element={<HostRequests />} />
          <Route path="/host/reservations" element={<HostReservations />} />
          <Route path="/account" element={<AccountRoute />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/support" element={<Support />} />
          <Route path="/magazine" element={<Magazine />} />
          <Route path="/magazine/:key" element={<MagazineArticle />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/app" element={<Install />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/about" element={<About />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/guide" element={<Guide />} />
          <Route path="/guarantee" element={<Guarantee />} />
          <Route path="/rules" element={<Rules />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </main>
      {!isAdmin && !hostPanel && <Footer />}
    </>
  );
}
