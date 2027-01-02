type FunctionType<T extends unknown[], R> = (...args: T) => R;

// Общий fetch для клиентских страниц: getData<T>(url, setData, setError) в useEffect.
// setData (опц.) зовётся с распарсенным JSON, setError (опц.) — с сообщением при сбое;
// без setError ошибка перебрасывается дальше — можно дочить своим .catch.
export const getData = async <T>(
  url: string,
  setData?: (data: T) => void,
  setError?: (message: string) => void,
): Promise<void> => {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Ошибка сети: ${response.status}`);
    }

    const data = (await response.json()) as T;
    setData?.(data);
  } catch (err: unknown) {
    if (!setError) {
      throw err instanceof Error ? err : new Error(String(err));
    }

    setError(err instanceof Error ? err.message : "Неизвестная ошибка");
  }
};

export function debounce<T extends unknown[], R>(
  func: FunctionType<T, R>,
  wait: number,
): FunctionType<T, void> {
  let timeout: NodeJS.Timeout | null = null;

  return function (this: unknown, ...args: T): void {
    if (timeout !== null) {
      clearTimeout(timeout);
    }

    timeout = setTimeout(() => {
      try {
        func.apply(this, args);
      } finally {
        timeout = null;
      }
    }, wait);
  };
}
