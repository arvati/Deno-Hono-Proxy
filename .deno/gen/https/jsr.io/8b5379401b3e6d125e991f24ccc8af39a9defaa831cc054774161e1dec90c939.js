// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
import { ANY } from "./constants.ts";
function formatNumber(value) {
  if (value === Number.POSITIVE_INFINITY) {
    return "∞";
  } else if (value === Number.NEGATIVE_INFINITY) {
    return "⧞";
  } else {
    return value.toFixed(0);
  }
}
/**
 * Format a SemVer object into a string.
 *
 * If any number is NaN then NaN will be printed.
 *
 * If any number is positive or negative infinity then '∞' or '⧞' will be printed instead.
 *
 * @param semver The semantic version to format
 * @returns The string representation of a semantic version.
 */ export function format(semver) {
  if (semver === ANY) {
    return "*";
  }
  const major = formatNumber(semver.major);
  const minor = formatNumber(semver.minor);
  const patch = formatNumber(semver.patch);
  const pre = semver.prerelease?.join(".") ?? "";
  const build = semver.build?.join(".") ?? "";
  const primary = `${major}.${minor}.${patch}`;
  const release = [
    primary,
    pre
  ].filter((v)=>v).join("-");
  return [
    release,
    build
  ].filter((v)=>v).join("+");
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvc2VtdmVyLzAuMjE3LjAvZm9ybWF0LnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8vIENvcHlyaWdodCAyMDE4LTIwMjQgdGhlIERlbm8gYXV0aG9ycy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gTUlUIGxpY2Vuc2UuXG5pbXBvcnQgeyBBTlkgfSBmcm9tIFwiLi9jb25zdGFudHMudHNcIjtcbmltcG9ydCB0eXBlIHsgU2VtVmVyIH0gZnJvbSBcIi4vdHlwZXMudHNcIjtcblxuZnVuY3Rpb24gZm9ybWF0TnVtYmVyKHZhbHVlOiBudW1iZXIpIHtcbiAgaWYgKHZhbHVlID09PSBOdW1iZXIuUE9TSVRJVkVfSU5GSU5JVFkpIHtcbiAgICByZXR1cm4gXCLiiJ5cIjtcbiAgfSBlbHNlIGlmICh2YWx1ZSA9PT0gTnVtYmVyLk5FR0FUSVZFX0lORklOSVRZKSB7XG4gICAgcmV0dXJuIFwi4qeeXCI7XG4gIH0gZWxzZSB7XG4gICAgcmV0dXJuIHZhbHVlLnRvRml4ZWQoMCk7XG4gIH1cbn1cblxuLyoqXG4gKiBGb3JtYXQgYSBTZW1WZXIgb2JqZWN0IGludG8gYSBzdHJpbmcuXG4gKlxuICogSWYgYW55IG51bWJlciBpcyBOYU4gdGhlbiBOYU4gd2lsbCBiZSBwcmludGVkLlxuICpcbiAqIElmIGFueSBudW1iZXIgaXMgcG9zaXRpdmUgb3IgbmVnYXRpdmUgaW5maW5pdHkgdGhlbiAn4oieJyBvciAn4qeeJyB3aWxsIGJlIHByaW50ZWQgaW5zdGVhZC5cbiAqXG4gKiBAcGFyYW0gc2VtdmVyIFRoZSBzZW1hbnRpYyB2ZXJzaW9uIHRvIGZvcm1hdFxuICogQHJldHVybnMgVGhlIHN0cmluZyByZXByZXNlbnRhdGlvbiBvZiBhIHNlbWFudGljIHZlcnNpb24uXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXQoc2VtdmVyOiBTZW1WZXIpOiBzdHJpbmcge1xuICBpZiAoc2VtdmVyID09PSBBTlkpIHtcbiAgICByZXR1cm4gXCIqXCI7XG4gIH1cblxuICBjb25zdCBtYWpvciA9IGZvcm1hdE51bWJlcihzZW12ZXIubWFqb3IpO1xuICBjb25zdCBtaW5vciA9IGZvcm1hdE51bWJlcihzZW12ZXIubWlub3IpO1xuICBjb25zdCBwYXRjaCA9IGZvcm1hdE51bWJlcihzZW12ZXIucGF0Y2gpO1xuICBjb25zdCBwcmUgPSBzZW12ZXIucHJlcmVsZWFzZT8uam9pbihcIi5cIikgPz8gXCJcIjtcbiAgY29uc3QgYnVpbGQgPSBzZW12ZXIuYnVpbGQ/LmpvaW4oXCIuXCIpID8/IFwiXCI7XG5cbiAgY29uc3QgcHJpbWFyeSA9IGAke21ham9yfS4ke21pbm9yfS4ke3BhdGNofWA7XG4gIGNvbnN0IHJlbGVhc2UgPSBbcHJpbWFyeSwgcHJlXS5maWx0ZXIoKHYpID0+IHYpLmpvaW4oXCItXCIpO1xuICByZXR1cm4gW3JlbGVhc2UsIGJ1aWxkXS5maWx0ZXIoKHYpID0+IHYpLmpvaW4oXCIrXCIpO1xufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLDBFQUEwRTtBQUMxRSxTQUFTLEdBQUcsUUFBUSxpQkFBaUI7QUFHckMsU0FBUyxhQUFhLEtBQWE7RUFDakMsSUFBSSxVQUFVLE9BQU8saUJBQWlCLEVBQUU7SUFDdEMsT0FBTztFQUNULE9BQU8sSUFBSSxVQUFVLE9BQU8saUJBQWlCLEVBQUU7SUFDN0MsT0FBTztFQUNULE9BQU87SUFDTCxPQUFPLE1BQU0sT0FBTyxDQUFDO0VBQ3ZCO0FBQ0Y7QUFFQTs7Ozs7Ozs7O0NBU0MsR0FDRCxPQUFPLFNBQVMsT0FBTyxNQUFjO0VBQ25DLElBQUksV0FBVyxLQUFLO0lBQ2xCLE9BQU87RUFDVDtFQUVBLE1BQU0sUUFBUSxhQUFhLE9BQU8sS0FBSztFQUN2QyxNQUFNLFFBQVEsYUFBYSxPQUFPLEtBQUs7RUFDdkMsTUFBTSxRQUFRLGFBQWEsT0FBTyxLQUFLO0VBQ3ZDLE1BQU0sTUFBTSxPQUFPLFVBQVUsRUFBRSxLQUFLLFFBQVE7RUFDNUMsTUFBTSxRQUFRLE9BQU8sS0FBSyxFQUFFLEtBQUssUUFBUTtFQUV6QyxNQUFNLFVBQVUsQ0FBQyxFQUFFLE1BQU0sQ0FBQyxFQUFFLE1BQU0sQ0FBQyxFQUFFLE1BQU0sQ0FBQztFQUM1QyxNQUFNLFVBQVU7SUFBQztJQUFTO0dBQUksQ0FBQyxNQUFNLENBQUMsQ0FBQyxJQUFNLEdBQUcsSUFBSSxDQUFDO0VBQ3JELE9BQU87SUFBQztJQUFTO0dBQU0sQ0FBQyxNQUFNLENBQUMsQ0FBQyxJQUFNLEdBQUcsSUFBSSxDQUFDO0FBQ2hEIn0=