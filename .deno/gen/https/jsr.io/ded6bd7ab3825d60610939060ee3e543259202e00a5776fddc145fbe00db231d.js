// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
// This module is browser compatible.
/**
 * A debounced function that will be delayed by a given `wait`
 * time in milliseconds. If the method is called again before
 * the timeout expires, the previous call will be aborted.
 */ /**
 * Creates a debounced function that delays the given `func`
 * by a given `wait` time in milliseconds. If the method is called
 * again before the timeout expires, the previous call will be
 * aborted.
 *
 * @example
 * ```
 * import { debounce } from "@std/async/debounce";
 *
 * await Array.fromAsync(
 *   Deno.watchFs('./'),
 *   debounce((event) => {
 *     console.log('[%s] %s', event.kind, event.paths[0]);
 *   }, 200),
 * );
 * // wait 200ms ...
 * // output: Function debounced after 200ms with baz
 * ```
 *
 * @param fn    The function to debounce.
 * @param wait  The time in milliseconds to delay the function.
 */ // deno-lint-ignore no-explicit-any
export function debounce(fn, wait) {
  let timeout = null;
  let flush = null;
  const debounced = (...args)=>{
    debounced.clear();
    flush = ()=>{
      debounced.clear();
      fn.call(debounced, ...args);
    };
    timeout = setTimeout(flush, wait);
  };
  debounced.clear = ()=>{
    if (typeof timeout === "number") {
      clearTimeout(timeout);
      timeout = null;
      flush = null;
    }
  };
  debounced.flush = ()=>{
    flush?.();
  };
  Object.defineProperty(debounced, "pending", {
    get: ()=>typeof timeout === "number"
  });
  return debounced;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvYXN5bmMvMC4yMTcuMC9kZWJvdW5jZS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvLyBDb3B5cmlnaHQgMjAxOC0yMDI0IHRoZSBEZW5vIGF1dGhvcnMuIEFsbCByaWdodHMgcmVzZXJ2ZWQuIE1JVCBsaWNlbnNlLlxuLy8gVGhpcyBtb2R1bGUgaXMgYnJvd3NlciBjb21wYXRpYmxlLlxuXG4vKipcbiAqIEEgZGVib3VuY2VkIGZ1bmN0aW9uIHRoYXQgd2lsbCBiZSBkZWxheWVkIGJ5IGEgZ2l2ZW4gYHdhaXRgXG4gKiB0aW1lIGluIG1pbGxpc2Vjb25kcy4gSWYgdGhlIG1ldGhvZCBpcyBjYWxsZWQgYWdhaW4gYmVmb3JlXG4gKiB0aGUgdGltZW91dCBleHBpcmVzLCB0aGUgcHJldmlvdXMgY2FsbCB3aWxsIGJlIGFib3J0ZWQuXG4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgRGVib3VuY2VkRnVuY3Rpb248VCBleHRlbmRzIEFycmF5PHVua25vd24+PiB7XG4gICguLi5hcmdzOiBUKTogdm9pZDtcbiAgLyoqIENsZWFycyB0aGUgZGVib3VuY2UgdGltZW91dCBhbmQgb21pdHMgY2FsbGluZyB0aGUgZGVib3VuY2VkIGZ1bmN0aW9uLiAqL1xuICBjbGVhcigpOiB2b2lkO1xuICAvKiogQ2xlYXJzIHRoZSBkZWJvdW5jZSB0aW1lb3V0IGFuZCBjYWxscyB0aGUgZGVib3VuY2VkIGZ1bmN0aW9uIGltbWVkaWF0ZWx5LiAqL1xuICBmbHVzaCgpOiB2b2lkO1xuICAvKiogUmV0dXJucyBhIGJvb2xlYW4gd2hldGhlciBhIGRlYm91bmNlIGNhbGwgaXMgcGVuZGluZyBvciBub3QuICovXG4gIHJlYWRvbmx5IHBlbmRpbmc6IGJvb2xlYW47XG59XG5cbi8qKlxuICogQ3JlYXRlcyBhIGRlYm91bmNlZCBmdW5jdGlvbiB0aGF0IGRlbGF5cyB0aGUgZ2l2ZW4gYGZ1bmNgXG4gKiBieSBhIGdpdmVuIGB3YWl0YCB0aW1lIGluIG1pbGxpc2Vjb25kcy4gSWYgdGhlIG1ldGhvZCBpcyBjYWxsZWRcbiAqIGFnYWluIGJlZm9yZSB0aGUgdGltZW91dCBleHBpcmVzLCB0aGUgcHJldmlvdXMgY2FsbCB3aWxsIGJlXG4gKiBhYm9ydGVkLlxuICpcbiAqIEBleGFtcGxlXG4gKiBgYGBcbiAqIGltcG9ydCB7IGRlYm91bmNlIH0gZnJvbSBcIkBzdGQvYXN5bmMvZGVib3VuY2VcIjtcbiAqXG4gKiBhd2FpdCBBcnJheS5mcm9tQXN5bmMoXG4gKiAgIERlbm8ud2F0Y2hGcygnLi8nKSxcbiAqICAgZGVib3VuY2UoKGV2ZW50KSA9PiB7XG4gKiAgICAgY29uc29sZS5sb2coJ1slc10gJXMnLCBldmVudC5raW5kLCBldmVudC5wYXRoc1swXSk7XG4gKiAgIH0sIDIwMCksXG4gKiApO1xuICogLy8gd2FpdCAyMDBtcyAuLi5cbiAqIC8vIG91dHB1dDogRnVuY3Rpb24gZGVib3VuY2VkIGFmdGVyIDIwMG1zIHdpdGggYmF6XG4gKiBgYGBcbiAqXG4gKiBAcGFyYW0gZm4gICAgVGhlIGZ1bmN0aW9uIHRvIGRlYm91bmNlLlxuICogQHBhcmFtIHdhaXQgIFRoZSB0aW1lIGluIG1pbGxpc2Vjb25kcyB0byBkZWxheSB0aGUgZnVuY3Rpb24uXG4gKi9cbi8vIGRlbm8tbGludC1pZ25vcmUgbm8tZXhwbGljaXQtYW55XG5leHBvcnQgZnVuY3Rpb24gZGVib3VuY2U8VCBleHRlbmRzIEFycmF5PGFueT4+KFxuICBmbjogKHRoaXM6IERlYm91bmNlZEZ1bmN0aW9uPFQ+LCAuLi5hcmdzOiBUKSA9PiB2b2lkLFxuICB3YWl0OiBudW1iZXIsXG4pOiBEZWJvdW5jZWRGdW5jdGlvbjxUPiB7XG4gIGxldCB0aW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgbGV0IGZsdXNoOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBjb25zdCBkZWJvdW5jZWQ6IERlYm91bmNlZEZ1bmN0aW9uPFQ+ID0gKCguLi5hcmdzOiBUKSA9PiB7XG4gICAgZGVib3VuY2VkLmNsZWFyKCk7XG4gICAgZmx1c2ggPSAoKSA9PiB7XG4gICAgICBkZWJvdW5jZWQuY2xlYXIoKTtcbiAgICAgIGZuLmNhbGwoZGVib3VuY2VkLCAuLi5hcmdzKTtcbiAgICB9O1xuICAgIHRpbWVvdXQgPSBzZXRUaW1lb3V0KGZsdXNoLCB3YWl0KTtcbiAgfSkgYXMgRGVib3VuY2VkRnVuY3Rpb248VD47XG5cbiAgZGVib3VuY2VkLmNsZWFyID0gKCkgPT4ge1xuICAgIGlmICh0eXBlb2YgdGltZW91dCA9PT0gXCJudW1iZXJcIikge1xuICAgICAgY2xlYXJUaW1lb3V0KHRpbWVvdXQpO1xuICAgICAgdGltZW91dCA9IG51bGw7XG4gICAgICBmbHVzaCA9IG51bGw7XG4gICAgfVxuICB9O1xuXG4gIGRlYm91bmNlZC5mbHVzaCA9ICgpID0+IHtcbiAgICBmbHVzaD8uKCk7XG4gIH07XG5cbiAgT2JqZWN0LmRlZmluZVByb3BlcnR5KGRlYm91bmNlZCwgXCJwZW5kaW5nXCIsIHtcbiAgICBnZXQ6ICgpID0+IHR5cGVvZiB0aW1lb3V0ID09PSBcIm51bWJlclwiLFxuICB9KTtcblxuICByZXR1cm4gZGVib3VuY2VkO1xufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLDBFQUEwRTtBQUMxRSxxQ0FBcUM7QUFFckM7Ozs7Q0FJQyxHQVdEOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0NBc0JDLEdBQ0QsbUNBQW1DO0FBQ25DLE9BQU8sU0FBUyxTQUNkLEVBQW9ELEVBQ3BELElBQVk7RUFFWixJQUFJLFVBQXlCO0VBQzdCLElBQUksUUFBNkI7RUFFakMsTUFBTSxZQUFtQyxDQUFDLEdBQUc7SUFDM0MsVUFBVSxLQUFLO0lBQ2YsUUFBUTtNQUNOLFVBQVUsS0FBSztNQUNmLEdBQUcsSUFBSSxDQUFDLGNBQWM7SUFDeEI7SUFDQSxVQUFVLFdBQVcsT0FBTztFQUM5QjtFQUVBLFVBQVUsS0FBSyxHQUFHO0lBQ2hCLElBQUksT0FBTyxZQUFZLFVBQVU7TUFDL0IsYUFBYTtNQUNiLFVBQVU7TUFDVixRQUFRO0lBQ1Y7RUFDRjtFQUVBLFVBQVUsS0FBSyxHQUFHO0lBQ2hCO0VBQ0Y7RUFFQSxPQUFPLGNBQWMsQ0FBQyxXQUFXLFdBQVc7SUFDMUMsS0FBSyxJQUFNLE9BQU8sWUFBWTtFQUNoQztFQUVBLE9BQU87QUFDVCJ9