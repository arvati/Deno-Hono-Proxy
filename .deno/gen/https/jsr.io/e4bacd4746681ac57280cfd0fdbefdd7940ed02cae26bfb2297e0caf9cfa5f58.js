// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
// This module is browser compatible.
import { assert } from "jsr:/@std/assert@^0.217.0/assert";
import { exponentialBackoffWithJitter } from "./_util.ts";
/**
 * Error thrown in {@linkcode retry} once the maximum number of failed attempts
 * has been reached.
 */ export class RetryError extends Error {
  /**
   * Constructs a new {@linkcode RetryError} instance.
   *
   * @example
   * ```
   * import { RetryError } from "@std/async/retry";
   *
   * throw new RetryError({ foo: "bar" }, 3);
   * ```
   */ constructor(cause, attempts){
    super(`Retrying exceeded the maxAttempts (${attempts}).`);
    this.name = "RetryError";
    this.cause = cause;
  }
}
const defaultRetryOptions = {
  multiplier: 2,
  maxTimeout: 60000,
  maxAttempts: 5,
  minTimeout: 1000,
  jitter: 1
};
/**
 * Calls the given (possibly asynchronous) function up to `maxAttempts` times.
 * Retries as long as the given function throws. If the attempts are exhausted,
 * throws a {@linkcode RetryError} with `cause` set to the inner exception.
 *
 * The backoff is calculated by multiplying `minTimeout` with `multiplier` to the power of the current attempt counter (starting at 0 up to `maxAttempts - 1`). It is capped at `maxTimeout` however.
 * How long the actual delay is, depends on `jitter`.
 *
 * When `jitter` is the default value of `1`, waits between two attempts for a
 * randomized amount between 0 and the backoff time. With the default options
 * the maximal delay will be `15s = 1s + 2s + 4s + 8s`. If all five attempts
 * are exhausted the mean delay will be `9.5s = ½(4s + 15s)`.
 *
 * When `jitter` is `0`, waits the full backoff time.
 *
 * @example
 * ```ts
 * import { retry } from "@std/async/retry";
 * const req = async () => {
 *  // some function that throws sometimes
 * };
 *
 * // Below resolves to the first non-error result of `req`
 * const retryPromise = await retry(req, {
 *  multiplier: 2,
 *  maxTimeout: 60000,
 *  maxAttempts: 5,
 *  minTimeout: 100,
 *  jitter: 1,
 * });
 * ```
 *
 * @example
 * ```ts
 * import { retry } from "@std/async/retry";
 * const req = async () => {
 *  // some function that throws sometimes
 * };
 *
 * // Make sure we wait at least 1 minute, but at most 2 minutes
 * const retryPromise = await retry(req, {
 *  multiplier: 2.34,
 *  maxTimeout: 80000,
 *  maxAttempts: 7,
 *  minTimeout: 1000,
 *  jitter: 0.5,
 * });
 * ```
 */ export async function retry(fn, opts) {
  const options = {
    ...defaultRetryOptions,
    ...opts
  };
  assert(options.maxTimeout >= 0, "maxTimeout is less than 0");
  assert(options.minTimeout <= options.maxTimeout, "minTimeout is greater than maxTimeout");
  assert(options.jitter <= 1, "jitter is greater than 1");
  let attempt = 0;
  while(true){
    try {
      return await fn();
    } catch (error) {
      if (attempt + 1 >= options.maxAttempts) {
        throw new RetryError(error, options.maxAttempts);
      }
      const timeout = exponentialBackoffWithJitter(options.maxTimeout, options.minTimeout, attempt, options.multiplier, options.jitter);
      await new Promise((r)=>setTimeout(r, timeout));
    }
    attempt++;
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvYXN5bmMvMC4yMTcuMC9yZXRyeS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvLyBDb3B5cmlnaHQgMjAxOC0yMDI0IHRoZSBEZW5vIGF1dGhvcnMuIEFsbCByaWdodHMgcmVzZXJ2ZWQuIE1JVCBsaWNlbnNlLlxuLy8gVGhpcyBtb2R1bGUgaXMgYnJvd3NlciBjb21wYXRpYmxlLlxuXG5pbXBvcnQgeyBhc3NlcnQgfSBmcm9tIFwianNyOi9Ac3RkL2Fzc2VydEBeMC4yMTcuMC9hc3NlcnRcIjtcbmltcG9ydCB7IGV4cG9uZW50aWFsQmFja29mZldpdGhKaXR0ZXIgfSBmcm9tIFwiLi9fdXRpbC50c1wiO1xuXG4vKipcbiAqIEVycm9yIHRocm93biBpbiB7QGxpbmtjb2RlIHJldHJ5fSBvbmNlIHRoZSBtYXhpbXVtIG51bWJlciBvZiBmYWlsZWQgYXR0ZW1wdHNcbiAqIGhhcyBiZWVuIHJlYWNoZWQuXG4gKi9cbmV4cG9ydCBjbGFzcyBSZXRyeUVycm9yIGV4dGVuZHMgRXJyb3Ige1xuICAvKipcbiAgICogQ29uc3RydWN0cyBhIG5ldyB7QGxpbmtjb2RlIFJldHJ5RXJyb3J9IGluc3RhbmNlLlxuICAgKlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGBcbiAgICogaW1wb3J0IHsgUmV0cnlFcnJvciB9IGZyb20gXCJAc3RkL2FzeW5jL3JldHJ5XCI7XG4gICAqXG4gICAqIHRocm93IG5ldyBSZXRyeUVycm9yKHsgZm9vOiBcImJhclwiIH0sIDMpO1xuICAgKiBgYGBcbiAgICovXG4gIGNvbnN0cnVjdG9yKGNhdXNlOiB1bmtub3duLCBhdHRlbXB0czogbnVtYmVyKSB7XG4gICAgc3VwZXIoYFJldHJ5aW5nIGV4Y2VlZGVkIHRoZSBtYXhBdHRlbXB0cyAoJHthdHRlbXB0c30pLmApO1xuICAgIHRoaXMubmFtZSA9IFwiUmV0cnlFcnJvclwiO1xuICAgIHRoaXMuY2F1c2UgPSBjYXVzZTtcbiAgfVxufVxuXG4vKiogT3B0aW9ucyBmb3Ige0BsaW5rY29kZSByZXRyeX0uICovXG5leHBvcnQgaW50ZXJmYWNlIFJldHJ5T3B0aW9ucyB7XG4gIC8qKlxuICAgKiBIb3cgbXVjaCB0byBiYWNrb2ZmIGFmdGVyIGVhY2ggcmV0cnkuXG4gICAqXG4gICAqIEBkZWZhdWx0IHsyfVxuICAgKi9cbiAgbXVsdGlwbGllcj86IG51bWJlcjtcbiAgLyoqXG4gICAqIFRoZSBtYXhpbXVtIG1pbGxpc2Vjb25kcyBiZXR3ZWVuIGF0dGVtcHRzLlxuICAgKlxuICAgKiBAZGVmYXVsdCB7NjAwMDB9XG4gICAqL1xuICBtYXhUaW1lb3V0PzogbnVtYmVyO1xuICAvKipcbiAgICogVGhlIG1heGltdW0gYW1vdW50IG9mIGF0dGVtcHRzIHVudGlsIGZhaWx1cmUuXG4gICAqXG4gICAqIEBkZWZhdWx0IHs1fVxuICAgKi9cbiAgbWF4QXR0ZW1wdHM/OiBudW1iZXI7XG4gIC8qKlxuICAgKiBUaGUgaW5pdGlhbCBhbmQgbWluaW11bSBhbW91bnQgb2YgbWlsbGlzZWNvbmRzIGJldHdlZW4gYXR0ZW1wdHMuXG4gICAqXG4gICAqIEBkZWZhdWx0IHsxMDAwfVxuICAgKi9cbiAgbWluVGltZW91dD86IG51bWJlcjtcbiAgLyoqXG4gICAqIEFtb3VudCBvZiBqaXR0ZXIgdG8gaW50cm9kdWNlIHRvIHRoZSB0aW1lIGJldHdlZW4gYXR0ZW1wdHMuIFRoaXMgaXMgYDFgXG4gICAqIGZvciBmdWxsIGppdHRlciBieSBkZWZhdWx0LlxuICAgKlxuICAgKiBAZGVmYXVsdCB7MX1cbiAgICovXG4gIGppdHRlcj86IG51bWJlcjtcbn1cblxuY29uc3QgZGVmYXVsdFJldHJ5T3B0aW9uczogUmVxdWlyZWQ8UmV0cnlPcHRpb25zPiA9IHtcbiAgbXVsdGlwbGllcjogMixcbiAgbWF4VGltZW91dDogNjAwMDAsXG4gIG1heEF0dGVtcHRzOiA1LFxuICBtaW5UaW1lb3V0OiAxMDAwLFxuICBqaXR0ZXI6IDEsXG59O1xuXG4vKipcbiAqIENhbGxzIHRoZSBnaXZlbiAocG9zc2libHkgYXN5bmNocm9ub3VzKSBmdW5jdGlvbiB1cCB0byBgbWF4QXR0ZW1wdHNgIHRpbWVzLlxuICogUmV0cmllcyBhcyBsb25nIGFzIHRoZSBnaXZlbiBmdW5jdGlvbiB0aHJvd3MuIElmIHRoZSBhdHRlbXB0cyBhcmUgZXhoYXVzdGVkLFxuICogdGhyb3dzIGEge0BsaW5rY29kZSBSZXRyeUVycm9yfSB3aXRoIGBjYXVzZWAgc2V0IHRvIHRoZSBpbm5lciBleGNlcHRpb24uXG4gKlxuICogVGhlIGJhY2tvZmYgaXMgY2FsY3VsYXRlZCBieSBtdWx0aXBseWluZyBgbWluVGltZW91dGAgd2l0aCBgbXVsdGlwbGllcmAgdG8gdGhlIHBvd2VyIG9mIHRoZSBjdXJyZW50IGF0dGVtcHQgY291bnRlciAoc3RhcnRpbmcgYXQgMCB1cCB0byBgbWF4QXR0ZW1wdHMgLSAxYCkuIEl0IGlzIGNhcHBlZCBhdCBgbWF4VGltZW91dGAgaG93ZXZlci5cbiAqIEhvdyBsb25nIHRoZSBhY3R1YWwgZGVsYXkgaXMsIGRlcGVuZHMgb24gYGppdHRlcmAuXG4gKlxuICogV2hlbiBgaml0dGVyYCBpcyB0aGUgZGVmYXVsdCB2YWx1ZSBvZiBgMWAsIHdhaXRzIGJldHdlZW4gdHdvIGF0dGVtcHRzIGZvciBhXG4gKiByYW5kb21pemVkIGFtb3VudCBiZXR3ZWVuIDAgYW5kIHRoZSBiYWNrb2ZmIHRpbWUuIFdpdGggdGhlIGRlZmF1bHQgb3B0aW9uc1xuICogdGhlIG1heGltYWwgZGVsYXkgd2lsbCBiZSBgMTVzID0gMXMgKyAycyArIDRzICsgOHNgLiBJZiBhbGwgZml2ZSBhdHRlbXB0c1xuICogYXJlIGV4aGF1c3RlZCB0aGUgbWVhbiBkZWxheSB3aWxsIGJlIGA5LjVzID0gwr0oNHMgKyAxNXMpYC5cbiAqXG4gKiBXaGVuIGBqaXR0ZXJgIGlzIGAwYCwgd2FpdHMgdGhlIGZ1bGwgYmFja29mZiB0aW1lLlxuICpcbiAqIEBleGFtcGxlXG4gKiBgYGB0c1xuICogaW1wb3J0IHsgcmV0cnkgfSBmcm9tIFwiQHN0ZC9hc3luYy9yZXRyeVwiO1xuICogY29uc3QgcmVxID0gYXN5bmMgKCkgPT4ge1xuICogIC8vIHNvbWUgZnVuY3Rpb24gdGhhdCB0aHJvd3Mgc29tZXRpbWVzXG4gKiB9O1xuICpcbiAqIC8vIEJlbG93IHJlc29sdmVzIHRvIHRoZSBmaXJzdCBub24tZXJyb3IgcmVzdWx0IG9mIGByZXFgXG4gKiBjb25zdCByZXRyeVByb21pc2UgPSBhd2FpdCByZXRyeShyZXEsIHtcbiAqICBtdWx0aXBsaWVyOiAyLFxuICogIG1heFRpbWVvdXQ6IDYwMDAwLFxuICogIG1heEF0dGVtcHRzOiA1LFxuICogIG1pblRpbWVvdXQ6IDEwMCxcbiAqICBqaXR0ZXI6IDEsXG4gKiB9KTtcbiAqIGBgYFxuICpcbiAqIEBleGFtcGxlXG4gKiBgYGB0c1xuICogaW1wb3J0IHsgcmV0cnkgfSBmcm9tIFwiQHN0ZC9hc3luYy9yZXRyeVwiO1xuICogY29uc3QgcmVxID0gYXN5bmMgKCkgPT4ge1xuICogIC8vIHNvbWUgZnVuY3Rpb24gdGhhdCB0aHJvd3Mgc29tZXRpbWVzXG4gKiB9O1xuICpcbiAqIC8vIE1ha2Ugc3VyZSB3ZSB3YWl0IGF0IGxlYXN0IDEgbWludXRlLCBidXQgYXQgbW9zdCAyIG1pbnV0ZXNcbiAqIGNvbnN0IHJldHJ5UHJvbWlzZSA9IGF3YWl0IHJldHJ5KHJlcSwge1xuICogIG11bHRpcGxpZXI6IDIuMzQsXG4gKiAgbWF4VGltZW91dDogODAwMDAsXG4gKiAgbWF4QXR0ZW1wdHM6IDcsXG4gKiAgbWluVGltZW91dDogMTAwMCxcbiAqICBqaXR0ZXI6IDAuNSxcbiAqIH0pO1xuICogYGBgXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiByZXRyeTxUPihcbiAgZm46ICgoKSA9PiBQcm9taXNlPFQ+KSB8ICgoKSA9PiBUKSxcbiAgb3B0cz86IFJldHJ5T3B0aW9ucyxcbik6IFByb21pc2U8VD4ge1xuICBjb25zdCBvcHRpb25zOiBSZXF1aXJlZDxSZXRyeU9wdGlvbnM+ID0ge1xuICAgIC4uLmRlZmF1bHRSZXRyeU9wdGlvbnMsXG4gICAgLi4ub3B0cyxcbiAgfTtcblxuICBhc3NlcnQob3B0aW9ucy5tYXhUaW1lb3V0ID49IDAsIFwibWF4VGltZW91dCBpcyBsZXNzIHRoYW4gMFwiKTtcbiAgYXNzZXJ0KFxuICAgIG9wdGlvbnMubWluVGltZW91dCA8PSBvcHRpb25zLm1heFRpbWVvdXQsXG4gICAgXCJtaW5UaW1lb3V0IGlzIGdyZWF0ZXIgdGhhbiBtYXhUaW1lb3V0XCIsXG4gICk7XG4gIGFzc2VydChvcHRpb25zLmppdHRlciA8PSAxLCBcImppdHRlciBpcyBncmVhdGVyIHRoYW4gMVwiKTtcblxuICBsZXQgYXR0ZW1wdCA9IDA7XG4gIHdoaWxlICh0cnVlKSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBmbigpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBpZiAoYXR0ZW1wdCArIDEgPj0gb3B0aW9ucy5tYXhBdHRlbXB0cykge1xuICAgICAgICB0aHJvdyBuZXcgUmV0cnlFcnJvcihlcnJvciwgb3B0aW9ucy5tYXhBdHRlbXB0cyk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHRpbWVvdXQgPSBleHBvbmVudGlhbEJhY2tvZmZXaXRoSml0dGVyKFxuICAgICAgICBvcHRpb25zLm1heFRpbWVvdXQsXG4gICAgICAgIG9wdGlvbnMubWluVGltZW91dCxcbiAgICAgICAgYXR0ZW1wdCxcbiAgICAgICAgb3B0aW9ucy5tdWx0aXBsaWVyLFxuICAgICAgICBvcHRpb25zLmppdHRlcixcbiAgICAgICk7XG4gICAgICBhd2FpdCBuZXcgUHJvbWlzZSgocikgPT4gc2V0VGltZW91dChyLCB0aW1lb3V0KSk7XG4gICAgfVxuICAgIGF0dGVtcHQrKztcbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLDBFQUEwRTtBQUMxRSxxQ0FBcUM7QUFFckMsU0FBUyxNQUFNLFFBQVEsbUNBQW1DO0FBQzFELFNBQVMsNEJBQTRCLFFBQVEsYUFBYTtBQUUxRDs7O0NBR0MsR0FDRCxPQUFPLE1BQU0sbUJBQW1CO0VBQzlCOzs7Ozs7Ozs7R0FTQyxHQUNELFlBQVksS0FBYyxFQUFFLFFBQWdCLENBQUU7SUFDNUMsS0FBSyxDQUFDLENBQUMsbUNBQW1DLEVBQUUsU0FBUyxFQUFFLENBQUM7SUFDeEQsSUFBSSxDQUFDLElBQUksR0FBRztJQUNaLElBQUksQ0FBQyxLQUFLLEdBQUc7RUFDZjtBQUNGO0FBcUNBLE1BQU0sc0JBQThDO0VBQ2xELFlBQVk7RUFDWixZQUFZO0VBQ1osYUFBYTtFQUNiLFlBQVk7RUFDWixRQUFRO0FBQ1Y7QUFFQTs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0NBZ0RDLEdBQ0QsT0FBTyxlQUFlLE1BQ3BCLEVBQWtDLEVBQ2xDLElBQW1CO0VBRW5CLE1BQU0sVUFBa0M7SUFDdEMsR0FBRyxtQkFBbUI7SUFDdEIsR0FBRyxJQUFJO0VBQ1Q7RUFFQSxPQUFPLFFBQVEsVUFBVSxJQUFJLEdBQUc7RUFDaEMsT0FDRSxRQUFRLFVBQVUsSUFBSSxRQUFRLFVBQVUsRUFDeEM7RUFFRixPQUFPLFFBQVEsTUFBTSxJQUFJLEdBQUc7RUFFNUIsSUFBSSxVQUFVO0VBQ2QsTUFBTyxLQUFNO0lBQ1gsSUFBSTtNQUNGLE9BQU8sTUFBTTtJQUNmLEVBQUUsT0FBTyxPQUFPO01BQ2QsSUFBSSxVQUFVLEtBQUssUUFBUSxXQUFXLEVBQUU7UUFDdEMsTUFBTSxJQUFJLFdBQVcsT0FBTyxRQUFRLFdBQVc7TUFDakQ7TUFFQSxNQUFNLFVBQVUsNkJBQ2QsUUFBUSxVQUFVLEVBQ2xCLFFBQVEsVUFBVSxFQUNsQixTQUNBLFFBQVEsVUFBVSxFQUNsQixRQUFRLE1BQU07TUFFaEIsTUFBTSxJQUFJLFFBQVEsQ0FBQyxJQUFNLFdBQVcsR0FBRztJQUN6QztJQUNBO0VBQ0Y7QUFDRiJ9