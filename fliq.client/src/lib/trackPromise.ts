/*
 * `use()` w React bierze wynik od razu, gdy obietnica ma status „fulfilled” (tak oznacza je sam React). Bez tego
 * zawiesza komponent na jedną klatkę nawet przy gotowych danych i miga zastępczy widok Suspense.
 */

type Tracked<T> = Promise<T> & { status?: 'fulfilled'; value?: T };

/** Oznacza obietnicę po spełnieniu; zwraca tę samą obietnicę. */
export function trackForUse<T>(promise: Promise<T>): Promise<T> {
  promise.then(
    (value) => Object.assign(promise as Tracked<T>, { status: 'fulfilled', value }),
    () => {},
  );
  return promise;
}

/** Gotowa wartość jako obietnica, którą `use()` odczyta bez zawieszania. */
export function fulfilled<T>(value: T): Promise<T> {
  return Object.assign(Promise.resolve(value), { status: 'fulfilled' as const, value });
}
