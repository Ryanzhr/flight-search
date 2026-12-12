import assert from "node:assert/strict";
import { test } from "node:test";
import { buildBookingUrl, buildPeerBookingLinks } from "./booking-links";

test("ctrip oneway and roundtrip urls", () => {
  const one = buildBookingUrl({
    source: "ctrip",
    origin: "PEK",
    destination: "SHA",
    departDate: "2026-12-20",
  });
  assert.match(one, /ctrip\.com/);
  assert.match(one, /oneway-PEK-SHA/);
  assert.match(one, /depdate=2026-12-20/);

  const round = buildBookingUrl({
    source: "ctrip",
    origin: "PEK",
    destination: "NRT",
    departDate: "2026-12-20",
    returnDate: "2026-12-27",
  });
  assert.match(round, /round-PEK-NRT/);
  assert.match(round, /2026-12-27/);
});

test("peer links exclude current source", () => {
  const peers = buildPeerBookingLinks({
    origin: "PEK",
    destination: "SHA",
    departDate: "2026-12-20",
    exclude: "qunar",
  });
  assert.ok(peers.every((p) => p.id !== "qunar"));
  assert.ok(peers.some((p) => p.id === "ctrip"));
  assert.ok(peers.every((p) => p.url.startsWith("http")));
});
