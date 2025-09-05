// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
// This module is browser compatible.
/** Utility for representing n-tuple. Used in {@linkcode tee}. */ class Queue {
  #source;
  #queue;
  head;
  done;
  constructor(iterable){
    this.#source = iterable[Symbol.asyncIterator]();
    this.#queue = {
      value: undefined,
      next: undefined
    };
    this.head = this.#queue;
    this.done = false;
  }
  async next() {
    const result = await this.#source.next();
    if (!result.done) {
      const nextNode = {
        value: result.value,
        next: undefined
      };
      this.#queue.next = nextNode;
      this.#queue = nextNode;
    } else {
      this.done = true;
    }
  }
}
/**
 * Branches the given async iterable into the `n` branches.
 *
 * @example
 * ```ts
 * import { tee } from "@std/async/tee";
 *
 * const gen = async function* gen() {
 *   yield 1;
 *   yield 2;
 *   yield 3;
 * };
 *
 * const [branch1, branch2] = tee(gen());
 *
 * for await (const n of branch1) {
 *   console.log(n); // => 1, 2, 3
 * }
 *
 * for await (const n of branch2) {
 *   console.log(n); // => 1, 2, 3
 * }
 * ```
 */ export function tee(iterable, n = 2) {
  const queue = new Queue(iterable);
  async function* generator() {
    let buffer = queue.head;
    while(true){
      if (buffer.next) {
        buffer = buffer.next;
        yield buffer.value;
      } else if (queue.done) {
        return;
      } else {
        await queue.next();
      }
    }
  }
  return Array.from({
    length: n
  }).map(()=>generator());
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvYXN5bmMvMC4yMTcuMC90ZWUudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gQ29weXJpZ2h0IDIwMTgtMjAyNCB0aGUgRGVubyBhdXRob3JzLiBBbGwgcmlnaHRzIHJlc2VydmVkLiBNSVQgbGljZW5zZS5cbi8vIFRoaXMgbW9kdWxlIGlzIGJyb3dzZXIgY29tcGF0aWJsZS5cblxuLyoqIFV0aWxpdHkgZm9yIHJlcHJlc2VudGluZyBuLXR1cGxlLiBVc2VkIGluIHtAbGlua2NvZGUgdGVlfS4gKi9cbmV4cG9ydCB0eXBlIFR1cGxlPFQsIE4gZXh0ZW5kcyBudW1iZXI+ID0gTiBleHRlbmRzIE5cbiAgPyBudW1iZXIgZXh0ZW5kcyBOID8gVFtdIDogVHVwbGVPZjxULCBOLCBbXT5cbiAgOiBuZXZlcjtcblxuLyoqIFV0aWxpdHkgZm9yIHJlcHJlc2VudGluZyBuLXR1cGxlIG9mLiBVc2VkIGluIHtAbGlua2NvZGUgVHVwbGV9LiAqL1xuZXhwb3J0IHR5cGUgVHVwbGVPZjxULCBOIGV4dGVuZHMgbnVtYmVyLCBSIGV4dGVuZHMgdW5rbm93bltdPiA9XG4gIFJbXCJsZW5ndGhcIl0gZXh0ZW5kcyBOID8gUlxuICAgIDogVHVwbGVPZjxULCBOLCBbVCwgLi4uUl0+O1xuXG5pbnRlcmZhY2UgUXVldWVOb2RlPFQ+IHtcbiAgdmFsdWU6IFQ7XG4gIG5leHQ6IFF1ZXVlTm9kZTxUPiB8IHVuZGVmaW5lZDtcbn1cblxuY2xhc3MgUXVldWU8VD4ge1xuICAjc291cmNlOiBBc3luY0l0ZXJhdG9yPFQ+O1xuICAjcXVldWU6IFF1ZXVlTm9kZTxUPjtcbiAgaGVhZDogUXVldWVOb2RlPFQ+O1xuXG4gIGRvbmU6IGJvb2xlYW47XG5cbiAgY29uc3RydWN0b3IoaXRlcmFibGU6IEFzeW5jSXRlcmFibGU8VD4pIHtcbiAgICB0aGlzLiNzb3VyY2UgPSBpdGVyYWJsZVtTeW1ib2wuYXN5bmNJdGVyYXRvcl0oKTtcbiAgICB0aGlzLiNxdWV1ZSA9IHtcbiAgICAgIHZhbHVlOiB1bmRlZmluZWQhLFxuICAgICAgbmV4dDogdW5kZWZpbmVkLFxuICAgIH07XG4gICAgdGhpcy5oZWFkID0gdGhpcy4jcXVldWU7XG4gICAgdGhpcy5kb25lID0gZmFsc2U7XG4gIH1cblxuICBhc3luYyBuZXh0KCkge1xuICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IHRoaXMuI3NvdXJjZS5uZXh0KCk7XG4gICAgaWYgKCFyZXN1bHQuZG9uZSkge1xuICAgICAgY29uc3QgbmV4dE5vZGU6IFF1ZXVlTm9kZTxUPiA9IHtcbiAgICAgICAgdmFsdWU6IHJlc3VsdC52YWx1ZSxcbiAgICAgICAgbmV4dDogdW5kZWZpbmVkLFxuICAgICAgfTtcbiAgICAgIHRoaXMuI3F1ZXVlLm5leHQgPSBuZXh0Tm9kZTtcbiAgICAgIHRoaXMuI3F1ZXVlID0gbmV4dE5vZGU7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZG9uZSA9IHRydWU7XG4gICAgfVxuICB9XG59XG5cbi8qKlxuICogQnJhbmNoZXMgdGhlIGdpdmVuIGFzeW5jIGl0ZXJhYmxlIGludG8gdGhlIGBuYCBicmFuY2hlcy5cbiAqXG4gKiBAZXhhbXBsZVxuICogYGBgdHNcbiAqIGltcG9ydCB7IHRlZSB9IGZyb20gXCJAc3RkL2FzeW5jL3RlZVwiO1xuICpcbiAqIGNvbnN0IGdlbiA9IGFzeW5jIGZ1bmN0aW9uKiBnZW4oKSB7XG4gKiAgIHlpZWxkIDE7XG4gKiAgIHlpZWxkIDI7XG4gKiAgIHlpZWxkIDM7XG4gKiB9O1xuICpcbiAqIGNvbnN0IFticmFuY2gxLCBicmFuY2gyXSA9IHRlZShnZW4oKSk7XG4gKlxuICogZm9yIGF3YWl0IChjb25zdCBuIG9mIGJyYW5jaDEpIHtcbiAqICAgY29uc29sZS5sb2cobik7IC8vID0+IDEsIDIsIDNcbiAqIH1cbiAqXG4gKiBmb3IgYXdhaXQgKGNvbnN0IG4gb2YgYnJhbmNoMikge1xuICogICBjb25zb2xlLmxvZyhuKTsgLy8gPT4gMSwgMiwgM1xuICogfVxuICogYGBgXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiB0ZWU8VCwgTiBleHRlbmRzIG51bWJlciA9IDI+KFxuICBpdGVyYWJsZTogQXN5bmNJdGVyYWJsZTxUPixcbiAgbjogTiA9IDIgYXMgTixcbik6IFR1cGxlPEFzeW5jSXRlcmFibGU8VD4sIE4+IHtcbiAgY29uc3QgcXVldWUgPSBuZXcgUXVldWU8VD4oaXRlcmFibGUpO1xuXG4gIGFzeW5jIGZ1bmN0aW9uKiBnZW5lcmF0b3IoKTogQXN5bmNHZW5lcmF0b3I8VD4ge1xuICAgIGxldCBidWZmZXIgPSBxdWV1ZS5oZWFkO1xuICAgIHdoaWxlICh0cnVlKSB7XG4gICAgICBpZiAoYnVmZmVyLm5leHQpIHtcbiAgICAgICAgYnVmZmVyID0gYnVmZmVyLm5leHQ7XG4gICAgICAgIHlpZWxkIGJ1ZmZlci52YWx1ZTtcbiAgICAgIH0gZWxzZSBpZiAocXVldWUuZG9uZSkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhd2FpdCBxdWV1ZS5uZXh0KCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIEFycmF5LmZyb20oeyBsZW5ndGg6IG4gfSkubWFwKFxuICAgICgpID0+IGdlbmVyYXRvcigpLFxuICApIGFzIFR1cGxlPFxuICAgIEFzeW5jSXRlcmFibGU8VD4sXG4gICAgTlxuICA+O1xufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLDBFQUEwRTtBQUMxRSxxQ0FBcUM7QUFFckMsK0RBQStELEdBZS9ELE1BQU07RUFDSixDQUFDLE1BQU0sQ0FBbUI7RUFDMUIsQ0FBQyxLQUFLLENBQWU7RUFDckIsS0FBbUI7RUFFbkIsS0FBYztFQUVkLFlBQVksUUFBMEIsQ0FBRTtJQUN0QyxJQUFJLENBQUMsQ0FBQyxNQUFNLEdBQUcsUUFBUSxDQUFDLE9BQU8sYUFBYSxDQUFDO0lBQzdDLElBQUksQ0FBQyxDQUFDLEtBQUssR0FBRztNQUNaLE9BQU87TUFDUCxNQUFNO0lBQ1I7SUFDQSxJQUFJLENBQUMsSUFBSSxHQUFHLElBQUksQ0FBQyxDQUFDLEtBQUs7SUFDdkIsSUFBSSxDQUFDLElBQUksR0FBRztFQUNkO0VBRUEsTUFBTSxPQUFPO0lBQ1gsTUFBTSxTQUFTLE1BQU0sSUFBSSxDQUFDLENBQUMsTUFBTSxDQUFDLElBQUk7SUFDdEMsSUFBSSxDQUFDLE9BQU8sSUFBSSxFQUFFO01BQ2hCLE1BQU0sV0FBeUI7UUFDN0IsT0FBTyxPQUFPLEtBQUs7UUFDbkIsTUFBTTtNQUNSO01BQ0EsSUFBSSxDQUFDLENBQUMsS0FBSyxDQUFDLElBQUksR0FBRztNQUNuQixJQUFJLENBQUMsQ0FBQyxLQUFLLEdBQUc7SUFDaEIsT0FBTztNQUNMLElBQUksQ0FBQyxJQUFJLEdBQUc7SUFDZDtFQUNGO0FBQ0Y7QUFFQTs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Q0F1QkMsR0FDRCxPQUFPLFNBQVMsSUFDZCxRQUEwQixFQUMxQixJQUFPLENBQU07RUFFYixNQUFNLFFBQVEsSUFBSSxNQUFTO0VBRTNCLGdCQUFnQjtJQUNkLElBQUksU0FBUyxNQUFNLElBQUk7SUFDdkIsTUFBTyxLQUFNO01BQ1gsSUFBSSxPQUFPLElBQUksRUFBRTtRQUNmLFNBQVMsT0FBTyxJQUFJO1FBQ3BCLE1BQU0sT0FBTyxLQUFLO01BQ3BCLE9BQU8sSUFBSSxNQUFNLElBQUksRUFBRTtRQUNyQjtNQUNGLE9BQU87UUFDTCxNQUFNLE1BQU0sSUFBSTtNQUNsQjtJQUNGO0VBQ0Y7RUFFQSxPQUFPLE1BQU0sSUFBSSxDQUFDO0lBQUUsUUFBUTtFQUFFLEdBQUcsR0FBRyxDQUNsQyxJQUFNO0FBS1YifQ==