export type HostListingStatus = "draft" | "active" | "inactive" | "pending" | "defect";

export type HostListing = {
  id: string;
  title: string;
  city: string;
  status: HostListingStatus;
  updatedAt: string;
};

export const HOST_LISTING_STATUS_LABEL: Record<HostListingStatus, string> = {
  draft: "پیش نویس",
  active: "فعال",
  inactive: "غیرفعال",
  pending: "در انتظار تایید",
  defect: "دارای نقص",
};

/** اقامتگاه‌های میزبان (نمایشی؛ مثل سایر داده‌های سایت روی خود دستگاه می‌مانند) */
export const HOST_LISTINGS: HostListing[] = [
  {
    id: "۲۵۳۳۹۹۱",
    title: "امامی",
    city: "دزفول",
    status: "draft",
    updatedAt: "۱۴۰۵/۹/۴ ۷:۴۹",
  },
];
