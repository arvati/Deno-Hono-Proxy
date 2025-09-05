// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
/**
 * Parses and loads environment variables from a `.env` file into the current
 * process, or stringify data into a `.env` file format.
 *
 * @module
 */ import { parse } from "./parse.ts";
export * from "./stringify.ts";
export * from "./parse.ts";
/** Works identically to {@linkcode load}, but synchronously. */ export function loadSync({ envPath = ".env", examplePath = ".env.example", defaultsPath = ".env.defaults", export: _export = false, allowEmptyValues = false } = {}) {
  const conf = envPath ? parseFileSync(envPath) : {};
  if (defaultsPath) {
    const confDefaults = parseFileSync(defaultsPath);
    for (const [key, value] of Object.entries(confDefaults)){
      if (!(key in conf)) {
        conf[key] = value;
      }
    }
  }
  if (examplePath) {
    const confExample = parseFileSync(examplePath);
    assertSafe(conf, confExample, allowEmptyValues);
  }
  if (_export) {
    for (const [key, value] of Object.entries(conf)){
      if (Deno.env.get(key) !== undefined) continue;
      Deno.env.set(key, value);
    }
  }
  return conf;
}
/**
 * Load environment variables from a `.env` file.  Loaded variables are accessible
 * in a configuration object returned by the `load()` function, as well as optionally
 * exporting them to the process environment using the `export` option.
 *
 * Inspired by the node modules {@linkcode https://github.com/motdotla/dotenv | dotenv}
 * and {@linkcode https://github.com/motdotla/dotenv-expand | dotenv-expand}.
 *
 * ## Basic usage
 * ```sh
 * # .env
 * GREETING=hello world
 * ```
 *
 * Then import the environment variables using the `load` function.
 *
 * ```ts
 * // app.ts
 * import { load } from "@std/dotenv";
 *
 * console.log(await load({export: true})); // { GREETING: "hello world" }
 * console.log(Deno.env.get("GREETING")); // hello world
 * ```
 *
 * Run this with `deno run --allow-read --allow-env app.ts`.
 *
 * .env files support blank lines, comments, multi-line values and more.
 * See Parsing Rules below for more detail.
 *
 * ## Auto loading
 * Import the `load.ts` module to auto-import from the `.env` file and into
 * the process environment.
 *
 * ```ts
 * // app.ts
 * import "@std/dotenv/load";
 *
 * console.log(Deno.env.get("GREETING")); // hello world
 * ```
 *
 * Run this with `deno run --allow-read --allow-env app.ts`.
 *
 * ## Files
 * Dotenv supports a number of different files, all of which are optional.
 * File names and paths are configurable.
 *
 * |File|Purpose|
 * |----|-------|
 * |.env|primary file for storing key-value environment entries
 * |.env.example|this file does not set any values, but specifies env variables which must be present in the configuration object or process environment after loading dotenv
 * |.env.defaults|specify default values for env variables to be used when there is no entry in the `.env` file
 *
 * ### Example file
 *
 * The purpose of the example file is to provide a list of environment
 * variables which must be set or already present in the process environment
 * or an exception will be thrown.  These
 * variables may be set externally or loaded via the `.env` or
 * `.env.defaults` files.  A description may also be provided to help
 * understand the purpose of the env variable. The values in this file
 * are for documentation only and are not set in the environment. Example:
 *
 * ```sh
 * # .env.example
 *
 * # With optional description (this is not set in the environment)
 * DATA_KEY=API key for the api.data.com service.
 *
 * # Without description
 * DATA_URL=
 * ```
 *
 * When the above file is present, after dotenv is loaded, if either
 * DATA_KEY or DATA_URL is not present in the environment an exception
 * is thrown.
 *
 * ### Defaults
 *
 * This file is used to provide a list of default environment variables
 * which will be used if there is no overriding variable in the `.env`
 * file.
 *
 * ```sh
 * # .env.defaults
 * KEY_1=DEFAULT_VALUE
 * KEY_2=ANOTHER_DEFAULT_VALUE
 * ```
 * ```sh
 * # .env
 * KEY_1=ABCD
 * ```
 * The environment variables set after dotenv loads are:
 * ```sh
 * KEY_1=ABCD
 * KEY_2=ANOTHER_DEFAULT_VALUE
 * ```
 *
 * ## Configuration
 *
 * Loading environment files comes with a number of options passed into
 * the `load()` function, all of which are optional.
 *
 * |Option|Default|Description
 * |------|-------|-----------
 * |envPath|./.env|Path and filename of the `.env` file.  Use null to prevent the .env file from being loaded.
 * |defaultsPath|./.env.defaults|Path and filename of the `.env.defaults` file. Use null to prevent the .env.defaults file from being loaded.
 * |examplePath|./.env.example|Path and filename of the `.env.example` file. Use null to prevent the .env.example file from being loaded.
 * |export|false|When true, this will export all environment variables in the `.env` and `.env.default` files to the process environment (e.g. for use by `Deno.env.get()`) but only if they are not already set.  If a variable is already in the process, the `.env` value is ignored.
 * |allowEmptyValues|false|Allows empty values for specified env variables (throws otherwise)
 *
 * ### Example configuration
 * ```ts
 * import { load } from "@std/dotenv";
 *
 * const conf = await load({
 *     envPath: "./.env_prod",
 *     examplePath: "./.env_required",
 *     export: true,
 *     allowEmptyValues: true,
 *   });
 * ```
 *
 * ## Permissions
 *
 * At a minimum, loading the `.env` related files requires the `--allow-read` permission.  Additionally, if
 * you access the process environment, either through exporting your configuration or expanding variables
 * in your `.env` file, you will need the `--allow-env` permission.  E.g.
 *
 * ```sh
 * deno run --allow-read=.env,.env.defaults,.env.example --allow-env=ENV1,ENV2 app.ts
 * ```
 *
 * ## Parsing Rules
 *
 * The parsing engine currently supports the following rules:
 *
 * - Variables that already exist in the environment are not overridden with
 *   `export: true`
 * - `BASIC=basic` becomes `{ BASIC: "basic" }`
 * - empty lines are skipped
 * - lines beginning with `#` are treated as comments
 * - empty values become empty strings (`EMPTY=` becomes `{ EMPTY: "" }`)
 * - single and double quoted values are escaped (`SINGLE_QUOTE='quoted'` becomes
 *   `{ SINGLE_QUOTE: "quoted" }`)
 * - new lines are expanded in double quoted values (`MULTILINE="new\nline"`
 *   becomes
 *
 * ```
 * { MULTILINE: "new\nline" }
 * ```
 *
 * - inner quotes are maintained (think JSON) (`JSON={"foo": "bar"}` becomes
 *   `{ JSON: "{\"foo\": \"bar\"}" }`)
 * - whitespace is removed from both ends of unquoted values (see more on
 *   {@linkcode https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Trim | trim})
 *   (`FOO= some value` becomes `{ FOO: "some value" }`)
 * - whitespace is preserved on both ends of quoted values (`FOO=" some value "`
 *   becomes `{ FOO: " some value " }`)
 * - dollar sign with an environment key in or without curly braces in unquoted
 *   values will expand the environment key (`KEY=$KEY` or `KEY=${KEY}` becomes
 *   `{ KEY: "<KEY_VALUE_FROM_ENV>" }`)
 * - escaped dollar sign with an environment key in unquoted values will escape the
 *   environment key rather than expand (`KEY=\$KEY` becomes `{ KEY: "\\$KEY" }`)
 * - colon and a minus sign with a default value(which can also be another expand
 *   value) in expanding construction in unquoted values will first attempt to
 *   expand the environment key. If it’s not found, then it will return the default
 *   value (`KEY=${KEY:-default}` If KEY exists it becomes
 *   `{ KEY: "<KEY_VALUE_FROM_ENV>" }` If not, then it becomes
 *   `{ KEY: "default" }`. Also there is possible to do this case
 *   `KEY=${NO_SUCH_KEY:-${EXISTING_KEY:-default}}` which becomes
 *   `{ KEY: "<EXISTING_KEY_VALUE_FROM_ENV>" }`)
 */ export async function load({ envPath = ".env", examplePath = ".env.example", defaultsPath = ".env.defaults", export: _export = false, allowEmptyValues = false } = {}) {
  const conf = envPath ? await parseFile(envPath) : {};
  if (defaultsPath) {
    const confDefaults = await parseFile(defaultsPath);
    for (const [key, value] of Object.entries(confDefaults)){
      if (!(key in conf)) {
        conf[key] = value;
      }
    }
  }
  if (examplePath) {
    const confExample = await parseFile(examplePath);
    assertSafe(conf, confExample, allowEmptyValues);
  }
  if (_export) {
    for (const [key, value] of Object.entries(conf)){
      if (Deno.env.get(key) !== undefined) continue;
      Deno.env.set(key, value);
    }
  }
  return conf;
}
function parseFileSync(filepath) {
  try {
    return parse(Deno.readTextFileSync(filepath));
  } catch (e) {
    if (e instanceof Deno.errors.NotFound) return {};
    throw e;
  }
}
async function parseFile(filepath) {
  try {
    return parse(await Deno.readTextFile(filepath));
  } catch (e) {
    if (e instanceof Deno.errors.NotFound) return {};
    throw e;
  }
}
function assertSafe(conf, confExample, allowEmptyValues) {
  const missingEnvVars = [];
  for(const key in confExample){
    if (key in conf) {
      if (!allowEmptyValues && conf[key] === "") {
        missingEnvVars.push(key);
      }
    } else if (Deno.env.get(key) !== undefined) {
      if (!allowEmptyValues && Deno.env.get(key) === "") {
        missingEnvVars.push(key);
      }
    } else {
      missingEnvVars.push(key);
    }
  }
  if (missingEnvVars.length > 0) {
    const errorMessages = [
      `The following variables were defined in the example file but are not present in the environment:\n  ${missingEnvVars.join(", ")}`,
      `Make sure to add them to your env file.`,
      !allowEmptyValues && `If you expect any of these variables to be empty, you can set the allowEmptyValues option to true.`
    ];
    throw new MissingEnvVarsError(errorMessages.filter(Boolean).join("\n\n"), missingEnvVars);
  }
}
/**
 * Error thrown in {@linkcode load} and {@linkcode loadSync} when required
 * environment variables are missing.
 */ export class MissingEnvVarsError extends Error {
  /** The keys of the missing environment variables. */ missing;
  /** Constructs a new instance. */ constructor(message, missing){
    super(message);
    this.name = "MissingEnvVarsError";
    this.missing = missing;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvZG90ZW52LzAuMjE3LjAvbW9kLnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8vIENvcHlyaWdodCAyMDE4LTIwMjQgdGhlIERlbm8gYXV0aG9ycy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gTUlUIGxpY2Vuc2UuXG5cbi8qKlxuICogUGFyc2VzIGFuZCBsb2FkcyBlbnZpcm9ubWVudCB2YXJpYWJsZXMgZnJvbSBhIGAuZW52YCBmaWxlIGludG8gdGhlIGN1cnJlbnRcbiAqIHByb2Nlc3MsIG9yIHN0cmluZ2lmeSBkYXRhIGludG8gYSBgLmVudmAgZmlsZSBmb3JtYXQuXG4gKlxuICogQG1vZHVsZVxuICovXG5cbmltcG9ydCB7IHBhcnNlIH0gZnJvbSBcIi4vcGFyc2UudHNcIjtcblxuZXhwb3J0ICogZnJvbSBcIi4vc3RyaW5naWZ5LnRzXCI7XG5leHBvcnQgKiBmcm9tIFwiLi9wYXJzZS50c1wiO1xuXG4vKiogT3B0aW9ucyBmb3Ige0BsaW5rY29kZSBsb2FkfSBhbmQge0BsaW5rY29kZSBsb2FkU3luY30uICovXG5leHBvcnQgaW50ZXJmYWNlIExvYWRPcHRpb25zIHtcbiAgLyoqXG4gICAqIE9wdGlvbmFsIHBhdGggdG8gYC5lbnZgIGZpbGUuIFRvIHByZXZlbnQgdGhlIGRlZmF1bHQgdmFsdWUgZnJvbSBiZWluZ1xuICAgKiB1c2VkLCBzZXQgdG8gYG51bGxgLlxuICAgKlxuICAgKiBAZGVmYXVsdCB7XCIuLy5lbnZcIn1cbiAgICovXG4gIGVudlBhdGg/OiBzdHJpbmcgfCBudWxsO1xuXG4gIC8qKlxuICAgKiBTZXQgdG8gYHRydWVgIHRvIGV4cG9ydCBhbGwgYC5lbnZgIHZhcmlhYmxlcyB0byB0aGUgY3VycmVudCBwcm9jZXNzZXNcbiAgICogZW52aXJvbm1lbnQuIFZhcmlhYmxlcyBhcmUgdGhlbiBhY2Nlc3NpYmxlIHZpYSBgRGVuby5lbnYuZ2V0KDxrZXk+KWAuXG4gICAqXG4gICAqIEBkZWZhdWx0IHtmYWxzZX1cbiAgICovXG4gIGV4cG9ydD86IGJvb2xlYW47XG5cbiAgLyoqXG4gICAqIE9wdGlvbmFsIHBhdGggdG8gYC5lbnYuZXhhbXBsZWAgZmlsZSB3aGljaCBpcyB1c2VkIGZvciB2YWxpZGF0aW9uLlxuICAgKiBUbyBwcmV2ZW50IHRoZSBkZWZhdWx0IHZhbHVlIGZyb20gYmVpbmcgdXNlZCwgc2V0IHRvIGBudWxsYC5cbiAgICpcbiAgICogQGRlZmF1bHQge1wiLi8uZW52LmV4YW1wbGVcIn1cbiAgICovXG4gIGV4YW1wbGVQYXRoPzogc3RyaW5nIHwgbnVsbDtcblxuICAvKipcbiAgICogU2V0IHRvIGB0cnVlYCB0byBhbGxvdyByZXF1aXJlZCBlbnYgdmFyaWFibGVzIHRvIGJlIGVtcHR5LiBPdGhlcndpc2UsIGl0XG4gICAqIHdpbGwgdGhyb3cgYW4gZXJyb3IgaWYgYW55IHZhcmlhYmxlIGlzIGVtcHR5LlxuICAgKlxuICAgKiBAZGVmYXVsdCB7ZmFsc2V9XG4gICAqL1xuICBhbGxvd0VtcHR5VmFsdWVzPzogYm9vbGVhbjtcblxuICAvKipcbiAgICogT3B0aW9uYWwgcGF0aCB0byBgLmVudi5kZWZhdWx0c2AgZmlsZSB3aGljaCBpcyB1c2VkIHRvIGRlZmluZSBkZWZhdWx0XG4gICAqIChmYWxsYmFjaykgdmFsdWVzLiBUbyBwcmV2ZW50IHRoZSBkZWZhdWx0IHZhbHVlIGZyb20gYmVpbmcgdXNlZCxcbiAgICogc2V0IHRvIGBudWxsYC5cbiAgICpcbiAgICogYGBgc2hcbiAgICogIyAuZW52LmRlZmF1bHRzXG4gICAqICMgV2lsbCBub3QgYmUgc2V0IGlmIEdSRUVUSU5HIGlzIHNldCBpbiBiYXNlIC5lbnYgZmlsZVxuICAgKiBHUkVFVElORz1cImEgc2VjcmV0IHRvIGV2ZXJ5Ym9keVwiXG4gICAqIGBgYFxuICAgKlxuICAgKiBAZGVmYXVsdCB7XCIuLy5lbnYuZGVmYXVsdHNcIn1cbiAgICovXG4gIGRlZmF1bHRzUGF0aD86IHN0cmluZyB8IG51bGw7XG59XG5cbi8qKiBXb3JrcyBpZGVudGljYWxseSB0byB7QGxpbmtjb2RlIGxvYWR9LCBidXQgc3luY2hyb25vdXNseS4gKi9cbmV4cG9ydCBmdW5jdGlvbiBsb2FkU3luYyhcbiAge1xuICAgIGVudlBhdGggPSBcIi5lbnZcIixcbiAgICBleGFtcGxlUGF0aCA9IFwiLmVudi5leGFtcGxlXCIsXG4gICAgZGVmYXVsdHNQYXRoID0gXCIuZW52LmRlZmF1bHRzXCIsXG4gICAgZXhwb3J0OiBfZXhwb3J0ID0gZmFsc2UsXG4gICAgYWxsb3dFbXB0eVZhbHVlcyA9IGZhbHNlLFxuICB9OiBMb2FkT3B0aW9ucyA9IHt9LFxuKTogUmVjb3JkPHN0cmluZywgc3RyaW5nPiB7XG4gIGNvbnN0IGNvbmYgPSBlbnZQYXRoID8gcGFyc2VGaWxlU3luYyhlbnZQYXRoKSA6IHt9O1xuXG4gIGlmIChkZWZhdWx0c1BhdGgpIHtcbiAgICBjb25zdCBjb25mRGVmYXVsdHMgPSBwYXJzZUZpbGVTeW5jKGRlZmF1bHRzUGF0aCk7XG4gICAgZm9yIChjb25zdCBba2V5LCB2YWx1ZV0gb2YgT2JqZWN0LmVudHJpZXMoY29uZkRlZmF1bHRzKSkge1xuICAgICAgaWYgKCEoa2V5IGluIGNvbmYpKSB7XG4gICAgICAgIGNvbmZba2V5XSA9IHZhbHVlO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGlmIChleGFtcGxlUGF0aCkge1xuICAgIGNvbnN0IGNvbmZFeGFtcGxlID0gcGFyc2VGaWxlU3luYyhleGFtcGxlUGF0aCk7XG4gICAgYXNzZXJ0U2FmZShjb25mLCBjb25mRXhhbXBsZSwgYWxsb3dFbXB0eVZhbHVlcyk7XG4gIH1cblxuICBpZiAoX2V4cG9ydCkge1xuICAgIGZvciAoY29uc3QgW2tleSwgdmFsdWVdIG9mIE9iamVjdC5lbnRyaWVzKGNvbmYpKSB7XG4gICAgICBpZiAoRGVuby5lbnYuZ2V0KGtleSkgIT09IHVuZGVmaW5lZCkgY29udGludWU7XG4gICAgICBEZW5vLmVudi5zZXQoa2V5LCB2YWx1ZSk7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIGNvbmY7XG59XG5cbi8qKlxuICogTG9hZCBlbnZpcm9ubWVudCB2YXJpYWJsZXMgZnJvbSBhIGAuZW52YCBmaWxlLiAgTG9hZGVkIHZhcmlhYmxlcyBhcmUgYWNjZXNzaWJsZVxuICogaW4gYSBjb25maWd1cmF0aW9uIG9iamVjdCByZXR1cm5lZCBieSB0aGUgYGxvYWQoKWAgZnVuY3Rpb24sIGFzIHdlbGwgYXMgb3B0aW9uYWxseVxuICogZXhwb3J0aW5nIHRoZW0gdG8gdGhlIHByb2Nlc3MgZW52aXJvbm1lbnQgdXNpbmcgdGhlIGBleHBvcnRgIG9wdGlvbi5cbiAqXG4gKiBJbnNwaXJlZCBieSB0aGUgbm9kZSBtb2R1bGVzIHtAbGlua2NvZGUgaHR0cHM6Ly9naXRodWIuY29tL21vdGRvdGxhL2RvdGVudiB8IGRvdGVudn1cbiAqIGFuZCB7QGxpbmtjb2RlIGh0dHBzOi8vZ2l0aHViLmNvbS9tb3Rkb3RsYS9kb3RlbnYtZXhwYW5kIHwgZG90ZW52LWV4cGFuZH0uXG4gKlxuICogIyMgQmFzaWMgdXNhZ2VcbiAqIGBgYHNoXG4gKiAjIC5lbnZcbiAqIEdSRUVUSU5HPWhlbGxvIHdvcmxkXG4gKiBgYGBcbiAqXG4gKiBUaGVuIGltcG9ydCB0aGUgZW52aXJvbm1lbnQgdmFyaWFibGVzIHVzaW5nIHRoZSBgbG9hZGAgZnVuY3Rpb24uXG4gKlxuICogYGBgdHNcbiAqIC8vIGFwcC50c1xuICogaW1wb3J0IHsgbG9hZCB9IGZyb20gXCJAc3RkL2RvdGVudlwiO1xuICpcbiAqIGNvbnNvbGUubG9nKGF3YWl0IGxvYWQoe2V4cG9ydDogdHJ1ZX0pKTsgLy8geyBHUkVFVElORzogXCJoZWxsbyB3b3JsZFwiIH1cbiAqIGNvbnNvbGUubG9nKERlbm8uZW52LmdldChcIkdSRUVUSU5HXCIpKTsgLy8gaGVsbG8gd29ybGRcbiAqIGBgYFxuICpcbiAqIFJ1biB0aGlzIHdpdGggYGRlbm8gcnVuIC0tYWxsb3ctcmVhZCAtLWFsbG93LWVudiBhcHAudHNgLlxuICpcbiAqIC5lbnYgZmlsZXMgc3VwcG9ydCBibGFuayBsaW5lcywgY29tbWVudHMsIG11bHRpLWxpbmUgdmFsdWVzIGFuZCBtb3JlLlxuICogU2VlIFBhcnNpbmcgUnVsZXMgYmVsb3cgZm9yIG1vcmUgZGV0YWlsLlxuICpcbiAqICMjIEF1dG8gbG9hZGluZ1xuICogSW1wb3J0IHRoZSBgbG9hZC50c2AgbW9kdWxlIHRvIGF1dG8taW1wb3J0IGZyb20gdGhlIGAuZW52YCBmaWxlIGFuZCBpbnRvXG4gKiB0aGUgcHJvY2VzcyBlbnZpcm9ubWVudC5cbiAqXG4gKiBgYGB0c1xuICogLy8gYXBwLnRzXG4gKiBpbXBvcnQgXCJAc3RkL2RvdGVudi9sb2FkXCI7XG4gKlxuICogY29uc29sZS5sb2coRGVuby5lbnYuZ2V0KFwiR1JFRVRJTkdcIikpOyAvLyBoZWxsbyB3b3JsZFxuICogYGBgXG4gKlxuICogUnVuIHRoaXMgd2l0aCBgZGVubyBydW4gLS1hbGxvdy1yZWFkIC0tYWxsb3ctZW52IGFwcC50c2AuXG4gKlxuICogIyMgRmlsZXNcbiAqIERvdGVudiBzdXBwb3J0cyBhIG51bWJlciBvZiBkaWZmZXJlbnQgZmlsZXMsIGFsbCBvZiB3aGljaCBhcmUgb3B0aW9uYWwuXG4gKiBGaWxlIG5hbWVzIGFuZCBwYXRocyBhcmUgY29uZmlndXJhYmxlLlxuICpcbiAqIHxGaWxlfFB1cnBvc2V8XG4gKiB8LS0tLXwtLS0tLS0tfFxuICogfC5lbnZ8cHJpbWFyeSBmaWxlIGZvciBzdG9yaW5nIGtleS12YWx1ZSBlbnZpcm9ubWVudCBlbnRyaWVzXG4gKiB8LmVudi5leGFtcGxlfHRoaXMgZmlsZSBkb2VzIG5vdCBzZXQgYW55IHZhbHVlcywgYnV0IHNwZWNpZmllcyBlbnYgdmFyaWFibGVzIHdoaWNoIG11c3QgYmUgcHJlc2VudCBpbiB0aGUgY29uZmlndXJhdGlvbiBvYmplY3Qgb3IgcHJvY2VzcyBlbnZpcm9ubWVudCBhZnRlciBsb2FkaW5nIGRvdGVudlxuICogfC5lbnYuZGVmYXVsdHN8c3BlY2lmeSBkZWZhdWx0IHZhbHVlcyBmb3IgZW52IHZhcmlhYmxlcyB0byBiZSB1c2VkIHdoZW4gdGhlcmUgaXMgbm8gZW50cnkgaW4gdGhlIGAuZW52YCBmaWxlXG4gKlxuICogIyMjIEV4YW1wbGUgZmlsZVxuICpcbiAqIFRoZSBwdXJwb3NlIG9mIHRoZSBleGFtcGxlIGZpbGUgaXMgdG8gcHJvdmlkZSBhIGxpc3Qgb2YgZW52aXJvbm1lbnRcbiAqIHZhcmlhYmxlcyB3aGljaCBtdXN0IGJlIHNldCBvciBhbHJlYWR5IHByZXNlbnQgaW4gdGhlIHByb2Nlc3MgZW52aXJvbm1lbnRcbiAqIG9yIGFuIGV4Y2VwdGlvbiB3aWxsIGJlIHRocm93bi4gIFRoZXNlXG4gKiB2YXJpYWJsZXMgbWF5IGJlIHNldCBleHRlcm5hbGx5IG9yIGxvYWRlZCB2aWEgdGhlIGAuZW52YCBvclxuICogYC5lbnYuZGVmYXVsdHNgIGZpbGVzLiAgQSBkZXNjcmlwdGlvbiBtYXkgYWxzbyBiZSBwcm92aWRlZCB0byBoZWxwXG4gKiB1bmRlcnN0YW5kIHRoZSBwdXJwb3NlIG9mIHRoZSBlbnYgdmFyaWFibGUuIFRoZSB2YWx1ZXMgaW4gdGhpcyBmaWxlXG4gKiBhcmUgZm9yIGRvY3VtZW50YXRpb24gb25seSBhbmQgYXJlIG5vdCBzZXQgaW4gdGhlIGVudmlyb25tZW50LiBFeGFtcGxlOlxuICpcbiAqIGBgYHNoXG4gKiAjIC5lbnYuZXhhbXBsZVxuICpcbiAqICMgV2l0aCBvcHRpb25hbCBkZXNjcmlwdGlvbiAodGhpcyBpcyBub3Qgc2V0IGluIHRoZSBlbnZpcm9ubWVudClcbiAqIERBVEFfS0VZPUFQSSBrZXkgZm9yIHRoZSBhcGkuZGF0YS5jb20gc2VydmljZS5cbiAqXG4gKiAjIFdpdGhvdXQgZGVzY3JpcHRpb25cbiAqIERBVEFfVVJMPVxuICogYGBgXG4gKlxuICogV2hlbiB0aGUgYWJvdmUgZmlsZSBpcyBwcmVzZW50LCBhZnRlciBkb3RlbnYgaXMgbG9hZGVkLCBpZiBlaXRoZXJcbiAqIERBVEFfS0VZIG9yIERBVEFfVVJMIGlzIG5vdCBwcmVzZW50IGluIHRoZSBlbnZpcm9ubWVudCBhbiBleGNlcHRpb25cbiAqIGlzIHRocm93bi5cbiAqXG4gKiAjIyMgRGVmYXVsdHNcbiAqXG4gKiBUaGlzIGZpbGUgaXMgdXNlZCB0byBwcm92aWRlIGEgbGlzdCBvZiBkZWZhdWx0IGVudmlyb25tZW50IHZhcmlhYmxlc1xuICogd2hpY2ggd2lsbCBiZSB1c2VkIGlmIHRoZXJlIGlzIG5vIG92ZXJyaWRpbmcgdmFyaWFibGUgaW4gdGhlIGAuZW52YFxuICogZmlsZS5cbiAqXG4gKiBgYGBzaFxuICogIyAuZW52LmRlZmF1bHRzXG4gKiBLRVlfMT1ERUZBVUxUX1ZBTFVFXG4gKiBLRVlfMj1BTk9USEVSX0RFRkFVTFRfVkFMVUVcbiAqIGBgYFxuICogYGBgc2hcbiAqICMgLmVudlxuICogS0VZXzE9QUJDRFxuICogYGBgXG4gKiBUaGUgZW52aXJvbm1lbnQgdmFyaWFibGVzIHNldCBhZnRlciBkb3RlbnYgbG9hZHMgYXJlOlxuICogYGBgc2hcbiAqIEtFWV8xPUFCQ0RcbiAqIEtFWV8yPUFOT1RIRVJfREVGQVVMVF9WQUxVRVxuICogYGBgXG4gKlxuICogIyMgQ29uZmlndXJhdGlvblxuICpcbiAqIExvYWRpbmcgZW52aXJvbm1lbnQgZmlsZXMgY29tZXMgd2l0aCBhIG51bWJlciBvZiBvcHRpb25zIHBhc3NlZCBpbnRvXG4gKiB0aGUgYGxvYWQoKWAgZnVuY3Rpb24sIGFsbCBvZiB3aGljaCBhcmUgb3B0aW9uYWwuXG4gKlxuICogfE9wdGlvbnxEZWZhdWx0fERlc2NyaXB0aW9uXG4gKiB8LS0tLS0tfC0tLS0tLS18LS0tLS0tLS0tLS1cbiAqIHxlbnZQYXRofC4vLmVudnxQYXRoIGFuZCBmaWxlbmFtZSBvZiB0aGUgYC5lbnZgIGZpbGUuICBVc2UgbnVsbCB0byBwcmV2ZW50IHRoZSAuZW52IGZpbGUgZnJvbSBiZWluZyBsb2FkZWQuXG4gKiB8ZGVmYXVsdHNQYXRofC4vLmVudi5kZWZhdWx0c3xQYXRoIGFuZCBmaWxlbmFtZSBvZiB0aGUgYC5lbnYuZGVmYXVsdHNgIGZpbGUuIFVzZSBudWxsIHRvIHByZXZlbnQgdGhlIC5lbnYuZGVmYXVsdHMgZmlsZSBmcm9tIGJlaW5nIGxvYWRlZC5cbiAqIHxleGFtcGxlUGF0aHwuLy5lbnYuZXhhbXBsZXxQYXRoIGFuZCBmaWxlbmFtZSBvZiB0aGUgYC5lbnYuZXhhbXBsZWAgZmlsZS4gVXNlIG51bGwgdG8gcHJldmVudCB0aGUgLmVudi5leGFtcGxlIGZpbGUgZnJvbSBiZWluZyBsb2FkZWQuXG4gKiB8ZXhwb3J0fGZhbHNlfFdoZW4gdHJ1ZSwgdGhpcyB3aWxsIGV4cG9ydCBhbGwgZW52aXJvbm1lbnQgdmFyaWFibGVzIGluIHRoZSBgLmVudmAgYW5kIGAuZW52LmRlZmF1bHRgIGZpbGVzIHRvIHRoZSBwcm9jZXNzIGVudmlyb25tZW50IChlLmcuIGZvciB1c2UgYnkgYERlbm8uZW52LmdldCgpYCkgYnV0IG9ubHkgaWYgdGhleSBhcmUgbm90IGFscmVhZHkgc2V0LiAgSWYgYSB2YXJpYWJsZSBpcyBhbHJlYWR5IGluIHRoZSBwcm9jZXNzLCB0aGUgYC5lbnZgIHZhbHVlIGlzIGlnbm9yZWQuXG4gKiB8YWxsb3dFbXB0eVZhbHVlc3xmYWxzZXxBbGxvd3MgZW1wdHkgdmFsdWVzIGZvciBzcGVjaWZpZWQgZW52IHZhcmlhYmxlcyAodGhyb3dzIG90aGVyd2lzZSlcbiAqXG4gKiAjIyMgRXhhbXBsZSBjb25maWd1cmF0aW9uXG4gKiBgYGB0c1xuICogaW1wb3J0IHsgbG9hZCB9IGZyb20gXCJAc3RkL2RvdGVudlwiO1xuICpcbiAqIGNvbnN0IGNvbmYgPSBhd2FpdCBsb2FkKHtcbiAqICAgICBlbnZQYXRoOiBcIi4vLmVudl9wcm9kXCIsXG4gKiAgICAgZXhhbXBsZVBhdGg6IFwiLi8uZW52X3JlcXVpcmVkXCIsXG4gKiAgICAgZXhwb3J0OiB0cnVlLFxuICogICAgIGFsbG93RW1wdHlWYWx1ZXM6IHRydWUsXG4gKiAgIH0pO1xuICogYGBgXG4gKlxuICogIyMgUGVybWlzc2lvbnNcbiAqXG4gKiBBdCBhIG1pbmltdW0sIGxvYWRpbmcgdGhlIGAuZW52YCByZWxhdGVkIGZpbGVzIHJlcXVpcmVzIHRoZSBgLS1hbGxvdy1yZWFkYCBwZXJtaXNzaW9uLiAgQWRkaXRpb25hbGx5LCBpZlxuICogeW91IGFjY2VzcyB0aGUgcHJvY2VzcyBlbnZpcm9ubWVudCwgZWl0aGVyIHRocm91Z2ggZXhwb3J0aW5nIHlvdXIgY29uZmlndXJhdGlvbiBvciBleHBhbmRpbmcgdmFyaWFibGVzXG4gKiBpbiB5b3VyIGAuZW52YCBmaWxlLCB5b3Ugd2lsbCBuZWVkIHRoZSBgLS1hbGxvdy1lbnZgIHBlcm1pc3Npb24uICBFLmcuXG4gKlxuICogYGBgc2hcbiAqIGRlbm8gcnVuIC0tYWxsb3ctcmVhZD0uZW52LC5lbnYuZGVmYXVsdHMsLmVudi5leGFtcGxlIC0tYWxsb3ctZW52PUVOVjEsRU5WMiBhcHAudHNcbiAqIGBgYFxuICpcbiAqICMjIFBhcnNpbmcgUnVsZXNcbiAqXG4gKiBUaGUgcGFyc2luZyBlbmdpbmUgY3VycmVudGx5IHN1cHBvcnRzIHRoZSBmb2xsb3dpbmcgcnVsZXM6XG4gKlxuICogLSBWYXJpYWJsZXMgdGhhdCBhbHJlYWR5IGV4aXN0IGluIHRoZSBlbnZpcm9ubWVudCBhcmUgbm90IG92ZXJyaWRkZW4gd2l0aFxuICogICBgZXhwb3J0OiB0cnVlYFxuICogLSBgQkFTSUM9YmFzaWNgIGJlY29tZXMgYHsgQkFTSUM6IFwiYmFzaWNcIiB9YFxuICogLSBlbXB0eSBsaW5lcyBhcmUgc2tpcHBlZFxuICogLSBsaW5lcyBiZWdpbm5pbmcgd2l0aCBgI2AgYXJlIHRyZWF0ZWQgYXMgY29tbWVudHNcbiAqIC0gZW1wdHkgdmFsdWVzIGJlY29tZSBlbXB0eSBzdHJpbmdzIChgRU1QVFk9YCBiZWNvbWVzIGB7IEVNUFRZOiBcIlwiIH1gKVxuICogLSBzaW5nbGUgYW5kIGRvdWJsZSBxdW90ZWQgdmFsdWVzIGFyZSBlc2NhcGVkIChgU0lOR0xFX1FVT1RFPSdxdW90ZWQnYCBiZWNvbWVzXG4gKiAgIGB7IFNJTkdMRV9RVU9URTogXCJxdW90ZWRcIiB9YClcbiAqIC0gbmV3IGxpbmVzIGFyZSBleHBhbmRlZCBpbiBkb3VibGUgcXVvdGVkIHZhbHVlcyAoYE1VTFRJTElORT1cIm5ld1xcbmxpbmVcImBcbiAqICAgYmVjb21lc1xuICpcbiAqIGBgYFxuICogeyBNVUxUSUxJTkU6IFwibmV3XFxubGluZVwiIH1cbiAqIGBgYFxuICpcbiAqIC0gaW5uZXIgcXVvdGVzIGFyZSBtYWludGFpbmVkICh0aGluayBKU09OKSAoYEpTT049e1wiZm9vXCI6IFwiYmFyXCJ9YCBiZWNvbWVzXG4gKiAgIGB7IEpTT046IFwie1xcXCJmb29cXFwiOiBcXFwiYmFyXFxcIn1cIiB9YClcbiAqIC0gd2hpdGVzcGFjZSBpcyByZW1vdmVkIGZyb20gYm90aCBlbmRzIG9mIHVucXVvdGVkIHZhbHVlcyAoc2VlIG1vcmUgb25cbiAqICAge0BsaW5rY29kZSBodHRwczovL2RldmVsb3Blci5tb3ppbGxhLm9yZy9lbi1VUy9kb2NzL1dlYi9KYXZhU2NyaXB0L1JlZmVyZW5jZS9HbG9iYWxfT2JqZWN0cy9TdHJpbmcvVHJpbSB8IHRyaW19KVxuICogICAoYEZPTz0gc29tZSB2YWx1ZWAgYmVjb21lcyBgeyBGT086IFwic29tZSB2YWx1ZVwiIH1gKVxuICogLSB3aGl0ZXNwYWNlIGlzIHByZXNlcnZlZCBvbiBib3RoIGVuZHMgb2YgcXVvdGVkIHZhbHVlcyAoYEZPTz1cIiBzb21lIHZhbHVlIFwiYFxuICogICBiZWNvbWVzIGB7IEZPTzogXCIgc29tZSB2YWx1ZSBcIiB9YClcbiAqIC0gZG9sbGFyIHNpZ24gd2l0aCBhbiBlbnZpcm9ubWVudCBrZXkgaW4gb3Igd2l0aG91dCBjdXJseSBicmFjZXMgaW4gdW5xdW90ZWRcbiAqICAgdmFsdWVzIHdpbGwgZXhwYW5kIHRoZSBlbnZpcm9ubWVudCBrZXkgKGBLRVk9JEtFWWAgb3IgYEtFWT0ke0tFWX1gIGJlY29tZXNcbiAqICAgYHsgS0VZOiBcIjxLRVlfVkFMVUVfRlJPTV9FTlY+XCIgfWApXG4gKiAtIGVzY2FwZWQgZG9sbGFyIHNpZ24gd2l0aCBhbiBlbnZpcm9ubWVudCBrZXkgaW4gdW5xdW90ZWQgdmFsdWVzIHdpbGwgZXNjYXBlIHRoZVxuICogICBlbnZpcm9ubWVudCBrZXkgcmF0aGVyIHRoYW4gZXhwYW5kIChgS0VZPVxcJEtFWWAgYmVjb21lcyBgeyBLRVk6IFwiXFxcXCRLRVlcIiB9YClcbiAqIC0gY29sb24gYW5kIGEgbWludXMgc2lnbiB3aXRoIGEgZGVmYXVsdCB2YWx1ZSh3aGljaCBjYW4gYWxzbyBiZSBhbm90aGVyIGV4cGFuZFxuICogICB2YWx1ZSkgaW4gZXhwYW5kaW5nIGNvbnN0cnVjdGlvbiBpbiB1bnF1b3RlZCB2YWx1ZXMgd2lsbCBmaXJzdCBhdHRlbXB0IHRvXG4gKiAgIGV4cGFuZCB0aGUgZW52aXJvbm1lbnQga2V5LiBJZiBpdOKAmXMgbm90IGZvdW5kLCB0aGVuIGl0IHdpbGwgcmV0dXJuIHRoZSBkZWZhdWx0XG4gKiAgIHZhbHVlIChgS0VZPSR7S0VZOi1kZWZhdWx0fWAgSWYgS0VZIGV4aXN0cyBpdCBiZWNvbWVzXG4gKiAgIGB7IEtFWTogXCI8S0VZX1ZBTFVFX0ZST01fRU5WPlwiIH1gIElmIG5vdCwgdGhlbiBpdCBiZWNvbWVzXG4gKiAgIGB7IEtFWTogXCJkZWZhdWx0XCIgfWAuIEFsc28gdGhlcmUgaXMgcG9zc2libGUgdG8gZG8gdGhpcyBjYXNlXG4gKiAgIGBLRVk9JHtOT19TVUNIX0tFWTotJHtFWElTVElOR19LRVk6LWRlZmF1bHR9fWAgd2hpY2ggYmVjb21lc1xuICogICBgeyBLRVk6IFwiPEVYSVNUSU5HX0tFWV9WQUxVRV9GUk9NX0VOVj5cIiB9YClcbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWQoXG4gIHtcbiAgICBlbnZQYXRoID0gXCIuZW52XCIsXG4gICAgZXhhbXBsZVBhdGggPSBcIi5lbnYuZXhhbXBsZVwiLFxuICAgIGRlZmF1bHRzUGF0aCA9IFwiLmVudi5kZWZhdWx0c1wiLFxuICAgIGV4cG9ydDogX2V4cG9ydCA9IGZhbHNlLFxuICAgIGFsbG93RW1wdHlWYWx1ZXMgPSBmYWxzZSxcbiAgfTogTG9hZE9wdGlvbnMgPSB7fSxcbik6IFByb21pc2U8UmVjb3JkPHN0cmluZywgc3RyaW5nPj4ge1xuICBjb25zdCBjb25mID0gZW52UGF0aCA/IGF3YWl0IHBhcnNlRmlsZShlbnZQYXRoKSA6IHt9O1xuXG4gIGlmIChkZWZhdWx0c1BhdGgpIHtcbiAgICBjb25zdCBjb25mRGVmYXVsdHMgPSBhd2FpdCBwYXJzZUZpbGUoZGVmYXVsdHNQYXRoKTtcbiAgICBmb3IgKGNvbnN0IFtrZXksIHZhbHVlXSBvZiBPYmplY3QuZW50cmllcyhjb25mRGVmYXVsdHMpKSB7XG4gICAgICBpZiAoIShrZXkgaW4gY29uZikpIHtcbiAgICAgICAgY29uZltrZXldID0gdmFsdWU7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgaWYgKGV4YW1wbGVQYXRoKSB7XG4gICAgY29uc3QgY29uZkV4YW1wbGUgPSBhd2FpdCBwYXJzZUZpbGUoZXhhbXBsZVBhdGgpO1xuICAgIGFzc2VydFNhZmUoY29uZiwgY29uZkV4YW1wbGUsIGFsbG93RW1wdHlWYWx1ZXMpO1xuICB9XG5cbiAgaWYgKF9leHBvcnQpIHtcbiAgICBmb3IgKGNvbnN0IFtrZXksIHZhbHVlXSBvZiBPYmplY3QuZW50cmllcyhjb25mKSkge1xuICAgICAgaWYgKERlbm8uZW52LmdldChrZXkpICE9PSB1bmRlZmluZWQpIGNvbnRpbnVlO1xuICAgICAgRGVuby5lbnYuc2V0KGtleSwgdmFsdWUpO1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiBjb25mO1xufVxuXG5mdW5jdGlvbiBwYXJzZUZpbGVTeW5jKFxuICBmaWxlcGF0aDogc3RyaW5nLFxuKTogUmVjb3JkPHN0cmluZywgc3RyaW5nPiB7XG4gIHRyeSB7XG4gICAgcmV0dXJuIHBhcnNlKERlbm8ucmVhZFRleHRGaWxlU3luYyhmaWxlcGF0aCkpO1xuICB9IGNhdGNoIChlKSB7XG4gICAgaWYgKGUgaW5zdGFuY2VvZiBEZW5vLmVycm9ycy5Ob3RGb3VuZCkgcmV0dXJuIHt9O1xuICAgIHRocm93IGU7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGFyc2VGaWxlKFxuICBmaWxlcGF0aDogc3RyaW5nLFxuKTogUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+PiB7XG4gIHRyeSB7XG4gICAgcmV0dXJuIHBhcnNlKGF3YWl0IERlbm8ucmVhZFRleHRGaWxlKGZpbGVwYXRoKSk7XG4gIH0gY2F0Y2ggKGUpIHtcbiAgICBpZiAoZSBpbnN0YW5jZW9mIERlbm8uZXJyb3JzLk5vdEZvdW5kKSByZXR1cm4ge307XG4gICAgdGhyb3cgZTtcbiAgfVxufVxuXG5mdW5jdGlvbiBhc3NlcnRTYWZlKFxuICBjb25mOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+LFxuICBjb25mRXhhbXBsZTogUmVjb3JkPHN0cmluZywgc3RyaW5nPixcbiAgYWxsb3dFbXB0eVZhbHVlczogYm9vbGVhbixcbikge1xuICBjb25zdCBtaXNzaW5nRW52VmFyczogc3RyaW5nW10gPSBbXTtcblxuICBmb3IgKGNvbnN0IGtleSBpbiBjb25mRXhhbXBsZSkge1xuICAgIGlmIChrZXkgaW4gY29uZikge1xuICAgICAgaWYgKCFhbGxvd0VtcHR5VmFsdWVzICYmIGNvbmZba2V5XSA9PT0gXCJcIikge1xuICAgICAgICBtaXNzaW5nRW52VmFycy5wdXNoKGtleSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChEZW5vLmVudi5nZXQoa2V5KSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBpZiAoIWFsbG93RW1wdHlWYWx1ZXMgJiYgRGVuby5lbnYuZ2V0KGtleSkgPT09IFwiXCIpIHtcbiAgICAgICAgbWlzc2luZ0VudlZhcnMucHVzaChrZXkpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBtaXNzaW5nRW52VmFycy5wdXNoKGtleSk7XG4gICAgfVxuICB9XG5cbiAgaWYgKG1pc3NpbmdFbnZWYXJzLmxlbmd0aCA+IDApIHtcbiAgICBjb25zdCBlcnJvck1lc3NhZ2VzID0gW1xuICAgICAgYFRoZSBmb2xsb3dpbmcgdmFyaWFibGVzIHdlcmUgZGVmaW5lZCBpbiB0aGUgZXhhbXBsZSBmaWxlIGJ1dCBhcmUgbm90IHByZXNlbnQgaW4gdGhlIGVudmlyb25tZW50OlxcbiAgJHtcbiAgICAgICAgbWlzc2luZ0VudlZhcnMuam9pbihcbiAgICAgICAgICBcIiwgXCIsXG4gICAgICAgIClcbiAgICAgIH1gLFxuICAgICAgYE1ha2Ugc3VyZSB0byBhZGQgdGhlbSB0byB5b3VyIGVudiBmaWxlLmAsXG4gICAgICAhYWxsb3dFbXB0eVZhbHVlcyAmJlxuICAgICAgYElmIHlvdSBleHBlY3QgYW55IG9mIHRoZXNlIHZhcmlhYmxlcyB0byBiZSBlbXB0eSwgeW91IGNhbiBzZXQgdGhlIGFsbG93RW1wdHlWYWx1ZXMgb3B0aW9uIHRvIHRydWUuYCxcbiAgICBdO1xuXG4gICAgdGhyb3cgbmV3IE1pc3NpbmdFbnZWYXJzRXJyb3IoXG4gICAgICBlcnJvck1lc3NhZ2VzLmZpbHRlcihCb29sZWFuKS5qb2luKFwiXFxuXFxuXCIpLFxuICAgICAgbWlzc2luZ0VudlZhcnMsXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIEVycm9yIHRocm93biBpbiB7QGxpbmtjb2RlIGxvYWR9IGFuZCB7QGxpbmtjb2RlIGxvYWRTeW5jfSB3aGVuIHJlcXVpcmVkXG4gKiBlbnZpcm9ubWVudCB2YXJpYWJsZXMgYXJlIG1pc3NpbmcuXG4gKi9cbmV4cG9ydCBjbGFzcyBNaXNzaW5nRW52VmFyc0Vycm9yIGV4dGVuZHMgRXJyb3Ige1xuICAvKiogVGhlIGtleXMgb2YgdGhlIG1pc3NpbmcgZW52aXJvbm1lbnQgdmFyaWFibGVzLiAqL1xuICBtaXNzaW5nOiBzdHJpbmdbXTtcbiAgLyoqIENvbnN0cnVjdHMgYSBuZXcgaW5zdGFuY2UuICovXG4gIGNvbnN0cnVjdG9yKG1lc3NhZ2U6IHN0cmluZywgbWlzc2luZzogc3RyaW5nW10pIHtcbiAgICBzdXBlcihtZXNzYWdlKTtcbiAgICB0aGlzLm5hbWUgPSBcIk1pc3NpbmdFbnZWYXJzRXJyb3JcIjtcbiAgICB0aGlzLm1pc3NpbmcgPSBtaXNzaW5nO1xuICAgIE9iamVjdC5zZXRQcm90b3R5cGVPZih0aGlzLCBuZXcudGFyZ2V0LnByb3RvdHlwZSk7XG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSwwRUFBMEU7QUFFMUU7Ozs7O0NBS0MsR0FFRCxTQUFTLEtBQUssUUFBUSxhQUFhO0FBRW5DLGNBQWMsaUJBQWlCO0FBQy9CLGNBQWMsYUFBYTtBQW9EM0IsOERBQThELEdBQzlELE9BQU8sU0FBUyxTQUNkLEVBQ0UsVUFBVSxNQUFNLEVBQ2hCLGNBQWMsY0FBYyxFQUM1QixlQUFlLGVBQWUsRUFDOUIsUUFBUSxVQUFVLEtBQUssRUFDdkIsbUJBQW1CLEtBQUssRUFDWixHQUFHLENBQUMsQ0FBQztFQUVuQixNQUFNLE9BQU8sVUFBVSxjQUFjLFdBQVcsQ0FBQztFQUVqRCxJQUFJLGNBQWM7SUFDaEIsTUFBTSxlQUFlLGNBQWM7SUFDbkMsS0FBSyxNQUFNLENBQUMsS0FBSyxNQUFNLElBQUksT0FBTyxPQUFPLENBQUMsY0FBZTtNQUN2RCxJQUFJLENBQUMsQ0FBQyxPQUFPLElBQUksR0FBRztRQUNsQixJQUFJLENBQUMsSUFBSSxHQUFHO01BQ2Q7SUFDRjtFQUNGO0VBRUEsSUFBSSxhQUFhO0lBQ2YsTUFBTSxjQUFjLGNBQWM7SUFDbEMsV0FBVyxNQUFNLGFBQWE7RUFDaEM7RUFFQSxJQUFJLFNBQVM7SUFDWCxLQUFLLE1BQU0sQ0FBQyxLQUFLLE1BQU0sSUFBSSxPQUFPLE9BQU8sQ0FBQyxNQUFPO01BQy9DLElBQUksS0FBSyxHQUFHLENBQUMsR0FBRyxDQUFDLFNBQVMsV0FBVztNQUNyQyxLQUFLLEdBQUcsQ0FBQyxHQUFHLENBQUMsS0FBSztJQUNwQjtFQUNGO0VBRUEsT0FBTztBQUNUO0FBRUE7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztDQTJLQyxHQUNELE9BQU8sZUFBZSxLQUNwQixFQUNFLFVBQVUsTUFBTSxFQUNoQixjQUFjLGNBQWMsRUFDNUIsZUFBZSxlQUFlLEVBQzlCLFFBQVEsVUFBVSxLQUFLLEVBQ3ZCLG1CQUFtQixLQUFLLEVBQ1osR0FBRyxDQUFDLENBQUM7RUFFbkIsTUFBTSxPQUFPLFVBQVUsTUFBTSxVQUFVLFdBQVcsQ0FBQztFQUVuRCxJQUFJLGNBQWM7SUFDaEIsTUFBTSxlQUFlLE1BQU0sVUFBVTtJQUNyQyxLQUFLLE1BQU0sQ0FBQyxLQUFLLE1BQU0sSUFBSSxPQUFPLE9BQU8sQ0FBQyxjQUFlO01BQ3ZELElBQUksQ0FBQyxDQUFDLE9BQU8sSUFBSSxHQUFHO1FBQ2xCLElBQUksQ0FBQyxJQUFJLEdBQUc7TUFDZDtJQUNGO0VBQ0Y7RUFFQSxJQUFJLGFBQWE7SUFDZixNQUFNLGNBQWMsTUFBTSxVQUFVO0lBQ3BDLFdBQVcsTUFBTSxhQUFhO0VBQ2hDO0VBRUEsSUFBSSxTQUFTO0lBQ1gsS0FBSyxNQUFNLENBQUMsS0FBSyxNQUFNLElBQUksT0FBTyxPQUFPLENBQUMsTUFBTztNQUMvQyxJQUFJLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQyxTQUFTLFdBQVc7TUFDckMsS0FBSyxHQUFHLENBQUMsR0FBRyxDQUFDLEtBQUs7SUFDcEI7RUFDRjtFQUVBLE9BQU87QUFDVDtBQUVBLFNBQVMsY0FDUCxRQUFnQjtFQUVoQixJQUFJO0lBQ0YsT0FBTyxNQUFNLEtBQUssZ0JBQWdCLENBQUM7RUFDckMsRUFBRSxPQUFPLEdBQUc7SUFDVixJQUFJLGFBQWEsS0FBSyxNQUFNLENBQUMsUUFBUSxFQUFFLE9BQU8sQ0FBQztJQUMvQyxNQUFNO0VBQ1I7QUFDRjtBQUVBLGVBQWUsVUFDYixRQUFnQjtFQUVoQixJQUFJO0lBQ0YsT0FBTyxNQUFNLE1BQU0sS0FBSyxZQUFZLENBQUM7RUFDdkMsRUFBRSxPQUFPLEdBQUc7SUFDVixJQUFJLGFBQWEsS0FBSyxNQUFNLENBQUMsUUFBUSxFQUFFLE9BQU8sQ0FBQztJQUMvQyxNQUFNO0VBQ1I7QUFDRjtBQUVBLFNBQVMsV0FDUCxJQUE0QixFQUM1QixXQUFtQyxFQUNuQyxnQkFBeUI7RUFFekIsTUFBTSxpQkFBMkIsRUFBRTtFQUVuQyxJQUFLLE1BQU0sT0FBTyxZQUFhO0lBQzdCLElBQUksT0FBTyxNQUFNO01BQ2YsSUFBSSxDQUFDLG9CQUFvQixJQUFJLENBQUMsSUFBSSxLQUFLLElBQUk7UUFDekMsZUFBZSxJQUFJLENBQUM7TUFDdEI7SUFDRixPQUFPLElBQUksS0FBSyxHQUFHLENBQUMsR0FBRyxDQUFDLFNBQVMsV0FBVztNQUMxQyxJQUFJLENBQUMsb0JBQW9CLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQyxTQUFTLElBQUk7UUFDakQsZUFBZSxJQUFJLENBQUM7TUFDdEI7SUFDRixPQUFPO01BQ0wsZUFBZSxJQUFJLENBQUM7SUFDdEI7RUFDRjtFQUVBLElBQUksZUFBZSxNQUFNLEdBQUcsR0FBRztJQUM3QixNQUFNLGdCQUFnQjtNQUNwQixDQUFDLG9HQUFvRyxFQUNuRyxlQUFlLElBQUksQ0FDakIsTUFFSCxDQUFDO01BQ0YsQ0FBQyx1Q0FBdUMsQ0FBQztNQUN6QyxDQUFDLG9CQUNELENBQUMsa0dBQWtHLENBQUM7S0FDckc7SUFFRCxNQUFNLElBQUksb0JBQ1IsY0FBYyxNQUFNLENBQUMsU0FBUyxJQUFJLENBQUMsU0FDbkM7RUFFSjtBQUNGO0FBRUE7OztDQUdDLEdBQ0QsT0FBTyxNQUFNLDRCQUE0QjtFQUN2QyxtREFBbUQsR0FDbkQsUUFBa0I7RUFDbEIsK0JBQStCLEdBQy9CLFlBQVksT0FBZSxFQUFFLE9BQWlCLENBQUU7SUFDOUMsS0FBSyxDQUFDO0lBQ04sSUFBSSxDQUFDLElBQUksR0FBRztJQUNaLElBQUksQ0FBQyxPQUFPLEdBQUc7SUFDZixPQUFPLGNBQWMsQ0FBQyxJQUFJLEVBQUUsV0FBVyxTQUFTO0VBQ2xEO0FBQ0YifQ==