// https://currency-api.pages.dev/v1/currencies/usd.json

type CurrencyRates = {
  [key: string]: number;
};

type CurrencyApiResponse = {
  date: string;
  usd: CurrencyRates;
};

// currency-api first; the second URL returns the same shape and is only tried if the first fails
const USD_RATES_URLS = [
  "https://currency-api.pages.dev/v1/currencies/usd.json",
  "https://allratestoday.com/api/compat/currency-api/latest/v1/currencies/usd.json",
];

// singleton currency rates object
let todayCurrencyRatesUsd: CurrencyApiResponse | undefined = undefined;
let isFetching = false;
let fetchPromise: Promise<void> | undefined = undefined;

const ensureRatesLoaded = async () => {
  if (todayCurrencyRatesUsd) {
    return;
  }

  if (isFetching && fetchPromise) {
    await fetchPromise;
    return;
  }

  if (isFetching) {
    // Wait for ongoing fetch
    while (isFetching) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    return;
  }

  isFetching = true;
  fetchPromise = (async () => {
    try {
      for (const url of USD_RATES_URLS) {
        try {
          const response = await fetch(url, {
            next: {
              revalidate: 86400, // 24 hours in seconds
            },
          });
          if (!response.ok) continue;
          const data = await response.json();
          if (data?.usd) {
            todayCurrencyRatesUsd = data;
            break;
          }
        } catch {
          // try the next source
        }
      }
    } finally {
      isFetching = false;
      fetchPromise = undefined;
    }
  })();

  await fetchPromise;
};

export const getUSDConversionRate = async (currency: string) => {
  await ensureRatesLoaded();

  if (!todayCurrencyRatesUsd) {
    throw new Error("Currency rates not found");
  }

  const rate = todayCurrencyRatesUsd.usd[currency.toLowerCase()];

  return rate;
};

// Batch version for multiple currencies
export const getMultipleUSDConversionRates = async (currencies: string[]) => {
  await ensureRatesLoaded();

  if (!todayCurrencyRatesUsd) {
    throw new Error("Currency rates not found");
  }

  const rates: { [key: string]: number } = {};
  for (const currency of currencies) {
    const rate = todayCurrencyRatesUsd.usd[currency.toLowerCase()];
    if (rate) {
      rates[currency.toUpperCase()] = rate;
    }
  }

  return rates;
};
