import type { FareSourceId, SearchQuery } from "./types";

/** Trip.com / 部分聚合器用「城市码」，同城多机场映射到城市 */
const CITY_CODE: Record<string, string> = {
  PEK: "bjs",
  PKX: "bjs",
  SHA: "sha",
  PVG: "sha",
  CTU: "ctu",
  TFU: "ctu",
  CAN: "can",
  SZX: "szx",
  HGH: "hgh",
  XIY: "sia",
  CKG: "ckg",
  WUH: "wuh",
  NKG: "nkg",
  XMN: "xmn",
  KMG: "kmg",
  HKG: "hkg",
  MFM: "mfm",
  TPE: "tpe",
  NRT: "tyo",
  HND: "tyo",
  ICN: "sel",
  BKK: "bkk",
  SIN: "sin",
  KUL: "kul",
  DXB: "dxb",
  LHR: "lon",
  CDG: "par",
  FRA: "fra",
  AMS: "ams",
  LAX: "lax",
  SFO: "sfo",
  JFK: "nyc",
  SEA: "sea",
  SYD: "syd",
};

/** 航司官网：带日期的检索页（非首页登录墙） */
const AIRLINE_SEARCH: Record<
  string,
  (o: string, d: string, dep: string, ret?: string) => string
> = {
  MU: (o, d, dep, ret) => {
    const type = ret ? "RT" : "OW";
    const retPart = ret ? `&returnDate=${ret}` : "";
    return `https://www.ceair.com/onlineShopping/#/flightSearch?type=${type}&departCity=${o}&arriveCity=${d}&departDate=${dep}${retPart}`;
  },
  CZ: (o, d, dep, ret) => {
    const seg2 = ret ? `|${d}|${o}|${ret}|1|0|0` : "";
    return `https://b2c.csair.com/B2C40/newTripsale/zh/index.html#/?segment1=${o}|${d}|${dep}|1|0|0${seg2}`;
  },
  CA: (o, d, dep, ret) =>
    googleFlightsUrl(o, d, dep, ret),
  HU: (o, d, dep, ret) =>
    googleFlightsUrl(o, d, dep, ret),
  "3U": (o, d, dep, ret) =>
    googleFlightsUrl(o, d, dep, ret),
  HO: (o, d, dep, ret) =>
    googleFlightsUrl(o, d, dep, ret),
  "9C": (o, d, dep, ret) =>
    googleFlightsUrl(o, d, dep, ret),
};

function yymmdd(date: string) {
  return date.replace(/-/g, "").slice(2);
}

function cityCode(airport: string) {
  const code = airport.toUpperCase();
  return (CITY_CODE[code] ?? code).toLowerCase();
}

function googleFlightsUrl(
  origin: string,
  destination: string,
  departDate: string,
  returnDate?: string,
) {
  const q = returnDate
    ? `Flights to ${destination} from ${origin} on ${departDate} through ${returnDate}`
    : `Flights to ${destination} from ${origin} on ${departDate}`;
  return `https://www.google.com/travel/flights?hl=zh-CN&curr=CNY&q=${encodeURIComponent(q)}`;
}

function tripComUrl(
  origin: string,
  destination: string,
  departDate: string,
  returnDate: string | undefined,
  adults: number,
) {
  const dcity = cityCode(origin);
  const acity = cityCode(destination);
  const triptype = returnDate ? "rt" : "ow";
  const rdate = returnDate ? `&rdate=${returnDate}` : "&rdate=";
  return `https://cn.trip.com/flights/showfarefirst?dcity=${dcity}&acity=${acity}&ddate=${departDate}${rdate}&triptype=${triptype}&class=y&quantity=${adults}&searchboxarg=t&nonstoponly=false&locale=zh-CN&curr=CNY`;
}

function kayakUrl(
  origin: string,
  destination: string,
  departDate: string,
  returnDate: string | undefined,
) {
  const path = returnDate
    ? `${origin}-${destination}/${departDate}/${returnDate}`
    : `${origin}-${destination}/${departDate}`;
  return `https://www.kayak.com/flights/${path}?sort=bestflight_a`;
}

function skyscannerUrl(
  origin: string,
  destination: string,
  departDate: string,
  returnDate: string | undefined,
  adults: number,
) {
  const o = origin.toLowerCase();
  const d = destination.toLowerCase();
  // 使用 .net 英文站，减少跳转 App/登录；直接进航班列表
  if (returnDate) {
    return `https://www.skyscanner.net/transport/flights/${o}/${d}/${yymmdd(departDate)}/${yymmdd(returnDate)}/?adultsv2=${adults}&cabinclass=economy&ref=home&rtn=1`;
  }
  return `https://www.skyscanner.net/transport/flights/${o}/${d}/${yymmdd(departDate)}/?adultsv2=${adults}&cabinclass=economy&ref=home&rtn=0`;
}

