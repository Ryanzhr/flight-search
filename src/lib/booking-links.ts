import { getAirport } from "./airports";
import type { FareSourceId, SearchQuery } from "./types";

const AIRLINE_BOOKING: Record<string, string> = {
  CA: "https://www.airchina.com.cn/",
  MU: "https://www.ceair.com/",
  CZ: "https://www.csair.com/cn/",
  HU: "https://www.hnair.com/",
  "3U": "https://www.sichuanair.com/",
  HO: "https://www.juneyaoair.com/",
  "9C": "https://www.ch.com/",
  FM: "https://www.ceair.com/",
  CX: "https://www.cathaypacific.com/cx/sc_CN/book-a-trip/book-flights-and-more.html",
  SQ: "https://www.singaporeair.com/zh_CN/cn/home",
  NH: "https://www.ana.co.jp/zh/cn/",
  JL: "https://www.jal.co.jp/cn/zhcn/",
  KE: "https://www.koreanair.com/cn/zh",
  TG: "https://www.thaiairways.com/zh_CN/cn/",
  BA: "https://www.britishairways.com/",
  AF: "https://wwws.airfrance.com.cn/",
  LH: "https://www.lufthansa.com/cn/zh/homepage",
  KL: "https://www.klm.com.cn/",
  UA: "https://www.united.com/",
  AA: "https://www.aa.com/",
  DL: "https://zh.delta.com/",
};

function yymmdd(date: string) {
  return date.replace(/-/g, "").slice(2);
}

function isChinaDomestic(origin: string, destination: string) {
  const o = getAirport(origin);
  const d = getAirport(destination);
  return o?.country === "CN" && d?.country === "CN";
}

function cityName(code: string) {
  return getAirport(code)?.city ?? code;
}

/** 生成各预订平台可跳转的真实订票/搜索页链接（用于核对价位与下单） */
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
  const round = Boolean(returnDate);
  const domestic = isChinaDomestic(origin, destination);
  const fromCity = encodeURIComponent(cityName(origin));
  const toCity = encodeURIComponent(cityName(destination));

  switch (opts.source) {
    case "ctrip": {
      if (domestic) {
        if (round) {
          return `https://flights.ctrip.com/online/list/round-${origin}-${destination}?depdate=${departDate}&retdate=${returnDate}&cabin=y_s&adult=${adults}&child=0&infant=0`;
        }
        return `https://flights.ctrip.com/online/list/oneway-${origin}-${destination}?depdate=${departDate}&cabin=y_s&adult=${adults}&child=0&infant=0`;
      }
      if (round) {
        return `https://flights.ctrip.com/international/search/round-${origin}-${destination}?depdate=${departDate}_${returnDate}&cabin=y_s&adult=${adults}&child=0&infant=0`;
      }
      return `https://flights.ctrip.com/international/search/oneway-${origin}-${destination}?depdate=${departDate}&cabin=y_s&adult=${adults}&child=0&infant=0`;
    }
    case "qunar": {
      if (round) {
        return `https://flight.qunar.com/site/roundtrip_list.htm?searchDepartureAirport=${fromCity}&searchArrivalAirport=${toCity}&searchDepartureTime=${departDate}&searchArrivalTime=${returnDate}&nextNDays=0&startSearch=true&fromCode=${origin}&toCode=${destination}&from=flight_dom_search`;
      }
      return `https://flight.qunar.com/site/oneway_list.htm?searchDepartureAirport=${fromCity}&searchArrivalAirport=${toCity}&searchDepartureTime=${departDate}&searchArrivalTime=${departDate}&nextNDays=0&startSearch=true&fromCode=${origin}&toCode=${destination}&from=flight_dom_search`;
    }
    case "fliggy": {
      const tripType = round ? "1" : "0";
      const ret = returnDate ? `&retDate=${returnDate}` : "";
      return `https://sjipiao.fliggy.com/flight_search_result.htm?tripType=${tripType}&depCity=${origin}&arrCity=${destination}&depDate=${departDate}${ret}&adultNum=${adults}&childNum=0`;
    }
    case "skyscanner": {
      if (round && returnDate) {
        return `https://www.skyscanner.com.cn/transport/flights/${origin.toLowerCase()}/${destination.toLowerCase()}/${yymmdd(departDate)}/${yymmdd(returnDate)}/?adults=${adults}`;
      }
      return `https://www.skyscanner.com.cn/transport/flights/${origin.toLowerCase()}/${destination.toLowerCase()}/${yymmdd(departDate)}/?adults=${adults}`;
    }
    case "airline_direct": {
      const airline = opts.airline?.toUpperCase() ?? "";
      return (
        AIRLINE_BOOKING[airline] ??
        `https://www.google.com/travel/flights?hl=zh-CN&curr=CNY&q=Flights%20${origin}%20to%20${destination}%20on%20${departDate}`
      );
    }
    case "amadeus":
    default: {
      // GDS 无消费者前台：跳转 Google Flights 便于核对
      const q = round
        ? `Flights%20${origin}%20to%20${destination}%20on%20${departDate}%20through%20${returnDate}`
        : `Flights%20${origin}%20to%20${destination}%20on%20${departDate}`;
      return `https://www.google.com/travel/flights?hl=zh-CN&curr=CNY&q=${q}`;
    }
  }
}

/** 同一行程在其他平台的核对入口 */
export function buildPeerBookingLinks(opts: {
  origin: string;
  destination: string;
  departDate: string;
  returnDate?: string;
  adults?: number;
  airline?: string;
  exclude?: FareSourceId;
}): Array<{ id: FareSourceId; label: string; url: string }> {
  const peers: Array<{ id: FareSourceId; label: string }> = [
    { id: "ctrip", label: "携程" },
    { id: "qunar", label: "去哪儿" },
    { id: "fliggy", label: "飞猪" },
    { id: "skyscanner", label: "Skyscanner" },
  ];
  return peers
    .filter((p) => p.id !== opts.exclude)
    .map((p) => ({
      ...p,
      url: buildBookingUrl({ ...opts, source: p.id }),
    }));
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
