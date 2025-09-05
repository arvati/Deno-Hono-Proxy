// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
import { parseBuild } from "./_shared.ts";
function bumpPrereleaseNumber(prerelease = []) {
  const values = [
    ...prerelease
  ];
  let index = values.length;
  while(index >= 0){
    const value = values[index];
    if (typeof value === "number") {
      values[index] = value + 1;
      break;
    }
    index -= 1;
  }
  // if no number was bumped
  if (index === -1) values.push(0);
  return values;
}
function bumpPrerelease(prerelease = [], identifier) {
  let values = bumpPrereleaseNumber(prerelease);
  if (!identifier) return values;
  // 1.2.0-beta.1 bumps to 1.2.0-beta.2,
  // 1.2.0-beta.foobar or 1.2.0-beta bumps to 1.2.0-beta.0
  if (values[0] !== identifier || isNaN(values[1])) {
    values = [
      identifier,
      0
    ];
  }
  return values;
}
/**
 * Returns the new version resulting from an increment by release type.
 *
 * `premajor`, `preminor` and `prepatch` will bump the version up to the next version,
 * based on the type, and will also add prerelease metadata.
 *
 * If called from a non-prerelease version, the `prerelease` will work the same as
 * `prepatch`. The patch version is incremented and then is made into a prerelease. If
 * the input version is already a prerelease it will simply increment the prerelease
 * metadata.
 *
 * If a prerelease identifier is specified without a number then a number will be added.
 * For example `pre` will result in `pre.0`. If the existing version already has a
 * prerelease with a number and its the same prerelease identifier then the number
 * will be incremented. If the identifier differs from the new identifier then the new
 * identifier is applied and the number is reset to `0`.
 *
 * If the input version has build metadata it will be preserved on the resulting version
 * unless a new build parameter is specified. Specifying `""` will unset existing build
 * metadata.
 * @param version The version to increment
 * @param release The type of increment to perform
 * @param prerelease The pre-release metadata of the new version
 * @param build The build metadata of the new version
 * @returns
 */ export function increment(version, release, prerelease, buildmetadata) {
  const build = buildmetadata !== undefined ? parseBuild(buildmetadata) : version.build;
  switch(release){
    case "premajor":
      return {
        major: version.major + 1,
        minor: 0,
        patch: 0,
        prerelease: bumpPrerelease(version.prerelease, prerelease),
        build
      };
    case "preminor":
      return {
        major: version.major,
        minor: version.minor + 1,
        patch: 0,
        prerelease: bumpPrerelease(version.prerelease, prerelease),
        build
      };
    case "prepatch":
      return {
        major: version.major,
        minor: version.minor,
        patch: version.patch + 1,
        prerelease: bumpPrerelease(version.prerelease, prerelease),
        build
      };
    case "prerelease":
      {
        // If the input is a non-prerelease version, this acts the same as prepatch.
        const isPrerelease = (version.prerelease ?? []).length === 0;
        const patch = isPrerelease ? version.patch + 1 : version.patch;
        return {
          major: version.major,
          minor: version.minor,
          patch,
          prerelease: bumpPrerelease(version.prerelease, prerelease),
          build
        };
      }
    case "major":
      {
        // If this is a pre-major version, bump up to the same major version. Otherwise increment major.
        // 1.0.0-5 bumps to 1.0.0
        // 1.1.0 bumps to 2.0.0
        const isPrerelease = (version.prerelease ?? []).length === 0;
        const major = isPrerelease || version.minor !== 0 || version.patch !== 0 ? version.major + 1 : version.major;
        return {
          major,
          minor: 0,
          patch: 0,
          prerelease: [],
          build
        };
      }
    case "minor":
      {
        // If this is a pre-minor version, bump up to the same minor version. Otherwise increment minor.
        // 1.2.0-5 bumps to 1.2.0
        // 1.2.1 bumps to 1.3.0
        const isPrerelease = (version.prerelease ?? []).length === 0;
        const minor = isPrerelease || version.patch !== 0 ? version.minor + 1 : version.minor;
        return {
          major: version.major,
          minor,
          patch: 0,
          prerelease: [],
          build
        };
      }
    case "patch":
      {
        // If this is not a pre-release version, it will increment the patch.
        // If it is a pre-release it will bump up to the same patch version.
        // 1.2.0-5 patches to 1.2.0
        // 1.2.0 patches to 1.2.1
        const isPrerelease = (version.prerelease ?? []).length === 0;
        const patch = isPrerelease ? version.patch + 1 : version.patch;
        return {
          major: version.major,
          minor: version.minor,
          patch,
          prerelease: [],
          build
        };
      }
    case "pre":
      {
        // 1.0.0 "pre" would become 1.0.0-0
        // 1.0.0-0 would become 1.0.0-1
        // 1.0.0-beta.0 would be come 1.0.0-beta.1
        // switching the pre identifier resets the number to 0
        return {
          major: version.major,
          minor: version.minor,
          patch: version.patch,
          prerelease: bumpPrerelease(version.prerelease, prerelease),
          build
        };
      }
    default:
      throw new Error(`invalid increment argument: ${release}`);
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvc2VtdmVyLzAuMjE3LjAvaW5jcmVtZW50LnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8vIENvcHlyaWdodCAyMDE4LTIwMjQgdGhlIERlbm8gYXV0aG9ycy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gTUlUIGxpY2Vuc2UuXG5pbXBvcnQgeyBwYXJzZUJ1aWxkIH0gZnJvbSBcIi4vX3NoYXJlZC50c1wiO1xuaW1wb3J0IHR5cGUgeyBSZWxlYXNlVHlwZSwgU2VtVmVyIH0gZnJvbSBcIi4vdHlwZXMudHNcIjtcblxuZnVuY3Rpb24gYnVtcFByZXJlbGVhc2VOdW1iZXIocHJlcmVsZWFzZTogUmVhZG9ubHlBcnJheTxzdHJpbmcgfCBudW1iZXI+ID0gW10pIHtcbiAgY29uc3QgdmFsdWVzID0gWy4uLnByZXJlbGVhc2VdO1xuXG4gIGxldCBpbmRleCA9IHZhbHVlcy5sZW5ndGg7XG4gIHdoaWxlIChpbmRleCA+PSAwKSB7XG4gICAgY29uc3QgdmFsdWUgPSB2YWx1ZXNbaW5kZXhdO1xuICAgIGlmICh0eXBlb2YgdmFsdWUgPT09IFwibnVtYmVyXCIpIHtcbiAgICAgIHZhbHVlc1tpbmRleF0gPSB2YWx1ZSArIDE7XG4gICAgICBicmVhaztcbiAgICB9XG4gICAgaW5kZXggLT0gMTtcbiAgfVxuICAvLyBpZiBubyBudW1iZXIgd2FzIGJ1bXBlZFxuICBpZiAoaW5kZXggPT09IC0xKSB2YWx1ZXMucHVzaCgwKTtcblxuICByZXR1cm4gdmFsdWVzO1xufVxuXG5mdW5jdGlvbiBidW1wUHJlcmVsZWFzZShcbiAgcHJlcmVsZWFzZTogUmVhZG9ubHlBcnJheTxzdHJpbmcgfCBudW1iZXI+ID0gW10sXG4gIGlkZW50aWZpZXI6IHN0cmluZyB8IHVuZGVmaW5lZCxcbikge1xuICBsZXQgdmFsdWVzID0gYnVtcFByZXJlbGVhc2VOdW1iZXIocHJlcmVsZWFzZSk7XG4gIGlmICghaWRlbnRpZmllcikgcmV0dXJuIHZhbHVlcztcbiAgLy8gMS4yLjAtYmV0YS4xIGJ1bXBzIHRvIDEuMi4wLWJldGEuMixcbiAgLy8gMS4yLjAtYmV0YS5mb29iYXIgb3IgMS4yLjAtYmV0YSBidW1wcyB0byAxLjIuMC1iZXRhLjBcbiAgaWYgKHZhbHVlc1swXSAhPT0gaWRlbnRpZmllciB8fCBpc05hTih2YWx1ZXNbMV0gYXMgbnVtYmVyKSkge1xuICAgIHZhbHVlcyA9IFtpZGVudGlmaWVyLCAwXTtcbiAgfVxuICByZXR1cm4gdmFsdWVzO1xufVxuXG4vKipcbiAqIFJldHVybnMgdGhlIG5ldyB2ZXJzaW9uIHJlc3VsdGluZyBmcm9tIGFuIGluY3JlbWVudCBieSByZWxlYXNlIHR5cGUuXG4gKlxuICogYHByZW1ham9yYCwgYHByZW1pbm9yYCBhbmQgYHByZXBhdGNoYCB3aWxsIGJ1bXAgdGhlIHZlcnNpb24gdXAgdG8gdGhlIG5leHQgdmVyc2lvbixcbiAqIGJhc2VkIG9uIHRoZSB0eXBlLCBhbmQgd2lsbCBhbHNvIGFkZCBwcmVyZWxlYXNlIG1ldGFkYXRhLlxuICpcbiAqIElmIGNhbGxlZCBmcm9tIGEgbm9uLXByZXJlbGVhc2UgdmVyc2lvbiwgdGhlIGBwcmVyZWxlYXNlYCB3aWxsIHdvcmsgdGhlIHNhbWUgYXNcbiAqIGBwcmVwYXRjaGAuIFRoZSBwYXRjaCB2ZXJzaW9uIGlzIGluY3JlbWVudGVkIGFuZCB0aGVuIGlzIG1hZGUgaW50byBhIHByZXJlbGVhc2UuIElmXG4gKiB0aGUgaW5wdXQgdmVyc2lvbiBpcyBhbHJlYWR5IGEgcHJlcmVsZWFzZSBpdCB3aWxsIHNpbXBseSBpbmNyZW1lbnQgdGhlIHByZXJlbGVhc2VcbiAqIG1ldGFkYXRhLlxuICpcbiAqIElmIGEgcHJlcmVsZWFzZSBpZGVudGlmaWVyIGlzIHNwZWNpZmllZCB3aXRob3V0IGEgbnVtYmVyIHRoZW4gYSBudW1iZXIgd2lsbCBiZSBhZGRlZC5cbiAqIEZvciBleGFtcGxlIGBwcmVgIHdpbGwgcmVzdWx0IGluIGBwcmUuMGAuIElmIHRoZSBleGlzdGluZyB2ZXJzaW9uIGFscmVhZHkgaGFzIGFcbiAqIHByZXJlbGVhc2Ugd2l0aCBhIG51bWJlciBhbmQgaXRzIHRoZSBzYW1lIHByZXJlbGVhc2UgaWRlbnRpZmllciB0aGVuIHRoZSBudW1iZXJcbiAqIHdpbGwgYmUgaW5jcmVtZW50ZWQuIElmIHRoZSBpZGVudGlmaWVyIGRpZmZlcnMgZnJvbSB0aGUgbmV3IGlkZW50aWZpZXIgdGhlbiB0aGUgbmV3XG4gKiBpZGVudGlmaWVyIGlzIGFwcGxpZWQgYW5kIHRoZSBudW1iZXIgaXMgcmVzZXQgdG8gYDBgLlxuICpcbiAqIElmIHRoZSBpbnB1dCB2ZXJzaW9uIGhhcyBidWlsZCBtZXRhZGF0YSBpdCB3aWxsIGJlIHByZXNlcnZlZCBvbiB0aGUgcmVzdWx0aW5nIHZlcnNpb25cbiAqIHVubGVzcyBhIG5ldyBidWlsZCBwYXJhbWV0ZXIgaXMgc3BlY2lmaWVkLiBTcGVjaWZ5aW5nIGBcIlwiYCB3aWxsIHVuc2V0IGV4aXN0aW5nIGJ1aWxkXG4gKiBtZXRhZGF0YS5cbiAqIEBwYXJhbSB2ZXJzaW9uIFRoZSB2ZXJzaW9uIHRvIGluY3JlbWVudFxuICogQHBhcmFtIHJlbGVhc2UgVGhlIHR5cGUgb2YgaW5jcmVtZW50IHRvIHBlcmZvcm1cbiAqIEBwYXJhbSBwcmVyZWxlYXNlIFRoZSBwcmUtcmVsZWFzZSBtZXRhZGF0YSBvZiB0aGUgbmV3IHZlcnNpb25cbiAqIEBwYXJhbSBidWlsZCBUaGUgYnVpbGQgbWV0YWRhdGEgb2YgdGhlIG5ldyB2ZXJzaW9uXG4gKiBAcmV0dXJuc1xuICovXG5leHBvcnQgZnVuY3Rpb24gaW5jcmVtZW50KFxuICB2ZXJzaW9uOiBTZW1WZXIsXG4gIHJlbGVhc2U6IFJlbGVhc2VUeXBlLFxuICBwcmVyZWxlYXNlPzogc3RyaW5nLFxuICBidWlsZG1ldGFkYXRhPzogc3RyaW5nLFxuKTogU2VtVmVyIHtcbiAgY29uc3QgYnVpbGQgPSBidWlsZG1ldGFkYXRhICE9PSB1bmRlZmluZWRcbiAgICA/IHBhcnNlQnVpbGQoYnVpbGRtZXRhZGF0YSlcbiAgICA6IHZlcnNpb24uYnVpbGQ7XG5cbiAgc3dpdGNoIChyZWxlYXNlKSB7XG4gICAgY2FzZSBcInByZW1ham9yXCI6XG4gICAgICByZXR1cm4ge1xuICAgICAgICBtYWpvcjogdmVyc2lvbi5tYWpvciArIDEsXG4gICAgICAgIG1pbm9yOiAwLFxuICAgICAgICBwYXRjaDogMCxcbiAgICAgICAgcHJlcmVsZWFzZTogYnVtcFByZXJlbGVhc2UodmVyc2lvbi5wcmVyZWxlYXNlLCBwcmVyZWxlYXNlKSxcbiAgICAgICAgYnVpbGQsXG4gICAgICB9O1xuICAgIGNhc2UgXCJwcmVtaW5vclwiOlxuICAgICAgcmV0dXJuIHtcbiAgICAgICAgbWFqb3I6IHZlcnNpb24ubWFqb3IsXG4gICAgICAgIG1pbm9yOiB2ZXJzaW9uLm1pbm9yICsgMSxcbiAgICAgICAgcGF0Y2g6IDAsXG4gICAgICAgIHByZXJlbGVhc2U6IGJ1bXBQcmVyZWxlYXNlKHZlcnNpb24ucHJlcmVsZWFzZSwgcHJlcmVsZWFzZSksXG4gICAgICAgIGJ1aWxkLFxuICAgICAgfTtcbiAgICBjYXNlIFwicHJlcGF0Y2hcIjpcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG1ham9yOiB2ZXJzaW9uLm1ham9yLFxuICAgICAgICBtaW5vcjogdmVyc2lvbi5taW5vcixcbiAgICAgICAgcGF0Y2g6IHZlcnNpb24ucGF0Y2ggKyAxLFxuICAgICAgICBwcmVyZWxlYXNlOiBidW1wUHJlcmVsZWFzZSh2ZXJzaW9uLnByZXJlbGVhc2UsIHByZXJlbGVhc2UpLFxuICAgICAgICBidWlsZCxcbiAgICAgIH07XG4gICAgY2FzZSBcInByZXJlbGVhc2VcIjoge1xuICAgICAgLy8gSWYgdGhlIGlucHV0IGlzIGEgbm9uLXByZXJlbGVhc2UgdmVyc2lvbiwgdGhpcyBhY3RzIHRoZSBzYW1lIGFzIHByZXBhdGNoLlxuICAgICAgY29uc3QgaXNQcmVyZWxlYXNlID0gKHZlcnNpb24ucHJlcmVsZWFzZSA/PyBbXSkubGVuZ3RoID09PSAwO1xuICAgICAgY29uc3QgcGF0Y2ggPSBpc1ByZXJlbGVhc2UgPyB2ZXJzaW9uLnBhdGNoICsgMSA6IHZlcnNpb24ucGF0Y2g7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBtYWpvcjogdmVyc2lvbi5tYWpvcixcbiAgICAgICAgbWlub3I6IHZlcnNpb24ubWlub3IsXG4gICAgICAgIHBhdGNoLFxuICAgICAgICBwcmVyZWxlYXNlOiBidW1wUHJlcmVsZWFzZSh2ZXJzaW9uLnByZXJlbGVhc2UsIHByZXJlbGVhc2UpLFxuICAgICAgICBidWlsZCxcbiAgICAgIH07XG4gICAgfVxuICAgIGNhc2UgXCJtYWpvclwiOiB7XG4gICAgICAvLyBJZiB0aGlzIGlzIGEgcHJlLW1ham9yIHZlcnNpb24sIGJ1bXAgdXAgdG8gdGhlIHNhbWUgbWFqb3IgdmVyc2lvbi4gT3RoZXJ3aXNlIGluY3JlbWVudCBtYWpvci5cbiAgICAgIC8vIDEuMC4wLTUgYnVtcHMgdG8gMS4wLjBcbiAgICAgIC8vIDEuMS4wIGJ1bXBzIHRvIDIuMC4wXG4gICAgICBjb25zdCBpc1ByZXJlbGVhc2UgPSAodmVyc2lvbi5wcmVyZWxlYXNlID8/IFtdKS5sZW5ndGggPT09IDA7XG4gICAgICBjb25zdCBtYWpvciA9IGlzUHJlcmVsZWFzZSB8fCB2ZXJzaW9uLm1pbm9yICE9PSAwIHx8IHZlcnNpb24ucGF0Y2ggIT09IDBcbiAgICAgICAgPyB2ZXJzaW9uLm1ham9yICsgMVxuICAgICAgICA6IHZlcnNpb24ubWFqb3I7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBtYWpvcixcbiAgICAgICAgbWlub3I6IDAsXG4gICAgICAgIHBhdGNoOiAwLFxuICAgICAgICBwcmVyZWxlYXNlOiBbXSxcbiAgICAgICAgYnVpbGQsXG4gICAgICB9O1xuICAgIH1cbiAgICBjYXNlIFwibWlub3JcIjoge1xuICAgICAgLy8gSWYgdGhpcyBpcyBhIHByZS1taW5vciB2ZXJzaW9uLCBidW1wIHVwIHRvIHRoZSBzYW1lIG1pbm9yIHZlcnNpb24uIE90aGVyd2lzZSBpbmNyZW1lbnQgbWlub3IuXG4gICAgICAvLyAxLjIuMC01IGJ1bXBzIHRvIDEuMi4wXG4gICAgICAvLyAxLjIuMSBidW1wcyB0byAxLjMuMFxuICAgICAgY29uc3QgaXNQcmVyZWxlYXNlID0gKHZlcnNpb24ucHJlcmVsZWFzZSA/PyBbXSkubGVuZ3RoID09PSAwO1xuICAgICAgY29uc3QgbWlub3IgPSBpc1ByZXJlbGVhc2UgfHwgdmVyc2lvbi5wYXRjaCAhPT0gMFxuICAgICAgICA/IHZlcnNpb24ubWlub3IgKyAxXG4gICAgICAgIDogdmVyc2lvbi5taW5vcjtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG1ham9yOiB2ZXJzaW9uLm1ham9yLFxuICAgICAgICBtaW5vcixcbiAgICAgICAgcGF0Y2g6IDAsXG4gICAgICAgIHByZXJlbGVhc2U6IFtdLFxuICAgICAgICBidWlsZCxcbiAgICAgIH07XG4gICAgfVxuICAgIGNhc2UgXCJwYXRjaFwiOiB7XG4gICAgICAvLyBJZiB0aGlzIGlzIG5vdCBhIHByZS1yZWxlYXNlIHZlcnNpb24sIGl0IHdpbGwgaW5jcmVtZW50IHRoZSBwYXRjaC5cbiAgICAgIC8vIElmIGl0IGlzIGEgcHJlLXJlbGVhc2UgaXQgd2lsbCBidW1wIHVwIHRvIHRoZSBzYW1lIHBhdGNoIHZlcnNpb24uXG4gICAgICAvLyAxLjIuMC01IHBhdGNoZXMgdG8gMS4yLjBcbiAgICAgIC8vIDEuMi4wIHBhdGNoZXMgdG8gMS4yLjFcbiAgICAgIGNvbnN0IGlzUHJlcmVsZWFzZSA9ICh2ZXJzaW9uLnByZXJlbGVhc2UgPz8gW10pLmxlbmd0aCA9PT0gMDtcbiAgICAgIGNvbnN0IHBhdGNoID0gaXNQcmVyZWxlYXNlID8gdmVyc2lvbi5wYXRjaCArIDEgOiB2ZXJzaW9uLnBhdGNoO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgbWFqb3I6IHZlcnNpb24ubWFqb3IsXG4gICAgICAgIG1pbm9yOiB2ZXJzaW9uLm1pbm9yLFxuICAgICAgICBwYXRjaCxcbiAgICAgICAgcHJlcmVsZWFzZTogW10sXG4gICAgICAgIGJ1aWxkLFxuICAgICAgfTtcbiAgICB9XG4gICAgY2FzZSBcInByZVwiOiB7XG4gICAgICAvLyAxLjAuMCBcInByZVwiIHdvdWxkIGJlY29tZSAxLjAuMC0wXG4gICAgICAvLyAxLjAuMC0wIHdvdWxkIGJlY29tZSAxLjAuMC0xXG4gICAgICAvLyAxLjAuMC1iZXRhLjAgd291bGQgYmUgY29tZSAxLjAuMC1iZXRhLjFcbiAgICAgIC8vIHN3aXRjaGluZyB0aGUgcHJlIGlkZW50aWZpZXIgcmVzZXRzIHRoZSBudW1iZXIgdG8gMFxuICAgICAgcmV0dXJuIHtcbiAgICAgICAgbWFqb3I6IHZlcnNpb24ubWFqb3IsXG4gICAgICAgIG1pbm9yOiB2ZXJzaW9uLm1pbm9yLFxuICAgICAgICBwYXRjaDogdmVyc2lvbi5wYXRjaCxcbiAgICAgICAgcHJlcmVsZWFzZTogYnVtcFByZXJlbGVhc2UodmVyc2lvbi5wcmVyZWxlYXNlLCBwcmVyZWxlYXNlKSxcbiAgICAgICAgYnVpbGQsXG4gICAgICB9O1xuICAgIH1cbiAgICBkZWZhdWx0OlxuICAgICAgdGhyb3cgbmV3IEVycm9yKGBpbnZhbGlkIGluY3JlbWVudCBhcmd1bWVudDogJHtyZWxlYXNlfWApO1xuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsMEVBQTBFO0FBQzFFLFNBQVMsVUFBVSxRQUFRLGVBQWU7QUFHMUMsU0FBUyxxQkFBcUIsYUFBNkMsRUFBRTtFQUMzRSxNQUFNLFNBQVM7T0FBSTtHQUFXO0VBRTlCLElBQUksUUFBUSxPQUFPLE1BQU07RUFDekIsTUFBTyxTQUFTLEVBQUc7SUFDakIsTUFBTSxRQUFRLE1BQU0sQ0FBQyxNQUFNO0lBQzNCLElBQUksT0FBTyxVQUFVLFVBQVU7TUFDN0IsTUFBTSxDQUFDLE1BQU0sR0FBRyxRQUFRO01BQ3hCO0lBQ0Y7SUFDQSxTQUFTO0VBQ1g7RUFDQSwwQkFBMEI7RUFDMUIsSUFBSSxVQUFVLENBQUMsR0FBRyxPQUFPLElBQUksQ0FBQztFQUU5QixPQUFPO0FBQ1Q7QUFFQSxTQUFTLGVBQ1AsYUFBNkMsRUFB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