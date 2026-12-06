import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Icon } from "./Icons";
import { useData } from "../lib/data";

/* مرکز نقشه: دزفول */
const CENTER: L.LatLngTuple = [32.3806, 48.4058];

/* پین سفارشی تا به تصویر آیکون پیش‌فرض Leaflet نیاز نباشد */
const pin = L.divIcon({
  className: "map-pin-leaflet",
  html: '<span class="map-pin-leaflet__dot"></span>',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  popupAnchor: [0, -14],
});

/** نقشهٔ واقعی اقامتگاه‌های دوروبر (OpenStreetMap) */
export function NearbyMap() {
  const host = useRef<HTMLDivElement>(null);
  const { map: mapSettings } = useData().settings;
  const zoom = Math.min(19, Math.max(2, Math.round(Number(mapSettings.zoom) || 13)));

  useEffect(() => {
    if (!host.current) return;

    const map = L.map(host.current, {
      center: CENTER,
      zoom,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
    }).addTo(map);

    L.marker(CENTER, { icon: pin, title: "ویلاجور" })
      .addTo(map)
      .bindPopup("اقامتگاه‌های ویلاجور در این محدوده");

    const resize = () => map.invalidateSize();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      map.remove();
    };
  }, [zoom]);

  return (
    <div className="map-illustration">
      <div ref={host} className="map-live" role="application" aria-label="نقشهٔ اقامتگاه‌های دوروبر" />
      <Link to="/search" className="map-btn">
        <Icon name="chevronLeft" size={14} /> {mapSettings.buttonText || "بزن بریم"}
      </Link>
    </div>
  );
}
