// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
import { ANY, MAX, MIN } from "./constants.ts";
import { greaterThan } from "./greater_than.ts";
import { increment } from "./increment.ts";
/**
 * The minimum semantic version that could match this comparator
 * @param comparator The semantic version of the comparator
 * @param operator The operator of the comparator
 * @returns The minimum valid semantic version
 */ export function comparatorMin(comparator) {
  const semver = comparator.semver ?? comparator;
  if (semver === ANY) return MIN;
  switch(comparator.operator){
    case ">":
      return semver.prerelease && semver.prerelease.length > 0 ? increment(semver, "pre") : increment(semver, "patch");
    case "!=":
    case "!==":
    case "<=":
    case "<":
      // The min(<0.0.0) is MAX
      return greaterThan(semver, MIN) ? MIN : MAX;
    case ">=":
    case undefined:
    case "":
    case "=":
    case "==":
    case "===":
      return {
        major: semver.major,
        minor: semver.minor,
        patch: semver.patch,
        prerelease: semver.prerelease,
        build: semver.build
      };
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvc2VtdmVyLzAuMjE3LjAvX2NvbXBhcmF0b3JfbWluLnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8vIENvcHlyaWdodCAyMDE4LTIwMjQgdGhlIERlbm8gYXV0aG9ycy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gTUlUIGxpY2Vuc2UuXG5pbXBvcnQgdHlwZSB7IENvbXBhcmF0b3IsIFNlbVZlciB9IGZyb20gXCIuL3R5cGVzLnRzXCI7XG5pbXBvcnQgeyBBTlksIE1BWCwgTUlOIH0gZnJvbSBcIi4vY29uc3RhbnRzLnRzXCI7XG5pbXBvcnQgeyBncmVhdGVyVGhhbiB9IGZyb20gXCIuL2dyZWF0ZXJfdGhhbi50c1wiO1xuaW1wb3J0IHsgaW5jcmVtZW50IH0gZnJvbSBcIi4vaW5jcmVtZW50LnRzXCI7XG5cbi8qKlxuICogVGhlIG1pbmltdW0gc2VtYW50aWMgdmVyc2lvbiB0aGF0IGNvdWxkIG1hdGNoIHRoaXMgY29tcGFyYXRvclxuICogQHBhcmFtIGNvbXBhcmF0b3IgVGhlIHNlbWFudGljIHZlcnNpb24gb2YgdGhlIGNvbXBhcmF0b3JcbiAqIEBwYXJhbSBvcGVyYXRvciBUaGUgb3BlcmF0b3Igb2YgdGhlIGNvbXBhcmF0b3JcbiAqIEByZXR1cm5zIFRoZSBtaW5pbXVtIHZhbGlkIHNlbWFudGljIHZlcnNpb25cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXBhcmF0b3JNaW4oY29tcGFyYXRvcjogQ29tcGFyYXRvcik6IFNlbVZlciB7XG4gIGNvbnN0IHNlbXZlciA9IGNvbXBhcmF0b3Iuc2VtdmVyID8/IGNvbXBhcmF0b3I7XG4gIGlmIChzZW12ZXIgPT09IEFOWSkgcmV0dXJuIE1JTjtcbiAgc3dpdGNoIChjb21wYXJhdG9yLm9wZXJhdG9yKSB7XG4gICAgY2FzZSBcIj5cIjpcbiAgICAgIHJldHVybiBzZW12ZXIucHJlcmVsZWFzZSAmJiBzZW12ZXIucHJlcmVsZWFzZS5sZW5ndGggPiAwXG4gICAgICAgID8gaW5jcmVtZW50KHNlbXZlciwgXCJwcmVcIilcbiAgICAgICAgOiBpbmNyZW1lbnQoc2VtdmVyLCBcInBhdGNoXCIpO1xuICAgIGNhc2UgXCIhPVwiOlxuICAgIGNhc2UgXCIhPT1cIjpcbiAgICBjYXNlIFwiPD1cIjpcbiAgICBjYXNlIFwiPFwiOlxuICAgICAgLy8gVGhlIG1pbig8MC4wLjApIGlzIE1BWFxuICAgICAgcmV0dXJuIGdyZWF0ZXJUaGFuKHNlbXZlciwgTUlOKSA/IE1JTiA6IE1BWDtcbiAgICBjYXNlIFwiPj1cIjpcbiAgICBjYXNlIHVuZGVmaW5lZDpcbiAgICBjYXNlIFwiXCI6XG4gICAgY2FzZSBcIj1cIjpcbiAgICBjYXNlIFwiPT1cIjpcbiAgICBjYXNlIFwiPT09XCI6XG4gICAgICByZXR1cm4ge1xuICAgICAgICBtYWpvcjogc2VtdmVyLm1ham9yLFxuICAgICAgICBtaW5vcjogc2VtdmVyLm1pbm9yLFxuICAgICAgICBwYXRjaDogc2VtdmVyLnBhdGNoLFxuICAgICAgICBwcmVyZWxlYXNlOiBzZW12ZXIucHJlcmVsZWFzZSxcbiAgICAgICAgYnVpbGQ6IHNlbXZlci5idWlsZCxcbiAgICAgIH07XG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSwwRUFBMEU7QUFFMUUsU0FBUyxHQUFHLEVBQUUsR0FBRyxFQUFFLEdBQUcsUUFBUSxpQkFBaUI7QUFDL0MsU0FBUyxXQUFXLFFBQVEsb0JBQW9CO0FBQ2hELFNBQVMsU0FBUyxRQUFRLGlCQUFpQjtBQUUzQzs7Ozs7Q0FLQyxHQUNELE9BQU8sU0FBUyxjQUFjLFVBQXNCO0VBQ2xELE1BQU0sU0FBUyxXQUFXLE1BQU0sSUFBSTtFQUNwQyxJQUFJLFdBQVcsS0FBSyxPQUFPO0VBQzNCLE9BQVEsV0FBVyxRQUFRO0lBQ3pCLEtBQUs7TUFDSCxPQUFPLE9BQU8sVUFBVSxJQUFJLE9BQU8sVUFBVSxDQUFDLE1BQU0sR0FBRyxJQUNuRCxVQUFVLFFBQVEsU0FDbEIsVUFBVSxRQUFRO0lBQ3hCLEtBQUs7SUFDTCxLQUFLO0lBQ0wsS0FBSztJQUNMLEtBQUs7TUFDSCx5QkFBeUI7TUFDekIsT0FBTyxZQUFZLFFBQVEsT0FBTyxNQUFNO0lBQzFDLEtBQUs7SUFDTCxLQUFLO0lBQ0wsS0FBSztJQUNMLEtBQUs7SUFDTCxLQUFLO0lBQ0wsS0FBSztNQUNILE9BQU87UUFDTCxPQUFPLE9BQU8sS0FBSztRQUNuQixPQUFPLE9BQU8sS0FBSztRQUNuQixPQUFPLE9BQU8sS0FBSztRQUNuQixZQUFZLE9BQU8sVUFBVTtRQUM3QixPQUFPLE9BQU8sS0FBSztNQUNyQjtFQUNKO0FBQ0YifQ==