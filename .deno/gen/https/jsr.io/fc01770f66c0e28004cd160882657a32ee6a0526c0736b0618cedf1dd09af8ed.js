// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
import { ANY, INVALID, MAX } from "./constants.ts";
/**
 * The maximum version that could match this comparator.
 *
 * If an invalid comparator is given such as <0.0.0 then
 * an out of range semver will be returned.
 * @returns the version, the MAX version or the next smallest patch version
 */ export function comparatorMax(comparator) {
  const semver = comparator.semver ?? comparator;
  if (semver === ANY) return MAX;
  switch(comparator.operator){
    case "!=":
    case "!==":
    case ">":
    case ">=":
      return MAX;
    case "":
    case "==":
    case "===":
    case undefined:
    case "=":
    case "<=":
      return {
        major: semver.major,
        minor: semver.minor,
        patch: semver.patch,
        prerelease: semver.prerelease,
        build: semver.build
      };
    case "<":
      {
        const patch = semver.patch - 1;
        const minor = patch >= 0 ? semver.minor : semver.minor - 1;
        const major = minor >= 0 ? semver.major : semver.major - 1;
        // if you try to do <0.0.0 it will Give you -∞.∞.∞
        // which means no SemVer can compare successfully to it.
        if (major < 0) {
          return INVALID;
        } else {
          return {
            major,
            minor: minor >= 0 ? minor : Number.POSITIVE_INFINITY,
            patch: patch >= 0 ? patch : Number.POSITIVE_INFINITY,
            prerelease: [],
            build: []
          };
        }
      }
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvc2VtdmVyLzAuMjE3LjAvX2NvbXBhcmF0b3JfbWF4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8vIENvcHlyaWdodCAyMDE4LTIwMjQgdGhlIERlbm8gYXV0aG9ycy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gTUlUIGxpY2Vuc2UuXG5pbXBvcnQgdHlwZSB7IENvbXBhcmF0b3IsIFNlbVZlciB9IGZyb20gXCIuL3R5cGVzLnRzXCI7XG5pbXBvcnQgeyBBTlksIElOVkFMSUQsIE1BWCB9IGZyb20gXCIuL2NvbnN0YW50cy50c1wiO1xuXG4vKipcbiAqIFRoZSBtYXhpbXVtIHZlcnNpb24gdGhhdCBjb3VsZCBtYXRjaCB0aGlzIGNvbXBhcmF0b3IuXG4gKlxuICogSWYgYW4gaW52YWxpZCBjb21wYXJhdG9yIGlzIGdpdmVuIHN1Y2ggYXMgPDAuMC4wIHRoZW5cbiAqIGFuIG91dCBvZiByYW5nZSBzZW12ZXIgd2lsbCBiZSByZXR1cm5lZC5cbiAqIEByZXR1cm5zIHRoZSB2ZXJzaW9uLCB0aGUgTUFYIHZlcnNpb24gb3IgdGhlIG5leHQgc21hbGxlc3QgcGF0Y2ggdmVyc2lvblxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcGFyYXRvck1heChjb21wYXJhdG9yOiBDb21wYXJhdG9yKTogU2VtVmVyIHtcbiAgY29uc3Qgc2VtdmVyID0gY29tcGFyYXRvci5zZW12ZXIgPz8gY29tcGFyYXRvcjtcbiAgaWYgKHNlbXZlciA9PT0gQU5ZKSByZXR1cm4gTUFYO1xuICBzd2l0Y2ggKGNvbXBhcmF0b3Iub3BlcmF0b3IpIHtcbiAgICBjYXNlIFwiIT1cIjpcbiAgICBjYXNlIFwiIT09XCI6XG4gICAgY2FzZSBcIj5cIjpcbiAgICBjYXNlIFwiPj1cIjpcbiAgICAgIHJldHVybiBNQVg7XG4gICAgY2FzZSBcIlwiOlxuICAgIGNhc2UgXCI9PVwiOlxuICAgIGNhc2UgXCI9PT1cIjpcbiAgICBjYXNlIHVuZGVmaW5lZDpcbiAgICBjYXNlIFwiPVwiOlxuICAgIGNhc2UgXCI8PVwiOlxuICAgICAgcmV0dXJuIHtcbiAgICAgICAgbWFqb3I6IHNlbXZlci5tYWpvcixcbiAgICAgICAgbWlub3I6IHNlbXZlci5taW5vcixcbiAgICAgICAgcGF0Y2g6IHNlbXZlci5wYXRjaCxcbiAgICAgICAgcHJlcmVsZWFzZTogc2VtdmVyLnByZXJlbGVhc2UsXG4gICAgICAgIGJ1aWxkOiBzZW12ZXIuYnVpbGQsXG4gICAgICB9O1xuICAgIGNhc2UgXCI8XCI6IHtcbiAgICAgIGNvbnN0IHBhdGNoID0gc2VtdmVyLnBhdGNoIC0gMTtcbiAgICAgIGNvbnN0IG1pbm9yID0gcGF0Y2ggPj0gMCA/IHNlbXZlci5taW5vciA6IHNlbXZlci5taW5vciAtIDE7XG4gICAgICBjb25zdCBtYWpvciA9IG1pbm9yID49IDAgPyBzZW12ZXIubWFqb3IgOiBzZW12ZXIubWFqb3IgLSAxO1xuICAgICAgLy8gaWYgeW91IHRyeSB0byBkbyA8MC4wLjAgaXQgd2lsbCBHaXZlIHlvdSAt4oieLuKIni7iiJ5cbiAgICAgIC8vIHdoaWNoIG1lYW5zIG5vIFNlbVZlciBjYW4gY29tcGFyZSBzdWNjZXNzZnVsbHkgdG8gaXQuXG4gICAgICBpZiAobWFqb3IgPCAwKSB7XG4gICAgICAgIHJldHVybiBJTlZBTElEO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBtYWpvcixcbiAgICAgICAgICBtaW5vcjogbWlub3IgPj0gMCA/IG1pbm9yIDogTnVtYmVyLlBPU0lUSVZFX0lORklOSVRZLFxuICAgICAgICAgIHBhdGNoOiBwYXRjaCA+PSAwID8gcGF0Y2ggOiBOdW1iZXIuUE9TSVRJVkVfSU5GSU5JVFksXG4gICAgICAgICAgcHJlcmVsZWFzZTogW10sXG4gICAgICAgICAgYnVpbGQ6IFtdLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLDBFQUEwRTtBQUUxRSxTQUFTLEdBQUcsRUFBRSxPQUFPLEVBQUUsR0FBRyxRQUFRLGlCQUFpQjtBQUVuRDs7Ozs7O0NBTUMsR0FDRCxPQUFPLFNBQVMsY0FBYyxVQUFzQjtFQUNsRCxNQUFNLFNBQVMsV0FBVyxNQUFNLElBQUk7RUFDcEMsSUFBSSxXQUFXLEtBQUssT0FBTztFQUMzQixPQUFRLFdBQVcsUUFBUTtJQUN6QixLQUFLO0lBQ0wsS0FBSztJQUNMLEtBQUs7SUFDTCxLQUFLO01BQ0gsT0FBTztJQUNULEtBQUs7SUFDTCxLQUFLO0lBQ0wsS0FBSztJQUNMLEtBQUs7SUFDTCxLQUFLO0lBQ0wsS0FBSztNQUNILE9BQU87UUFDTCxPQUFPLE9BQU8sS0FBSztRQUNuQixPQUFPLE9BQU8sS0FBSztRQUNuQixPQUFPLE9BQU8sS0FBSztRQUNuQixZQUFZLE9BQU8sVUFBVTtRQUM3QixPQUFPLE9BQU8sS0FBSztNQUNyQjtJQUNGLEtBQUs7TUFBSztRQUNSLE1BQU0sUUFBUSxPQUFPLEtBQUssR0FBRztRQUM3QixNQUFNLFFBQVEsU0FBUyxJQUFJLE9BQU8sS0FBSyxHQUFHLE9BQU8sS0FBSyxHQUFHO1FBQ3pELE1BQU0sUUFBUSxTQUFTLElBQUksT0FBTyxLQUFLLEdBQUcsT0FBTyxLQUFLLEdBQUc7UUFDekQsa0RBQWtEO1FBQ2xELHdEQUF3RDtRQUN4RCxJQUFJLFFBQVEsR0FBRztVQUNiLE9BQU87UUFDVCxPQUFPO1VBQ0wsT0FBTztZQUNMO1lBQ0EsT0FBTyxTQUFTLElBQUksUUFBUSxPQUFPLGlCQUFpQjtZQUNwRCxPQUFPLFNBQVMsSUFBSSxRQUFRLE9BQU8saUJBQWlCO1lBQ3BELFlBQVksRUFBRTtZQUNkLE9BQU8sRUFBRTtVQUNYO1FBQ0Y7TUFDRjtFQUNGO0FBQ0YifQ==