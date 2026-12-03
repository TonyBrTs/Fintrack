import currencyData from "cldr-core/supplemental/currencyData.json";

type Period = { _from?: string; _to?: string; _tender?: string };
const regions: Record<string, Partial<Record<string, Period>>[]> =
  currencyData.supplemental.currencyData.region;
const today = new Date().toISOString().slice(0, 10);

export const currencyChoices = Object.entries(regions).flatMap(([country, periods]) =>
  periods.flatMap((entry) =>
    Object.entries(entry)
      .filter(([, period]) =>
        period && period._tender !== "false" && (!period._from || period._from <= today) &&
        (!period._to || period._to >= today)
      )
      .map(([currency]) => ({ id: country + "-" + currency, country, currency }))
  )
);

export interface LocalizedCurrencyChoice {
  id: string;
  country: string;
  countryName: string;
  currency: string;
  currencyName: string;
  symbol: string;
  label: string;
  searchText: string;
}

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function getCurrencySymbol(currency: string, language: string): string {
  try {
    return (
      new Intl.NumberFormat(language, {
        style: "currency",
        currency,
        currencyDisplay: "narrowSymbol",
      })
        .formatToParts(0)
        .find((part) => part.type === "currency")?.value ?? currency
    );
  } catch {
    return currency;
  }
}

export function localizedCurrencyChoices(language: string): LocalizedCurrencyChoice[] {
  const countries = new Intl.DisplayNames(language, { type: "region" });
  const currencies = new Intl.DisplayNames(language, { type: "currency" });
  const collator = new Intl.Collator(language);
  const symbolCache = new Map<string, string>();

  return currencyChoices
    .map(({ id, country, currency }) => {
      const countryName = countries.of(country) ?? country;
      const currencyName = currencies.of(currency) ?? currency;
      let symbol = symbolCache.get(currency);
      if (!symbol) {
        symbol = getCurrencySymbol(currency, language);
        symbolCache.set(currency, symbol);
      }
      const label = `${countryName} · ${currencyName} (${currency})`;
      return {
        id,
        country,
        countryName,
        currency,
        currencyName,
        symbol,
        label,
        searchText: normalizeSearch(`${countryName} ${currencyName} ${currency} ${symbol}`),
      };
    })
    .sort((a, b) => collator.compare(a.label, b.label));
}
