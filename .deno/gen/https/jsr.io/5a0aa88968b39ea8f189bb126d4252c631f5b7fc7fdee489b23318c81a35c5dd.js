// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
import { compare } from "./compare.ts";
import { isWildcardComparator } from "./_shared.ts";
function testComparator(version, comparator) {
  if (isWildcardComparator(comparator)) {
    return true;
  }
  const cmp = compare(version, comparator.semver ?? comparator);
  switch(comparator.operator){
    case "":
    case "=":
    case "==":
    case "===":
    case undefined:
      {
        return cmp === 0;
      }
    case "!=":
    case "!==":
      {
        return cmp !== 0;
      }
    case ">":
      {
        return cmp > 0;
      }
    case "<":
      {
        return cmp < 0;
      }
    case ">=":
      {
        return cmp >= 0;
      }
    case "<=":
      {
        return cmp <= 0;
      }
  }
}
function testComparatorSet(version, set) {
  for (const comparator of set){
    if (!testComparator(version, comparator)) {
      return false;
    }
  }
  if (version.prerelease && version.prerelease.length > 0) {
    // Find the comparator that is allowed to have prereleases
    // For example, ^1.2.3-pr.1 desugars to >=1.2.3-pr.1 <2.0.0
    // That should allow `1.2.3-pr.2` to pass.
    // However, `1.2.4-alpha.notready` should NOT be allowed,
    // even though it's within the range set by the comparators.
    for (const comparator of set){
      if (isWildcardComparator(comparator)) {
        continue;
      }
      const { prerelease } = comparator.semver ?? comparator;
      if (prerelease && prerelease.length > 0) {
        const major = comparator.semver?.major ?? comparator.major;
        const minor = comparator.semver?.minor ?? comparator.minor;
        const patch = comparator.semver?.patch ?? comparator.patch;
        if (version.major === major && version.minor === minor && version.patch === patch) {
          return true;
        }
      }
    }
    return false;
  }
  return true;
}
/**
 * Test to see if the version satisfies the range.
 * @param version The version to test
 * @param range The range to check
 * @returns true if the version is in the range
 */ export function testRange(version, range) {
  return range.some((set)=>testComparatorSet(version, set));
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvc2VtdmVyLzAuMjE3LjAvdGVzdF9yYW5nZS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvLyBDb3B5cmlnaHQgMjAxOC0yMDI0IHRoZSBEZW5vIGF1dGhvcnMuIEFsbCByaWdodHMgcmVzZXJ2ZWQuIE1JVCBsaWNlbnNlLlxuaW1wb3J0IHR5cGUgeyBDb21wYXJhdG9yLCBSYW5nZSwgU2VtVmVyIH0gZnJvbSBcIi4vdHlwZXMudHNcIjtcbmltcG9ydCB7IGNvbXBhcmUgfSBmcm9tIFwiLi9jb21wYXJlLnRzXCI7XG5pbXBvcnQgeyBpc1dpbGRjYXJkQ29tcGFyYXRvciB9IGZyb20gXCIuL19zaGFyZWQudHNcIjtcblxuZnVuY3Rpb24gdGVzdENvbXBhcmF0b3IodmVyc2lvbjogU2VtVmVyLCBjb21wYXJhdG9yOiBDb21wYXJhdG9yKTogYm9vbGVhbiB7XG4gIGlmIChpc1dpbGRjYXJkQ29tcGFyYXRvcihjb21wYXJhdG9yKSkge1xuICAgIHJldHVybiB0cnVlO1xuICB9XG4gIGNvbnN0IGNtcCA9IGNvbXBhcmUodmVyc2lvbiwgY29tcGFyYXRvci5zZW12ZXIgPz8gY29tcGFyYXRvcik7XG4gIHN3aXRjaCAoY29tcGFyYXRvci5vcGVyYXRvcikge1xuICAgIGNhc2UgXCJcIjpcbiAgICBjYXNlIFwiPVwiOlxuICAgIGNhc2UgXCI9PVwiOlxuICAgIGNhc2UgXCI9PT1cIjpcbiAgICBjYXNlIHVuZGVmaW5lZDoge1xuICAgICAgcmV0dXJuIGNtcCA9PT0gMDtcbiAgICB9XG4gICAgY2FzZSBcIiE9XCI6XG4gICAgY2FzZSBcIiE9PVwiOiB7XG4gICAgICByZXR1cm4gY21wICE9PSAwO1xuICAgIH1cbiAgICBjYXNlIFwiPlwiOiB7XG4gICAgICByZXR1cm4gY21wID4gMDtcbiAgICB9XG4gICAgY2FzZSBcIjxcIjoge1xuICAgICAgcmV0dXJuIGNtcCA8IDA7XG4gICAgfVxuICAgIGNhc2UgXCI+PVwiOiB7XG4gICAgICByZXR1cm4gY21wID49IDA7XG4gICAgfVxuICAgIGNhc2UgXCI8PVwiOiB7XG4gICAgICByZXR1cm4gY21wIDw9IDA7XG4gICAgfVxuICB9XG59XG5cbmZ1bmN0aW9uIHRlc3RDb21wYXJhdG9yU2V0KFxuICB2ZXJzaW9uOiBTZW1WZXIsXG4gIHNldDogQ29tcGFyYXRvcltdLFxuKTogYm9vbGVhbiB7XG4gIGZvciAoY29uc3QgY29tcGFyYXRvciBvZiBzZXQpIHtcbiAgICBpZiAoIXRlc3RDb21wYXJhdG9yKHZlcnNpb24sIGNvbXBhcmF0b3IpKSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG4gIGlmICh2ZXJzaW9uLnByZXJlbGVhc2UgJiYgdmVyc2lvbi5wcmVyZWxlYXNlLmxlbmd0aCA+IDApIHtcbiAgICAvLyBGaW5kIHRoZSBjb21wYXJhdG9yIHRoYXQgaXMgYWxsb3dlZCB0byBoYXZlIHByZXJlbGVhc2VzXG4gICAgLy8gRm9yIGV4YW1wbGUsIF4xLjIuMy1wci4xIGRlc3VnYXJzIHRvID49MS4yLjMtcHIuMSA8Mi4wLjBcbiAgICAvLyBUaGF0IHNob3VsZCBhbGxvdyBgMS4yLjMtcHIuMmAgdG8gcGFzcy5cbiAgICAvLyBIb3dldmVyLCBgMS4yLjQtYWxwaGEubm90cmVhZHlgIHNob3VsZCBOT1QgYmUgYWxsb3dlZCxcbiAgICAvLyBldmVuIHRob3VnaCBpdCdzIHdpdGhpbiB0aGUgcmFuZ2Ugc2V0IGJ5IHRoZSBjb21wYXJhdG9ycy5cbiAgICBmb3IgKGNvbnN0IGNvbXBhcmF0b3Igb2Ygc2V0KSB7XG4gICAgICBpZiAoaXNXaWxkY2FyZENvbXBhcmF0b3IoY29tcGFyYXRvcikpIHtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCB7IHByZXJlbGVhc2UgfSA9IGNvbXBhcmF0b3Iuc2VtdmVyID8/IGNvbXBhcmF0b3I7XG4gICAgICBpZiAocHJlcmVsZWFzZSAmJiBwcmVyZWxlYXNlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgbWFqb3IgPSBjb21wYXJhdG9yLnNlbXZlcj8ubWFqb3IgPz8gY29tcGFyYXRvci5tYWpvcjtcbiAgICAgICAgY29uc3QgbWlub3IgPSBjb21wYXJhdG9yLnNlbXZlcj8ubWlub3IgPz8gY29tcGFyYXRvci5taW5vcjtcbiAgICAgICAgY29uc3QgcGF0Y2ggPSBjb21wYXJhdG9yLnNlbXZlcj8ucGF0Y2ggPz8gY29tcGFyYXRvci5wYXRjaDtcbiAgICAgICAgaWYgKFxuICAgICAgICAgIHZlcnNpb24ubWFqb3IgPT09IG1ham9yICYmIHZlcnNpb24ubWlub3IgPT09IG1pbm9yICYmXG4gICAgICAgICAgdmVyc2lvbi5wYXRjaCA9PT0gcGF0Y2hcbiAgICAgICAgKSB7XG4gICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG4gIHJldHVybiB0cnVlO1xufVxuXG4vKipcbiAqIFRlc3QgdG8gc2VlIGlmIHRoZSB2ZXJzaW9uIHNhdGlzZmllcyB0aGUgcmFuZ2UuXG4gKiBAcGFyYW0gdmVyc2lvbiBUaGUgdmVyc2lvbiB0byB0ZXN0XG4gKiBAcGFyYW0gcmFuZ2UgVGhlIHJhbmdlIHRvIGNoZWNrXG4gKiBAcmV0dXJucyB0cnVlIGlmIHRoZSB2ZXJzaW9uIGlzIGluIHRoZSByYW5nZVxuICovXG5leHBvcnQgZnVuY3Rpb24gdGVzdFJhbmdlKFxuICB2ZXJzaW9uOiBTZW1WZXIsXG4gIHJhbmdlOiBSYW5nZSxcbik6IGJvb2xlYW4ge1xuICByZXR1cm4gcmFuZ2Uuc29tZSgoc2V0KSA9PiB0ZXN0Q29tcGFyYXRvclNldCh2ZXJzaW9uLCBzZXQpKTtcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSwwRUFBMEU7QUFFMUUsU0FBUyxPQUFPLFFBQVEsZUFBZTtBQUN2QyxTQUFTLG9CQUFvQixRQUFRLGVBQWU7QUFFcEQsU0FBUyxlQUFlLE9BQWUsRUFBRSxVQUFzQjtFQUM3RCxJQUFJLHFCQUFxQixhQUFhO0lBQ3BDLE9BQU87RUFDVDtFQUNBLE1BQU0sTUFBTSxRQUFRLFNBQVMsV0FBVyxNQUFNLElBQUk7RUFDbEQsT0FBUSxXQUFXLFFBQVE7SUFDekIsS0FBSztJQUNMLEtBQUs7SUFDTCxLQUFLO0lBQ0wsS0FBSztJQUNMLEtBQUs7TUFBVztRQUNkLE9BQU8sUUFBUTtNQUNqQjtJQUNBLEtBQUs7SUFDTCxLQUFLO01BQU87UUFDVixPQUFPLFFBQVE7TUFDakI7SUFDQSxLQUFLO01BQUs7UUFDUixPQUFPLE1BQU07TUFDZjtJQUNBLEtBQUs7TUFBSztRQUNSLE9BQU8sTUFBTTtNQUNmO0lBQ0EsS0FBSztNQUFNO1FBQ1QsT0FBTyxPQUFPO01BQ2hCO0lBQ0EsS0FBSztNQUFNO1FBQ1QsT0FBTyxPQUFPO01BQ2hCO0VBQ0Y7QUFDRjtBQUVBLFNBQVMsa0JBQ1AsT0FBZSxFQUNmLEdBQWlCO0VBRWpCLEtBQUssTUFBTSxjQUFjLElBQUs7SUFDNUIsSUFBSSxDQUFDLGVBQWUsU0FBUyxhQUFhO01BQ3hDLE9BQU87SUFDVDtFQUNGO0VBQ0EsSUFBSSxRQUFRLFVBQVUsSUFBSSxRQUFRLFVBQVUsQ0FBQyxNQUFNLEdBQUcsR0FBRztJQUN2RCwwREFBMEQ7SUFDMUQsMkRBQTJEO0lBQzNELDBDQUEwQztJQUMxQyx5REFBeUQ7SUFDekQsNERBQTREO0lBQzVELEtBQUssTUFBTSxjQUFjLElBQUs7TUFDNUIsSUFBSSxxQkFBcUIsYUFBYTtRQUNwQztNQUNGO01BQ0EsTUFBTSxFQUFFLFVBQVUsRUFBRSxHQUFHLFdBQVcsTUFBTSxJQUFJO01BQzVDLElBQUksY0FBYyxXQUFXLE1BQU0sR0FBRyxHQUFHO1FBQ3ZDLE1BQU0sUUFBUSxXQUFXLE1BQU0sRUFBRSxTQUFTLFdBQVcsS0FBSztRQUMxRCxNQUFNLFFBQVEsV0FBVyxNQUFNLEVBQUUsU0FBUyxXQUFXLEtBQUs7UUFDMUQsTUFBTSxRQUFRLFdBQVcsTUFBTSxFQUFFLFNBQVMsV0FBVyxLQUFLO1FBQzFELElBQ0UsUUFBUSxLQUFLLEtBQUssU0FBUyxRQUFRLEtBQUssS0FBSyxTQUM3QyxRQUFRLEtBQUssS0FBSyxPQUNsQjtVQUNBLE9BQU87UUFDVDtNQUNGO0lBQ0Y7SUFDQSxPQUFPO0VBQ1Q7RUFDQSxPQUFPO0FBQ1Q7QUFFQTs7Ozs7Q0FLQyxHQUNELE9BQU8sU0FBUyxVQUNkLE9BQWUsRUFDZixLQUFZO0VBRVosT0FBTyxNQUFNLElBQUksQ0FBQyxDQUFDLE1BQVEsa0JBQWtCLFNBQVM7QUFDeEQifQ==