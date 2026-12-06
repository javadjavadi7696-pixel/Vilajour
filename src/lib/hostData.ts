import { useCallback, useEffect, useState } from "react";
import { apiGet } from "./api";
import { useStore } from "./store";

export type HostListingStatus = "draft" | "active" | "inactive" | "pending" | "defect";

export const HOST_STATUS_LABEL: Record<string, string> = {
  draft: "پیش‌نویس",
  active: "فعال",
  inactive: "غیرفعال",
  pending: "در انتظار تأیید",
  defect: "دارای نقص",
};

export type HostListing = {
  id: string;
  title: string;
  city: string;
  status: HostListingStatus;
  image: string;
  price: number;
  discount: number;
  updatedAt: string;
};

export type HostBooking = {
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
  name: string;
  phone: string;
  note?: string;
  status: "pending" | "confirmed" | "cancelled";
  cancelReason?: string;
  cancellationPolicy?: string;
  refundAmount?: number;
  refundPercent?: number;
  cancelledBy?: "guest" | "host";
  payment?: "onsite" | "transfer" | "online";
  createdAt: string;
  /** کل اجاره‌بها که به میزبان تعلق دارد */
  rent?: number;
  /** کارمزد ۷٪ ویلاجور که مهمان پرداخت می‌کند */
  commission?: number;
  commissionStatus?: "unpaid" | "awaiting" | "paid";
  /** مبلغ قابل تسویه به میزبان (کل اجاره‌بها) */
  payout?: number;
};

export type HostStats = {
  income: number;
  commission: number;
  commissionPending: number;
  commissionPaid: number;
  netIncome: number;
  commissionRate: number;
  total: number;
  confirmed: number;
  cancelled: number;
  pending: number;
  activeListings: number;
  pendingListings: number;
  listings: number;
};

export type HostOverview = {
  listings: HostListing[];
  requests: HostBooking[];
  reservations: HostBooking[];
  cancelled: HostBooking[];
  blocks: Record<string, string[]>;
  rates: Record<string, Record<string, number>>;
  stats: HostStats;
};

const EMPTY: HostOverview = {
  listings: [],
  requests: [],
  reservations: [],
  cancelled: [],
  blocks: {},
  rates: {},
  stats: {
    income: 0,
    commission: 0,
    commissionPending: 0,
    commissionPaid: 0,
    netIncome: 0,
    commissionRate: 0.07,
    total: 0,
    confirmed: 0,
    cancelled: 0,
    pending: 0,
    activeListings: 0,
    pendingListings: 0,
    listings: 0,
  },
};

/** دادهٔ پنل میزبان را از سرور می‌خواند و امکان تازه‌سازی می‌دهد. */
export function useHostOverview() {
  const { user, authReady } = useStore();
  const [data, setData] = useState<HostOverview>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const result = await apiGet<HostOverview>("host_overview");
      setData({
        listings: result.listings ?? [],
        requests: result.requests ?? [],
        reservations: result.reservations ?? [],
        cancelled: result.cancelled ?? [],
        blocks: result.blocks ?? {},
        rates: result.rates ?? {},
        stats: { ...EMPTY.stats, ...(result.stats ?? {}) },
      });
      setError("");
    } catch {
      setError("دریافت اطلاعات پنل میزبان ممکن نشد؛ دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setLoading(false);
      setData(EMPTY);
      return;
    }
    void refresh();
  }, [authReady, user, refresh]);

  return { data, loading, error, refresh, user };
}

/** فهرست تاریخ‌های بین دو روز (به‌صورت YYYY-MM-DD) */
export function datesBetween(from: string, to: string): string[] {
  if (!from || !to) return [];
  const start = new Date(`${from}T12:00:00Z`);
  const end = new Date(`${to}T12:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return [];
  const list: string[] = [];
  for (let d = start; d <= end; d = new Date(d.getTime() + 86_400_000)) {
    list.push(d.toISOString().slice(0, 10));
  }
  return list;
}
