// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
// This module is browser compatible.
import { delay } from "./delay.ts";
/** Error thrown when {@linkcode Deadline} times out. */ export class DeadlineError extends Error {
  /**
   * Constructs a new {@linkcode DeadlineError} instance.
   *
   * @example
   * ```
   * import { DeadlineError } from "@std/async/deadline";
   *
   * throw new DeadlineError();
   * ```
   */ constructor(){
    super("Deadline");
    this.name = this.constructor.name;
  }
}
/**
 * Create a promise which will be rejected with {@linkcode DeadlineError} when
 * a given delay is exceeded.
 *
 * Note: Prefer to use {@linkcode AbortSignal.timeout} instead for the APIs
 * that accept {@linkcode AbortSignal}.
 *
 * @example
 * ```ts
 * import { deadline } from "@std/async/deadline";
 * import { delay } from "@std/async/delay";
 *
 * const delayedPromise = delay(1000);
 * // Below throws `DeadlineError` after 10 ms
 * const result = await deadline(delayedPromise, 10);
 * ```
 */ export function deadline(p, ms, options = {}) {
  const controller = new AbortController();
  const { signal } = options;
  if (signal?.aborted) {
    return Promise.reject(new DeadlineError());
  }
  signal?.addEventListener("abort", ()=>controller.abort(signal.reason));
  const d = delay(ms, {
    signal: controller.signal
  }).catch(()=>{}) // Do NOTHING on abort.
  .then(()=>Promise.reject(new DeadlineError()));
  return Promise.race([
    p.finally(()=>controller.abort()),
    d
  ]);
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvYXN5bmMvMC4yMTcuMC9kZWFkbGluZS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvLyBDb3B5cmlnaHQgMjAxOC0yMDI0IHRoZSBEZW5vIGF1dGhvcnMuIEFsbCByaWdodHMgcmVzZXJ2ZWQuIE1JVCBsaWNlbnNlLlxuLy8gVGhpcyBtb2R1bGUgaXMgYnJvd3NlciBjb21wYXRpYmxlLlxuXG5pbXBvcnQgeyBkZWxheSB9IGZyb20gXCIuL2RlbGF5LnRzXCI7XG5cbi8qKiBPcHRpb25zIGZvciB7QGxpbmtjb2RlIERlYWRsaW5lfS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgRGVhZGxpbmVPcHRpb25zIHtcbiAgLyoqIFNpZ25hbCB1c2VkIHRvIGFib3J0IHRoZSBkZWFkbGluZS4gKi9cbiAgc2lnbmFsPzogQWJvcnRTaWduYWw7XG59XG5cbi8qKiBFcnJvciB0aHJvd24gd2hlbiB7QGxpbmtjb2RlIERlYWRsaW5lfSB0aW1lcyBvdXQuICovXG5leHBvcnQgY2xhc3MgRGVhZGxpbmVFcnJvciBleHRlbmRzIEVycm9yIHtcbiAgLyoqXG4gICAqIENvbnN0cnVjdHMgYSBuZXcge0BsaW5rY29kZSBEZWFkbGluZUVycm9yfSBpbnN0YW5jZS5cbiAgICpcbiAgICogQGV4YW1wbGVcbiAgICogYGBgXG4gICAqIGltcG9ydCB7IERlYWRsaW5lRXJyb3IgfSBmcm9tIFwiQHN0ZC9hc3luYy9kZWFkbGluZVwiO1xuICAgKlxuICAgKiB0aHJvdyBuZXcgRGVhZGxpbmVFcnJvcigpO1xuICAgKiBgYGBcbiAgICovXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKFwiRGVhZGxpbmVcIik7XG4gICAgdGhpcy5uYW1lID0gdGhpcy5jb25zdHJ1Y3Rvci5uYW1lO1xuICB9XG59XG5cbi8qKlxuICogQ3JlYXRlIGEgcHJvbWlzZSB3aGljaCB3aWxsIGJlIHJlamVjdGVkIHdpdGgge0BsaW5rY29kZSBEZWFkbGluZUVycm9yfSB3aGVuXG4gKiBhIGdpdmVuIGRlbGF5IGlzIGV4Y2VlZGVkLlxuICpcbiAqIE5vdGU6IFByZWZlciB0byB1c2Uge0BsaW5rY29kZSBBYm9ydFNpZ25hbC50aW1lb3V0fSBpbnN0ZWFkIGZvciB0aGUgQVBJc1xuICogdGhhdCBhY2NlcHQge0BsaW5rY29kZSBBYm9ydFNpZ25hbH0uXG4gKlxuICogQGV4YW1wbGVcbiAqIGBgYHRzXG4gKiBpbXBvcnQgeyBkZWFkbGluZSB9IGZyb20gXCJAc3RkL2FzeW5jL2RlYWRsaW5lXCI7XG4gKiBpbXBvcnQgeyBkZWxheSB9IGZyb20gXCJAc3RkL2FzeW5jL2RlbGF5XCI7XG4gKlxuICogY29uc3QgZGVsYXllZFByb21pc2UgPSBkZWxheSgxMDAwKTtcbiAqIC8vIEJlbG93IHRocm93cyBgRGVhZGxpbmVFcnJvcmAgYWZ0ZXIgMTAgbXNcbiAqIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGRlYWRsaW5lKGRlbGF5ZWRQcm9taXNlLCAxMCk7XG4gKiBgYGBcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRlYWRsaW5lPFQ+KFxuICBwOiBQcm9taXNlPFQ+LFxuICBtczogbnVtYmVyLFxuICBvcHRpb25zOiBEZWFkbGluZU9wdGlvbnMgPSB7fSxcbik6IFByb21pc2U8VD4ge1xuICBjb25zdCBjb250cm9sbGVyID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB7IHNpZ25hbCB9ID0gb3B0aW9ucztcbiAgaWYgKHNpZ25hbD8uYWJvcnRlZCkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRGVhZGxpbmVFcnJvcigpKTtcbiAgfVxuICBzaWduYWw/LmFkZEV2ZW50TGlzdGVuZXIoXCJhYm9ydFwiLCAoKSA9PiBjb250cm9sbGVyLmFib3J0KHNpZ25hbC5yZWFzb24pKTtcbiAgY29uc3QgZCA9IGRlbGF5KG1zLCB7IHNpZ25hbDogY29udHJvbGxlci5zaWduYWwgfSlcbiAgICAuY2F0Y2goKCkgPT4ge30pIC8vIERvIE5PVEhJTkcgb24gYWJvcnQuXG4gICAgLnRoZW4oKCkgPT4gUHJvbWlzZS5yZWplY3QobmV3IERlYWRsaW5lRXJyb3IoKSkpO1xuICByZXR1cm4gUHJvbWlzZS5yYWNlKFtwLmZpbmFsbHkoKCkgPT4gY29udHJvbGxlci5hYm9ydCgpKSwgZF0pO1xufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLDBFQUEwRTtBQUMxRSxxQ0FBcUM7QUFFckMsU0FBUyxLQUFLLFFBQVEsYUFBYTtBQVFuQyxzREFBc0QsR0FDdEQsT0FBTyxNQUFNLHNCQUFzQjtFQUNqQzs7Ozs7Ozs7O0dBU0MsR0FDRCxhQUFjO0lBQ1osS0FBSyxDQUFDO0lBQ04sSUFBSSxDQUFDLElBQUksR0FBRyxJQUFJLENBQUMsV0FBVyxDQUFDLElBQUk7RUFDbkM7QUFDRjtBQUVBOzs7Ozs7Ozs7Ozs7Ozs7O0NBZ0JDLEdBQ0QsT0FBTyxTQUFTLFNBQ2QsQ0FBYSxFQUNiLEVBQVUsRUFDVixVQUEyQixDQUFDLENBQUM7RUFFN0IsTUFBTSxhQUFhLElBQUk7RUFDdkIsTUFBTSxFQUFFLE1BQU0sRUFBRSxHQUFHO0VBQ25CLElBQUksUUFBUSxTQUFTO0lBQ25CLE9BQU8sUUFBUSxNQUFNLENBQUMsSUFBSTtFQUM1QjtFQUNBLFFBQVEsaUJBQWlCLFNBQVMsSUFBTSxXQUFXLEtBQUssQ0FBQyxPQUFPLE1BQU07RUFDdEUsTUFBTSxJQUFJLE1BQU0sSUFBSTtJQUFFLFFBQVEsV0FBVyxNQUFNO0VBQUMsR0FDN0MsS0FBSyxDQUFDLEtBQU8sR0FBRyx1QkFBdUI7R0FDdkMsSUFBSSxDQUFDLElBQU0sUUFBUSxNQUFNLENBQUMsSUFBSTtFQUNqQyxPQUFPLFFBQVEsSUFBSSxDQUFDO0lBQUMsRUFBRSxPQUFPLENBQUMsSUFBTSxXQUFXLEtBQUs7SUFBSztHQUFFO0FBQzlEIn0=