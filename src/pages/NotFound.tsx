import { Link, useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Icon } from "../components/Icons";

export function NotFound() {
  const { pathname } = useLocation();

  return (
    <div className="container page-pad">
      <Helmet>
        <title>صفحه پیدا نشد | ویلاجور</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="empty-state notfound">
        <span className="notfound-code" aria-hidden="true">
          ۴۰۴
        </span>
        <h1 className="notfound-title">این صفحه پیدا نشد</h1>
        <p className="notfound-text">
          آدرسی که باز کرده‌اید وجود ندارد یا جابه‌جا شده است. می‌توانید از صفحهٔ اصلی یا جست‌وجو
          ادامه دهید.
        </p>
        <p className="notfound-path" dir="ltr">
          {pathname}
        </p>
        <div className="notfound-actions">
          <Link to="/" className="btn btn-primary">
            <Icon name="home" size={16} /> صفحهٔ اصلی
          </Link>
          <Link to="/search" className="btn btn-outline">
            <Icon name="search" size={16} /> جست‌وجوی اقامتگاه
          </Link>
        </div>
      </div>
    </div>
  );
}
