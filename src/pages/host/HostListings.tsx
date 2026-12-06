import { useState } from "react";
import { Link } from "react-router-dom";
import { HostShell, HostTabs, HostEmpty } from "../../components/HostShell";
import { HostAuthGate } from "../../components/HostAuthGate";
import { Icon } from "../../components/Icons";
import { ApiError, apiPost } from "../../lib/api";
import { HOST_STATUS_LABEL, useHostOverview } from "../../lib/hostData";
import type { HostListing } from "../../lib/hostData";
import { faDigits, money } from "../../lib/format";

const TABS = [
  { id: "all", label: "همه" },
  { id: "active", label: "فعال" },
  { id: "inactive", label: "غیرفعال" },
  { id: "pending", label: "در انتظار تایید" },
  { id: "defect", label: "دارای نقص" },
  { id: "draft", label: "پیش‌نویس" },
];

export function HostListings() {
  const [tab, setTab] = useState("all");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const { data, loading, user, refresh } = useHostOverview();

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 2600);
  };

  const toggleStatus = async (listing: HostListing) => {
    const next = listing.status === "active" ? "inactive" : "active";
    setBusy(listing.id);
    try {
      await apiPost("host_villa_status", { id: listing.id, status: next });
      await refresh();
      flash(next === "active" ? "اقامتگاه فعال شد." : "اقامتگاه غیرفعال شد و از سایت برداشته شد.");
    } catch (error) {
      flash(error instanceof ApiError ? error.message : "تغییر وضعیت اقامتگاه انجام نشد.");
    } finally {
      setBusy("");
    }
  };

  const removeListing = async (listing: HostListing) => {
    if (!window.confirm("این اقامتگاه برای همیشه حذف شود؟ این کار قابل بازگشت نیست.")) return;
    setBusy(listing.id);
    try {
      await apiPost("host_villa_delete", { id: listing.id });
      await refresh();
      flash("اقامتگاه حذف شد.");
    } catch (error) {
      flash(error instanceof ApiError ? error.message : "حذف اقامتگاه انجام نشد.");
    } finally {
      setBusy("");
    }
  };

  const list = data.listings.filter((l) => tab === "all" || l.status === tab);

  return (
    <HostShell
      title="اقامتگاه‌های من"
      active="listings"
      action={
        <Link to="/host/new" className="hp-add">
          افزودن اقامتگاه جدید
        </Link>
      }
      tabs={<HostTabs tabs={TABS} value={tab} onChange={setTab} />}
    >
      {notice && <p className="hp-toast">{notice}</p>}

      {!user ? (
        <HostAuthGate
          title="اقامتگاه‌های شما"
          text="برای دیدن اقامتگاه‌هایی که ثبت کرده‌اید وارد حساب کاربری شوید."
        />
      ) : (
        <>
          <div className="hp-guest-card">
            <span className="hp-guest-label">
              <Icon name="info" size={19} />
              کارت مهمان
            </span>
            <button
              type="button"
              className="hp-guest-dl"
              onClick={() => flash("کارت مهمان پس از تأیید اقامتگاه قابل دانلود می‌شود.")}
            >
              دانلود کارت مهمان
            </button>
          </div>

          {loading ? (
            <p className="hp-sec-desc">در حال دریافت اقامتگاه‌ها…</p>
          ) : list.length === 0 ? (
            <HostEmpty text={data.listings.length === 0 ? "هنوز اقامتگاهی ثبت نکرده‌اید" : "در این بخش اقامتگاهی ندارید"} />
          ) : (
            <div className="hp-listing-list">
              {list.map((l) => (
                <article className="hp-list-card" key={l.id}>
                  <div className="hp-pin-wrap">
                    {l.image ? <img src={l.image} alt={l.title} /> : <Icon name="pin" size={68} className="hp-pin-icon" />}
                    <span className={`hp-pin-badge is-${l.status}`}>{HOST_STATUS_LABEL[l.status] ?? l.status}</span>
                  </div>
                  <div className="hp-list-info">
                    <h3>{l.title}</h3>
                    <p>
                      {l.city} · {money(l.price)} / شب
                    </p>
                    <p>شناسه اقامتگاه: {l.id}</p>
                    {l.status === "pending" && <p className="hp-list-note">پس از تأیید کارشناس ویلاجور در سایت منتشر می‌شود.</p>}
                    <div className="hp-list-actions">
                      <Link to={`/host/listings/${l.id}/edit`} className="btn btn-outline btn-sm">
                        ویرایش
                      </Link>
                      {(l.status === "active" || l.status === "inactive") && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={busy === l.id}
                          onClick={() => void toggleStatus(l)}
                        >
                          {l.status === "active" ? "غیرفعال کردن" : "فعال کردن"}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm hp-danger"
                        disabled={busy === l.id}
                        onClick={() => void removeListing(l)}
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          <p className="hp-count-note">تعداد: {faDigits(list.length)}</p>
        </>
      )}
    </HostShell>
  );
}
