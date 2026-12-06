import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/Icons";
import { useStore } from "../lib/store";
import { useData } from "../lib/data";
import { apiGet } from "../lib/api";
import { faDate } from "../lib/date";
import { faDigits } from "../lib/format";

type MyReview = {
  id: string;
  villaId: string;
  rating: number;
  text: string;
  createdAt: string;
};

export function Reviews() {
  const { bookings, user } = useStore();
  const { villas } = useData();
  const [reviews, setReviews] = useState<MyReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setReviews([]);
      return;
    }
    let alive = true;
    apiGet<{ reviews: MyReview[] }>("my_reviews")
      .then((result) => {
        if (alive) setReviews(Array.isArray(result.reviews) ? result.reviews : []);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [user]);

  return (
    <div className="container page-pad">
      <div className="section-head">
        <div>
          <h1 className="section-title">نظرات من</h1>
          <p className="section-sub">نظراتی که درباره اقامتگاه‌ها ثبت کرده‌اید</p>
        </div>
      </div>

      {loading ? (
        <p className="panel-hint">در حال دریافت نظرات…</p>
      ) : reviews.length === 0 ? (
        <div className="empty-state">
          <Icon name="chat" size={30} />
          <h3>هنوز نظری ثبت نکرده‌اید</h3>
          <p>
            {user
              ? "پس از رزرو اقامتگاه، از بخش نظرات همان صفحه می‌توانید تجربه‌تان را ثبت کنید."
              : "برای ثبت نظر و مشاهدهٔ نظراتتان وارد حساب کاربری شوید."}
          </p>
          <Link to={bookings.length ? "/trips" : "/search"} className="btn btn-primary">
            {bookings.length ? "مشاهده سفرهای من" : "جست‌وجوی اقامتگاه"}
          </Link>
        </div>
      ) : (
        <div className="my-reviews">
          {reviews.map((review) => {
            const villa = villas.find((v) => v.id === review.villaId);
            return (
              <article key={review.id} className="review my-review">
                <div className="review-top">
                  <div>
                    <strong>{villa?.name ?? "اقامتگاه"}</strong>
                    <span className="review-date">
                      {villa ? `${villa.city} · ` : ""}
                      {faDate(review.createdAt, "D MMMM YYYY")}
                    </span>
                  </div>
                  <span className="review-stars">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Icon key={i} name="star" size={13} filled />
                    ))}
                    <span className="review-score">{faDigits(review.rating)}</span>
                  </span>
                </div>
                <p>{review.text}</p>
                {villa && (
                  <Link to={`/villa/${villa.id}`} className="count-link">
                    مشاهده اقامتگاه <Icon name="chevronLeft" size={14} />
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
