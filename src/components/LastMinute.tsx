import { useEffect, useMemo, useState } from "react";
import { useData } from "../lib/data";
import { homeOf } from "../lib/home";
import { faDigits, toFa } from "../lib/format";
import { Icon } from "./Icons";
import { Rail } from "./Rail";
import { VillaCard } from "./VillaCard";

function remaining() {
  const now = new Date();
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const ms = Math.max(0, end.getTime() - now.getTime());
  return {
    h: Math.floor(ms / 3_600_000),
    m: Math.floor((ms % 3_600_000) / 60_000),
    s: Math.floor((ms % 60_000) / 1000),
  };
}

const pad = (n: number) => faDigits(String(n).padStart(2, "0"));

export function LastMinute() {
  const { villas: VILLAS, settings } = useData();
  const texts = settings.lmd;
  const home = homeOf(settings);
  const lmd = home.lastMinute ?? {};
  const [left, setLeft] = useState(remaining);

  useEffect(() => {
    const id = window.setInterval(() => setLeft(remaining()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const list = useMemo(
    () =>
      [...VILLAS.filter((v) => v.discount)].sort(
        (a, b) => (b.discount ?? 0) - (a.discount ?? 0),
      ),
    [VILLAS],
  );

  const labels = {
    name: lmd.name?.text,
    meta: lmd.meta?.text,
  };

  return (
    <section className="container section home-sec home-sec-lmd">
      <div className="lmd-panel">
        <div className="lmd-head">
          <div>
            <h2 className="lmd-title">
              <Icon name="bolt" size={18} filled /> {lmd.title?.text || texts.title}
            </h2>
            <p className="lmd-sub">{lmd.sub?.text || texts.sub}</p>
          </div>

          <div className="lmd-timer" dir="ltr" aria-label="زمان باقی‌مانده تا پایان امروز">
            <b>{pad(left.h)}</b>
            <span className="lmd-sep">:</span>
            <b>{pad(left.m)}</b>
            <span className="lmd-sep">:</span>
            <b>{pad(left.s)}</b>
          </div>
        </div>

        <Rail label="ویلاهای لحظه آخری">
          {list.map((v) => (
            <VillaCard key={v.id} villa={v} labels={labels} />
          ))}
        </Rail>

        <span className="lmd-note">
          <Icon name="tag" size={13} /> {toFa(list.length)} {lmd.note?.text || texts.note}
        </span>
      </div>
    </section>
  );
}
