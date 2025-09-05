// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
import { ALL } from "./constants.ts";
import { OPERATOR_XRANGE_REGEXP, XRANGE } from "./_shared.ts";
import { parseComparator } from "./_parse_comparator.ts";
import { parseBuild, parsePrerelease } from "./_shared.ts";
function isWildcard(id) {
  return !id || id.toLowerCase() === "x" || id === "*";
}
function parseHyphenRange(range) {
  // remove spaces between comparator and groups
  range = range.replace(/(?<=<|>|=) +/, "");
  const leftMatch = range.match(new RegExp(`^${XRANGE}`));
  const leftGroup = leftMatch?.groups;
  if (!leftGroup) return range.split(/\s+/);
  const leftLength = leftMatch[0].length;
  const hyphenMatch = range.slice(leftLength).match(/^\s+-\s+/);
  if (!hyphenMatch) return range.split(/\s+/);
  const hyphenLength = hyphenMatch[0].length;
  const rightMatch = range.slice(leftLength + hyphenLength).match(new RegExp(`^${XRANGE}\\s*$`));
  const rightGroups = rightMatch?.groups;
  if (!rightGroups) return range.split(/\s+/);
  let from = leftMatch[0];
  let to = rightMatch[0];
  if (isWildcard(leftGroup.major)) {
    from = "";
  } else if (isWildcard(leftGroup.minor)) {
    from = `>=${leftGroup.major}.0.0`;
  } else if (isWildcard(leftGroup.patch)) {
    from = `>=${leftGroup.major}.${leftGroup.minor}.0`;
  } else {
    from = `>=${from}`;
  }
  if (isWildcard(rightGroups.major)) {
    to = "";
  } else if (isWildcard(rightGroups.minor)) {
    to = `<${+rightGroups.major + 1}.0.0`;
  } else if (isWildcard(rightGroups.patch)) {
    to = `<${rightGroups.major}.${+rightGroups.minor + 1}.0`;
  } else if (rightGroups.prerelease) {
    to = `<=${rightGroups.major}.${rightGroups.minor}.${rightGroups.patch}-${rightGroups.prerelease}`;
  } else {
    to = `<=${to}`;
  }
  return [
    from,
    to
  ];
}
function handleCaretOperator(groups) {
  const majorIsWildcard = isWildcard(groups.major);
  const minorIsWildcard = isWildcard(groups.minor);
  const patchIsWildcard = isWildcard(groups.patch);
  const major = +groups.major;
  const minor = +groups.minor;
  const patch = +groups.patch;
  if (majorIsWildcard) return [
    ALL
  ];
  if (minorIsWildcard) {
    return [
      {
        operator: ">=",
        major,
        minor: 0,
        patch: 0
      },
      {
        operator: "<",
        major: major + 1,
        minor: 0,
        patch: 0
      }
    ];
  }
  if (patchIsWildcard) {
    if (major === 0) {
      return [
        {
          operator: ">=",
          major,
          minor,
          patch: 0
        },
        {
          operator: "<",
          major,
          minor: minor + 1,
          patch: 0
        }
      ];
    }
    return [
      {
        operator: ">=",
        major,
        minor,
        patch: 0
      },
      {
        operator: "<",
        major: major + 1,
        minor: 0,
        patch: 0
      }
    ];
  }
  const prerelease = parsePrerelease(groups.prerelease ?? "");
  if (major === 0) {
    if (minor === 0) {
      return [
        {
          operator: ">=",
          major,
          minor,
          patch,
          prerelease
        },
        {
          operator: "<",
          major,
          minor,
          patch: patch + 1
        }
      ];
    }
    return [
      {
        operator: ">=",
        major,
        minor,
        patch,
        prerelease
      },
      {
        operator: "<",
        major,
        minor: minor + 1,
        patch: 0
      }
    ];
  }
  return [
    {
      operator: ">=",
      major,
      minor,
      patch,
      prerelease
    },
    {
      operator: "<",
      major: major + 1,
      minor: 0,
      patch: 0
    }
  ];
}
function handleTildeOperator(groups) {
  const majorIsWildcard = isWildcard(groups.major);
  const minorIsWildcard = isWildcard(groups.minor);
  const patchIsWildcard = isWildcard(groups.patch);
  const major = +groups.major;
  const minor = +groups.minor;
  const patch = +groups.patch;
  if (majorIsWildcard) return [
    ALL
  ];
  if (minorIsWildcard) {
    return [
      {
        operator: ">=",
        major,
        minor: 0,
        patch: 0
      },
      {
        operator: "<",
        major: major + 1,
        minor: 0,
        patch: 0
      }
    ];
  }
  if (patchIsWildcard) {
    return [
      {
        operator: ">=",
        major,
        minor,
        patch: 0
      },
      {
        operator: "<",
        major,
        minor: minor + 1,
        patch: 0
      }
    ];
  }
  const prerelease = parsePrerelease(groups.prerelease ?? "");
  return [
    {
      operator: ">=",
      major,
      minor,
      patch,
      prerelease
    },
    {
      operator: "<",
      major,
      minor: minor + 1,
      patch: 0
    }
  ];
}
function handleLessThanOperator(groups) {
  const majorIsWildcard = isWildcard(groups.major);
  const minorIsWildcard = isWildcard(groups.minor);
  const patchIsWildcard = isWildcard(groups.patch);
  const major = +groups.major;
  const minor = +groups.minor;
  const patch = +groups.patch;
  if (majorIsWildcard) return [
    {
      operator: "<",
      major: 0,
      minor: 0,
      patch: 0
    }
  ];
  if (minorIsWildcard) {
    if (patchIsWildcard) return [
      {
        operator: "<",
        major,
        minor: 0,
        patch: 0
      }
    ];
    return [
      {
        operator: "<",
        major,
        minor,
        patch: 0
      }
    ];
  }
  if (patchIsWildcard) return [
    {
      operator: "<",
      major,
      minor,
      patch: 0
    }
  ];
  const prerelease = parsePrerelease(groups.prerelease ?? "");
  const build = parseBuild(groups.build ?? "");
  return [
    {
      operator: "<",
      major,
      minor,
      patch,
      prerelease,
      build
    }
  ];
}
function handleLessThanOrEqualOperator(groups) {
  const minorIsWildcard = isWildcard(groups.minor);
  const patchIsWildcard = isWildcard(groups.patch);
  const major = +groups.major;
  const minor = +groups.minor;
  const patch = +groups.patch;
  if (minorIsWildcard) {
    if (patchIsWildcard) {
      return [
        {
          operator: "<",
          major: major + 1,
          minor: 0,
          patch: 0
        }
      ];
    }
    return [
      {
        operator: "<",
        major,
        minor: minor + 1,
        patch: 0
      }
    ];
  }
  if (patchIsWildcard) {
    return [
      {
        operator: "<",
        major,
        minor: minor + 1,
        patch: 0
      }
    ];
  }
  const prerelease = parsePrerelease(groups.prerelease ?? "");
  const build = parseBuild(groups.build ?? "");
  return [
    {
      operator: "<=",
      major,
      minor,
      patch,
      prerelease,
      build
    }
  ];
}
function handleGreaterThanOperator(groups) {
  const majorIsWildcard = isWildcard(groups.major);
  const minorIsWildcard = isWildcard(groups.minor);
  const patchIsWildcard = isWildcard(groups.patch);
  const major = +groups.major;
  const minor = +groups.minor;
  const patch = +groups.patch;
  if (majorIsWildcard) return [
    {
      operator: "<",
      major: 0,
      minor: 0,
      patch: 0
    }
  ];
  if (minorIsWildcard) {
    return [
      {
        operator: ">=",
        major: major + 1,
        minor: 0,
        patch: 0
      }
    ];
  }
  if (patchIsWildcard) {
    return [
      {
        operator: ">=",
        major,
        minor: minor + 1,
        patch: 0
      }
    ];
  }
  const prerelease = parsePrerelease(groups.prerelease ?? "");
  const build = parseBuild(groups.build ?? "");
  return [
    {
      operator: ">",
      major,
      minor,
      patch,
      prerelease,
      build
    }
  ];
}
function handleGreaterOrEqualOperator(groups) {
  const majorIsWildcard = isWildcard(groups.major);
  const minorIsWildcard = isWildcard(groups.minor);
  const patchIsWildcard = isWildcard(groups.patch);
  const major = +groups.major;
  const minor = +groups.minor;
  const patch = +groups.patch;
  if (majorIsWildcard) return [
    ALL
  ];
  if (minorIsWildcard) {
    if (patchIsWildcard) return [
      {
        operator: ">=",
        major,
        minor: 0,
        patch: 0
      }
    ];
    return [
      {
        operator: ">=",
        major,
        minor,
        patch: 0
      }
    ];
  }
  if (patchIsWildcard) return [
    {
      operator: ">=",
      major,
      minor,
      patch: 0
    }
  ];
  const prerelease = parsePrerelease(groups.prerelease ?? "");
  const build = parseBuild(groups.build ?? "");
  return [
    {
      operator: ">=",
      major,
      minor,
      patch,
      prerelease,
      build
    }
  ];
}
function handleEqualOperator(groups) {
  const majorIsWildcard = isWildcard(groups.major);
  const minorIsWildcard = isWildcard(groups.minor);
  const patchIsWildcard = isWildcard(groups.patch);
  const major = +groups.major;
  const minor = +groups.minor;
  const patch = +groups.patch;
  if (majorIsWildcard) return [
    ALL
  ];
  if (minorIsWildcard) {
    return [
      {
        operator: ">=",
        major,
        minor: 0,
        patch: 0
      },
      {
        operator: "<",
        major: major + 1,
        minor: 0,
        patch: 0
      }
    ];
  }
  if (patchIsWildcard) {
    return [
      {
        operator: ">=",
        major,
        minor,
        patch: 0
      },
      {
        operator: "<",
        major,
        minor: minor + 1,
        patch: 0
      }
    ];
  }
  const prerelease = parsePrerelease(groups.prerelease ?? "");
  const build = parseBuild(groups.build ?? "");
  return [
    {
      operator: undefined,
      major,
      minor,
      patch,
      prerelease,
      build
    }
  ];
}
function parseRangeString(string) {
  const groups = string.match(OPERATOR_XRANGE_REGEXP)?.groups;
  if (!groups) return parseComparator(string);
  switch(groups.operator){
    case "^":
      return handleCaretOperator(groups);
    case "~":
    case "~>":
      return handleTildeOperator(groups);
    case "<":
      return handleLessThanOperator(groups);
    case "<=":
      return handleLessThanOrEqualOperator(groups);
    case ">":
      return handleGreaterThanOperator(groups);
    case ">=":
      return handleGreaterOrEqualOperator(groups);
    case "=":
    case "":
      return handleEqualOperator(groups);
    default:
      throw new Error(`'${groups.operator}' is not a valid operator.`);
  }
}
/**
 * Parses a range string into a Range object or throws a TypeError.
 * @param range The range set string
 * @returns A valid semantic range
 */ export function parseRange(range) {
  const ranges = range.split(/\s*\|\|\s*/).map((range)=>parseHyphenRange(range).flatMap(parseRangeString));
  Object.defineProperty(ranges, "ranges", {
    value: ranges
  });
  return ranges;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvc2VtdmVyLzAuMjE3LjAvcGFyc2VfcmFuZ2UudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gQ29weXJpZ2h0IDIwMTgtMjAyNCB0aGUgRGVubyBhdXRob3JzLiBBbGwgcmlnaHRzIHJlc2VydmVkLiBNSVQgbGljZW5zZS5cbmltcG9ydCB7IEFMTCB9IGZyb20gXCIuL2NvbnN0YW50cy50c1wiO1xuaW1wb3J0IHR5cGUgeyBDb21wYXJhdG9yLCBSYW5nZSB9IGZyb20gXCIuL3R5cGVzLnRzXCI7XG5pbXBvcnQgeyBPUEVSQVRPUl9YUkFOR0VfUkVHRVhQLCBYUkFOR0UgfSBmcm9tIFwiLi9fc2hhcmVkLnRzXCI7XG5pbXBvcnQgeyBwYXJzZUNvbXBhcmF0b3IgfSBmcm9tIFwiLi9fcGFyc2VfY29tcGFyYXRvci50c1wiO1xuaW1wb3J0IHsgcGFyc2VCdWlsZCwgcGFyc2VQcmVyZWxlYXNlIH0gZnJvbSBcIi4vX3NoYXJlZC50c1wiO1xuXG5mdW5jdGlvbiBpc1dpbGRjYXJkKGlkPzogc3RyaW5nKTogYm9vbGVhbiB7XG4gIHJldHVybiAhaWQgfHwgaWQudG9Mb3dlckNhc2UoKSA9PT0gXCJ4XCIgfHwgaWQgPT09IFwiKlwiO1xufVxuXG50eXBlIFJlZ0V4cEdyb3VwcyA9IHtcbiAgb3BlcmF0b3I6IHN0cmluZztcbiAgbWFqb3I6IHN0cmluZztcbiAgbWlub3I6IHN0cmluZztcbiAgcGF0Y2g6IHN0cmluZztcbiAgcHJlcmVsZWFzZT86IHN0cmluZztcbiAgYnVpbGQ/OiBzdHJpbmc7XG59O1xuXG5mdW5jdGlvbiBwYXJzZUh5cGhlblJhbmdlKHJhbmdlOiBzdHJpbmcpIHtcbiAgLy8gcmVtb3ZlIHNwYWNlcyBiZXR3ZWVuIGNvbXBhcmF0b3IgYW5kIGdyb3Vwc1xuICByYW5nZSA9IHJhbmdlLnJlcGxhY2UoLyg/PD08fD58PSkgKy8sIFwiXCIpO1xuXG4gIGNvbnN0IGxlZnRNYXRjaCA9IHJhbmdlLm1hdGNoKG5ldyBSZWdFeHAoYF4ke1hSQU5HRX1gKSk7XG4gIGNvbnN0IGxlZnRHcm91cCA9IGxlZnRNYXRjaD8uZ3JvdXBzO1xuICBpZiAoIWxlZnRHcm91cCkgcmV0dXJuIHJhbmdlLnNwbGl0KC9cXHMrLyk7XG4gIGNvbnN0IGxlZnRMZW5ndGggPSBsZWZ0TWF0Y2hbMF0ubGVuZ3RoO1xuICBjb25zdCBoeXBoZW5NYXRjaCA9IHJhbmdlLnNsaWNlKGxlZnRMZW5ndGgpLm1hdGNoKC9eXFxzKy1cXHMrLyk7XG4gIGlmICghaHlwaGVuTWF0Y2gpIHJldHVybiByYW5nZS5zcGxpdCgvXFxzKy8pO1xuICBjb25zdCBoeXBoZW5MZW5ndGggPSBoeXBoZW5NYXRjaFswXS5sZW5ndGg7XG4gIGNvbnN0IHJpZ2h0TWF0Y2ggPSByYW5nZS5zbGljZShsZWZ0TGVuZ3RoICsgaHlwaGVuTGVuZ3RoKS5tYXRjaChcbiAgICBuZXcgUmVnRXhwKGBeJHtYUkFOR0V9XFxcXHMqJGApLFxuICApO1xuICBjb25zdCByaWdodEdyb3VwcyA9IHJpZ2h0TWF0Y2g/Lmdyb3VwcztcbiAgaWYgKCFyaWdodEdyb3VwcykgcmV0dXJuIHJhbmdlLnNwbGl0KC9cXHMrLyk7XG4gIGxldCBmcm9tID0gbGVmdE1hdGNoWzBdO1xuICBsZXQgdG8gPSByaWdodE1hdGNoWzBdO1xuXG4gIGlmIChpc1dpbGRjYXJkKGxlZnRHcm91cC5tYWpvcikpIHtcbiAgICBmcm9tID0gXCJcIjtcbiAgfSBlbHNlIGlmIChpc1dpbGRjYXJkKGxlZnRHcm91cC5taW5vcikpIHtcbiAgICBmcm9tID0gYD49JHtsZWZ0R3JvdXAubWFqb3J9LjAuMGA7XG4gIH0gZWxzZSBpZiAoaXNXaWxkY2FyZChsZWZ0R3JvdXAucGF0Y2gpKSB7XG4gICAgZnJvbSA9IGA+PSR7bGVmdEdyb3VwLm1ham9yfS4ke2xlZnRHcm91cC5taW5vcn0uMGA7XG4gIH0gZWxzZSB7XG4gICAgZnJvbSA9IGA+PSR7ZnJvbX1gO1xuICB9XG5cbiAgaWYgKGlzV2lsZGNhcmQocmlnaHRHcm91cHMubWFqb3IpKSB7XG4gICAgdG8gPSBcIlwiO1xuICB9IGVsc2UgaWYgKGlzV2lsZGNhcmQocmlnaHRHcm91cHMubWlub3IpKSB7XG4gICAgdG8gPSBgPCR7K3JpZ2h0R3JvdXBzLm1ham9yISArIDF9LjAuMGA7XG4gIH0gZWxzZSBpZiAoaXNXaWxkY2FyZChyaWdodEdyb3Vwcy5wYXRjaCkpIHtcbiAgICB0byA9IGA8JHtyaWdodEdyb3Vwcy5tYWpvcn0uJHsrcmlnaHRHcm91cHMubWlub3IhICsgMX0uMGA7XG4gIH0gZWxzZSBpZiAocmlnaHRHcm91cHMucHJlcmVsZWFzZSkge1xuICAgIHRvID1cbiAgICAgIGA8PSR7cmlnaHRHcm91cHMubWFqb3J9LiR7cmlnaHRHcm91cHMubWlub3J9LiR7cmlnaHRHcm91cHMucGF0Y2h9LSR7cmlnaHRHcm91cHMucHJlcmVsZWFzZX1gO1xuICB9IGVsc2Uge1xuICAgIHRvID0gYDw9JHt0b31gO1xuICB9XG5cbiAgcmV0dXJuIFtmcm9tLCB0b107XG59XG5mdW5jdGlvbiBoYW5kbGVDYXJldE9wZXJhdG9yKGdyb3VwczogUmVnRXhwR3JvdXBzKTogQ29tcGFyYXRvcltdIHtcbiAgY29uc3QgbWFqb3JJc1dpbGRjYXJkID0gaXNXaWxkY2FyZChncm91cHMubWFqb3IpO1xuICBjb25zdCBtaW5vcklzV2lsZGNhcmQgPSBpc1dpbGRjYXJkKGdyb3Vwcy5taW5vcik7XG4gIGNvbnN0IHBhdGNoSXNXaWxkY2FyZCA9IGlzV2lsZGNhcmQoZ3JvdXBzLnBhdGNoKTtcblxuICBjb25zdCBtYWpvciA9ICtncm91cHMubWFqb3I7XG4gIGNvbnN0IG1pbm9yID0gK2dyb3Vwcy5taW5vcjtcbiAgY29uc3QgcGF0Y2ggPSArZ3JvdXBzLnBhdGNoO1xuXG4gIGlmIChtYWpvcklzV2lsZGNhcmQpIHJldHVybiBbQUxMXTtcbiAgaWYgKG1pbm9ySXNXaWxkY2FyZCkge1xuICAgIHJldHVybiBbXG4gICAgICB7IG9wZXJhdG9yOiBcIj49XCIsIG1ham9yLCBtaW5vcjogMCwgcGF0Y2g6IDAgfSxcbiAgICAgIHsgb3BlcmF0b3I6IFwiPFwiLCBtYWpvcjogbWFqb3IgKyAxLCBtaW5vcjogMCwgcGF0Y2g6IDAgfSxcbiAgICBdO1xuICB9XG4gIGlmIChwYXRjaElzV2lsZGNhcmQpIHtcbiAgICBpZiAobWFqb3IgPT09IDApIHtcbiAgICAgIHJldHVybiBbXG4gICAgICAgIHsgb3BlcmF0b3I6IFwiPj1cIiwgbWFqb3IsIG1pbm9yLCBwYXRjaDogMCB9LFxuICAgICAgICB7IG9wZXJhdG9yOiBcIjxcIiwgbWFqb3IsIG1pbm9yOiBtaW5vciArIDEsIHBhdGNoOiAwIH0sXG4gICAgICBdO1xuICAgIH1cbiAgICByZXR1cm4gW1xuICAgICAgeyBvcGVyYXRvcjogXCI+PVwiLCBtYWpvciwgbWlub3IsIHBhdGNoOiAwIH0sXG4gICAgICB7IG9wZXJhdG9yOiBcIjxcIiwgbWFqb3I6IG1ham9yICsgMSwgbWlub3I6IDAsIHBhdGNoOiAwIH0sXG4gICAgXTtcbiAgfVxuXG4gIGNvbnN0IHByZXJlbGVhc2UgPSBwYXJzZVByZXJlbGVhc2UoZ3JvdXBzLnByZXJlbGVhc2UgPz8gXCJcIik7XG4gIGlmIChtYWpvciA9PT0gMCkge1xuICAgIGlmIChtaW5vciA9PT0gMCkge1xuICAgICAgcmV0dXJuIFtcbiAgICAgICAgeyBvcGVyYXRvcjogXCI+PVwiLCBtYWpvciwgbWlub3IsIHBhdGNoLCBwcmVyZWxlYXNlIH0sXG4gICAgICAgIHsgb3BlcmF0b3I6IFwiPFwiLCBtYWpvciwgbWlub3IsIHBhdGNoOiBwYXRjaCArIDEgfSxcbiAgICAgIF07XG4gICAgfVxuICAgIHJldHVybiBbXG4gICAgICB7IG9wZXJhdG9yOiBcIj49XCIsIG1ham9yLCBtaW5vciwgcGF0Y2gsIHByZXJlbGVhc2UgfSxcbiAgICAgIHsgb3BlcmF0b3I6IFwiPFwiLCBtYWpvciwgbWlub3I6IG1pbm9yICsgMSwgcGF0Y2g6IDAgfSxcbiAgICBdO1xuICB9XG4gIHJldHVybiBbXG4gICAgeyBvcGVyYXRvcjogXCI+PVwiLCBtYWpvciwgbWlub3IsIHBhdGNoLCBwcmVyZWxlYXNlIH0sXG4gICAgeyBvcGVyYXRvcjogXCI8XCIsIG1ham9yOiBtYWpvciArIDEsIG1pbm9yOiAwLCBwYXRjaDogMCB9LFxuICBdO1xufVxuZnVuY3Rpb24gaGFuZGxlVGlsZGVPcGVyYXRvcihncm91cHM6IFJlZ0V4cEdyb3Vwcyk6IENvbXBhcmF0b3JbXSB7XG4gIGNvbnN0IG1ham9ySXNXaWxkY2FyZCA9IGlzV2lsZGNhcmQoZ3JvdXBzLm1ham9yKTtcbiAgY29uc3QgbWlub3JJc1dpbGRjYXJkID0gaXNXaWxkY2FyZChncm91cHMubWlub3IpO1xuICBjb25zdCBwYXRjaElzV2lsZGNhcmQgPSBpc1dpbGRjYXJkKGdyb3Vwcy5wYXRjaCk7XG5cbiAgY29uc3QgbWFqb3IgPSArZ3JvdXBzLm1ham9yO1xuICBjb25zdCBtaW5vciA9ICtncm91cHMubWlub3I7XG4gIGNvbnN0IHBhdGNoID0gK2dyb3Vwcy5wYXRjaDtcblxuICBpZiAobWFqb3JJc1dpbGRjYXJkKSByZXR1cm4gW0FMTF07XG4gIGlmIChtaW5vcklzV2lsZGNhcmQpIHtcbiAgICByZXR1cm4gW1xuICAgICAgeyBvcGVyYXRvcjogXCI+PVwiLCBtYWpvciwgbWlub3I6IDAsIHBhdGNoOiAwIH0sXG4gICAgICB7IG9wZXJhdG9yOiBcIjxcIiwgbWFqb3I6IG1ham9yICsgMSwgbWlub3I6IDAsIHBhdGNoOiAwIH0sXG4gICAgXTtcbiAgfVxuICBpZiAocGF0Y2hJc1dpbGRjYXJkKSB7XG4gICAgcmV0dXJuIFtcbiAgICAgIHsgb3BlcmF0b3I6IFwiPj1cIiwgbWFqb3IsIG1pbm9yLCBwYXRjaDogMCB9LFxuICAgICAgeyBvcGVyYXRvcjogXCI8XCIsIG1ham9yLCBtaW5vcjogbWlub3IgKyAxLCBwYXRjaDogMCB9LFxuICAgIF07XG4gIH1cbiAgY29uc3QgcHJlcmVsZWFzZSA9IHBhcnNlUHJlcmVsZWFzZShncm91cHMucHJlcmVsZWFzZSA/PyBcIlwiKTtcbiAgcmV0dXJuIFtcbiAgICB7IG9wZXJhdG9yOiBcIj49XCIsIG1ham9yLCBtaW5vciwgcGF0Y2gsIHByZXJlbGVhc2UgfSxcbiAgICB7IG9wZXJhdG9yOiBcIjxcIiwgbWFqb3IsIG1pbm9yOiBtaW5vciArIDEsIHBhdGNoOiAwIH0sXG4gIF07XG59XG5mdW5jdGlvbiBoYW5kbGVMZXNzVGhhbk9wZXJhdG9yKGdyb3VwczogUmVnRXhwR3JvdXBzKTogQ29tcGFyYXRvcltdIHtcbiAgY29uc3QgbWFqb3JJc1dpbGRjYXJkID0gaXNXaWxkY2FyZChncm91cHMubWFqb3IpO1xuICBjb25zdCBtaW5vcklzV2lsZGNhcmQgPSBpc1dpbGRjYXJkKGdyb3Vwcy5taW5vcik7XG4gIGNvbnN0IHBhdGNoSXNXaWxkY2FyZCA9IGlzV2lsZGNhcmQoZ3JvdXBzLnBhdGNoKTtcblxuICBjb25zdCBtYWpvciA9ICtncm91cHMubWFqb3I7XG4gIGNvbnN0IG1pbm9yID0gK2dyb3Vwcy5taW5vcjtcbiAgY29uc3QgcGF0Y2ggPSArZ3JvdXBzLnBhdGNoO1xuXG4gIGlmIChtYWpvcklzV2lsZGNhcmQpIHJldHVybiBbeyBvcGVyYXRvcjogXCI8XCIsIG1ham9yOiAwLCBtaW5vcjogMCwgcGF0Y2g6IDAgfV07XG4gIGlmIChtaW5vcklzV2lsZGNhcmQpIHtcbiAgICBpZiAocGF0Y2hJc1dpbGRjYXJkKSByZXR1cm4gW3sgb3BlcmF0b3I6IFwiPFwiLCBtYWpvciwgbWlub3I6IDAsIHBhdGNoOiAwIH1dO1xuICAgIHJldHVybiBbeyBvcGVyYXRvcjogXCI8XCIsIG1ham9yLCBtaW5vciwgcGF0Y2g6IDAgfV07XG4gIH1cbiAgaWYgKHBhdGNoSXNXaWxkY2FyZCkgcmV0dXJuIFt7IG9wZXJhdG9yOiBcIjxcIiwgbWFqb3IsIG1pbm9yLCBwYXRjaDogMCB9XTtcbiAgY29uc3QgcHJlcmVsZWFzZSA9IHBhcnNlUHJlcmVsZWFzZShncm91cHMucHJlcmVsZWFzZSA/PyBcIlwiKTtcbiAgY29uc3QgYnVpbGQgPSBwYXJzZUJ1aWxkKGdyb3Vwcy5idWlsZCA/PyBcIlwiKTtcbiAgcmV0dXJuIFt7IG9wZXJhdG9yOiBcIjxcIiwgbWFqb3IsIG1pbm9yLCBwYXRjaCwgcHJlcmVsZWFzZSwgYnVpbGQgfV07XG59XG5mdW5jdGlvbiBoYW5kbGVMZXNzVGhhbk9yRXF1YWxPcGVyYXRvcihncm91cHM6IFJlZ0V4cEdyb3Vwcyk6IENvbXBhcmF0b3JbXSB7XG4gIGNvbnN0IG1pbm9ySXNXaWxkY2FyZCA9IGlzV2lsZGNhcmQoZ3JvdXBzLm1pbm9yKTtcbiAgY29uc3QgcGF0Y2hJc1dpbGRjYXJkID0gaXNXaWxkY2FyZChncm91cHMucGF0Y2gpO1xuXG4gIGNvbnN0IG1ham9yID0gK2dyb3Vwcy5tYWpvcjtcbiAgY29uc3QgbWlub3IgPSArZ3JvdXBzLm1pbm9yO1xuICBjb25zdCBwYXRjaCA9ICtncm91cHMucGF0Y2g7XG5cbiAgaWYgKG1pbm9ySXNXaWxkY2FyZCkge1xuICAgIGlmIChwYXRjaElzV2lsZGNhcmQpIHtcbiAgICAgIHJldHVybiBbeyBvcGVyYXRvcjogXCI8XCIsIG1ham9yOiBtYWpvciArIDEsIG1pbm9yOiAwLCBwYXRjaDogMCB9XTtcbiAgICB9XG4gICAgcmV0dXJuIFt7IG9wZXJhdG9yOiBcIjxcIiwgbWFqb3IsIG1pbm9yOiBtaW5vciArIDEsIHBhdGNoOiAwIH1dO1xuICB9XG4gIGlmIChwYXRjaElzV2lsZGNhcmQpIHtcbiAgICByZXR1cm4gW3sgb3BlcmF0b3I6IFwiPFwiLCBtYWpvciwgbWlub3I6IG1pbm9yICsgMSwgcGF0Y2g6IDAgfV07XG4gIH1cbiAgY29uc3QgcHJlcmVsZWFzZSA9IHBhcnNlUHJlcmVsZWFzZShncm91cHMucHJlcmVsZWFzZSA/PyBcIlwiKTtcbiAgY29uc3QgYnVpbGQgPSBwYXJzZUJ1aWxkKGdyb3Vwcy5idWlsZCA/PyBcIlwiKTtcbiAgcmV0dXJuIFt7IG9wZXJhdG9yOiBcIjw9XCIsIG1ham9yLCBtaW5vciwgcGF0Y2gsIHByZXJlbGVhc2UsIGJ1aWxkIH1dO1xufVxuZnVuY3Rpb24gaGFuZGxlR3JlYXRlclRoYW5PcGVyYXRvcihncm91cHM6IFJlZ0V4cEdyb3Vwcyk6IENvbXBhcmF0b3JbXSB7XG4gIGNvbnN0IG1ham9ySXNXaWxkY2FyZCA9IGlzV2lsZGNhcmQoZ3JvdXBzLm1ham9yKTtcbiAgY29uc3QgbWlub3JJc1dpbGRjYXJkID0gaXNXaWxkY2FyZChncm91cHMubWlub3IpO1xuICBjb25zdCBwYXRjaElzV2lsZGNhcmQgPSBpc1dpbGRjYXJkKGdyb3Vwcy5wYXRjaCk7XG5cbiAgY29uc3QgbWFqb3IgPSArZ3JvdXBzLm1ham9yO1xuICBjb25zdCBtaW5vciA9ICtncm91cHMubWlub3I7XG4gIGNvbnN0IHBhdGNoID0gK2dyb3Vwcy5wYXRjaDtcblxuICBpZiAobWFqb3JJc1dpbGRjYXJkKSByZXR1cm4gW3sgb3BlcmF0b3I6IFwiPFwiLCBtYWpvcjogMCwgbWlub3I6IDAsIHBhdGNoOiAwIH1dO1xuXG4gIGlmIChtaW5vcklzV2lsZGNhcmQpIHtcbiAgICByZXR1cm4gW3sgb3BlcmF0b3I6IFwiPj1cIiwgbWFqb3I6IG1ham9yICsgMSwgbWlub3I6IDAsIHBhdGNoOiAwIH1dO1xuICB9XG4gIGlmIChwYXRjaElzV2lsZGNhcmQpIHtcbiAgICByZXR1cm4gW3sgb3BlcmF0b3I6IFwiPj1cIiwgbWFqb3IsIG1pbm9yOiBtaW5vciArIDEsIHBhdGNoOiAwIH1dO1xuICB9XG4gIGNvbnN0IHByZXJlbGVhc2UgPSBwYXJzZVByZXJlbGVhc2UoZ3JvdXBzLnByZXJlbGVhc2UgPz8gXCJcIik7XG4gIGNvbnN0IGJ1aWxkID0gcGFyc2VCdWlsZChncm91cHMuYnVpbGQgPz8gXCJcIik7XG4gIHJldHVybiBbeyBvcGVyYXRvcjogXCI+XCIsIG1ham9yLCBtaW5vciwgcGF0Y2gsIHByZXJlbGVhc2UsIGJ1aWxkIH1dO1xufVxuZnVuY3Rpb24gaGFuZGxlR3JlYXRlck9yRXF1YWxPcGVyYXRvcihncm91cHM6IFJlZ0V4cEdyb3Vwcyk6IENvbXBhcmF0b3JbXSB7XG4gIGNvbnN0IG1ham9ySXNXaWxkY2FyZCA9IGlzV2lsZGNhcmQoZ3JvdXBzLm1ham9yKTtcbiAgY29uc3QgbWlub3JJc1dpbGRjYXJkID0gaXNXaWxkY2FyZChncm91cHMubWlub3IpO1xuICBjb25zdCBwYXRjaElzV2lsZGNhcmQgPSBpc1dpbGRjYXJkKGdyb3Vwcy5wYXRjaCk7XG5cbiAgY29uc3QgbWFqb3IgPSArZ3JvdXBzLm1ham9yO1xuICBjb25zdCBtaW5vciA9ICtncm91cHMubWlub3I7XG4gIGNvbnN0IHBhdGNoID0gK2dyb3Vwcy5wYXRjaDtcblxuICBpZiAobWFqb3JJc1dpbGRjYXJkKSByZXR1cm4gW0FMTF07XG4gIGlmIChtaW5vcklzV2lsZGNhcmQpIHtcbiAgICBpZiAocGF0Y2hJc1dpbGRjYXJkKSByZXR1cm4gW3sgb3BlcmF0b3I6IFwiPj1cIiwgbWFqb3IsIG1pbm9yOiAwLCBwYXRjaDogMCB9XTtcbiAgICByZXR1cm4gW3sgb3BlcmF0b3I6IFwiPj1cIiwgbWFqb3IsIG1pbm9yLCBwYXRjaDogMCB9XTtcbiAgfVxuICBpZiAocGF0Y2hJc1dpbGRjYXJkKSByZXR1cm4gW3sgb3BlcmF0b3I6IFwiPj1cIiwgbWFqb3IsIG1pbm9yLCBwYXRjaDogMCB9XTtcbiAgY29uc3QgcHJlcmVsZWFzZSA9IHBhcnNlUHJlcmVsZWFzZShncm91cHMucHJlcmVsZWFzZSA/PyBcIlwiKTtcbiAgY29uc3QgYnVpbGQgPSBwYXJzZUJ1aWxkKGdyb3Vwcy5idWlsZCA/PyBcIlwiKTtcbiAgcmV0dXJuIFt7IG9wZXJhdG9yOiBcIj49XCIsIG1ham9yLCBtaW5vciwgcGF0Y2gsIHByZXJlbGVhc2UsIGJ1aWxkIH1dO1xufVxuZnVuY3Rpb24gaGFuZGxlRXF1YWxPcGVyYXRvcihncm91cHM6IFJlZ0V4cEdyb3Vwcyk6IENvbXBhcmF0b3JbXSB7XG4gIGNvbnN0IG1ham9ySXNXaWxkY2FyZCA9IGlzV2lsZGNhcmQoZ3JvdXBzLm1ham9yKTtcbiAgY29uc3QgbWlub3JJc1dpbGRjYXJkID0gaXNXaWxkY2FyZChncm91cHMubWlub3IpO1xuICBjb25zdCBwYXRjaElzV2lsZGNhcmQgPSBpc1dpbGRjYXJkKGdyb3Vwcy5wYXRjaCk7XG5cbiAgY29uc3QgbWFqb3IgPSArZ3JvdXBzLm1ham9yO1xuICBjb25zdCBtaW5vciA9ICtncm91cHMubWlub3I7XG4gIGNvbnN0IHBhdGNoID0gK2dyb3Vwcy5wYXRjaDtcblxuICBpZiAobWFqb3JJc1dpbGRjYXJkKSByZXR1cm4gW0FMTF07XG4gIGlmIChtaW5vcklzV2lsZGNhcmQpIHtcbiAgICByZXR1cm4gW1xuICAgICAgeyBvcGVyYXRvcjogXCI+PVwiLCBtYWpvciwgbWlub3I6IDAsIHBhdGNoOiAwIH0sXG4gICAgICB7IG9wZXJhdG9yOiBcIjxcIiwgbWFqb3I6IG1ham9yICsgMSwgbWlub3I6IDAsIHBhdGNoOiAwIH0sXG4gICAgXTtcbiAgfVxuICBpZiAocGF0Y2hJc1dpbGRjYXJkKSB7XG4gICAgcmV0dXJuIFtcbiAgICAgIHsgb3BlcmF0b3I6IFwiPj1cIiwgbWFqb3IsIG1pbm9yLCBwYXRjaDogMCB9LFxuICAgICAgeyBvcGVyYXRvcjogXCI8XCIsIG1ham9yLCBtaW5vcjogbWlub3IgKyAxLCBwYXRjaDogMCB9LFxuICAgIF07XG4gIH1cbiAgY29uc3QgcHJlcmVsZWFzZSA9IHBhcnNlUHJlcmVsZWFzZShncm91cHMucHJlcmVsZWFzZSA/PyBcIlwiKTtcbiAgY29uc3QgYnVpbGQgPSBwYXJzZUJ1aWxkKGdyb3Vwcy5idWlsZCA/PyBcIlwiKTtcbiAgcmV0dXJuIFt7IG9wZXJhdG9yOiB1bmRlZmluZWQsIG1ham9yLCBtaW5vciwgcGF0Y2gsIHByZXJlbGVhc2UsIGJ1aWxkIH1dO1xufVxuXG5mdW5jdGlvbiBwYXJzZVJhbmdlU3RyaW5nKHN0cmluZzogc3RyaW5nKSB7XG4gIGNvbnN0IGdyb3VwcyA9IHN0cmluZy5tYXRjaChPUEVSQVRPUl9YUkFOR0VfUkVHRVhQKT8uZ3JvdXBzIGFzIFJlZ0V4cEdyb3VwcztcbiAgaWYgKCFncm91cHMpIHJldHVybiBwYXJzZUNvbXBhcmF0b3Ioc3RyaW5nKTtcblxuICBzd2l0Y2ggKGdyb3Vwcy5vcGVyYXRvcikge1xuICAgIGNhc2UgXCJeXCI6XG4gICAgICByZXR1cm4gaGFuZGxlQ2FyZXRPcGVyYXRvcihncm91cHMpO1xuICAgIGNhc2UgXCJ+XCI6XG4gICAgY2FzZSBcIn4+XCI6XG4gICAgICByZXR1cm4gaGFuZGxlVGlsZGVPcGVyYXRvcihncm91cHMpO1xuICAgIGNhc2UgXCI8XCI6XG4gICAgICByZXR1cm4gaGFuZGxlTGVzc1RoYW5PcGVyYXRvcihncm91cHMpO1xuICAgIGNhc2UgXCI8PVwiOlxuICAgICAgcmV0dXJuIGhhbmRsZUxlc3NUaGFuT3JFcXVhbE9wZXJhdG9yKGdyb3Vwcyk7XG4gICAgY2FzZSBcIj5cIjpcbiAgICAgIHJldHVybiBoYW5kbGVHcmVhdGVyVGhhbk9wZXJhdG9yKGdyb3Vwcyk7XG4gICAgY2FzZSBcIj49XCI6XG4gICAgICByZXR1cm4gaGFuZGxlR3JlYXRlck9yRXF1YWxPcGVyYXRvcihncm91cHMpO1xuICAgIGNhc2UgXCI9XCI6XG4gICAgY2FzZSBcIlwiOlxuICAgICAgcmV0dXJuIGhhbmRsZUVxdWFsT3BlcmF0b3IoZ3JvdXBzKTtcbiAgICBkZWZhdWx0OlxuICAgICAgdGhyb3cgbmV3IEVycm9yKGAnJHtncm91cHMub3BlcmF0b3J9JyBpcyBub3QgYSB2YWxpZCBvcGVyYXRvci5gKTtcbiAgfVxufVxuXG4vKipcbiAqIFBhcnNlcyBhIHJhbmdlIHN0cmluZyBpbnRvIGEgUmFuZ2Ugb2JqZWN0IG9yIHRocm93cyBhIFR5cGVFcnJvci5cbiAqIEBwYXJhbSByYW5nZSBUaGUgcmFuZ2Ugc2V0IHN0cmluZ1xuICogQHJldHVybnMgQSB2YWxpZCBzZW1hbnRpYyByYW5nZVxuICovXG5leHBvcnQgZnVuY3Rpb24gcGFyc2VSYW5nZShyYW5nZTogc3RyaW5nKTogUmFuZ2Uge1xuICBjb25zdCByYW5nZXMgPSByYW5nZVxuICAgIC5zcGxpdCgvXFxzKlxcfFxcfFxccyovKVxuICAgIC5tYXAoKHJhbmdlKSA9PiBwYXJzZUh5cGhlblJhbmdlKHJhbmdlKS5mbGF0TWFwKHBhcnNlUmFuZ2VTdHJpbmcpKTtcbiAgT2JqZWN0LmRlZmluZVByb3BlcnR5KHJhbmdlcywgXCJyYW5nZXNcIiwgeyB2YWx1ZTogcmFuZ2VzIH0pO1xuICByZXR1cm4gcmFuZ2VzIGFzIFJhbmdlO1xufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLDBFQUEwRTtBQUMxRSxTQUFTLEdBQUcsUUFBUSxpQkFBaUI7QUFFckMsU0FBUyxzQkFBc0IsRUFBRSxNQUFNLFFBQVEsZUFBZTtBQUM5RCxTQUFTLGVBQWUsUUFBUSx5QkFBeUI7QUFDekQsU0FBUyxVQUFVLEVBQUUsZUFBZSxRQUFRLGVBQWU7QUFFM0QsU0FBUyxXQUFXLEVBQVc7RUFDN0IsT0FBTyxDQUFDLE1BQU0sR0FBRyxXQUFXLE9BQU8sT0FBTyxPQUFPO0FBQ25EO0FBV0EsU0FBUyxpQkFBaUIsS0FBYTtFQUNyQyw4Q0FBOEM7RUFDOUMsUUFBUSxNQUFNLE9BQU8sQ0FBQyxnQkFBZ0I7RUFFdEMsTUFBTSxZQUFZLE1BQU0sS0FBSyxDQUFDLElBQUksT0FBTyxDQUFDLENBQUMsRUFBRSxPQUFPLENBQUM7RUFDckQsTUFBTSxZQUFZLFdBQVc7RUFDN0IsSUFBSSxDQUFDLFdBQVcsT0FBTyxNQUFNLEtBQUssQ0FBQztFQUNuQyxNQUFNLGFBQWEsU0FBUyxDQUFDLEVBQUUsQ0FBQyxNQUFNO0VBQ3RDLE1BQU0sY0FBYyxNQUFNLEtBQUssQ0FBQyxZQUFZLEtBQUssQ0FBQztFQUNsRCxJQUFJLENBQUMsYUFBYSxPQUFPLE1BQU0sS0FBSyxDQUFDO0VBQ3JDLE1BQU0sZUFBZSxXQUFXLENBQUMsRUFBRSxDQUFDLE1BQU07RUFDMUMsTUFBTSxhQUFhLE1BQU0sS0FBSyxDQUFDLGFBQWEsY0FBYyxLQUFLLENBQzdELElBQUksT0FBTyxDQUFDLENBQUMsRUFBRSxPQUFPLEtBQUssQ0FBQztFQUU5QixNQUFNLGNBQWMsWUFBWTtFQUNoQyxJQUFJLENBQUMsYUFBYSxPQUFPLE1BQU0sS0FBSyxDQUFDO0VBQ3JDLElBQUksT0FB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