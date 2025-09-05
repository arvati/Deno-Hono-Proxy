// Copyright Isaac Z. Schlueter and Contributors. All rights reserved. ISC license.
// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
// This module is browser compatible.
/**
 * The semantic version parser.
 *
 * Adapted directly from {@link https://github.com/npm/node-semver | semver}.
 *
 * ## Versions
 *
 * A "version" is described by the `v2.0.0` specification found at
 * <https://semver.org>.
 *
 * A leading `"="` or `"v"` character is stripped off and ignored.
 *
 * ## Format
 *
 * Semantic versions can be formatted as strings, by default they
 * are formatted as `full`. Below is a diagram showing the various
 * formatting options.
 *
 * ```
 *           ┌───── full
 *       ┌───┴───┐
 *       ├───────── release
 *   ┌───┴───┐   │
 *   ├───────────── primary
 * ┌─┴─┐     │   │
 * 1.2.3-pre.1+b.1
 * │ │ │ └─┬─┘ └┬┘
 * │ │ │   │    └── build
 * │ │ │   └─────── pre
 * │ │ └─────────── patch
 * │ └───────────── minor
 * └─────────────── major
 * ```
 *
 * ## Ranges
 *
 * A `version range` is a set of `comparators` which specify versions that satisfy
 * the range.
 *
 * A `comparator` is composed of an `operator` and a `version`. The set of
 * primitive `operators` is:
 *
 * - `<` Less than
 * - `<=` Less than or equal to
 * - `>` Greater than
 * - `>=` Greater than or equal to
 * - `=` Equal. If no operator is specified, then equality is assumed, so this
 *   operator is optional, but MAY be included.
 *
 * For example, the comparator `>=1.2.7` would match the versions `1.2.7`, `1.2.8`,
 * `2.5.3`, and `1.3.9`, but not the versions `1.2.6` or `1.1.0`.
 *
 * Comparators can be joined by whitespace to form a `comparator set`, which is
 * satisfied by the **intersection** of all of the comparators it includes.
 *
 * A range is composed of one or more comparator sets, joined by `||`. A version
 * matches a range if and only if every comparator in at least one of the
 * `||`-separated comparator sets is satisfied by the version.
 *
 * For example, the range `>=1.2.7 <1.3.0` would match the versions `1.2.7`,
 * `1.2.8`, and `1.2.99`, but not the versions `1.2.6`, `1.3.0`, or `1.1.0`.
 *
 * The range `1.2.7 || >=1.2.9 <2.0.0` would match the versions `1.2.7`, `1.2.9`,
 * and `1.4.6`, but not the versions `1.2.8` or `2.0.0`.
 *
 * ### Prerelease Tags
 *
 * If a version has a prerelease tag (for example, `1.2.3-alpha.3`) then it will
 * only be allowed to satisfy comparator sets if at least one comparator with the
 * same `[major, minor, patch]` tuple also has a prerelease tag.
 *
 * For example, the range `>1.2.3-alpha.3` would be allowed to match the version
 * `1.2.3-alpha.7`, but it would _not_ be satisfied by `3.4.5-alpha.9`, even though
 * `3.4.5-alpha.9` is technically "greater than" `1.2.3-alpha.3` according to the
 * SemVer sort rules. The version range only accepts prerelease tags on the `1.2.3`
 * version. The version `3.4.5` _would_ satisfy the range, because it does not have
 * a prerelease flag, and `3.4.5` is greater than `1.2.3-alpha.7`.
 *
 * The purpose for this behavior is twofold. First, prerelease versions frequently
 * are updated very quickly, and contain many breaking changes that are (by the
 * author"s design) not yet fit for public consumption. Therefore, by default, they
 * are excluded from range matching semantics.
 *
 * Second, a user who has opted into using a prerelease version has clearly
 * indicated the intent to use _that specific_ set of alpha/beta/rc versions. By
 * including a prerelease tag in the range, the user is indicating that they are
 * aware of the risk. However, it is still not appropriate to assume that they have
 * opted into taking a similar risk on the _next_ set of prerelease versions.
 *
 * #### Prerelease Identifiers
 *
 * The method `.increment` takes an additional `identifier` string argument that
 * will append the value of the string as a prerelease identifier:
 *
 * ```javascript
 * semver.increment(parse("1.2.3"), "prerelease", "beta");
 * // "1.2.4-beta.0"
 * ```
 *
 * ### Build Metadata
 *
 * Build metadata is `.` delimited alpha-numeric string.
 * When parsing a version it is retained on the `build: string[]` field
 * of the semver instance. When incrementing there is an additional parameter that
 * can set the build metadata on the semver instance.
 *
 * ### Advanced Range Syntax
 *
 * Advanced range syntax desugars to primitive comparators in deterministic ways.
 *
 * Advanced ranges may be combined in the same way as primitive comparators using
 * white space or `||`.
 *
 * #### Hyphen Ranges `X.Y.Z - A.B.C`
 *
 * Specifies an inclusive set.
 *
 * - `1.2.3 - 2.3.4` := `>=1.2.3 <=2.3.4`
 *
 * If a partial version is provided as the first version in the inclusive range,
 * then the missing pieces are replaced with zeroes.
 *
 * - `1.2 - 2.3.4` := `>=1.2.0 <=2.3.4`
 *
 * If a partial version is provided as the second version in the inclusive range,
 * then all versions that start with the supplied parts of the tuple are accepted,
 * but nothing that would be greater than the provided tuple parts.
 *
 * - `1.2.3 - 2.3` := `>=1.2.3 <2.4.0`
 * - `1.2.3 - 2` := `>=1.2.3 <3.0.0`
 *
 * #### X-Ranges `1.2.x` `1.X` `1.2.*` `*`
 *
 * Any of `X`, `x`, or `*` may be used to "stand in" for one of the numeric values
 * in the `[major, minor, patch]` tuple.
 *
 * - `*` := `>=0.0.0` (Any version satisfies)
 * - `1.x` := `>=1.0.0 <2.0.0` (Matching major version)
 * - `1.2.x` := `>=1.2.0 <1.3.0` (Matching major and minor versions)
 *
 * A partial version range is treated as an X-Range, so the special character is in
 * fact optional.
 *
 * - `""` (empty string) := `*` := `>=0.0.0`
 * - `1` := `1.x.x` := `>=1.0.0 <2.0.0`
 * - `1.2` := `1.2.x` := `>=1.2.0 <1.3.0`
 *
 * #### Tilde Ranges `~1.2.3` `~1.2` `~1`
 *
 * Allows patch-level changes if a minor version is specified on the comparator.
 * Allows minor-level changes if not.
 *
 * - `~1.2.3` := `>=1.2.3 <1.(2+1).0` := `>=1.2.3 <1.3.0`
 * - `~1.2` := `>=1.2.0 <1.(2+1).0` := `>=1.2.0 <1.3.0` (Same as `1.2.x`)
 * - `~1` := `>=1.0.0 <(1+1).0.0` := `>=1.0.0 <2.0.0` (Same as `1.x`)
 * - `~0.2.3` := `>=0.2.3 <0.(2+1).0` := `>=0.2.3 <0.3.0`
 * - `~0.2` := `>=0.2.0 <0.(2+1).0` := `>=0.2.0 <0.3.0` (Same as `0.2.x`)
 * - `~0` := `>=0.0.0 <(0+1).0.0` := `>=0.0.0 <1.0.0` (Same as `0.x`)
 * - `~1.2.3-beta.2` := `>=1.2.3-beta.2 <1.3.0` Note that prereleases in the
 *   `1.2.3` version will be allowed, if they are greater than or equal to
 *   `beta.2`. So, `1.2.3-beta.4` would be allowed, but `1.2.4-beta.2` would not,
 *   because it is a prerelease of a different `[major, minor, patch]` tuple.
 *
 * #### Caret Ranges `^1.2.3` `^0.2.5` `^0.0.4`
 *
 * Allows changes that do not modify the left-most non-zero element in the
 * `[major, minor, patch]` tuple. In other words, this allows patch and minor
 * updates for versions `1.0.0` and above, patch updates for versions
 * `0.X >=0.1.0`, and _no_ updates for versions `0.0.X`.
 *
 * Many authors treat a `0.x` version as if the `x` were the major
 * "breaking-change" indicator.
 *
 * Caret ranges are ideal when an author may make breaking changes between `0.2.4`
 * and `0.3.0` releases, which is a common practice. However, it presumes that
 * there will _not_ be breaking changes between `0.2.4` and `0.2.5`. It allows for
 * changes that are presumed to be additive (but non-breaking), according to
 * commonly observed practices.
 *
 * - `^1.2.3` := `>=1.2.3 <2.0.0`
 * - `^0.2.3` := `>=0.2.3 <0.3.0`
 * - `^0.0.3` := `>=0.0.3 <0.0.4`
 * - `^1.2.3-beta.2` := `>=1.2.3-beta.2 <2.0.0` Note that prereleases in the
 *   `1.2.3` version will be allowed, if they are greater than or equal to
 *   `beta.2`. So, `1.2.3-beta.4` would be allowed, but `1.2.4-beta.2` would not,
 *   because it is a prerelease of a different `[major, minor, patch]` tuple.
 * - `^0.0.3-beta` := `>=0.0.3-beta <0.0.4` Note that prereleases in the `0.0.3`
 *   version _only_ will be allowed, if they are greater than or equal to `beta`.
 *   So, `0.0.3-pr.2` would be allowed.
 *
 * When parsing caret ranges, a missing `patch` value desugars to the number `0`,
 * but will allow flexibility within that value, even if the major and minor
 * versions are both `0`.
 *
 * - `^1.2.x` := `>=1.2.0 <2.0.0`
 * - `^0.0.x` := `>=0.0.0 <0.1.0`
 * - `^0.0` := `>=0.0.0 <0.1.0`
 *
 * A missing `minor` and `patch` values will desugar to zero, but also allow
 * flexibility within those values, even if the major version is zero.
 *
 * - `^1.x` := `>=1.0.0 <2.0.0`
 * - `^0.x` := `>=0.0.0 <1.0.0`
 *
 * ### Range Grammar
 *
 * Putting all this together, here is a Backus-Naur grammar for ranges, for the
 * benefit of parser authors:
 *
 * ```bnf
 * range-set  ::= range ( logical-or range ) *
 * logical-or ::= ( " " ) * "||" ( " " ) *
 * range      ::= hyphen | simple ( " " simple ) * | ""
 * hyphen     ::= partial " - " partial
 * simple     ::= primitive | partial | tilde | caret
 * primitive  ::= ( "<" | ">" | ">=" | "<=" | "=" ) partial
 * partial    ::= xr ( "." xr ( "." xr qualifier ? )? )?
 * xr         ::= "x" | "X" | "*" | nr
 * nr         ::= "0" | ["1"-"9"] ( ["0"-"9"] ) *
 * tilde      ::= "~" partial
 * caret      ::= "^" partial
 * qualifier  ::= ( "-" pre )? ( "+" build )?
 * pre        ::= parts
 * build      ::= parts
 * parts      ::= part ( "." part ) *
 * part       ::= nr | [-0-9A-Za-z]+
 * ```
 *
 * Note that, since ranges may be non-contiguous, a version might not be greater
 * than a range, less than a range, _or_ satisfy a range! For example, the range
 * `1.2 <1.2.9 || >2.0.0` would have a hole from `1.2.9` until `2.0.0`, so the
 * version `1.2.10` would not be greater than the range (because `2.0.1` satisfies,
 * which is higher), nor less than the range (since `1.2.8` satisfies, which is
 * lower), and it also does not satisfy the range.
 *
 * If you want to know if a version satisfies or does not satisfy a range, use the
 * {@linkcode satisfies} function.
 *
 * This module is browser compatible.
 *
 * @example
 * ```ts
 * import {
 *   parse,
 *   parseRange,
 *   greaterThan,
 *   lessThan,
 *   format
 * } from "@std/semver";
 *
 * const semver = parse("1.2.3");
 * const range = parseRange("1.x || >=2.5.0 || 5.0.0 - 7.2.3");
 *
 * const s0 = parse("1.2.3");
 * const s1 = parse("9.8.7");
 * greaterThan(s0, s1); // false
 * lessThan(s0, s1); // true
 *
 * format(semver) // "1.2.3"
 * ```
 *
 * @module
 */ export * from "./compare.ts";