/**
 * 生成「免登录即可看航班与价格」的网页检索结果链接。
 * 国内 OTA App/登录墙严重时，改走 Trip.com / Google Flights / Kayak / Skyscanner 网页报价页。
 */
export function buildBookingUrl(opts: {
  source: FareSourceId;
  origin: string;
  destination: string;
  departDate: string;
  returnDate?: string;
  adults?: number;
  airline?: string;
}): string {
  const origin = opts.origin.toUpperCase();
  const destination = opts.destination.toUpperCase();
  const departDate = opts.departDate;
  const returnDate = opts.returnDate;
  const adults = opts.adults ?? 1;

  switch (opts.source) {
    case "ctrip":
      // 携程系网页：Trip.com 中文站 showfarefirst，直接出报价列表
      return tripComUrl(origin, destination, departDate, returnDate, adults);
    case "qunar":
      // 去哪儿 Web 常强制 App/登录 → Google 航班网页检索
      return googleFlightsUrl(origin, destination, departDate, returnDate);
    case "fliggy":
      // 飞猪 Web 常登录墙 → Kayak 网页列表
      return kayakUrl(origin, destination, departDate, returnDate);
    case "skyscanner":
      return skyscannerUrl(origin, destination, departDate, returnDate, adults);
    case "airline_direct": {
      const airline = opts.airline?.toUpperCase() ?? "";
      const builder = AIRLINE_SEARCH[airline];
      if (builder) return builder(origin, destination, departDate, returnDate);
      return googleFlightsUrl(origin, destination, departDate, returnDate);
    }
    case "amadeus":
    default:
      return googleFlightsUrl(origin, destination, departDate, returnDate);
  }
}

export function bookingButtonLabel(source: FareSourceId, sourceLabel: string) {
  switch (source) {
    case "ctrip":
      return "打开 Trip.com 报价";
    case "qunar":
      return "打开 Google 航班";
    case "fliggy":
      return "打开 Kayak 报价";
    case "skyscanner":
      return "打开 Skyscanner 报价";
    case "airline_direct":
      return "打开航司检索页";
    case "amadeus":
      return "打开 Google 航班";
    default:
      return `查看${sourceLabel}报价`;
  }
}

/** 免登录网页核对入口（名称与真实落地站一致） */
export function buildPeerBookingLinks(opts: {
  origin: string;
  destination: string;
  departDate: string;
  returnDate?: string;
  adults?: number;
  airline?: string;
  exclude?: FareSourceId;
}): Array<{ id: string; label: string; url: string }> {
  const origin = opts.origin.toUpperCase();
  const destination = opts.destination.toUpperCase();
  const adults = opts.adults ?? 1;
  const peers = [
    {
      id: "trip",
      label: "Trip.com",
      url: tripComUrl(origin, destination, opts.departDate, opts.returnDate, adults),
    },
    {
      id: "google",
      label: "Google航班",
      url: googleFlightsUrl(origin, destination, opts.departDate, opts.returnDate),
    },
    {
      id: "skyscanner",
      label: "Skyscanner",
      url: skyscannerUrl(origin, destination, opts.departDate, opts.returnDate, adults),
    },
    {
      id: "kayak",
      label: "Kayak",
      url: kayakUrl(origin, destination, opts.departDate, opts.returnDate),
    },
  ];
  // 若当前源已是同类落地站，去掉重复
  const excludeIds = new Set<string>();
  if (opts.exclude === "ctrip") excludeIds.add("trip");
  if (opts.exclude === "qunar" || opts.exclude === "amadeus")
    excludeIds.add("google");
  if (opts.exclude === "skyscanner") excludeIds.add("skyscanner");
  if (opts.exclude === "fliggy") excludeIds.add("kayak");
  return peers.filter((p) => !excludeIds.has(p.id));
}

export function attachBookingUrl(
  source: FareSourceId,
  query: SearchQuery,
  airline?: string,
): string {
  return buildBookingUrl({
    source,
    origin: query.origin,
    destination: query.destination,
    departDate: query.departDate,
    returnDate: query.returnDate,
    adults: query.adults,
    airline,
  });
}
