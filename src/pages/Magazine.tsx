import { Helmet } from "react-helmet-async";
import { Link, useParams } from "react-router-dom";
import { Icon } from "../components/Icons";
import { useData } from "../lib/data";
import { MAGAZINE, magazineArticle, magazinePath } from "../data/magazine";

function MagazineShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container page-pad mag-page">
      <nav className="mag-crumb" aria-label="مسیر صفحه">
        <Link to="/">صفحه اصلی</Link>
        <span aria-hidden="true">›</span>
        <Link to="/magazine">مجله ویلاجور</Link>
      </nav>
      {children}
    </div>
  );
}

export function Magazine() {
  const { articles } = useData();

  return (
    <MagazineShell>
      <Helmet>
        <title>مجله ویلاجور | راهنمای سفر و اقامت</title>
        <meta
          name="description"
          content="مقاله‌های ویلاجور دربارهٔ سفر، اقامتگاه و انتخاب ویلا و کلبه در ایران؛ راهنماهای کوتاه و کاربردی برای سفر بعدی شما."
        />
      </Helmet>

      <header className="mag-list-head">
        <span className="mag-kicker">مجله</span>
        <h1 className="section-title">راهنمای سفر و اقامت</h1>
        <p className="section-sub">
          تجربه‌ها و نکته‌هایی که پیش از رزرو اقامتگاه به کارتان می‌آید؛ از انتخاب کلبهٔ جنگلی تا سفر پاییزی به کویر.
        </p>
      </header>

      {articles.length === 0 ? (
        <div className="empty-state">
          <p>هنوز مقاله‌ای منتشر نشده است؛ به‌زودی راهنماهای تازه اضافه می‌شود.</p>
          <Link to="/search" className="btn btn-primary btn-sm">
            جست‌وجوی اقامتگاه
          </Link>
        </div>
      ) : (
        <div className="mag-list">
          {articles.map((article, index) => (
            <Link
              key={`${article.title}-${index}`}
              to={magazinePath(article.title, index)}
              className="mag-card mag-list-card"
            >
              <img src={article.image} alt={article.title} loading="lazy" />
              <div className="mag-body">
                <span className="mag-tag">{article.tag}</span>
                <h2 className="mag-title">{article.title}</h2>
                <span className="mag-author">
                  <span>{article.author.charAt(0)}</span>
                  {`${article.author} · ${article.readTime} مطالعه`}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </MagazineShell>
  );
}

function MissingArticle() {
  return (
    <div className="empty-state">
      <h1 className="notfound-title">این مقاله پیدا نشد</h1>
      <p className="notfound-text">ممکن است نشانی عوض شده باشد یا مقاله هنوز منتشر نشده باشد.</p>
      <Link to="/magazine" className="btn btn-primary btn-sm">
        بازگشت به مجله
      </Link>
    </div>
  );
}

export function MagazineArticlePage() {
  const { key = "" } = useParams();
  const { articles } = useData();

  const bySlug = MAGAZINE.find((item) => item.slug === key);
  const index = bySlug
    ? articles.findIndex((article) => article.title.trim() === bySlug.title.trim())
    : /^\d+$/.test(key)
      ? Number(key)
      : -1;
  const article = index >= 0 ? articles[index] : undefined;

  if (!article) {
    return (
      <MagazineShell>
        <MissingArticle />
      </MagazineShell>
    );
  }

  const body = magazineArticle(article.title);
  const related = MAGAZINE.filter((item) => item.slug !== body?.slug).slice(0, 2);

  return (
    <MagazineShell>
      <Helmet>
        <title>{`${article.title} | مجله ویلاجور`}</title>
        <meta name="description" content={body?.lead ?? article.title} />
        <meta property="og:type" content="article" />
        <link rel="canonical" href={`${window.location.origin}/magazine/${key}`} />
        <meta property="og:url" content={`${window.location.origin}/magazine/${key}`} />
        <meta property="og:title" content={article.title} />
        <meta property="og:description" content={body?.lead ?? article.title} />
        <meta property="og:image" content={article.image} />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: article.title,
            description: body?.lead ?? article.title,
            image: article.image,
            inLanguage: "fa-IR",
            author: { "@type": "Person", name: article.author },
            publisher: { "@type": "Organization", name: "ویلاجور", url: window.location.origin },
            mainEntityOfPage: `${window.location.origin}/magazine/${key}`,
            articleSection: article.tag,
          })}
        </script>
      </Helmet>

      <article className="mag-article">
        <header className="mag-article-head">
          <span className="mag-kicker">{article.tag}</span>
          <h1>{article.title}</h1>
          <p className="mag-article-meta">
            <span>{article.author}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readTime} مطالعه</span>
          </p>
        </header>

        <img className="mag-hero" src={article.image} alt={article.title} />

        {body ? (
          <>
            <p className="mag-lead">{body.lead}</p>
            {body.sections.map((section) => (
              <section className="mag-section" key={section.heading}>
                <h2>{section.heading}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                ))}
              </section>
            ))}
          </>
        ) : (
          <p className="mag-lead">
            متن کامل این مقاله در حال آماده‌سازی است. تا آن موقع می‌توانید اقامتگاه‌های مناسب سفرتان را در ویلاجور
            ببینید.
          </p>
        )}

        <div className="mag-cta">
          <div>
            <strong>دنبال اقامتگاه برای این سفر هستید؟</strong>
            <span>ویلا، کلبه و سوئیت با قیمت شفاف و میزبان تأییدشده.</span>
          </div>
          <Link to="/search" className="btn btn-primary btn-sm">
            <Icon name="search" size={15} /> جست‌وجو
          </Link>
        </div>
      </article>

      {related.length > 0 && (
        <section className="mag-related">
          <h2>مقاله‌های دیگر</h2>
          <div className="mag-related-list">
            {related.map((item) => (
              <Link key={item.slug} to={`/magazine/${item.slug}`} className="mag-related-item">
                <span className="mag-tag">{item.title.split("؛")[0]}</span>
                <strong>{item.title}</strong>
              </Link>
            ))}
          </div>
        </section>
      )}
    </MagazineShell>
  );
}
