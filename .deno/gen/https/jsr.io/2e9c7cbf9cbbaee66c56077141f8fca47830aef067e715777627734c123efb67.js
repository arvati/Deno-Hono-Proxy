// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
import { compare } from "./compare.ts";
import { testRange } from "./test_range.ts";
import { isWildcardComparator } from "./_shared.ts";
/**
 * Returns true if the range of possible versions intersects with the other comparators set of possible versions
 * @param c0 The left side comparator
 * @param c1 The right side comparator
 * @returns True if any part of the comparators intersect
 */ export function comparatorIntersects(c0, c1) {
  const op0 = c0.operator;
  const op1 = c1.operator;
  if (op0 === "" || op0 === undefined) {
    // if c0 is empty comparator, then returns true
    if (isWildcardComparator(c0)) {
      return true;
    }
    return testRange(c0, [
      [
        c1
      ]
    ]);
  } else if (op1 === "" || op1 === undefined) {
    if (isWildcardComparator(c1)) {
      return true;
    }
    return testRange(c1, [
      [
        c0
      ]
    ]);
  }
  const cmp = compare(c0, c1);
  const sameDirectionIncreasing = (op0 === ">=" || op0 === ">") && (op1 === ">=" || op1 === ">");
  const sameDirectionDecreasing = (op0 === "<=" || op0 === "<") && (op1 === "<=" || op1 === "<");
  const sameSemVer = cmp === 0;
  const differentDirectionsInclusive = (op0 === ">=" || op0 === "<=") && (op1 === ">=" || op1 === "<=");
  const oppositeDirectionsLessThan = cmp === -1 && (op0 === ">=" || op0 === ">") && (op1 === "<=" || op1 === "<");
  const oppositeDirectionsGreaterThan = cmp === 1 && (op0 === "<=" || op0 === "<") && (op1 === ">=" || op1 === ">");
  return sameDirectionIncreasing || sameDirectionDecreasing || sameSemVer && differentDirectionsInclusive || oppositeDirectionsLessThan || oppositeDirectionsGreaterThan;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvc2VtdmVyLzAuMjE3LjAvX2NvbXBhcmF0b3JfaW50ZXJzZWN0cy50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvLyBDb3B5cmlnaHQgMjAxOC0yMDI0IHRoZSBEZW5vIGF1dGhvcnMuIEFsbCByaWdodHMgcmVzZXJ2ZWQuIE1JVCBsaWNlbnNlLlxuaW1wb3J0IHR5cGUgeyBDb21wYXJhdG9yIH0gZnJvbSBcIi4vdHlwZXMudHNcIjtcbmltcG9ydCB7IGNvbXBhcmUgfSBmcm9tIFwiLi9jb21wYXJlLnRzXCI7XG5pbXBvcnQgeyB0ZXN0UmFuZ2UgfSBmcm9tIFwiLi90ZXN0X3JhbmdlLnRzXCI7XG5pbXBvcnQgeyBpc1dpbGRjYXJkQ29tcGFyYXRvciB9IGZyb20gXCIuL19zaGFyZWQudHNcIjtcblxuLyoqXG4gKiBSZXR1cm5zIHRydWUgaWYgdGhlIHJhbmdlIG9mIHBvc3NpYmxlIHZlcnNpb25zIGludGVyc2VjdHMgd2l0aCB0aGUgb3RoZXIgY29tcGFyYXRvcnMgc2V0IG9mIHBvc3NpYmxlIHZlcnNpb25zXG4gKiBAcGFyYW0gYzAgVGhlIGxlZnQgc2lkZSBjb21wYXJhdG9yXG4gKiBAcGFyYW0gYzEgVGhlIHJpZ2h0IHNpZGUgY29tcGFyYXRvclxuICogQHJldHVybnMgVHJ1ZSBpZiBhbnkgcGFydCBvZiB0aGUgY29tcGFyYXRvcnMgaW50ZXJzZWN0XG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wYXJhdG9ySW50ZXJzZWN0cyhcbiAgYzA6IENvbXBhcmF0b3IsXG4gIGMxOiBDb21wYXJhdG9yLFxuKTogYm9vbGVhbiB7XG4gIGNvbnN0IG9wMCA9IGMwLm9wZXJhdG9yO1xuICBjb25zdCBvcDEgPSBjMS5vcGVyYXRvcjtcblxuICBpZiAob3AwID09PSBcIlwiIHx8IG9wMCA9PT0gdW5kZWZpbmVkKSB7XG4gICAgLy8gaWYgYzAgaXMgZW1wdHkgY29tcGFyYXRvciwgdGhlbiByZXR1cm5zIHRydWVcbiAgICBpZiAoaXNXaWxkY2FyZENvbXBhcmF0b3IoYzApKSB7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgcmV0dXJuIHRlc3RSYW5nZShjMCwgW1tjMV1dKTtcbiAgfSBlbHNlIGlmIChvcDEgPT09IFwiXCIgfHwgb3AxID09PSB1bmRlZmluZWQpIHtcbiAgICBpZiAoaXNXaWxkY2FyZENvbXBhcmF0b3IoYzEpKSB7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgcmV0dXJuIHRlc3RSYW5nZShjMSwgW1tjMF1dKTtcbiAgfVxuXG4gIGNvbnN0IGNtcCA9IGNvbXBhcmUoYzAsIGMxKTtcblxuICBjb25zdCBzYW1lRGlyZWN0aW9uSW5jcmVhc2luZyA9IChvcDAgPT09IFwiPj1cIiB8fCBvcDAgPT09IFwiPlwiKSAmJlxuICAgIChvcDEgPT09IFwiPj1cIiB8fCBvcDEgPT09IFwiPlwiKTtcbiAgY29uc3Qgc2FtZURpcmVjdGlvbkRlY3JlYXNpbmcgPSAob3AwID09PSBcIjw9XCIgfHwgb3AwID09PSBcIjxcIikgJiZcbiAgICAob3AxID09PSBcIjw9XCIgfHwgb3AxID09PSBcIjxcIik7XG4gIGNvbnN0IHNhbWVTZW1WZXIgPSBjbXAgPT09IDA7XG4gIGNvbnN0IGRpZmZlcmVudERpcmVjdGlvbnNJbmNsdXNpdmUgPSAob3AwID09PSBcIj49XCIgfHwgb3AwID09PSBcIjw9XCIpICYmXG4gICAgKG9wMSA9PT0gXCI+PVwiIHx8IG9wMSA9PT0gXCI8PVwiKTtcbiAgY29uc3Qgb3Bwb3NpdGVEaXJlY3Rpb25zTGVzc1RoYW4gPSBjbXAgPT09IC0xICYmXG4gICAgKG9wMCA9PT0gXCI+PVwiIHx8IG9wMCA9PT0gXCI+XCIpICYmXG4gICAgKG9wMSA9PT0gXCI8PVwiIHx8IG9wMSA9PT0gXCI8XCIpO1xuICBjb25zdCBvcHBvc2l0ZURpcmVjdGlvbnNHcmVhdGVyVGhhbiA9IGNtcCA9PT0gMSAmJlxuICAgIChvcDAgPT09IFwiPD1cIiB8fCBvcDAgPT09IFwiPFwiKSAmJlxuICAgIChvcDEgPT09IFwiPj1cIiB8fCBvcDEgPT09IFwiPlwiKTtcblxuICByZXR1cm4gc2FtZURpcmVjdGlvbkluY3JlYXNpbmcgfHxcbiAgICBzYW1lRGlyZWN0aW9uRGVjcmVhc2luZyB8fFxuICAgIChzYW1lU2VtVmVyICYmIGRpZmZlcmVudERpcmVjdGlvbnNJbmNsdXNpdmUpIHx8XG4gICAgb3Bwb3NpdGVEaXJlY3Rpb25zTGVzc1RoYW4gfHxcbiAgICBvcHBvc2l0ZURpcmVjdGlvbnNHcmVhdGVyVGhhbjtcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSwwRUFBMEU7QUFFMUUsU0FBUyxPQUFPLFFBQVEsZUFBZTtBQUN2QyxTQUFTLFNBQVMsUUFBUSxrQkFBa0I7QUFDNUMsU0FBUyxvQkFBb0IsUUFBUSxlQUFlO0FBRXBEOzs7OztDQUtDLEdBQ0QsT0FBTyxTQUFTLHFCQUNkLEVBQWMsRUFDZCxFQUFjO0VBRWQsTUFBTSxNQUFNLEdBQUcsUUFBUTtFQUN2QixNQUFNLE1BQU0sR0FBRyxRQUFRO0VBRXZCLElBQUksUUFBUSxNQUFNLFFBQVEsV0FBVztJQUNuQywrQ0FBK0M7SUFDL0MsSUFBSSxxQkFBcUIsS0FBSztNQUM1QixPQUFPO0lBQ1Q7SUFDQSxPQUFPLFVBQVUsSUFBSTtNQUFDO1FBQUM7T0FBRztLQUFDO0VBQzdCLE9BQU8sSUFBSSxRQUFRLE1BQU0sUUFBUSxXQUFXO0lBQzFDLElBQUkscUJBQXFCLEtBQUs7TUFDNUIsT0FBTztJQUNUO0lBQ0EsT0FBTyxVQUFVLElBQUk7TUFBQztRQUFDO09BQUc7S0FBQztFQUM3QjtFQUVBLE1BQU0sTUFBTSxRQUFRLElBQUk7RUFFeEIsTUFBTSwwQkFBMEIsQ0FBQyxRQUFRLFFBQVEsUUFBUSxHQUFHLEtBQzFELENBQUMsUUFBUSxRQUFRLFFBQVEsR0FBRztFQUM5QixNQUFNLDBCQUEwQixDQUFDLFFBQVEsUUFBUSxRQUFRLEdBQUcsS0FDMUQsQ0FBQyxRQUFRLFFBQVEsUUFBUSxHQUFHO0VBQzlCLE1BQU0sYUFBYSxRQUFRO0VBQzNCLE1BQU0sK0JBQStCLENBQUMsUUFBUSxRQUFRLFFBQVEsSUFBSSxLQUNoRSxDQUFDLFFBQVEsUUFBUSxRQUFRLElBQUk7RUFDL0IsTUFBTSw2QkFBNkIsUUFBUSxDQUFDLEtBQzFDLENBQUMsUUFBUSxRQUFRLFFBQVEsR0FBRyxLQUM1QixDQUFDLFFBQVEsUUFBUSxRQUFRLEdBQUc7RUFDOUIsTUFBTSxnQ0FBZ0MsUUFBUSxLQUM1QyxDQUFDLFFBQVEsUUFBUSxRQUFRLEdBQUcsS0FDNUIsQ0FBQyxRQUFRLFFBQVEsUUFBUSxHQUFHO0VBRTlCLE9BQU8sMkJBQ0wsMkJBQ0MsY0FBYyxnQ0FDZiw4QkFDQTtBQUNKIn0=