export * from "./constants.ts";
export * from "./difference.ts";
export * from "./format.ts";
export * from "./gtr.ts";
export * from "./test_range.ts";
export * from "./increment.ts";
export * from "./is_semver.ts";
export * from "./ltr.ts";
export * from "./max_satisfying.ts";
export * from "./min_satisfying.ts";
export * from "./parse_range.ts";
export * from "./parse.ts";
export * from "./range_intersects.ts";
export * from "./range_max.ts";
export * from "./range_min.ts";
export * from "./types.ts";
export * from "./try_parse_range.ts";
export * from "./is_range.ts";
export * from "./can_parse.ts";
export * from "./reverse_sort.ts";
export * from "./try_parse.ts";
export * from "./format_range.ts";
export * from "./equals.ts";
export * from "./not_equals.ts";
export * from "./greater_than.ts";
export * from "./greater_or_equal.ts";
export * from "./less_than.ts";
export * from "./less_or_equal.ts";
export const SEMVER_SPEC_VERSION = "2.0.0";
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvc2VtdmVyLzAuMjE3LjAvbW9kLnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8vIENvcHlyaWdodCBJc2FhYyBaLiBTY2hsdWV0ZXIgYW5kIENvbnRyaWJ1dG9ycy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gSVNDIGxpY2Vuc2UuXG4vLyBDb3B5cmlnaHQgMjAxOC0yMDI0IHRoZSBEZW5vIGF1dGhvcnMuIEFsbCByaWdodHMgcmVzZXJ2ZWQuIE1JVCBsaWNlbnNlLlxuLy8gVGhpcyBtb2R1bGUgaXMgYnJvd3NlciBjb21wYXRpYmxlLlxuXG4vKipcbiAqIFRoZSBzZW1hbnRpYyB2ZXJzaW9uIHBhcnNlci5cbiAqXG4gKiBBZGFwdGVkIGRpcmVjdGx5IGZyb20ge0BsaW5rIGh0dHBzOi8vZ2l0aHViLmNvbS9ucG0vbm9kZS1zZW12ZXIgfCBzZW12ZXJ9LlxuICpcbiAqICMjIFZlcnNpb25zXG4gKlxuICogQSBcInZlcnNpb25cIiBpcyBkZXNjcmliZWQgYnkgdGhlIGB2Mi4wLjBgIHNwZWNpZmljYXRpb24gZm91bmQgYXRcbiAqIDxodHRwczovL3NlbXZlci5vcmc+LlxuICpcbiAqIEEgbGVhZGluZyBgXCI9XCJgIG9yIGBcInZcImAgY2hhcmFjdGVyIGlzIHN0cmlwcGVkIG9mZiBhbmQgaWdub3JlZC5cbiAqXG4gKiAjIyBGb3JtYXRcbiAqXG4gKiBTZW1hbnRpYyB2ZXJzaW9ucyBjYW4gYmUgZm9ybWF0dGVkIGFzIHN0cmluZ3MsIGJ5IGRlZmF1bHQgdGhleVxuICogYXJlIGZvcm1hdHRlZCBhcyBgZnVsbGAuIEJlbG93IGlzIGEgZGlhZ3JhbSBzaG93aW5nIHRoZSB2YXJpb3VzXG4gKiBmb3JtYXR0aW5nIG9wdGlvbnMuXG4gKlxuICogYGBgXG4gKiAgICAgICAgICAg4pSM4pSA4pSA4pSA4pSA4pSAIGZ1bGxcbiAqICAgICAgIOKUjOKUgOKUgOKUgOKUtOKUgOKUgOKUgOKUkFxuICogICAgICAg4pSc4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSAIHJlbGVhc2VcbiAqICAg4pSM4pSA4pSA4pSA4pS04pSA4pSA4pSA4pSQICAg4pSCXG4gKiAgIOKUnOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgCBwcmltYXJ5XG4gKiDilIzilIDilLTilIDilJAgICAgIOKUgiAgIOKUglxuICogMS4yLjMtcHJlLjErYi4xXG4gKiDilIIg4pSCIOKUgiDilJTilIDilKzilIDilJgg4pSU4pSs4pSYXG4gKiDilIIg4pSCIOKUgiAgIOKUgiAgICDilJTilIDilIAgYnVpbGRcbiAqIOKUgiDilIIg4pSCICAg4pSU4pSA4pSA4pSA4pSA4pSA4pSA4pSAIHByZVxuICog4pSCIOKUgiDilJTilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIAgcGF0Y2hcbiAqIOKUgiDilJTilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIAgbWlub3JcbiAqIOKUlOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgCBtYWpvclxuICogYGBgXG4gKlxuICogIyMgUmFuZ2VzXG4gKlxuICogQSBgdmVyc2lvbiByYW5nZWAgaXMgYSBzZXQgb2YgYGNvbXBhcmF0b3JzYCB3aGljaCBzcGVjaWZ5IHZlcnNpb25zIHRoYXQgc2F0aXNmeVxuICogdGhlIHJhbmdlLlxuICpcbiAqIEEgYGNvbXBhcmF0b3JgIGlzIGNvbXBvc2VkIG9mIGFuIGBvcGVyYXRvcmAgYW5kIGEgYHZlcnNpb25gLiBUaGUgc2V0IG9mXG4gKiBwcmltaXRpdmUgYG9wZXJhdG9yc2AgaXM6XG4gKlxuICogLSBgPGAgTGVzcyB0aGFuXG4gKiAtIGA8PWAgTGVzcyB0aGFuIG9yIGVxdWFsIHRvXG4gKiAtIGA+YCBHcmVhdGVyIHRoYW5cbiAqIC0gYD49YCBHcmVhdGVyIHRoYW4gb3IgZXF1YWwgdG9cbiAqIC0gYD1gIEVxdWFsLiBJZiBubyBvcGVyYXRvciBpcyBzcGVjaWZpZWQsIHRoZW4gZXF1YWxpdHkgaXMgYXNzdW1lZCwgc28gdGhpc1xuICogICBvcGVyYXRvciBpcyBvcHRpb25hbCwgYnV0IE1BWSBiZSBpbmNsdWRlZC5cbiAqXG4gKiBGb3IgZXhhbXBsZSwgdGhlIGNvbXBhcmF0b3IgYD49MS4yLjdgIHdvdWxkIG1hdGNoIHRoZSB2ZXJzaW9ucyBgMS4yLjdgLCBgMS4yLjhgLFxuICogYDIuNS4zYCwgYW5kIGAxLjMuOWAsIGJ1dCBub3QgdGhlIHZlcnNpb25zIGAxLjIuNmAgb3IgYDEuMS4wYC5cbiAqXG4gKiBDb21wYXJhdG9ycyBjYW4gYmUgam9pbmVkIGJ5IHdoaXRlc3BhY2UgdG8gZm9ybSBhIGBjb21wYXJhdG9yIHNldGAsIHdoaWNoIGlzXG4gKiBzYXRpc2ZpZWQgYnkgdGhlICoqaW50ZXJzZWN0aW9uKiogb2YgYWxsIG9mIHRoZSBjb21wYXJhdG9ycyBpdCBpbmNsdWRlcy5cbiAqXG4gKiBBIHJhbmdlIGlzIGNvbXBvc2VkIG9mIG9uZSBvciBtb3JlIGNvbXBhcmF0b3Igc2V0cywgam9pbmVkIGJ5IGB8fGAuIEEgdmVyc2lvblxuICogbWF0Y2hlcyBhIHJhbmdlIGlmIGFuZCBvbmx5IGlmIGV2ZXJ5IGNvbXBhcmF0b3IgaW4gYXQgbGVhc3Qgb25lIG9mIHRoZVxuICogYHx8YC1zZXBhcmF0ZWQgY29tcGFyYXRvciBzZXRzIGlzIHNhdGlzZmllZCBieSB0aGUgdmVyc2lvbi5cbiAqXG4gKiBGb3IgZXhhbXBsZSwgdGhlIHJhbmdlIGA+PTEuMi43IDwxLjMuMGAgd291bGQgbWF0Y2ggdGhlIHZlcnNpb25zIGAxLjIuN2AsXG4gKiBgMS4yLjhgLCBhbmQgYDEuMi45OWAsIGJ1dCBub3QgdGhlIHZlcnNpb25zIGAxLjIuNmAsIGAxLjMuMGAsIG9yIGAxLjEuMGAuXG4gKlxuICogVGhlIHJhbmdlIGAxLjIuNyB8fCA+PTEuMi45IDwyLjAuMGAgd291bGQgbWF0Y2ggdGhlIHZlcnNpb25zIGAxLjIuN2AsIGAxLjIuOWAsXG4gKiBhbmQgYDEuNC42YCwgYnV0IG5vdCB0aGUgdmVyc2lvbnMgYDEuMi44YCBvciBgMi4wLjBgLlxuICpcbiAqICMjIyBQcmVyZWxlYXNlIFRhZ3NcbiAqXG4gKiBJZiBhIHZlcnNpb24gaGFzIGEgcHJlcmVsZWFzZSB0YWcgKGZvciBleGFtcGxlLCBgMS4yLjMtYWxwaGEuM2ApIHRoZW4gaXQgd2lsbFxuICogb25seSBiZSBhbGxvd2VkIHRvIHNhdGlzZnkgY29tcGFyYXRvciBzZXRzIGlmIGF0IGxlYXN0IG9uZSBjb21wYXJhdG9yIHdpdGggdGhlXG4gKiBzYW1lIGBbbWFqb3IsIG1pbm9yLCBwYXRjaF1gIHR1cGxlIGFsc28gaGFzIGEgcHJlcmVsZWFzZSB0YWcuXG4gKlxuICogRm9yIGV4YW1wbGUsIHRoZSByYW5nZSBgPjEuMi4zLWFscGhhLjNgIHdvdWxkIGJlIGFsbG93ZWQgdG8gbWF0Y2ggdGhlIHZlcnNpb25cbiAqIGAxLjIuMy1hbHBoYS43YCwgYnV0IGl0IHdvdWxkIF9ub3RfIGJlIHNhdGlzZmllZCBieSBgMy40LjUtYWxwaGEuOWAsIGV2ZW4gdGhvdWdoXG4gKiBgMy40LjUtYWxwaGEuOWAgaXMgdGVjaG5pY2FsbHkgXCJncmVhdGVyIHRoYW5cIiBgMS4yLjMtYWxwaGEuM2AgYWNjb3JkaW5nIHRvIHRoZVxuICogU2VtVmVyIHNvcnQgcnVsZXMuIFRoZSB2ZXJzaW9uIHJhbmdlIG9ubHkgYWNjZXB0cyBwcmVyZWxlYXNlIHRhZ3Mgb24gdGhlIGAxLjIuM2BcbiAqIHZlcnNpb24uIFRoZSB2ZXJzaW9uIGAzLjQuNWAgX3dvdWxkXyBzYXRpc2Z5IHRoZSByYW5nZSwgYmVjYXVzZSBpdCBkb2VzIG5vdCBoYXZlXG4gKiBhIHByZXJlbGVhc2UgZmxhZywgYW5kIGAzLjQuNWAgaXMgZ3JlYXRlciB0aGFuIGAxLjIuMy1hbHBoYS43YC5cbiAqXG4gKiBUaGUgcHVycG9zZSBmb3IgdGhpcyBiZWhhdmlvciBpcyB0d29mb2xkLiBGaXJzdCwgcHJlcmVsZWFzZSB2ZXJzaW9ucyBmcmVxdWVudGx5XG4gKiBhcmUgdXBkYXRlZCB2ZXJ5IHF1aWNrbHksIGFuZCBjb250YWluIG1hbnkgYnJlYWtpbmcgY2hhbmdlcyB0aGF0IGFyZSAoYnkgdGhlXG4gKiBhdXRob3JcInMgZGVzaWduKSBub3QgeWV0IGZpdCBmb3IgcHVibGljIGNvbnN1bXB0aW9uLiBUaGVyZWZvcmUsIGJ5IGRlZmF1bHQsIHRoZXlcbiAqIGFyZSBleGNsdWRlZCBmcm9tIHJhbmdlIG1hdGNoaW5nIHNlbWFudGljcy5cbiAqXG4gKiBTZWNvbmQsIGEgdXNlciB3aG8gaGFzIG9wdGVkIGludG8gdXNpbmcgYSBwcmVyZWxlYXNlIHZlcnNpb24gaGFzIGNsZWFybHlcbiAqIGluZGljYXRlZCB0aGUgaW50ZW50IHRvIHVzZSBfdGhhdCBzcGVjaWZpY18gc2V0IG9mIGFscGhhL2JldGEvcmMgdmVyc2lvbnMuIEJ5XG4gKiBpbmNsdWRpbmcgYSBwcmVyZWxlYXNlIHRhZyBpbiB0aGUgcmFuZ2UsIHRoZSB1c2VyIGlzIGluZGljYXRpbmcgdGhhdCB0aGV5IGFyZVxuICogYXdhcmUgb2YgdGhlIHJpc2suIEhvd2V2ZXIsIGl0IGlzIHN0aWxsIG5vdCBhcHByb3ByaWF0ZSB0byBhc3N1bWUgdGhhdCB0aGV5IGhhdmVcbiAqIG9wdGVkIGludG8gdGFraW5nIGEgc2ltaWxhciByaXNrIG9uIHRoZSBfbmV4dF8gc2V0IG9mIHByZXJlbGVhc2UgdmVyc2lvbnMuXG4gKlxuICogIyMjIyBQcmVyZWxlYXNlIElkZW50aWZpZXJzXG4gKlxuICogVGhlIG1ldGhvZCBgLmluY3JlbWVudGAgdGFrZXMgYW4gYWRkaXRpb25hbCBgaWRlbnRpZmllcmAgc3RyaW5nIGFyZ3VtZW50IHRoYXRcbiAqIHdpbGwgYXBwZW5kIHRoZSB2YWx1ZSBvZiB0aGUgc3RyaW5nIGFzIGEgcHJlcmVsZWFzZSBpZGVudGlmaWVyOlxuICpcbiAqIGBgYGphdmFzY3JpcHRcbiAqIHNlbXZlci5pbmNyZW1lbnQocGFyc2UoXCIxLjIuM1wiKSwgXCJwcmVyZWxlYXNlXCIsIFwiYmV0YVwiKTtcbiAqIC8vIFwiMS4yLjQtYmV0YS4wXCJcbiAqIGBgYFxuICpcbiAqICMjIyBCdWlsZCBNZXRhZGF0YVxuICpcbiAqIEJ1aWxkIG1ldGFkYXRhIGlzIGAuYCBkZWxpbWl0ZWQgYWxwaGEtbnVtZXJpYyBzdHJpbmcuXG4gKiBXaGVuIHBhcnNpbmcgYSB2ZXJzaW9uIGl0IGlzIHJldGFpbmVkIG9uIHRoZSBgYnVpbGQ6IHN0cmluZ1tdYCBmaWVsZFxuICogb2YgdGhlIHNlbXZlciBpbnN0YW5jZS4gV2hlbiBpbmNyZW1lbnRpbmcgdGhlcmUgaXMgYW4gYWRkaXRpb25hbCBwYXJhbWV0ZXIgdGhhdFxuICogY2FuIHNldCB0aGUgYnVpbGQgbWV0YWRhdGEgb24gdGhlIHNlbXZlciBpbnN0YW5jZS5cbiAqXG4gKiAjIyMgQWR2YW5jZWQgUmFuZ2UgU3ludGF4XG4gKlxuICogQWR2YW5jZWQgcmFuZ2Ugc3ludGF4IGRlc3VnYXJzIHRvIHByaW1pdGl2ZSBjb21wYXJhdG9ycyBpbiBkZXRlcm1pbmlzdGljIHdheXMuXG4gKlxuICogQWR2YW5jZWQgcmFuZ2VzIG1heSBiZSBjb21iaW5lZCBpbiB0aGUgc2FtZSB3YXkgYXMgcHJpbWl0aXZlIGNvbXBhcmF0b3JzIHVzaW5nXG4gKiB3aGl0ZSBzcGFjZSBvciBgfHxgLlxuICpcbiAqICMjIyMgSHlwaGVuIFJhbmdlcyBgWC5ZLlogLSBBLkIuQ2BcbiAqXG4gKiBTcGVjaWZpZXMgYW4gaW5jbHVzaXZlIHNldC5cbiAqXG4gKiAtIGAxLjIuMyAtIDIuMy40YCA6PSBgPj0xLjIuMyA8PTIuMy40YFxuICpcbiAqIElmIGEgcGFydGlhbCB2ZXJzaW9uIGlzIHByb3ZpZGVkIGFzIHRoZSBmaXJzdCB2ZXJzaW9uIGluIHRoZSBpbmNsdXNpdmUgcmFuZ2UsXG4gKiB0aGVuIHRoZSBtaXNzaW5nIHBpZWNlcyBhcmUgcmVwbGFjZWQgd2l0aCB6ZXJvZXMuXG4gKlxuICogLSBgMS4yIC0gMi4zLjRgIDo9IGA+PTEuMi4wIDw9Mi4zLjRgXG4gKlxuICogSWYgYSBwYXJ0aWFsIHZlcnNpb24gaXMgcHJvdmlkZWQgYXMgdGhlIHNlY29uZCB2ZXJzaW9uIGluIHRoZSBpbmNsdXNpdmUgcmFuZ2UsXG4gKiB0aGVuIGFsbCB2ZXJzaW9ucyB0aGF0IHN0YXJ0IHdpdGggdGhlIHN1cHBsaWVkIHBhcnRzIG9mIHRoZSB0dXBsZSBhcmUgYWNjZXB0ZWQsXG4gKiBidXQgbm90aGluZyB0aGF0IHdvdWxkIGJlIGdyZWF0ZXIgdGhhbiB0aGUgcHJvdmlkZWQgdHVwbGUgcGFydHMuXG4gKlxuICogLSBgMS4yLjMgLSAyLjNgIDo9IGA+PTEuMi4zIDwyLjQuMGBcbiAqIC0gYDEuMi4zIC0gMmAgOj0gYD49MS4yLjMgPDMuMC4wYFxuICpcbiAqICMjIyMgWC1SYW5nZXMgYDEuMi54YCBgMS5YYCBgMS4yLipgIGAqYFxuICpcbiAqIEFueSBvZiBgWGAsIGB4YCwgb3IgYCpgIG1heSBiZSB1c2VkIHRvIFwic3RhbmQgaW5cIiBmb3Igb25lIG9mIHRoZSBudW1lcmljIHZhbHVlc1xuICogaW4gdGhlIGBbbWFqb3IsIG1pbm9yLCBwYXRjaF1gIHR1cGxlLlxuICpcbiAqIC0gYCpgIDo9IGA+PTAuMC4wYCAoQW55IHZlcnNpb24gc2F0aXNmaWVzKVxuICogLSBgMS54YCA6PSBgPj0xLjAuMCA8Mi4wLjBgIChNYXRjaGluZyBtYWpvciB2ZXJzaW9uKVxuICogLSBgMS4yLnhgIDo9IGA+PTEuMi4wIDwxLjMuMGAgKE1hdGNoaW5nIG1ham9yIGFuZCBtaW5vciB2ZXJzaW9ucylcbiAqXG4gKiBBIHBhcnRpYWwgdmVyc2lvbiByYW5nZSBpcyB0cmVhdGVkIGFzIGFuIFgtUmFuZ2UsIHNvIHRoZSBzcGVjaWFsIGNoYXJhY3RlciBpcyBpblxuICogZmFjdCBvcHRpb25hbC5cbiAqXG4gKiAtIGBcIlwiYCAoZW1wdHkgc3RyaW5nKSA6PSBgKmAgOj0gYD49MC4wLjBgXG4gKiAtIGAxYCA6PSBgMS54LnhgIDo9IGA+PTEuMC4wIDwyLjAuMGBcbiAqIC0gYDEuMmAgOj0gYDEuMi54YCA6PSBgPj0xLjIuMCA8MS4zLjBgXG4gKlxuICogIyMjIyBUaWxkZSBSYW5nZXMgYH4xLjIuM2AgYH4xLjJgIGB+MWBcbiAqXG4gKiBBbGxvd3MgcGF0Y2gtbGV2ZWwgY2hhbmdlcyBpZiBhIG1pbm9yIHZlcnNpb24gaXMgc3BlY2lmaWVkIG9uIHRoZSBjb21wYXJhdG9yLlxuICogQWxsb3dzIG1pbm9yLWxldmVsIGNoYW5nZXMgaWYgbm90LlxuICpcbiAqIC0gYH4xLjIuM2AgOj0gYD49MS4yLjMgPDEuKDIrMSkuMGAgOj0gYD49MS4yLjMgPDEuMy4wYFxuICogLSBgfjEuMmAgOj0gYD49MS4yLjAgPDEuKDIrMSkuMGAgOj0gYD49MS4yLjAgPDEuMy4wYCAoU2FtZSBhcyBgMS4yLnhgKVxuICogLSBgfjFgIDo9IGA+PTEuMC4wIDwoMSsxKS4wLjBgIDo9IGA+PTEuMC4wIDwyLjAuMGAgKFNhbWUgYXMgYDEueGApXG4gKiAtIGB+MC4yLjNgIDo9IGA+PTAuMi4zIDwwLigyKzEpLjBgIDo9IGA+PTAuMi4zIDwwLjMuMGBcbiAqIC0gYH4wLjJgIDo9IGA+PTAuMi4wIDwwLigyKzEpLjBgIDo9IGA+PTAuMi4wIDwwLjMuMGAgKFNhbWUgYXMgYDAuMi54YClcbiAqIC0gYH4wYCA6PSBgPj0wLjAuMCA8KDArMSkuMC4wYCA6PSBgPj0wLjAuMCA8MS4wLjBgIChTYW1lIGFzIGAwLnhgKVxuICogLSBgfjEuMi4zLWJldGEuMmAgOj0gYD49MS4yLjMtYmV0YS4yIDwxLjMuMGAgTm90ZSB0aGF0IHByZXJlbGVhc2VzIGluIHRoZVxuICogICBgMS4yLjNgIHZlcnNpb24gd2lsbCBiZSBhbGxvd2VkLCBpZiB0aGV5IGFyZSBncmVhdGVyIHRoYW4gb3IgZXF1YWwgdG9cbiAqICAgYGJldGEuMmAuIFNvLCBgMS4yLjMtYmV0YS40YCB3b3VsZCBiZSBhbGxvd2VkLCBidXQgYDEuMi40LWJldGEuMmAgd291bGQgbm90LFxuICogICBiZWNhdXNlIGl0IGlzIGEgcHJlcmVsZWFzZSBvZiBhIGRpZmZlcmVudCBgW21ham9yLCBtaW5vciwgcGF0Y2hdYCB0dXBsZS5cbiAqXG4gKiAjIyMjIENhcmV0IFJhbmdlcyBgXjEuMi4zYCBgXjAuMi41YCBgXjAuMC40YFxuICpcbiAqIEFsbG93cyBjaGFuZ2VzIHRoYXQgZG8gbm90IG1vZGlmeSB0aGUgbGVmdC1tb3N0IG5vbi16ZXJvIGVsZW1lbnQgaW4gdGhlXG4gKiBgW21ham9yLCBtaW5vciwgcGF0Y2hdYCB0dXBsZS4gSW4gb3RoZXIgd29yZHMsIHRoaXMgYWxsb3dzIHBhdGNoIGFuZCBtaW5vclxuICogdXBkYXRlcyBmb3IgdmVyc2lvbnMgYDEuMC4wYCBhbmQgYWJvdmUsIHBhdGNoIHVwZGF0ZXMgZm9yIHZlcnNpb25zXG4gKiBgMC5YID49MC4xLjBgLCBhbmQgX25vXyB1cGRhdGVzIGZvciB2ZXJzaW9ucyBgMC4wLlhgLlxuICpcbiAqIE1hbnkgYXV0aG9ycyB0cmVhdCBhIGAwLnhgIHZlcnNpb24gYXMgaWYgdGhlIGB4YCB3ZXJlIHRoZSBtYWpvclxuICogXCJicmVha2luZy1jaGFuZ2VcIiBpbmRpY2F0b3IuXG4gKlxuICogQ2FyZXQgcmFuZ2VzIGFyZSBpZGVhbCB3aGVuIGFuIGF1dGhvciBtYXkgbWFrZSBicmVha2luZyBjaGFuZ2VzIGJldHdlZW4gYDAuMi40YFxuICogYW5kIGAwLjMuMGAgcmVsZWFzZXMsIHdoaWNoIGlzIGEgY29tbW9uIHByYWN0aWNlLiBIb3dldmVyLCBpdCBwcmVzdW1lcyB0aGF0XG4gKiB0aGVyZSB3aWxsIF9ub3RfIGJlIGJyZWFraW5nIGNoYW5nZXMgYmV0d2VlbiBgMC4yLjRgIGFuZCBgMC4yLjVgLiBJdCBhbGxvd3MgZm9yXG4gKiBjaGFuZ2VzIHRoYXQgYXJlIHByZXN1bWVkIHRvIGJlIGFkZGl0aXZlIChidXQgbm9uLWJyZWFraW5nKSwgYWNjb3JkaW5nIHRvXG4gKiBjb21tb25seSBvYnNlcnZlZCBwcmFjdGljZXMuXG4gKlxuICogLSBgXjEuMi4zYCA6PSBgPj0xLjIuMyA8Mi4wLjBgXG4gKiAtIGBeMC4yLjNgIDo9IGA+PTAuMi4zIDwwLjMuMGBcbiAqIC0gYF4wLjAuM2AgOj0gYD49MC4wLjMgPDAuMC40YFxuICogLSBgXjEuMi4zLWJldGEuMmAgOj0gYD49MS4yLjMtYmV0YS4yIDwyLjAuMGAgTm90ZSB0aGF0IHByZXJlbGVhc2VzIGluIHRoZVxuICogICBgMS4yLjNgIHZlcnNpb24gd2lsbCBiZSBhbGxvd2VkLCBpZiB0aGV5IGFyZSBncmVhdGVyIHRoYW4gb3IgZXF1YWwgdG9cbiAqICAgYGJldGEuMmAuIFNvLCBgMS4yLjMtYmV0YS40YCB3b3VsZCBiZSBhbGxvd2VkLCBidXQgYDEuMi40LWJldGEuMmAgd291bGQgbm90LFxuICogICBiZWNhdXNlIGl0IGlzIGEgcHJlcmVsZWFzZSBvZiBhIGRpZmZlcmVudCBgW21ham9yLCBtaW5vciwgcGF0Y2hdYCB0dXBsZS5cbiAqIC0gYF4wLjAuMy1iZXRhYCA6PSBgPj0wLjAuMy1iZXRhIDwwLjAuNGAgTm90ZSB0aGF0IHByZXJlbGVhc2VzIGluIHRoZSBgMC4wLjNgXG4gKiAgIHZlcnNpb24gX29ubHlfIHdpbGwgYmUgYWxsb3dlZCwgaWYgdGhleSBhcmUgZ3JlYXRlciB0aGFuIG9yIGVxdWFsIHRvIGBiZXRhYC5cbiAqICAgU28sIGAwLjAuMy1wci4yYCB3b3VsZCBiZSBhbGxvd2VkLlxuICpcbiAqIFdoZW4gcGFyc2luZyBjYXJldCByYW5nZXMsIGEgbWlzc2luZyBgcGF0Y2hgIHZhbHVlIGRlc3VnYXJzIHRvIHRoZSBudW1iZXIgYDBgLFxuICogYnV0IHdpbGwgYWxsb3cgZmxleGliaWxpdHkgd2l0aGluIHRoYXQgdmFsdWUsIGV2ZW4gaWYgdGhlIG1ham9yIGFuZCBtaW5vclxuICogdmVyc2lvbnMgYXJlIGJvdGggYDBgLlxuICpcbiAqIC0gYF4xLjIueGAgOj0gYD49MS4yLjAgPDIuMC4wYFxuICogLSBgXjAuMC54YCA6PSBgPj0wLjAuMCA8MC4xLjBgXG4gKiAtIGBeMC4wYCA6PSBgPj0wLjAuMCA8MC4xLjBgXG4gKlxuICogQSBtaXNzaW5nIGBtaW5vcmAgYW5kIGBwYXRjaGAgdmFsdWVzIHdpbGwgZGVzdWdhciB0byB6ZXJvLCBidXQgYWxzbyBhbGxvd1xuICogZmxleGliaWxpdHkgd2l0aGluIHRob3NlIHZhbHVlcywgZXZlbiBpZiB0aGUgbWFqb3IgdmVyc2lvbiBpcyB6ZXJvLlxuICpcbiAqIC0gYF4xLnhgIDo9IGA+PTEuMC4wIDwyLjAuMGBcbiAqIC0gYF4wLnhgIDo9IGA+PTAuMC4wIDwxLjAuMGBcbiAqXG4gKiAjIyMgUmFuZ2UgR3JhbW1hclxuICpcbiAqIFB1dHRpbmcgYWxsIHRoaXMgdG9nZXRoZXIsIGhlcmUgaXMgYSBCYWNrdXMtTmF1ciBncmFtbWFyIGZvciByYW5nZXMsIGZvciB0aGVcbiAqIGJlbmVmaXQgb2YgcGFyc2VyIGF1dGhvcnM6XG4gKlxuICogYGBgYm5mXG4gKiByYW5nZS1zZXQgIDo6PSByYW5nZSAoIGxvZ2ljYWwtb3IgcmFuZ2UgKSAqXG4gKiBsb2dpY2FsLW9yIDo6PSAoIFwiIFwiICkgKiBcInx8XCIgKCBcIiBcIiApICpcbiAqIHJhbmdlICAgICAgOjo9IGh5cGhlbiB8IHNpbXBsZSAoIFwiIFwiIHNpbXBsZSApICogfCBcIlwiXG4gKiBoeXBoZW4gICAgIDo6PSBwYXJ0aWFsIFwiIC0gXCIgcGFydGlhbFxuICogc2ltcGxlICAgICA6Oj0gcHJpbWl0aXZlIHwgcGFydGlhbCB8IHRpbGRlIHwgY2FyZXRcbiAqIHByaW1pdGl2ZSAgOjo9ICggXCI8XCIgfCBcIj5cIiB8IFwiPj1cIiB8IFwiPD1cIiB8IFwiPVwiICkgcGFydGlhbFxuICogcGFydGlhbCAgICA6Oj0geHIgKCBcIi5cIiB4ciAoIFwiLlwiIHhyIHF1YWxpZmllciA/ICk/ICk/XG4gKiB4ciAgICAgICAgIDo6PSBcInhcIiB8IFwiWFwiIHwgXCIqXCIgfCBuclxuICogbnIgICAgICAgICA6Oj0gXCIwXCIgfCBbXCIxXCItXCI5XCJdICggW1wiMFwiLVwiOVwiXSApICpcbiAqIHRpbGRlICAgICAgOjo9IFwiflwiIHBhcnRpYWxcbiAqIGNhcmV0ICAgICAgOjo9IFwiXlwiIHBhcnRpYWxcbiAqIHF1YWxpZmllciAgOjo9ICggXCItXCIgcHJlICk/ICggXCIrXCIgYnVpbGQgKT9cbiAqIHByZSAgICAgICAgOjo9IHBhcnRzXG4gKiBidWlsZCAgICAgIDo6PSBwYXJ0c1xuICogcGFydHMgICAgICA6Oj0gcGFydCAoIFwiLlwiIHBhcnQgKSAqXG4gKiBwYXJ0ICAgICAgIDo6PSBuciB8IFstMC05QS1aYS16XStcbiAqIGBgYFxuICpcbiAqIE5vdGUgdGhhdCwgc2luY2UgcmFuZ2VzIG1heSBiZSBub24tY29udGlndW91cywgYSB2ZXJzaW9uIG1pZ2h0IG5vdCBiZSBncmVhdGVyXG4gKiB0aGFuIGEgcmFuZ2UsIGxlc3MgdGhhbiBhIHJhbmdlLCBfb3JfIHNhdGlzZnkgYSByYW5nZSEgRm9yIGV4YW1wbGUsIHRoZSByYW5nZVxuICogYDEuMiA8MS4yLjkgfHwgPjIuMC4wYCB3b3VsZCBoYXZlIGEgaG9sZSBmcm9tIGAxLjIuOWAgdW50aWwgYDIuMC4wYCwgc28gdGhlXG4gKiB2ZXJzaW9uIGAxLjIuMTBgIHdvdWxkIG5vdCBiZSBncmVhdGVyIHRoYW4gdGhlIHJhbmdlIChiZWNhdXNlIGAyLjAuMWAgc2F0aXNmaWVzLFxuICogd2hpY2ggaXMgaGlnaGVyKSwgbm9yIGxlc3MgdGhhbiB0aGUgcmFuZ2UgKHNpbmNlIGAxLjIuOGAgc2F0aXNmaWVzLCB3aGljaCBpc1xuICogbG93ZXIpLCBhbmQgaXQgYWxzbyBkb2VzIG5vdCBzYXRpc2Z5IHRoZSByYW5nZS5cbiAqXG4gKiBJZiB5b3Ugd2FudCB0byBrbm93IGlmIGEgdmVyc2lvbiBzYXRpc2ZpZXMgb3IgZG9lcyBub3Qgc2F0aXNmeSBhIHJhbmdlLCB1c2UgdGhlXG4gKiB7QGxpbmtjb2RlIHNhdGlzZmllc30gZnVuY3Rpb24uXG4gKlxuICogVGhpcyBtb2R1bGUgaXMgYnJvd3NlciBjb21wYXRpYmxlLlxuICpcbiAqIEBleGFtcGxlXG4gKiBgYGB0c1xuICogaW1wb3J0IHtcbiAqICAgcGFyc2UsXG4gKiAgIHBhcnNlUmFuZ2UsXG4gKiAgIGdyZWF0ZXJUaGFuLFxuICogICBsZXNzVGhhbixcbiAqICAgZm9ybWF0XG4gKiB9IGZyb20gXCJAc3RkL3NlbXZlclwiO1xuICpcbiAqIGNvbnN0IHNlbXZlciA9IHBhcnNlKFwiMS4yLjNcIik7XG4gKiBjb25zdCByYW5nZSA9IHBhcnNlUmFuZ2UoXCIxLnggfHwgPj0yLjUuMCB8fCA1LjAuMCAtIDcuMi4zXCIpO1xuICpcbiAqIGNvbnN0IHMwID0gcGFyc2UoXCIxLjIuM1wiKTtcbiAqIGNvbnN0IHMxID0gcGFyc2UoXCI5LjguN1wiKTtcbiAqIGdyZWF0ZXJUaGFuKHMwLCBzMSk7IC8vIGZhbHNlXG4gKiBsZXNzVGhhbihzMCwgczEpOyAvLyB0cnVlXG4gKlxuICogZm9ybWF0KHNlbXZlcikgLy8gXCIxLjIuM1wiXG4gKiBgYGBcbiAqXG4gKiBAbW9kdWxlXG4gKi9cbmV4cG9ydCAqIGZyb20gXCIuL2NvbXBhcmUudHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL2NvbnN0YW50cy50c1wiO1xuZXhwb3J0ICogZnJvbSBcIi4vZGlmZmVyZW5jZS50c1wiO1xuZXhwb3J0ICogZnJvbSBcIi4vZm9ybWF0LnRzXCI7XG5leHBvcnQgKiBmcm9tIFwiLi9ndHIudHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL3Rlc3RfcmFuZ2UudHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL2luY3JlbWVudC50c1wiO1xuZXhwb3J0ICogZnJvbSBcIi4vaXNfc2VtdmVyLnRzXCI7XG5leHBvcnQgKiBmcm9tIFwiLi9sdHIudHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL21heF9zYXRpc2Z5aW5nLnRzXCI7XG5leHBvcnQgKiBmcm9tIFwiLi9taW5fc2F0aXNmeWluZy50c1wiO1xuZXhwb3J0ICogZnJvbSBcIi4vcGFyc2VfcmFuZ2UudHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL3BhcnNlLnRzXCI7XG5leHBvcnQgKiBmcm9tIFwiLi9yYW5nZV9pbnRlcnNlY3RzLnRzXCI7XG5leHBvcnQgKiBmcm9tIFwiLi9yYW5nZV9tYXgudHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL3JhbmdlX21pbi50c1wiO1xuZXhwb3J0ICogZnJvbSBcIi4vdHlwZXMudHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL3RyeV9wYXJzZV9yYW5nZS50c1wiO1xuZXhwb3J0ICogZnJvbSBcIi4vaXNfcmFuZ2UudHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL2Nhbl9wYXJzZS50c1wiO1xuZXhwb3J0ICogZnJvbSBcIi4vcmV2ZXJzZV9zb3J0LnRzXCI7XG5leHBvcnQgKiBmcm9tIFwiLi90cnlfcGFyc2UudHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL2Zvcm1hdF9yYW5nZS50c1wiO1xuZXhwb3J0ICogZnJvbSBcIi4vZXF1YWxzLnRzXCI7XG5leHBvcnQgKiBmcm9tIFwiLi9ub3RfZXF1YWxzLnRzXCI7XG5leHBvcnQgKiBmcm9tIFwiLi9ncmVhdGVyX3RoYW4udHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL2dyZWF0ZXJfb3JfZXF1YWwudHNcIjtcbmV4cG9ydCAqIGZyb20gXCIuL2xlc3NfdGhhbi50c1wiO1xuZXhwb3J0ICogZnJvbSBcIi4vbGVzc19vcl9lcXVhbC50c1wiO1xuXG5leHBvcnQgY29uc3QgU0VNVkVSX1NQRUNfVkVSU0lPTiA9IFwiMi4wLjBcIjtcbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxtRkFBbUY7QUFDbkYsMEVBQTBFO0FBQzFFLHFDQUFxQztBQUVyQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztDQXNRQyxHQUNELGNBQWMsZUFBZTtBQUM3QixjQUFjLGlCQUFpQjtBQUMvQixjQUFjLGtCQUFrQjtBQUNoQyxjQUFjLGNBQWM7QUFDNUIsY0FBYyxXQUFXO0FBQ3pCLGNBQWMsa0JBQWtCO0FBQ2hDLGNBQWMsaUJBQWlCO0FBQy9CLGNBQWMsaUJBQWlCO0FBQy9CLGNBQWMsV0FBVztBQUN6QixjQUFjLHNCQUFzQjtBQUNwQyxjQUFjLHNCQUFzQjtBQUNwQyxjQUFjLG1CQUFtQjtBQUNqQyxjQUFjLGFBQWE7QUFDM0IsY0FBYyx3QkFBd0I7QUFDdEMsY0FBYyxpQkFBaUI7QUFDL0IsY0FBYyxpQkFBaUI7QUFDL0IsY0FBYyxhQUFhO0FBQzNCLGNBQWMsdUJBQXVCO0FBQ3JDLGNBQWMsZ0JBQWdCO0FBQzlCLGNBQWMsaUJBQWlCO0FBQy9CLGNBQWMsb0JBQW9CO0FBQ2xDLGNBQWMsaUJBQWlCO0FBQy9CLGNBQWMsb0JBQW9CO0FBQ2xDLGNBQWMsY0FBYztBQUM1QixjQUFjLGtCQUFrQjtBQUNoQyxjQUFjLG9CQUFvQjtBQUNsQyxjQUFjLHdCQUF3QjtBQUN0QyxjQUFjLGlCQUFpQjtBQUMvQixjQUFjLHFCQUFxQjtBQUVuQyxPQUFPLE1BQU0sc0JBQXNCLFFBQVEifQ==