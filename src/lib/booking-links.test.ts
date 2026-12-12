import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bookingButtonLabel,
  buildBookingUrl,
  buildPeerBookingLinks,
} from "./booking-links";

test("ctrip lands on Trip.com fare list without login wall homepage", () => {
  const one = buildBookingUrl({
    source: "ctrip",
    origin: "PEK",
    destination: "SHA",
    departDate: "2026-12-20",
  });
  assert.match(one, /trip\.com\/flights\/showfarefirst/);
  assert.match(one, /dcity=bjs/);
  assert.match(one, /acity=sha/);
  assert.match(one, /triptype=ow/);
  assert.match(one, /ddate=2026-12-20/);

  const round = buildBookingUrl({
    source: "ctrip",
    origin: "PEK",
    destination: "NRT",
    departDate: "2026-12-20",
    returnDate: "2026-12-27",
  });
  assert.match(round, /triptype=rt/);
  assert.match(round, /rdate=2026-12-27/);
  assert.match(round, /acity=tyo/);
});

test("qunar and fliggy use web fare aggregators", () => {
  const q = buildBookingUrl({
    source: "qunar",
    origin: "PEK",
    destination: "SHA",
    departDate: "2026-12-20",
  });
  assert.match(q, /google\.com\/travel\/flights/);

  const f = buildBookingUrl({
    source: "fliggy",
    origin: "PEK",
    destination: "SHA",
    departDate: "2026-12-20",
    returnDate: "2026-12-25",
  });
  assert.match(f, /kayak\.com\/flights\/PEK-SHA\/2026-12-20\/2026-12-25/);
});

test("skyscanner uses net dayview list", () => {
  const u = buildBookingUrl({
    source: "skyscanner",
    origin: "PVG",
    destination: "NRT",
    departDate: "2026-12-20",
  });
  assert.match(u, /skyscanner\.net\/transport\/flights\/pvg\/nrt\/261220/);
});

test("peer links and button labels", () => {
  const peers = buildPeerBookingLinks({
    origin: "PEK",
    destination: "SHA",
    departDate: "2026-12-20",
    exclude: "ctrip",
  });
  assert.ok(!peers.some((p) => p.id === "trip"));
  assert.ok(peers.some((p) => p.label === "Google航班"));
  assert.equal(bookingButtonLabel("ctrip", "携程"), "打开 Trip.com 报价");
});
