// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
// This module is browser compatible.
/**
 * Make {@linkcode Promise} abortable with the given signal.
 *
 * @example
 * ```ts
 * import {
 *   abortable,
 *   delay,
 * } from "@std/async";
 *
 * const p = delay(1000);
 * const c = new AbortController();
 * setTimeout(() => c.abort(), 100);
 *
 * // Below throws `DOMException` after 100 ms
 * await abortable(p, c.signal);
 * ```
 */ export function abortable(p, signal) {
  if (p instanceof Promise) {
    return abortablePromise(p, signal);
  } else {
    return abortableAsyncIterable(p, signal);
  }
}
/**
 * Make Promise abortable with the given signal.
 *
 * @example
 * ```ts
 * import { abortablePromise } from "@std/async/abortable";
 *
 * const request = fetch("https://example.com");
 *
 * const c = new AbortController();
 * setTimeout(() => c.abort(), 100);
 *
 * const p = abortablePromise(request, c.signal);
 *
 * // The below throws if the request didn't resolve in 100ms
 * await p;
 * ```
 */ export function abortablePromise(p, signal) {
  if (signal.aborted) {
    return Promise.reject(createAbortError(signal.reason));
  }
  const { promise, reject } = Promise.withResolvers();
  const abort = ()=>reject(createAbortError(signal.reason));
  signal.addEventListener("abort", abort, {
    once: true
  });
  return Promise.race([
    promise,
    p
  ]).finally(()=>{
    signal.removeEventListener("abort", abort);
  });
}
/**
 * Make AsyncIterable abortable with the given signal.
 *
 * @example
 * ```ts
 * import {
 *   abortableAsyncIterable,
 *   delay,
 * } from "@std/async";
 *
 * const p = async function* () {
 *   yield "Hello";
 *   await delay(1000);
 *   yield "World";
 * };
 * const c = new AbortController();
 * setTimeout(() => c.abort(), 100);
 *
 * // Below throws `DOMException` after 100 ms
 * // and items become `["Hello"]`
 * const items: string[] = [];
 * for await (const item of abortableAsyncIterable(p(), c.signal)) {
 *   items.push(item);
 * }
 * ```
 */ export async function* abortableAsyncIterable(p, signal) {
  if (signal.aborted) {
    throw createAbortError(signal.reason);
  }
  const { promise, reject } = Promise.withResolvers();
  const abort = ()=>reject(createAbortError(signal.reason));
  signal.addEventListener("abort", abort, {
    once: true
  });
  const it = p[Symbol.asyncIterator]();
  while(true){
    const race = Promise.race([
      promise,
      it.next()
    ]);
    race.catch(()=>{
      signal.removeEventListener("abort", abort);
    });
    const { done, value } = await race;
    if (done) {
      signal.removeEventListener("abort", abort);
      return;
    }
    yield value;
  }
}
// This `reason` comes from `AbortSignal` thus must be `any`.
// deno-lint-ignore no-explicit-any
function createAbortError(reason) {
  return new DOMException(reason ? `Aborted: ${reason}` : "Aborted", "AbortError");
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvYXN5bmMvMC4yMTcuMC9hYm9ydGFibGUudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gQ29weXJpZ2h0IDIwMTgtMjAyNCB0aGUgRGVubyBhdXRob3JzLiBBbGwgcmlnaHRzIHJlc2VydmVkLiBNSVQgbGljZW5zZS5cbi8vIFRoaXMgbW9kdWxlIGlzIGJyb3dzZXIgY29tcGF0aWJsZS5cblxuLyoqXG4gKiBNYWtlIHtAbGlua2NvZGUgUHJvbWlzZX0gYWJvcnRhYmxlIHdpdGggdGhlIGdpdmVuIHNpZ25hbC5cbiAqXG4gKiBAZXhhbXBsZVxuICogYGBgdHNcbiAqIGltcG9ydCB7XG4gKiAgIGFib3J0YWJsZSxcbiAqICAgZGVsYXksXG4gKiB9IGZyb20gXCJAc3RkL2FzeW5jXCI7XG4gKlxuICogY29uc3QgcCA9IGRlbGF5KDEwMDApO1xuICogY29uc3QgYyA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAqIHNldFRpbWVvdXQoKCkgPT4gYy5hYm9ydCgpLCAxMDApO1xuICpcbiAqIC8vIEJlbG93IHRocm93cyBgRE9NRXhjZXB0aW9uYCBhZnRlciAxMDAgbXNcbiAqIGF3YWl0IGFib3J0YWJsZShwLCBjLnNpZ25hbCk7XG4gKiBgYGBcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGFib3J0YWJsZTxUPihwOiBQcm9taXNlPFQ+LCBzaWduYWw6IEFib3J0U2lnbmFsKTogUHJvbWlzZTxUPjtcbi8qKlxuICogTWFrZSB7QGxpbmtjb2RlIEFzeW5jSXRlcmFibGV9IGFib3J0YWJsZSB3aXRoIHRoZSBnaXZlbiBzaWduYWwuXG4gKlxuICogQGV4YW1wbGVcbiAqIGBgYHRzXG4gKiBpbXBvcnQge1xuICogICBhYm9ydGFibGUsXG4gKiAgIGRlbGF5LFxuICogfSBmcm9tIFwiQHN0ZC9hc3luY1wiO1xuICpcbiAqIGNvbnN0IHAgPSBhc3luYyBmdW5jdGlvbiogKCkge1xuICogICB5aWVsZCBcIkhlbGxvXCI7XG4gKiAgIGF3YWl0IGRlbGF5KDEwMDApO1xuICogICB5aWVsZCBcIldvcmxkXCI7XG4gKiB9O1xuICogY29uc3QgYyA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAqIHNldFRpbWVvdXQoKCkgPT4gYy5hYm9ydCgpLCAxMDApO1xuICpcbiAqIC8vIEJlbG93IHRocm93cyBgRE9NRXhjZXB0aW9uYCBhZnRlciAxMDAgbXNcbiAqIC8vIGFuZCBpdGVtcyBiZWNvbWUgYFtcIkhlbGxvXCJdYFxuICogY29uc3QgaXRlbXM6IHN0cmluZ1tdID0gW107XG4gKiBmb3IgYXdhaXQgKGNvbnN0IGl0ZW0gb2YgYWJvcnRhYmxlKHAoKSwgYy5zaWduYWwpKSB7XG4gKiAgIGl0ZW1zLnB1c2goaXRlbSk7XG4gKiB9XG4gKiBgYGBcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGFib3J0YWJsZTxUPihcbiAgcDogQXN5bmNJdGVyYWJsZTxUPixcbiAgc2lnbmFsOiBBYm9ydFNpZ25hbCxcbik6IEFzeW5jR2VuZXJhdG9yPFQ+O1xuZXhwb3J0IGZ1bmN0aW9uIGFib3J0YWJsZTxUPihcbiAgcDogUHJvbWlzZTxUPiB8IEFzeW5jSXRlcmFibGU8VD4sXG4gIHNpZ25hbDogQWJvcnRTaWduYWwsXG4pOiBQcm9taXNlPFQ+IHwgQXN5bmNJdGVyYWJsZTxUPiB7XG4gIGlmIChwIGluc3RhbmNlb2YgUHJvbWlzZSkge1xuICAgIHJldHVybiBhYm9ydGFibGVQcm9taXNlKHAsIHNpZ25hbCk7XG4gIH0gZWxzZSB7XG4gICAgcmV0dXJuIGFib3J0YWJsZUFzeW5jSXRlcmFibGUocCwgc2lnbmFsKTtcbiAgfVxufVxuXG4vKipcbiAqIE1ha2UgUHJvbWlzZSBhYm9ydGFibGUgd2l0aCB0aGUgZ2l2ZW4gc2lnbmFsLlxuICpcbiAqIEBleGFtcGxlXG4gKiBgYGB0c1xuICogaW1wb3J0IHsgYWJvcnRhYmxlUHJvbWlzZSB9IGZyb20gXCJAc3RkL2FzeW5jL2Fib3J0YWJsZVwiO1xuICpcbiAqIGNvbnN0IHJlcXVlc3QgPSBmZXRjaChcImh0dHBzOi8vZXhhbXBsZS5jb21cIik7XG4gKlxuICogY29uc3QgYyA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAqIHNldFRpbWVvdXQoKCkgPT4gYy5hYm9ydCgpLCAxMDApO1xuICpcbiAqIGNvbnN0IHAgPSBhYm9ydGFibGVQcm9taXNlKHJlcXVlc3QsIGMuc2lnbmFsKTtcbiAqXG4gKiAvLyBUaGUgYmVsb3cgdGhyb3dzIGlmIHRoZSByZXF1ZXN0IGRpZG4ndCByZXNvbHZlIGluIDEwMG1zXG4gKiBhd2FpdCBwO1xuICogYGBgXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBhYm9ydGFibGVQcm9taXNlPFQ+KFxuICBwOiBQcm9taXNlPFQ+LFxuICBzaWduYWw6IEFib3J0U2lnbmFsLFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmIChzaWduYWwuYWJvcnRlZCkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChjcmVhdGVBYm9ydEVycm9yKHNpZ25hbC5yZWFzb24pKTtcbiAgfVxuICBjb25zdCB7IHByb21pc2UsIHJlamVjdCB9ID0gUHJvbWlzZS53aXRoUmVzb2x2ZXJzPG5ldmVyPigpO1xuICBjb25zdCBhYm9ydCA9ICgpID0+IHJlamVjdChjcmVhdGVBYm9ydEVycm9yKHNpZ25hbC5yZWFzb24pKTtcbiAgc2lnbmFsLmFkZEV2ZW50TGlzdGVuZXIoXCJhYm9ydFwiLCBhYm9ydCwgeyBvbmNlOiB0cnVlIH0pO1xuICByZXR1cm4gUHJvbWlzZS5yYWNlKFtwcm9taXNlLCBwXSkuZmluYWxseSgoKSA9PiB7XG4gICAgc2lnbmFsLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJhYm9ydFwiLCBhYm9ydCk7XG4gIH0pO1xufVxuXG4vKipcbiAqIE1ha2UgQXN5bmNJdGVyYWJsZSBhYm9ydGFibGUgd2l0aCB0aGUgZ2l2ZW4gc2lnbmFsLlxuICpcbiAqIEBleGFtcGxlXG4gKiBgYGB0c1xuICogaW1wb3J0IHtcbiAqICAgYWJvcnRhYmxlQXN5bmNJdGVyYWJsZSxcbiAqICAgZGVsYXksXG4gKiB9IGZyb20gXCJAc3RkL2FzeW5jXCI7XG4gKlxuICogY29uc3QgcCA9IGFzeW5jIGZ1bmN0aW9uKiAoKSB7XG4gKiAgIHlpZWxkIFwiSGVsbG9cIjtcbiAqICAgYXdhaXQgZGVsYXkoMTAwMCk7XG4gKiAgIHlpZWxkIFwiV29ybGRcIjtcbiAqIH07XG4gKiBjb25zdCBjID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICogc2V0VGltZW91dCgoKSA9PiBjLmFib3J0KCksIDEwMCk7XG4gKlxuICogLy8gQmVsb3cgdGhyb3dzIGBET01FeGNlcHRpb25gIGFmdGVyIDEwMCBtc1xuICogLy8gYW5kIGl0ZW1zIGJlY29tZSBgW1wiSGVsbG9cIl1gXG4gKiBjb25zdCBpdGVtczogc3RyaW5nW10gPSBbXTtcbiAqIGZvciBhd2FpdCAoY29uc3QgaXRlbSBvZiBhYm9ydGFibGVBc3luY0l0ZXJhYmxlKHAoKSwgYy5zaWduYWwpKSB7XG4gKiAgIGl0ZW1zLnB1c2goaXRlbSk7XG4gKiB9XG4gKiBgYGBcbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uKiBhYm9ydGFibGVBc3luY0l0ZXJhYmxlPFQ+KFxuICBwOiBBc3luY0l0ZXJhYmxlPFQ+LFxuICBzaWduYWw6IEFib3J0U2lnbmFsLFxuKTogQXN5bmNHZW5lcmF0b3I8VD4ge1xuICBpZiAoc2lnbmFsLmFib3J0ZWQpIHtcbiAgICB0aHJvdyBjcmVhdGVBYm9ydEVycm9yKHNpZ25hbC5yZWFzb24pO1xuICB9XG4gIGNvbnN0IHsgcHJvbWlzZSwgcmVqZWN0IH0gPSBQcm9taXNlLndpdGhSZXNvbHZlcnM8bmV2ZXI+KCk7XG4gIGNvbnN0IGFib3J0ID0gKCkgPT4gcmVqZWN0KGNyZWF0ZUFib3J0RXJyb3Ioc2lnbmFsLnJlYXNvbikpO1xuICBzaWduYWwuYWRkRXZlbnRMaXN0ZW5lcihcImFib3J0XCIsIGFib3J0LCB7IG9uY2U6IHRydWUgfSk7XG5cbiAgY29uc3QgaXQgPSBwW1N5bWJvbC5hc3luY0l0ZXJhdG9yXSgpO1xuICB3aGlsZSAodHJ1ZSkge1xuICAgIGNvbnN0IHJhY2UgPSBQcm9taXNlLnJhY2UoW3Byb21pc2UsIGl0Lm5leHQoKV0pO1xuICAgIHJhY2UuY2F0Y2goKCkgPT4ge1xuICAgICAgc2lnbmFsLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJhYm9ydFwiLCBhYm9ydCk7XG4gICAgfSk7XG4gICAgY29uc3QgeyBkb25lLCB2YWx1ZSB9ID0gYXdhaXQgcmFjZTtcbiAgICBpZiAoZG9uZSkge1xuICAgICAgc2lnbmFsLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJhYm9ydFwiLCBhYm9ydCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHlpZWxkIHZhbHVlO1xuICB9XG59XG5cbi8vIFRoaXMgYHJlYXNvbmAgY29tZXMgZnJvbSBgQWJvcnRTaWduYWxgIHRodXMgbXVzdCBiZSBgYW55YC5cbi8vIGRlbm8tbGludC1pZ25vcmUgbm8tZXhwbGljaXQtYW55XG5mdW5jdGlvbiBjcmVhdGVBYm9ydEVycm9yKHJlYXNvbj86IGFueSk6IERPTUV4Y2VwdGlvbiB7XG4gIHJldHVybiBuZXcgRE9NRXhjZXB0aW9uKFxuICAgIHJlYXNvbiA/IGBBYm9ydGVkOiAke3JlYXNvbn1gIDogXCJBYm9ydGVkXCIsXG4gICAgXCJBYm9ydEVycm9yXCIsXG4gICk7XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsMEVBQTBFO0FBQzFFLHFDQUFxQztBQUVyQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Q0FpQkMsR0FnQ0QsT0FBTyxTQUFTLFVBQ2QsQ0FBZ0MsRUFDaEMsTUFBbUI7RUFFbkIsSUFBSSxhQUFhLFNBQVM7SUFDeEIsT0FBTyxpQkFBaUIsR0FBRztFQUM3QixPQUFPO0lBQ0wsT0FBTyx1QkFBdUIsR0FBRztFQUNuQztBQUNGO0FBRUE7Ozs7Ozs7Ozs7Ozs7Ozs7O0NBaUJDLEdBQ0QsT0FBTyxTQUFTLGlCQUNkLENBQWEsRUFDYixNQUFtQjtFQUVuQixJQUFJLE9BQU8sT0FBTyxFQUFFO0lBQ2xCLE9BQU8sUUFBUSxNQUFNLENBQUMsaUJBQWlCLE9BQU8sTUFBTTtFQUN0RDtFQUNBLE1BQU0sRUFBRSxPQUFPLEVBQUUsTUFBTSxFQUFFLEdBQUcsUUFBUSxhQUFhO0VBQ2pELE1BQU0sUUFBUSxJQUFNLE9BQU8saUJBQWlCLE9BQU8sTUFBTTtFQUN6RCxPQUFPLGdCQUFnQixDQUFDLFNBQVMsT0FBTztJQUFFLE1BQU07RUFBSztFQUNyRCxPQUFPLFFBQVEsSUFBSSxDQUFDO0lBQUM7SUFBUztHQUFFLEVBQUUsT0FBTyxDQUFDO0lBQ3hDLE9BQU8sbUJBQW1CLENBQUMsU0FBUztFQUN0QztBQUNGO0FBRUE7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Q0F5QkMsR0FDRCxPQUFPLGdCQUFnQix1QkFDckIsQ0FBbUIsRUFDbkIsTUFBbUI7RUFFbkIsSUFBSSxPQUFPLE9BQU8sRUFBRTtJQUNsQixNQUFNLGlCQUFpQixPQUFPLE1BQU07RUFDdEM7RUFDQSxNQUFNLEVBQUUsT0FBTyxFQUFFLE1BQU0sRUFBRSxHQUFHLFFBQVEsYUFBYTtFQUNqRCxNQUFNLFFBQVEsSUFBTSxPQUFPLGlCQUFpQixPQUFPLE1BQU07RUFDekQsT0FBTyxnQkFBZ0IsQ0FBQyxTQUFTLE9BQU87SUFBRSxNQUFNO0VBQUs7RUFFckQsTUFBTSxLQUFLLENBQUMsQ0FBQyxPQUFPLGFBQWEsQ0FBQztFQUNsQyxNQUFPLEtBQU07SUFDWCxNQUFNLE9BQU8sUUFBUSxJQUFJLENBQUM7TUFBQztNQUFTLEdBQUcsSUFBSTtLQUFHO0lBQzlDLEtBQUssS0FBSyxDQUFDO01BQ1QsT0FBTyxtQkFBbUIsQ0FBQyxTQUFTO0lBQ3RDO0lBQ0EsTUFBTSxFQUFFLElBQUksRUFBRSxLQUFLLEVBQUUsR0FBRyxNQUFNO0lBQzlCLElBQUksTUFBTTtNQUNSLE9BQU8sbUJBQW1CLENBQUMsU0FBUztNQUNwQztJQUNGO0lBQ0EsTUFBTTtFQUNSO0FBQ0Y7QUFFQSw2REFBNkQ7QUFDN0QsbUNBQW1DO0FBQ25DLFNBQVMsaUJBQWlCLE1BQVk7RUFDcEMsT0FBTyxJQUFJLGFBQ1QsU0FBUyxDQUFDLFNBQVMsRUFBRSxPQUFPLENBQUMsR0FBRyxXQUNoQztBQUVKIn0=