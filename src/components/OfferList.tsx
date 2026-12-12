"use client";

import {
  bookingButtonLabel,
  buildPeerBookingLinks,
} from "@/lib/booking-links";
import type { FlightSegment, RankedOffer } from "@/lib/types";
import { Sparkline } from "./Sparkline";
import { ValueMeter } from "./ValueMeter";

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Shanghai",
  });
}

function fmtDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h ${m}m`;
}

function LegSummary({
  label,
  segments,
}: {
  label: string;
  segments: FlightSegment[];
}) {
  const first = segments[0];
  const last = segments[segments.length - 1];
  const stops = Math.max(0, segments.length - 1);
  const duration = segments.reduce((s, x) => s + x.durationMin, 0);
  return (
    <div className="mb-2">
      <div className="mb-0.5 text-[11px] tracking-wide text-skyline-600">
        {label}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-xl text-ink-900">
          {fmtTime(first.departAt)}
          <span className="mx-2 text-ink-700/40">→</span>
          {fmtTime(last.arriveAt)}
        </span>
        <span className="text-sm text-ink-700/60">
          {fmtDuration(duration)} · {stops === 0 ? "直飞" : `${stops} 次中转`} ·{" "}
          {first.origin}–{last.destination}
        </span>
      </div>
      <p className="text-sm text-ink-800">
        {first.airlineName} {segments.map((s) => s.flightNo).join(" + ")}
      </p>
    </div>
  );
}

export function OfferList({
  offers,
  onAlert,
  query,
}: {
  offers: RankedOffer[];
  onAlert: (offer: RankedOffer) => void;
  query: {
    origin: string;
    destination: string;
    departDate: string;
    returnDate?: string;
    adults?: number;
  };
}) {
  if (!offers.length) {
    return (
      <p className="py-16 text-center text-ink-700/70">暂无结果，换个日期试试。</p>
    );
  }

  return (
    <ul className="divide-y divide-ink-900/8">
      {offers.map((offer, idx) => {
        const peers = buildPeerBookingLinks({
          origin: query.origin,
          destination: query.destination,
          departDate: query.departDate,
          returnDate: query.returnDate,
          adults: query.adults,
          airline: offer.rawAirline,
          exclude: offer.source,
        });

        return (
          <li
            key={offer.id}
            className="grid gap-4 py-6 transition hover:bg-white/60 md:grid-cols-[88px_1.5fr_1fr_160px] md:items-start"
            style={{ animationDelay: `${Math.min(idx, 8) * 40}ms` }}
          >
            <ValueMeter score={offer.value.total} />

            <div>
              {offer.tripType === "roundtrip" && offer.returnSegments ? (
                <>
                  <LegSummary label="去程" segments={offer.segments} />
                  <LegSummary label="返程" segments={offer.returnSegments} />
                </>
              ) : (
                <LegSummary label="单程" segments={offer.segments} />
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                {offer.tripType === "roundtrip" && (
                  <span className="text-xs tracking-wide text-amber-500 underline decoration-amber-300/50 underline-offset-4">
                    往返
                  </span>
                )}
                {offer.badges.map((b) => (
                  <span
                    key={b}
                    className="text-xs tracking-wide text-skyline-600 underline decoration-skyline-300/60 underline-offset-4"
                  >
                    {b}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-700/65">
                {offer.value.reasons.slice(0, 2).join(" · ")}
              </p>
            </div>

            <div className="text-sm text-ink-700/75">
              <div className="mb-1 flex items-center justify-between gap-3">
                <span>有效成本</span>
                <strong className="text-ink-900">
                  ¥{offer.value.effectiveCostCny.toLocaleString("zh-CN")}
                </strong>
              </div>
              <div className="mb-1 flex items-center justify-between gap-3">
                <span>历史分位</span>
                <span>低于 {100 - offer.priceVsHistoryPct}% 观测</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-skyline-600">
                <Sparkline values={offer.sparkline} />
                <span className="text-[11px]">近窗波动</span>
              </div>
              <p className="mt-2 text-[11px] text-ink-700/50">
                行李 {offer.baggageKg}kg
                {offer.refundable ? " · 可退" : " · 限制退票"}
                {offer.changeable ? " · 可改期" : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="text-[11px] text-ink-700/45">免登录网页比价</span>
                {peers.map((p) => (
                  <a
                    key={p.id}
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-skyline-600 underline underline-offset-2 hover:text-ink-900"
                  >
                    {p.label}
                  </a>
                ))}
              </div>
            </div>

            <div className="text-right">
              <div className="font-display text-3xl text-ink-900">
                ¥{offer.priceCny.toLocaleString("zh-CN")}
              </div>
              {offer.tripType === "roundtrip" && (
                <div className="text-[11px] text-ink-700/50">往返总价</div>
              )}
              <p className="mt-1 text-[11px] text-ink-700/45">
                样本参考 · {offer.sourceLabel}
              </p>
              <a
                href={offer.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex w-full items-center justify-center bg-ink-900 px-3 py-2.5 text-sm font-medium text-foam transition hover:bg-skyline-600"
              >
                {bookingButtonLabel(offer.source, offer.sourceLabel)}
              </a>
              <p className="mt-1.5 text-[10px] leading-snug text-ink-700/40">
                跳转网页报价列表，无需扫码/登录即可看航班与价格
              </p>
              <button
                type="button"
                onClick={() => onAlert(offer)}
                className="mt-2 text-xs tracking-wide text-skyline-600 underline underline-offset-4 hover:text-ink-900"
              >
                低于此价提醒
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
