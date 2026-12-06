import { useEffect } from "react";
import { useData } from "../lib/data";
import { buildIconCss } from "../lib/iconStyle";
import { buildThemeCss } from "../lib/theme";

function shade(hex: string, amount: number): string {
  const value = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return hex;
  const num = parseInt(value, 16);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const r = clamp(((num >> 16) & 255) * amount);
  const g = clamp(((num >> 8) & 255) * amount);
  const b = clamp((num & 255) * amount);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

export function Branding() {
  const { settings } = useData();
  const colors = settings.colors;

  useEffect(() => {
    const root = document.documentElement;
    const primary = colors.primary || "#d81f26";
    const accent = colors.accent || "#f7c600";
    const dark = colors.dark || "#1c1c1c";
    const cream = colors.cream || "#faf8f3";

    root.style.setProperty("--red", primary);
    root.style.setProperty("--red-600", shade(primary, 0.82));
    root.style.setProperty("--red-header", primary);
    root.style.setProperty(
      "--header-grad",
      `linear-gradient(180deg, ${shade(primary, 1.08)} 0%, ${primary} 55%, ${shade(primary, 0.78)} 100%)`,
    );
    root.style.setProperty("--yellow", accent);
    root.style.setProperty("--yellow-600", shade(accent, 0.86));
    root.style.setProperty("--ink", dark);
    root.style.setProperty("--cream", cream);
    root.style.setProperty("--teal", colors.secondary || "#009688");

    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", accent);
  }, [colors]);

  useEffect(() => {
    let style = document.getElementById("vj-theme") as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement("style");
      style.id = "vj-theme";
      document.head.appendChild(style);
    }
    style.textContent = `${buildThemeCss(settings)}\n${buildIconCss(settings)}`;
  }, [settings]);

  return null;
}
