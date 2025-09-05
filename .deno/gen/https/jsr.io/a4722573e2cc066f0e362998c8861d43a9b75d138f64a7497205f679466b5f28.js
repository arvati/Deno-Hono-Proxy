// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
// This module is browser compatible.
var _computedKey;
_computedKey = Symbol.asyncIterator;
/**
 * Multiplexes multiple async iterators into a single stream. It currently
 * makes an assumption that the final result (the value returned and not
 * yielded from the iterator) does not matter; if there is any result, it is
 * discarded.
 *
 * @example
 * ```ts
 * import { MuxAsyncIterator } from "@std/async/mux_async_iterator";
 *
 * async function* gen123(): AsyncIterableIterator<number> {
 *   yield 1;
 *   yield 2;
 *   yield 3;
 * }
 *
 * async function* gen456(): AsyncIterableIterator<number> {
 *   yield 4;
 *   yield 5;
 *   yield 6;
 * }
 *
 * const mux = new MuxAsyncIterator<number>();
 * mux.add(gen123());
 * mux.add(gen456());
 * for await (const value of mux) {
 *   // ...
 * }
 * // ..
 * ```
 */ export class MuxAsyncIterator {
  #iteratorCount = 0;
  #yields = [];
  // deno-lint-ignore no-explicit-any
  #throws = [];
  #signal = Promise.withResolvers();
  /** Add an async iterable to the stream. */ add(iterable) {
    ++this.#iteratorCount;
    this.#callIteratorNext(iterable[Symbol.asyncIterator]());
  }
  async #callIteratorNext(iterator) {
    try {
      const { value, done } = await iterator.next();
      if (done) {
        --this.#iteratorCount;
      } else {
        this.#yields.push({
          iterator,
          value
        });
      }
    } catch (e) {
      this.#throws.push(e);
    }
    this.#signal.resolve();
  }
  /** Returns an async iterator of the stream. */ async *iterate() {
    while(this.#iteratorCount > 0){
      // Sleep until any of the wrapped iterators yields.
      await this.#signal.promise;
      // Note that while we're looping over `yields`, new items may be added.
      for (const { iterator, value } of this.#yields){
        yield value;
        this.#callIteratorNext(iterator);
      }
      if (this.#throws.length) {
        for (const e of this.#throws){
          throw e;
        }
        this.#throws.length = 0;
      }
      // Clear the `yields` list and reset the `signal` promise.
      this.#yields.length = 0;
      this.#signal = Promise.withResolvers();
    }
  }
  /** Implements an async iterator for the stream. */ [_computedKey]() {
    return this.iterate();
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvYXN5bmMvMC4yMTcuMC9tdXhfYXN5bmNfaXRlcmF0b3IudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gQ29weXJpZ2h0IDIwMTgtMjAyNCB0aGUgRGVubyBhdXRob3JzLiBBbGwgcmlnaHRzIHJlc2VydmVkLiBNSVQgbGljZW5zZS5cbi8vIFRoaXMgbW9kdWxlIGlzIGJyb3dzZXIgY29tcGF0aWJsZS5cblxuaW50ZXJmYWNlIFRhZ2dlZFlpZWxkZWRWYWx1ZTxUPiB7XG4gIGl0ZXJhdG9yOiBBc3luY0l0ZXJhdG9yPFQ+O1xuICB2YWx1ZTogVDtcbn1cblxuLyoqXG4gKiBNdWx0aXBsZXhlcyBtdWx0aXBsZSBhc3luYyBpdGVyYXRvcnMgaW50byBhIHNpbmdsZSBzdHJlYW0uIEl0IGN1cnJlbnRseVxuICogbWFrZXMgYW4gYXNzdW1wdGlvbiB0aGF0IHRoZSBmaW5hbCByZXN1bHQgKHRoZSB2YWx1ZSByZXR1cm5lZCBhbmQgbm90XG4gKiB5aWVsZGVkIGZyb20gdGhlIGl0ZXJhdG9yKSBkb2VzIG5vdCBtYXR0ZXI7IGlmIHRoZXJlIGlzIGFueSByZXN1bHQsIGl0IGlzXG4gKiBkaXNjYXJkZWQuXG4gKlxuICogQGV4YW1wbGVcbiAqIGBgYHRzXG4gKiBpbXBvcnQgeyBNdXhBc3luY0l0ZXJhdG9yIH0gZnJvbSBcIkBzdGQvYXN5bmMvbXV4X2FzeW5jX2l0ZXJhdG9yXCI7XG4gKlxuICogYXN5bmMgZnVuY3Rpb24qIGdlbjEyMygpOiBBc3luY0l0ZXJhYmxlSXRlcmF0b3I8bnVtYmVyPiB7XG4gKiAgIHlpZWxkIDE7XG4gKiAgIHlpZWxkIDI7XG4gKiAgIHlpZWxkIDM7XG4gKiB9XG4gKlxuICogYXN5bmMgZnVuY3Rpb24qIGdlbjQ1NigpOiBBc3luY0l0ZXJhYmxlSXRlcmF0b3I8bnVtYmVyPiB7XG4gKiAgIHlpZWxkIDQ7XG4gKiAgIHlpZWxkIDU7XG4gKiAgIHlpZWxkIDY7XG4gKiB9XG4gKlxuICogY29uc3QgbXV4ID0gbmV3IE11eEFzeW5jSXRlcmF0b3I8bnVtYmVyPigpO1xuICogbXV4LmFkZChnZW4xMjMoKSk7XG4gKiBtdXguYWRkKGdlbjQ1NigpKTtcbiAqIGZvciBhd2FpdCAoY29uc3QgdmFsdWUgb2YgbXV4KSB7XG4gKiAgIC8vIC4uLlxuICogfVxuICogLy8gLi5cbiAqIGBgYFxuICovXG5leHBvcnQgY2xhc3MgTXV4QXN5bmNJdGVyYXRvcjxUPiBpbXBsZW1lbnRzIEFzeW5jSXRlcmFibGU8VD4ge1xuICAjaXRlcmF0b3JDb3VudCA9IDA7XG4gICN5aWVsZHM6IEFycmF5PFRhZ2dlZFlpZWxkZWRWYWx1ZTxUPj4gPSBbXTtcbiAgLy8gZGVuby1saW50LWlnbm9yZSBuby1leHBsaWNpdC1hbnlcbiAgI3Rocm93czogYW55W10gPSBbXTtcbiAgI3NpZ25hbCA9IFByb21pc2Uud2l0aFJlc29sdmVyczx2b2lkPigpO1xuXG4gIC8qKiBBZGQgYW4gYXN5bmMgaXRlcmFibGUgdG8gdGhlIHN0cmVhbS4gKi9cbiAgYWRkKGl0ZXJhYmxlOiBBc3luY0l0ZXJhYmxlPFQ+KSB7XG4gICAgKyt0aGlzLiNpdGVyYXRvckNvdW50O1xuICAgIHRoaXMuI2NhbGxJdGVyYXRvck5leHQoaXRlcmFibGVbU3ltYm9sLmFzeW5jSXRlcmF0b3JdKCkpO1xuICB9XG5cbiAgYXN5bmMgI2NhbGxJdGVyYXRvck5leHQoXG4gICAgaXRlcmF0b3I6IEFzeW5jSXRlcmF0b3I8VD4sXG4gICkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB7IHZhbHVlLCBkb25lIH0gPSBhd2FpdCBpdGVyYXRvci5uZXh0KCk7XG4gICAgICBpZiAoZG9uZSkge1xuICAgICAgICAtLXRoaXMuI2l0ZXJhdG9yQ291bnQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLiN5aWVsZHMucHVzaCh7IGl0ZXJhdG9yLCB2YWx1ZSB9KTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICB0aGlzLiN0aHJvd3MucHVzaChlKTtcbiAgICB9XG4gICAgdGhpcy4jc2lnbmFsLnJlc29sdmUoKTtcbiAgfVxuXG4gIC8qKiBSZXR1cm5zIGFuIGFzeW5jIGl0ZXJhdG9yIG9mIHRoZSBzdHJlYW0uICovXG4gIGFzeW5jICppdGVyYXRlKCk6IEFzeW5jSXRlcmFibGVJdGVyYXRvcjxUPiB7XG4gICAgd2hpbGUgKHRoaXMuI2l0ZXJhdG9yQ291bnQgPiAwKSB7XG4gICAgICAvLyBTbGVlcCB1bnRpbCBhbnkgb2YgdGhlIHdyYXBwZWQgaXRlcmF0b3JzIHlpZWxkcy5cbiAgICAgIGF3YWl0IHRoaXMuI3NpZ25hbC5wcm9taXNlO1xuXG4gICAgICAvLyBOb3RlIHRoYXQgd2hpbGUgd2UncmUgbG9vcGluZyBvdmVyIGB5aWVsZHNgLCBuZXcgaXRlbXMgbWF5IGJlIGFkZGVkLlxuICAgICAgZm9yIChjb25zdCB7IGl0ZXJhdG9yLCB2YWx1ZSB9IG9mIHRoaXMuI3lpZWxkcykge1xuICAgICAgICB5aWVsZCB2YWx1ZTtcbiAgICAgICAgdGhpcy4jY2FsbEl0ZXJhdG9yTmV4dChpdGVyYXRvcik7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLiN0aHJvd3MubGVuZ3RoKSB7XG4gICAgICAgIGZvciAoY29uc3QgZSBvZiB0aGlzLiN0aHJvd3MpIHtcbiAgICAgICAgICB0aHJvdyBlO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuI3Rocm93cy5sZW5ndGggPSAwO1xuICAgICAgfVxuICAgICAgLy8gQ2xlYXIgdGhlIGB5aWVsZHNgIGxpc3QgYW5kIHJlc2V0IHRoZSBgc2lnbmFsYCBwcm9taXNlLlxuICAgICAgdGhpcy4jeWllbGRzLmxlbmd0aCA9IDA7XG4gICAgICB0aGlzLiNzaWduYWwgPSBQcm9taXNlLndpdGhSZXNvbHZlcnM8dm9pZD4oKTtcbiAgICB9XG4gIH1cblxuICAvKiogSW1wbGVtZW50cyBhbiBhc3luYyBpdGVyYXRvciBmb3IgdGhlIHN0cmVhbS4gKi9cbiAgW1N5bWJvbC5hc3luY0l0ZXJhdG9yXSgpOiBBc3luY0l0ZXJhdG9yPFQ+IHtcbiAgICByZXR1cm4gdGhpcy5pdGVyYXRlKCk7XG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSwwRUFBMEU7QUFDMUUscUNBQXFDOztlQTRGbEMsT0FBTyxhQUFhO0FBckZ2Qjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0NBOEJDLEdBQ0QsT0FBTyxNQUFNO0VBQ1gsQ0FBQyxhQUFhLEdBQUcsRUFBRTtFQUNuQixDQUFDLE1BQU0sR0FBaUMsRUFBRSxDQUFDO0VBQzNDLG1DQUFtQztFQUNuQyxDQUFDLE1BQU0sR0FBVSxFQUFFLENBQUM7RUFDcEIsQ0FBQyxNQUFNLEdBQUcsUUFBUSxhQUFhLEdBQVM7RUFFeEMseUNBQXlDLEdBQ3pDLElBQUksUUFBMEIsRUFBRTtJQUM5QixFQUFFLElBQUksQ0FBQyxDQUFDLGFBQWE7SUFDckIsSUFBSSxDQUFDLENBQUMsZ0JBQWdCLENBQUMsUUFBUSxDQUFDLE9BQU8sYUFBYSxDQUFDO0VBQ3ZEO0VBRUEsTUFBTSxDQUFDLGdCQUFnQixDQUNyQixRQUEwQjtJQUUxQixJQUFJO01BQ0YsTUFBTSxFQUFFLEtBQUssRUFBRSxJQUFJLEVBQUUsR0FBRyxNQUFNLFNBQVMsSUFBSTtNQUMzQyxJQUFJLE1BQU07UUFDUixFQUFFLElBQUksQ0FBQyxDQUFDLGFBQWE7TUFDdkIsT0FBTztRQUNMLElBQUksQ0FBQyxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUM7VUFBRTtVQUFVO1FBQU07TUFDdEM7SUFDRixFQUFFLE9BQU8sR0FBRztNQUNWLElBQUksQ0FBQyxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUM7SUFDcEI7SUFDQSxJQUFJLENBQUMsQ0FBQyxNQUFNLENBQUMsT0FBTztFQUN0QjtFQUVBLDZDQUE2QyxHQUM3QyxPQUFPLFVBQW9DO0lBQ3pDLE1BQU8sSUFBSSxDQUFDLENBQUMsYUFBYSxHQUFHLEVBQUc7TUFDOUIsbURBQW1EO01BQ25ELE1BQU0sSUFBSSxDQUFDLENBQUMsTUFBTSxDQUFDLE9BQU87TUFFMUIsdUVBQXVFO01BQ3ZFLEtBQUssTUFBTSxFQUFFLFFBQVEsRUFBRSxLQUFLLEVBQUUsSUFBSSxJQUFJLENBQUMsQ0FBQyxNQUFNLENBQUU7UUFDOUMsTUFBTTtRQUNOLElBQUksQ0FBQyxDQUFDLGdCQUFnQixDQUFDO01BQ3pCO01BRUEsSUFBSSxJQUFJLENBQUMsQ0FBQyxNQUFNLENBQUMsTUFBTSxFQUFFO1FBQ3ZCLEtBQUssTUFBTSxLQUFLLElBQUksQ0FBQyxDQUFDLE1BQU0sQ0FBRTtVQUM1QixNQUFNO1FBQ1I7UUFDQSxJQUFJLENBQUMsQ0FBQyxNQUFNLENBQUMsTUFBTSxHQUFHO01BQ3hCO01BQ0EsMERBQTBEO01BQzFELElBQUksQ0FBQyxDQUFDLE1BQU0sQ0FBQyxNQUFNLEdBQUc7TUFDdEIsSUFBSSxDQUFDLENBQUMsTUFBTSxHQUFHLFFBQVEsYUFBYTtJQUN0QztFQUNGO0VBRUEsaURBQWlELEdBQ2pELGlCQUEyQztJQUN6QyxPQUFPLElBQUksQ0FBQyxPQUFPO0VBQ3JCO0FBQ0YifQ==