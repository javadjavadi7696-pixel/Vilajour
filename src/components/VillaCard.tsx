import { Link } from "react-router-dom";
import type { MouseEvent } from "react";
import type { Villa } from "../data/villas";
import { useStore } from "../lib/store";
import { faDigits, pricePerNight, toFa } from "../lib/format";
import { Icon } from "./Icons";
import { SmartImage } from "./SmartImage";

/** متن‌هایی که پنل می‌تواند جای متن واقعی کارت بگذارد؛ خالی یعنی متن اصلی ویلا. */
export type VillaCardLabels = { name?: string; meta?: string; rating?: string };

const MAX_TILT = 9;

export function VillaCard({ villa, labels }: { villa: Villa; labels?: VillaCardLabels }) {
  const { favorites, toggleFavorite } = useStore();
  const liked = favorites.includes(villa.id);
  const perNight = pricePerNight(villa.price, villa.discount);
  const name = labels?.name?.trim() || villa.name;
  const meta = labels?.meta?.trim() || "";

  function handleMove(event: MouseEvent<HTMLElement>) {
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--ry", `${px * MAX_TILT}deg`);
    el.style.setProperty("--rx", `${-py * MAX_TILT}deg`);
    el.style.setProperty("--gx", `${(px + 0.5) * 100}%`);
    el.style.setProperty("--gy", `${(py + 0.5) * 100}%`);
  }

  function resetTilt(event: MouseEvent<HTMLElement>) {
    const el = event.currentTarget;
    el.style.removeProperty("--ry");
    el.style.removeProperty("--rx");
  }

  return (
    <article className="rail-item">
      <article className="card" onMouseMove={handleMove} onMouseLeave={resetTilt}>
        <div className="card-badges">
          {villa.plus && (
            <span className="badge badge-gold">
              <Icon name="sparkle" size={11} filled /> ممتاز
            </span>
          )}
          {villa.instantBooking && (
            <span className="badge badge-instant">
              <Icon name="bolt" size={11} filled /> رزرو فوری
            </span>
          )}
        </div>

        <Link to={`/villa/${villa.id}`} className="card-media" aria-label={name}>
          <SmartImage
            src={villa.images[0]}
            alt={name}
            width={640}
            height={480}
            sizes="(max-width: 700px) 92vw, 380px"
            loading="lazy"
            decoding="async"
          />
          <span className="card-sheen" aria-hidden="true" />
          <span className="card-price-overlay">
            {villa.discount ? (
              <span className="price-row">
                <span className="price-old">{faDigits(villa.price.toLocaleString("en-US"))}</span>
                <span className="discount-chip">{faDigits(villa.discount)}٪</span>
              </span>
            ) : null}
            <span className="price-now">
              <small>از</small> {faDigits(perNight.toLocaleString("en-US"))} <small>تومان</small>
            </span>
          </span>
        </Link>

        <button
          type="button"
          className={`fav-btn ${liked ? "active" : ""}`}
          aria-label={liked ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
          aria-pressed={liked}
          onClick={() => toggleFavorite(villa.id)}
        >
          <Icon name="heart" size={17} filled={liked} />
        </button>

        <div className="card-body">
          <Link to={`/villa/${villa.id}`} className="card-title">
            {name}
          </Link>
          <span className="card-specs">
            {meta || (
              <>
                {villa.bedrooms > 0 ? `${toFa(villa.bedrooms)} خواب` : "بدون خواب"}
                <span className="dot" />
                {toFa(villa.size)} متر
                <span className="dot" />
                تا {toFa(villa.capacity)} مهمان
              </>
            )}
          </span>
        </div>
      </article>
    </article>
  );
}
