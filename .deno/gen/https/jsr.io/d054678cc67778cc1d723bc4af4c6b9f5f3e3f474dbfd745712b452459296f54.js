// Copyright 2021 Deno Land Inc. All rights reserved. MIT license.
import { cyan, dirname, extname, green, join, JSONC, magenta, red, relative, resolve } from "./../deps.ts";
import { error } from "./error.ts";
import { isURL } from "./utils/entrypoint.ts";
import { wait } from "./utils/spinner.ts";
const DEFAULT_FILENAME = "deno.json";
const CANDIDATE_FILENAMES = [
  DEFAULT_FILENAME,
  "deno.jsonc"
];
class ConfigFile {
  #path;
  #content;
  constructor(path, content){
    this.#path = path;
    this.#content = {
      ...content,
      deploy: content.deploy && this.normalize(content.deploy)
    };
  }
  /**
   * Create a new `ConfigFile` using an object that _at least_ contains the `ConfigArgs`.
   *
   * Ignores any property in `args` not meant to be persisted.
   */ static create(path, args) {
    const config = new ConfigFile(path, {
      deploy: {}
    });
    // Use override to clean-up args
    config.override(args);
    return config;
  }
  /**
   * Override the `ConfigArgs` of this ConfigFile.
   *
   * Ignores any property in `args` not meant to be persisted.
   */ override(args) {
    const normalizedArgs = this.normalize(args);
    this.#content.deploy = normalizedArgs;
  }
  /**
   * For every arg in `ConfigArgs`, if the `args` argument object does not contain
   * the arg, fill it with the value in this `ConfigFile`, if any.
   */ useAsDefaultFor(args) {
    for (const [key, thisValue] of Object.entries(this.args())){
      // deno-lint-ignore no-explicit-any
      const argValue = args[key];
      if ((argValue === undefined || Array.isArray(argValue) && argValue.length === 0) && thisValue) {
        // deno-lint-ignore no-explicit-any
        args[key] = thisValue;
      }
    }
  }
  /** Returns all the differences between this `ConfigArgs` and the one provided as argument.
   *
   * The comparison is performed against the JSON output of each config. The "other" args are
   * sematically considered additions in the return value.  Ignores any property in `args` not meant
   * to be persisted.
   */ diff(args) {
    const changes = [];
    const otherConfigOutput = JSON.parse(ConfigFile.create(this.path(), args).toFileContent()).deploy ?? {};
    const thisConfigOutput = JSON.parse(this.toFileContent()).deploy ?? {};
    // Iterate over the other args as they might include args not yet persisted in the config file
    for (const [key, otherValue] of Object.entries(otherConfigOutput)){
      const thisValue = thisConfigOutput[key];
      if (Array.isArray(otherValue) && Array.isArray(thisValue)) {
        if (thisValue.length !== otherValue.length || !thisValue.every((x, i)=>otherValue[i] === x)) {
          changes.push({
            key,
            removal: thisValue,
            addition: otherValue
          });
        }
      } else if (thisValue !== otherValue) {
        changes.push({
          key,
          removal: thisValue,
          addition: otherValue
        });
      }
    }
    return changes;
  }
  normalize(args) {
    // Copy object as normalization is internal to the config file
    const normalizedArgs = {
      project: args.project,
      exclude: args.exclude,
      include: args.include,
      entrypoint: args.entrypoint && !isURL(args.entrypoint) ? resolve(args.entrypoint) : args.entrypoint
    };
    return normalizedArgs;
  }
  /** Return whether the `ConfigFile` has the `deploy` namespace */ hasDeployConfig() {
    return this.#content.deploy !== undefined;
  }
  static fromFileContent(filepath, content) {
    const parsedContent = JSONC.parse(content);
    const configContent = {
      ...parsedContent,
      deploy: parsedContent.deploy && {
        ...parsedContent.deploy,
        entrypoint: parsedContent.deploy.entrypoint && (isURL(parsedContent.deploy.entrypoint) ? parsedContent.deploy.entrypoint : resolve(dirname(filepath), parsedContent.deploy.entrypoint))
      }
    };
    return new ConfigFile(filepath, configContent);
  }
  toFileContent() {
    const content = {
      ...this.#content,
      deploy: this.#content.deploy && {
        ...this.#content.deploy,
        entrypoint: this.#content.deploy.entrypoint && (isURL(this.#content.deploy.entrypoint) ? this.#content.deploy.entrypoint : relative(dirname(this.#path), this.#content.deploy.entrypoint))
      }
    };
    return JSON.stringify(content, null, 2);
  }
  path() {
    return this.#path;
  }
  args() {
    return this.#content.deploy ?? {};
  }
}
export default {
  /** Read a `ConfigFile` from disk */ async read (path) {
    const paths = typeof path === "string" ? [
      path
    ] : path;
    for (const filepath of paths){
      let content;
      try {
        content = await Deno.readTextFile(filepath);
      } catch  {
        continue;
      }
      try {
        return ConfigFile.fromFileContent(filepath, content);
      } catch (e) {
        error(e);
      }
    }
    // config file not found
    return null;
  },
  /**
   * Write `ConfigArgs` to the config file.
   *
   * @param path {string | null} path where to write the config file. If the file already exists and
   *                             `override` is `true`, its content will be merged with the `args`
   *                             argument. If null, will default to `DEFAULT_FILENAME`.
   * @param args {ConfigArgs} args to be upserted into the config file.
   * @param overwrite {boolean} control whether an existing config file should be overwritten.
   */ maybeWrite: async function(path, args, overwrite) {
    const pathOrDefault = path ?? DEFAULT_FILENAME;
    const isJsonc = extname(pathOrDefault) === ".jsonc";
    const existingConfig = await this.read(pathOrDefault);
    const changes = existingConfig?.diff(args) ?? [];
    let config;
    if (existingConfig && changes.length === 0) {
      // There are no changes to write
      return;
    } else if (existingConfig && existingConfig.hasDeployConfig() && !overwrite) {
      // There are changes to write and there's already some deploy config, we require the --save-config flag
      wait("").start().info(`Some of the config used differ from the config found in '${existingConfig.path()}'. Use --save-config to overwrite it.`);
      return;
    } else if (existingConfig) {
      // Either there is no deploy config in the config file or the user is using --save-config flag
      if (isJsonc) {
        const msg = overwrite ? `Writing to the config file '${pathOrDefault}' will remove any existing comment and format it as a plain JSON file. Is that ok?` : `I want to store some configuration in '${pathOrDefault}' config file but this will remove any existing comment from it. Is that ok?`;
        const confirmation = confirm(`${magenta("?")} ${msg}`);
        if (!confirmation) {
          const formattedChanges = existingConfig.hasDeployConfig() ? cyan(`  "deploy": {\n     ...\n${formatChanges(changes, 2, 2)}\n  }`) : green(ConfigFile.create(pathOrDefault, args).toFileContent().slice(2, -2));
          wait({
            text: "",
            indent: 3
          }).start().info(`I understand. Here's the config I wanted to write:\n${formattedChanges}`);
          return;
        }
      }
      existingConfig.override(args);
      config = existingConfig;
    } else {
      // The config file does not exist. Create a new one.
      config = ConfigFile.create(pathOrDefault, args);
    }
    await Deno.writeTextFile(config.path(), config.toFileContent());
    wait("").start().succeed(`${existingConfig ? "Updated" : "Created"} config file '${config.path()}'.`);
  },
  cwdOrAncestors: function*() {
    let wd = Deno.cwd();
    while(wd){
      for (const filename of CANDIDATE_FILENAMES){
        yield join(wd, filename);
      }
      const newWd = dirname(wd);
      if (newWd === wd) {
        return;
      } else {
        wd = newWd;
      }
    }
  }
};
function formatChanges(changes, indent, gap) {
  const removals = [];
  const additions = [];
  const padding = " ".repeat(indent ?? 0);
  const innerPadding = " ".repeat(gap ?? 0);
  for (const { key, removal, addition } of changes){
    if (removal !== undefined) {
      removals.push(red(`${padding}-${innerPadding}"${key}": ${JSON.stringify(removal)}`));
    }
    if (addition !== undefined) {
      additions.push(green(`${padding}+${innerPadding}"${key}": ${JSON.stringify(addition)}`));
    }
  }
  return [
    removals.join(red(",\n")),
    additions.join(green(",\n"))
  ].join("\n").trim();
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL2NvbmZpZ19maWxlLnRzIl0sInNvdXJjZXNDb250ZW50IjpbIi8vIENvcHlyaWdodCAyMDIxIERlbm8gTGFuZCBJbmMuIEFsbCByaWdodHMgcmVzZXJ2ZWQuIE1JVCBsaWNlbnNlLlxuXG5pbXBvcnQge1xuICBjeWFuLFxuICBkaXJuYW1lLFxuICBleHRuYW1lLFxuICBncmVlbixcbiAgam9pbixcbiAgSlNPTkMsXG4gIG1hZ2VudGEsXG4gIHJlZCxcbiAgcmVsYXRpdmUsXG4gIHJlc29sdmUsXG59IGZyb20gXCIuLy4uL2RlcHMudHNcIjtcbmltcG9ydCB7IGVycm9yIH0gZnJvbSBcIi4vZXJyb3IudHNcIjtcbmltcG9ydCB7IGlzVVJMIH0gZnJvbSBcIi4vdXRpbHMvZW50cnlwb2ludC50c1wiO1xuaW1wb3J0IHsgd2FpdCB9IGZyb20gXCIuL3V0aWxzL3NwaW5uZXIudHNcIjtcblxuY29uc3QgREVGQVVMVF9GSUxFTkFNRSA9IFwiZGVuby5qc29uXCI7XG5jb25zdCBDQU5ESURBVEVfRklMRU5BTUVTID0gW0RFRkFVTFRfRklMRU5BTUUsIFwiZGVuby5qc29uY1wiXTtcblxuLyoqIEFyZ3VtZW50cyBwZXJzaXN0ZWQgaW4gdGhlIGRlbm8uanNvbiBjb25maWcgZmlsZSAqL1xuaW50ZXJmYWNlIENvbmZpZ0FyZ3Mge1xuICBwcm9qZWN0Pzogc3RyaW5nO1xuICBlbnRyeXBvaW50Pzogc3RyaW5nO1xuICBpbmNsdWRlPzogc3RyaW5nW107XG4gIGV4Y2x1ZGU/OiBzdHJpbmdbXTtcbn1cblxuY2xhc3MgQ29uZmlnRmlsZSB7XG4gICNwYXRoOiBzdHJpbmc7XG4gICNjb250ZW50OiB7IGRlcGxveT86IENvbmZpZ0FyZ3MgfTtcblxuICBjb25zdHJ1Y3RvcihwYXRoOiBzdHJpbmcsIGNvbnRlbnQ6IHsgZGVwbG95PzogQ29uZmlnQXJncyB9KSB7XG4gICAgdGhpcy4jcGF0aCA9IHBhdGg7XG4gICAgdGhpcy4jY29udGVudCA9IHtcbiAgICAgIC4uLmNvbnRlbnQsXG4gICAgICBkZXBsb3k6IGNvbnRlbnQuZGVwbG95ICYmIHRoaXMubm9ybWFsaXplKGNvbnRlbnQuZGVwbG95KSxcbiAgICB9O1xuICB9XG5cbiAgLyoqXG4gICAqIENyZWF0ZSBhIG5ldyBgQ29uZmlnRmlsZWAgdXNpbmcgYW4gb2JqZWN0IHRoYXQgX2F0IGxlYXN0XyBjb250YWlucyB0aGUgYENvbmZpZ0FyZ3NgLlxuICAgKlxuICAgKiBJZ25vcmVzIGFueSBwcm9wZXJ0eSBpbiBgYXJnc2Agbm90IG1lYW50IHRvIGJlIHBlcnNpc3RlZC5cbiAgICovXG4gIHN0YXRpYyBjcmVhdGUocGF0aDogc3RyaW5nLCBhcmdzOiBDb25maWdBcmdzKSB7XG4gICAgY29uc3QgY29uZmlnID0gbmV3IENvbmZpZ0ZpbGUocGF0aCwgeyBkZXBsb3k6IHt9IH0pO1xuICAgIC8vIFVzZSBvdmVycmlkZSB0byBjbGVhbi11cCBhcmdzXG4gICAgY29uZmlnLm92ZXJyaWRlKGFyZ3MpO1xuICAgIHJldHVybiBjb25maWc7XG4gIH1cblxuICAvKipcbiAgICogT3ZlcnJpZGUgdGhlIGBDb25maWdBcmdzYCBvZiB0aGlzIENvbmZpZ0ZpbGUuXG4gICAqXG4gICAqIElnbm9yZXMgYW55IHByb3BlcnR5IGluIGBhcmdzYCBub3QgbWVhbnQgdG8gYmUgcGVyc2lzdGVkLlxuICAgKi9cbiAgb3ZlcnJpZGUoYXJnczogQ29uZmlnQXJncykge1xuICAgIGNvbnN0IG5vcm1hbGl6ZWRBcmdzID0gdGhpcy5ub3JtYWxpemUoYXJncyk7XG4gICAgdGhpcy4jY29udGVudC5kZXBsb3kgPSBub3JtYWxpemVkQXJncztcbiAgfVxuXG4gIC8qKlxuICAgKiBGb3IgZXZlcnkgYXJnIGluIGBDb25maWdBcmdzYCwgaWYgdGhlIGBhcmdzYCBhcmd1bWVudCBvYmplY3QgZG9lcyBub3QgY29udGFpblxuICAgKiB0aGUgYXJnLCBmaWxsIGl0IHdpdGggdGhlIHZhbHVlIGluIHRoaXMgYENvbmZpZ0ZpbGVgLCBpZiBhbnkuXG4gICAqL1xuICB1c2VBc0RlZmF1bHRGb3IoYXJnczogQ29uZmlnQXJncykge1xuICAgIGZvciAoY29uc3QgW2tleSwgdGhpc1ZhbHVlXSBvZiBPYmplY3QuZW50cmllcyh0aGlzLmFyZ3MoKSkpIHtcbiAgICAgIC8vIGRlbm8tbGludC1pZ25vcmUgbm8tZXhwbGljaXQtYW55XG4gICAgICBjb25zdCBhcmdWYWx1ZSA9IChhcmdzIGFzIGFueSlba2V5XTtcbiAgICAgIGlmIChcbiAgICAgICAgKGFyZ1ZhbHVlID09PSB1bmRlZmluZWQgfHxcbiAgICAgICAgICBBcnJheS5pc0FycmF5KGFyZ1ZhbHVlKSAmJiBhcmdWYWx1ZS5sZW5ndGggPT09IDApICYmIHRoaXNWYWx1ZVxuICAgICAgKSB7XG4gICAgICAgIC8vIGRlbm8tbGludC1pZ25vcmUgbm8tZXhwbGljaXQtYW55XG4gICAgICAgIChhcmdzIGFzIGFueSlba2V5XSA9IHRoaXNWYWx1ZTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvKiogUmV0dXJucyBhbGwgdGhlIGRpZmZlcmVuY2VzIGJldHdlZW4gdGhpcyBgQ29uZmlnQXJnc2AgYW5kIHRoZSBvbmUgcHJvdmlkZWQgYXMgYXJndW1lbnQuXG4gICAqXG4gICAqIFRoZSBjb21wYXJpc29uIGlzIHBlcmZvcm1lZCBhZ2FpbnN0IHRoZSBKU09OIG91dHB1dCBvZiBlYWNoIGNvbmZpZy4gVGhlIFwib3RoZXJcIiBhcmdzIGFyZVxuICAgKiBzZW1hdGljYWxseSBjb25zaWRlcmVkIGFkZGl0aW9ucyBpbiB0aGUgcmV0dXJuIHZhbHVlLiAgSWdub3JlcyBhbnkgcHJvcGVydHkgaW4gYGFyZ3NgIG5vdCBtZWFudFxuICAgKiB0byBiZSBwZXJzaXN0ZWQuXG4gICAqL1xuICBkaWZmKGFyZ3M6IENvbmZpZ0FyZ3MpOiBDaGFuZ2VbXSB7XG4gICAgY29uc3QgY2hhbmdlcyA9IFtdO1xuICAgIGNvbnN0IG90aGVyQ29uZmlnT3V0cHV0ID1cbiAgICAgIEpTT04ucGFyc2UoQ29uZmlnRmlsZS5jcmVhdGUodGhpcy5wYXRoKCksIGFyZ3MpLnRvRmlsZUNvbnRlbnQoKSkuZGVwbG95ID8/XG4gICAgICAgIHt9O1xuICAgIGNvbnN0IHRoaXNDb25maWdPdXRwdXQgPSBKU09OLnBhcnNlKHRoaXMudG9GaWxlQ29udGVudCgpKS5kZXBsb3kgPz8ge307XG4gICAgLy8gSXRlcmF0ZSBvdmVyIHRoZSBvdGhlciBhcmdzIGFzIHRoZXkgbWlnaHQgaW5jbHVkZSBhcmdzIG5vdCB5ZXQgcGVyc2lzdGVkIGluIHRoZSBjb25maWcgZmlsZVxuICAgIGZvciAoY29uc3QgW2tleSwgb3RoZXJWYWx1ZV0gb2YgT2JqZWN0LmVudHJpZXMob3RoZXJDb25maWdPdXRwdXQpKSB7XG4gICAgICBjb25zdCB0aGlzVmFsdWUgPSB0aGlzQ29uZmlnT3V0cHV0W2tleV07XG4gICAgICBpZiAoQXJyYXkuaXNBcnJheShvdGhlclZhbHVlKSAmJiBBcnJheS5pc0FycmF5KHRoaXNWYWx1ZSkpIHtcbiAgICAgICAgaWYgKFxuICAgICAgICAgIHRoaXNWYWx1ZS5sZW5ndGggIT09IG90aGVyVmFsdWUubGVuZ3RoIHx8XG4gICAgICAgICAgIXRoaXNWYWx1ZS5ldmVyeSgoeCwgaSkgPT4gb3RoZXJWYWx1ZVtpXSA9PT0geClcbiAgICAgICAgKSB7XG4gICAgICAgICAgY2hhbmdlcy5wdXNoKHsga2V5LCByZW1vdmFsOiB0aGlzVmFsdWUsIGFkZGl0aW9uOiBvdGhlclZhbHVlIH0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXNWYWx1ZSAhPT0gb3RoZXJWYWx1ZSkge1xuICAgICAgICBjaGFuZ2VzLnB1c2goeyBrZXksIHJlbW92YWw6IHRoaXNWYWx1ZSwgYWRkaXRpb246IG90aGVyVmFsdWUgfSk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBjaGFuZ2VzO1xuICB9XG5cbiAgbm9ybWFsaXplKGFyZ3M6IENvbmZpZ0FyZ3MpOiBDb25maWdBcmdzIHtcbiAgICAvLyBDb3B5IG9iamVjdCBhcyBub3JtYWxpemF0aW9uIGlzIGludGVybmFsIHRvIHRoZSBjb25maWcgZmlsZVxuICAgIGNvbnN0IG5vcm1hbGl6ZWRBcmdzID0ge1xuICAgICAgcHJvamVjdDogYXJncy5wcm9qZWN0LFxuICAgICAgZXhjbHVkZTogYXJncy5leGNsdWRlLFxuICAgICAgaW5jbHVkZTogYXJncy5pbmNsdWRlLFxuICAgICAgZW50cnlwb2ludDogKGFyZ3MuZW50cnlwb2ludCAmJiAhaXNVUkwoYXJncy5lbnRyeXBvaW50KSlcbiAgICAgICAgPyByZXNvbHZlKGFyZ3MuZW50cnlwb2ludClcbiAgICAgICAgLy8gQmFja29mZiBpZiBlbnRyeXBvaW50IGlzIFVSTCwgdGhlIHVzZXIga25vd3Mgd2hhdCB0aGV5J3JlIGRvaW5nXG4gICAgICAgIDogYXJncy5lbnRyeXBvaW50LFxuICAgIH07XG4gICAgcmV0dXJuIG5vcm1hbGl6ZWRBcmdzO1xuICB9XG5cbiAgLyoqIFJldHVybiB3aGV0aGVyIHRoZSBgQ29uZmlnRmlsZWAgaGFzIHRoZSBgZGVwbG95YCBuYW1lc3BhY2UgKi9cbiAgaGFzRGVwbG95Q29uZmlnKCkge1xuICAgIHJldHVybiB0aGlzLiNjb250ZW50LmRlcGxveSAhPT0gdW5kZWZpbmVkO1xuICB9XG5cbiAgc3RhdGljIGZyb21GaWxlQ29udGVudChmaWxlcGF0aDogc3RyaW5nLCBjb250ZW50OiBzdHJpbmcpIHtcbiAgICBjb25zdCBwYXJzZWRDb250ZW50ID0gSlNPTkMucGFyc2UoY29udGVudCkgYXMgeyBkZXBsb3k/OiBDb25maWdBcmdzIH07XG4gICAgY29uc3QgY29uZmlnQ29udGVudCA9IHtcbiAgICAgIC4uLnBhcnNlZENvbnRlbnQsXG4gICAgICBkZXBsb3k6IHBhcnNlZENvbnRlbnQuZGVwbG95ICYmIHtcbiAgICAgICAgLi4ucGFyc2VkQ29udGVudC5kZXBsb3ksXG4gICAgICAgIGVudHJ5cG9pbnQ6IHBhcnNlZENvbnRlbnQuZGVwbG95LmVudHJ5cG9pbnQgJiZcbiAgICAgICAgICAoaXNVUkwocGFyc2VkQ29udGVudC5kZXBsb3kuZW50cnlwb2ludClcbiAgICAgICAgICAgIC8vIEJhY2tvZmYgaWYgZW50cnlwb2ludCBpcyBVUkwsIHRoZSB1c2VyIGtub3dzIHdoYXQgdGhleSdyZSBkb2luZ1xuICAgICAgICAgICAgPyBwYXJzZWRDb250ZW50LmRlcGxveS5lbnRyeXBvaW50XG4gICAgICAgICAgICAvLyBlbnRyeXBvaW50IG11c3QgYmUgaW50ZXJwcmV0ZWQgYXMgYWJzb2x1dGUgb3IgcmVsYXRpdmUgdG8gdGhlIGNvbmZpZyBmaWxlXG4gICAgICAgICAgICA6IHJlc29sdmUoZGlybmFtZShmaWxlcGF0aCksIHBhcnNlZENvbnRlbnQuZGVwbG95LmVudHJ5cG9pbnQpKSxcbiAgICAgIH0sXG4gICAgfTtcbiAgICByZXR1cm4gbmV3IENvbmZpZ0ZpbGUoZmlsZXBhdGgsIGNvbmZpZ0NvbnRlbnQpO1xuICB9XG5cbiAgdG9GaWxlQ29udGVudCgpIHtcbiAgICBjb25zdCBjb250ZW50ID0ge1xuICAgICAgLi4udGhpcy4jY29udGVudCxcbiAgICAgIGRlcGxveTogdGhpcy4jY29udGVudC5kZXBsb3kgJiYge1xuICAgICAgICAuLi50aGlzLiNjb250ZW50LmRlcGxveSxcbiAgICAgICAgZW50cnlwb2ludDogdGhpcy4jY29udGVudC5kZXBsb3kuZW50cnlwb2ludCAmJlxuICAgICAgICAgIChpc1VSTCh0aGlzLiNjb250ZW50LmRlcGxveS5lbnRyeXBvaW50KVxuICAgICAgICAgICAgLy8gQmFja29mZiBpZiBlbnRyeXBvaW50IGlzIFVSTCwgdGhlIHVzZXIga25vd3Mgd2hhdCB0aGV5J3JlIGRvaW5nXG4gICAgICAgICAgICA/IHRoaXMuI2NvbnRlbnQuZGVwbG95LmVudHJ5cG9pbnRcbiAgICAgICAgICAgIC8vIGVudHJ5cG9pbnQgbXVzdCBiZSBzdG9yZWQgcmVsYXRpdmUgdG8gdGhlIGNvbmZpZyBmaWxlXG4gICAgICAgICAgICA6IHJlbGF0aXZlKGRpcm5hbWUodGhpcy4jcGF0aCksIHRoaXMuI2NvbnRlbnQuZGVwbG95LmVudHJ5cG9pbnQpKSxcbiAgICAgIH0sXG4gICAgfTtcbiAgICByZXR1cm4gSlNPTi5zdHJpbmdpZnkoY29udGVudCwgbnVsbCwgMik7XG4gIH1cblxuICBwYXRoKCkge1xuICAgIHJldHVybiB0aGlzLiNwYXRoO1xuICB9XG5cbiAgYXJncygpIHtcbiAgICByZXR1cm4gKHRoaXMuI2NvbnRlbnQuZGVwbG95ID8/IHt9KTtcbiAgfVxufVxuXG5leHBvcnQgZGVmYXVsdCB7XG4gIC8qKiBSZWFkIGEgYENvbmZpZ0ZpbGVgIGZyb20gZGlzayAqL1xuICBhc3luYyByZWFkKFxuICAgIHBhdGg6IHN0cmluZyB8IEl0ZXJhYmxlPHN0cmluZz4sXG4gICk6IFByb21pc2U8Q29uZmlnRmlsZSB8IG51bGw+IHtcbiAgICBjb25zdCBwYXRocyA9IHR5cGVvZiBwYXRoID09PSBcInN0cmluZ1wiID8gW3BhdGhdIDogcGF0aDtcbiAgICBmb3IgKGNvbnN0IGZpbGVwYXRoIG9mIHBhdGhzKSB7XG4gICAgICBsZXQgY29udGVudDtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnRlbnQgPSBhd2FpdCBEZW5vLnJlYWRUZXh0RmlsZShmaWxlcGF0aCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gRmlsZSBub3QgZm91bmQsIHRyeSBuZXh0XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgdHJ5IHtcbiAgICAgICAgcmV0dXJuIENvbmZpZ0ZpbGUuZnJvbUZpbGVDb250ZW50KGZpbGVwYXRoLCBjb250ZW50KTtcbiAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgZXJyb3IoZSk7XG4gICAgICB9XG4gICAgfVxuICAgIC8vIGNvbmZpZyBmaWxlIG5vdCBmb3VuZFxuICAgIHJldHVybiBudWxsO1xuICB9LFxuXG4gIC8qKlxuICAgKiBXcml0ZSBgQ29uZmlnQXJnc2AgdG8gdGhlIGNvbmZpZyBmaWxlLlxuICAgKlxuICAgKiBAcGFyYW0gcGF0aCB7c3RyaW5nIHwgbnVsbH0gcGF0aCB3aGVyZSB0byB3cml0ZSB0aGUgY29uZmlnIGZpbGUuIElmIHRoZSBmaWxlIGFscmVhZHkgZXhpc3RzIGFuZFxuICAgKiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgYG92ZXJyaWRlYCBpcyBgdHJ1ZWAsIGl0cyBjb250ZW50IHdpbGwgYmUgbWVyZ2VkIHdpdGggdGhlIGBhcmdzYFxuICAgKiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgYXJndW1lbnQuIElmIG51bGwsIHdpbGwgZGVmYXVsdCB0byBgREVGQVVMVF9GSUxFTkFNRWAuXG4gICAqIEBwYXJhbSBhcmdzIHtDb25maWdBcmdzfSBhcmdzIHRvIGJlIHVwc2VydGVkIGludG8gdGhlIGNvbmZpZyBmaWxlLlxuICAgKiBAcGFyYW0gb3ZlcndyaXRlIHtib29sZWFufSBjb250cm9sIHdoZXRoZXIgYW4gZXhpc3RpbmcgY29uZmlnIGZpbGUgc2hvdWxkIGJlIG92ZXJ3cml0dGVuLlxuICAgKi9cbiAgbWF5YmVXcml0ZTogYXN5bmMgZnVuY3Rpb24gKFxuICAgIHBhdGg6IHN0cmluZyB8IG51bGwsXG4gICAgYXJnczogQ29uZmlnQXJncyxcbiAgICBvdmVyd3JpdGU6IGJvb2xlYW4sXG4gICk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHBhdGhPckRlZmF1bHQgPSBwYXRoID8/IERFRkFVTFRfRklMRU5BTUU7XG4gICAgY29uc3QgaXNKc29uYyA9IGV4dG5hbWUocGF0aE9yRGVmYXVsdCkgPT09IFwiLmpzb25jXCI7XG4gICAgY29uc3QgZXhpc3RpbmdDb25maWcgPSBhd2FpdCB0aGlzLnJlYWQocGF0aE9yRGVmYXVsdCk7XG4gICAgY29uc3QgY2hhbmdlcyA9IGV4aXN0aW5nQ29uZmlnPy5kaWZmKGFyZ3MpID8/IFtdO1xuICAgIGxldCBjb25maWc7XG4gICAgaWYgKGV4aXN0aW5nQ29uZmlnICYmIGNoYW5nZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICAvLyBUaGVyZSBhcmUgbm8gY2hhbmdlcyB0byB3cml0ZVxuICAgICAgcmV0dXJuO1xuICAgIH0gZWxzZSBpZiAoXG4gICAgICBleGlzdGluZ0NvbmZpZyAmJiBleGlzdGluZ0NvbmZpZy5oYXNEZXBsb3lDb25maWcoKSAmJiAhb3ZlcndyaXRlXG4gICAgKSB7XG4gICAgICAvLyBUaGVyZSBhcmUgY2hhbmdlcyB0byB3cml0ZSBhbmQgdGhlcmUncyBhbHJlYWR5IHNvbWUgZGVwbG95IGNvbmZpZywgd2UgcmVxdWlyZSB0aGUgLS1zYXZlLWNvbmZpZyBmbGFnXG4gICAgICB3YWl0KFwiXCIpLnN0YXJ0KCkuaW5mbyhcbiAgICAgICAgYFNvbWUgb2YgdGhlIGNvbmZpZyB1c2VkIGRpZmZlciBmcm9tIHRoZSBjb25maWcgZm91bmQgaW4gJyR7ZXhpc3RpbmdDb25maWcucGF0aCgpfScuIFVzZSAtLXNhdmUtY29uZmlnIHRvIG92ZXJ3cml0ZSBpdC5gLFxuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGVsc2UgaWYgKGV4aXN0aW5nQ29uZmlnKSB7XG4gICAgICAvLyBFaXRoZXIgdGhlcmUgaXMgbm8gZGVwbG95IGNvbmZpZyBpbiB0aGUgY29uZmlnIGZpbGUgb3IgdGhlIHVzZXIgaXMgdXNpbmcgLS1zYXZlLWNvbmZpZyBmbGFnXG4gICAgICBpZiAoaXNKc29uYykge1xuICAgICAgICBjb25zdCBtc2cgPSBvdmVyd3JpdGVcbiAgICAgICAgICA/IGBXcml0aW5nIHRvIHRoZSBjb25maWcgZmlsZSAnJHtwYXRoT3JEZWZhdWx0fScgd2lsbCByZW1vdmUgYW55IGV4aXN0aW5nIGNvbW1lbnQgYW5kIGZvcm1hdCBpdCBhcyBhIHBsYWluIEpTT04gZmlsZS4gSXMgdGhhdCBvaz9gXG4gICAgICAgICAgOiBgSSB3YW50IHRvIHN0b3JlIHNvbWUgY29uZmlndXJhdGlvbiBpbiAnJHtwYXRoT3JEZWZhdWx0fScgY29uZmlnIGZpbGUgYnV0IHRoaXMgd2lsbCByZW1vdmUgYW55IGV4aXN0aW5nIGNvbW1lbnQgZnJvbSBpdC4gSXMgdGhhdCBvaz9gO1xuICAgICAgICBjb25zdCBjb25maXJtYXRpb24gPSBjb25maXJtKGAke21hZ2VudGEoXCI/XCIpfSAke21zZ31gKTtcbiAgICAgICAgaWYgKCFjb25maXJtYXRpb24pIHtcbiAgICAgICAgICBjb25zdCBmb3JtYXR0ZWRDaGFuZ2VzID0gZXhpc3RpbmdDb25maWcuaGFzRGVwbG95Q29uZmlnKClcbiAgICAgICAgICAgID8gY3lhbihcbiAgICAgICAgICAgICAgYCAgXCJkZXBsb3lcIjoge1xcbiAgICAgLi4uXFxuJHtmb3JtYXRDaGFuZ2VzKGNoYW5nZXMsIDIsIDIpfVxcbiAgfWAsXG4gICAgICAgICAgICApXG4gICAgICAgICAgICA6IGdyZWVuKFxuICAgICAgICAgICAgICBDb25maWdGaWxlLmNyZWF0ZShwYXRoT3JEZWZhdWx0LCBhcmdzKS50b0ZpbGVDb250ZW50KCkuc2xpY2UoXG4gICAgICAgICAgICAgICAgMixcbiAgICAgICAgICAgICAgICAtMixcbiAgICAgICAgICAgICAgKSxcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgd2FpdCh7IHRleHQ6IFwiXCIsIGluZGVudDogMyB9KS5zdGFydCgpLmluZm8oXG4gICAgICAgICAgICBgSSB1bmRlcnN0YW5kLiBIZXJlJ3MgdGhlIGNvbmZpZyBJIHdhbnRlZCB0byB3cml0ZTpcXG4ke2Zvcm1hdHRlZENoYW5nZXN9YCxcbiAgICAgICAgICApO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgZXhpc3RpbmdDb25maWcub3ZlcnJpZGUoYXJncyk7XG4gICAgICBjb25maWcgPSBleGlzdGluZ0NvbmZpZztcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gVGhlIGNvbmZpZyBmaWxlIGRvZXMgbm90IGV4aXN0LiBDcmVhdGUgYSBuZXcgb25lLlxuICAgICAgY29uZmlnID0gQ29uZmlnRmlsZS5jcmVhdGUocGF0aE9yRGVmYXVsdCwgYXJncyk7XG4gICAgfVxuICAgIGF3YWl0IERlbm8ud3JpdGVUZXh0RmlsZShcbiAgICAgIGNvbmZpZy5wYXRoKCksXG4gICAgICAoY29uZmlnIHNhdGlzZmllcyBDb25maWdGaWxlKS50b0ZpbGVDb250ZW50KCksXG4gICAgKTtcbiAgICB3YWl0KFwiXCIpLnN0YXJ0KCkuc3VjY2VlZChcbiAgICAgIGAke1xuICAgICAgICBleGlzdGluZ0NvbmZpZyA/IFwiVXBkYXRlZFwiIDogXCJDcmVhdGVkXCJcbiAgICAgIH0gY29uZmlnIGZpbGUgJyR7Y29uZmlnLnBhdGgoKX0nLmAsXG4gICAgKTtcbiAgfSxcblxuICBjd2RPckFuY2VzdG9yczogZnVuY3Rpb24qICgpIHtcbiAgICBsZXQgd2QgPSBEZW5vLmN3ZCgpO1xuICAgIHdoaWxlICh3ZCkge1xuICAgICAgZm9yIChjb25zdCBmaWxlbmFtZSBvZiBDQU5ESURBVEVfRklMRU5BTUVTKSB7XG4gICAgICAgIHlpZWxkIGpvaW4od2QsIGZpbGVuYW1lKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IG5ld1dkID0gZGlybmFtZSh3ZCk7XG4gICAgICBpZiAobmV3V2QgPT09IHdkKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHdkID0gbmV3V2Q7XG4gICAgICB9XG4gICAgfVxuICB9LFxufTtcblxuZnVuY3Rpb24gZm9ybWF0Q2hhbmdlcyhcbiAgY2hhbmdlczogQ2hhbmdlW10sXG4gIGluZGVudD86IG51bWJlcixcbiAgZ2FwPzogbnVtYmVyLFxuKTogc3RyaW5nIHtcbiAgY29uc3QgcmVtb3ZhbHMgPSBbXTtcbiAgY29uc3QgYWRkaXRpb25zID0gW107XG4gIGNvbnN0IHBhZGRpbmcgPSBcIiBcIi5yZXBlYXQoaW5kZW50ID8/IDApO1xuICBjb25zdCBpbm5lclBhZGRpbmcgPSBcIiBcIi5yZXBlYXQoZ2FwID8/IDApO1xuICBmb3IgKGNvbnN0IHsga2V5LCByZW1vdmFsLCBhZGRpdGlvbiB9IG9mIGNoYW5nZXMpIHtcbiAgICBpZiAocmVtb3ZhbCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICByZW1vdmFscy5wdXNoKHJlZChcbiAgICAgICAgYCR7cGFkZGluZ30tJHtpbm5lclBhZGRpbmd9XCIke2tleX1cIjogJHtKU09OLnN0cmluZ2lmeShyZW1vdmFsKX1gLFxuICAgICAgKSk7XG4gICAgfVxuICAgIGlmIChhZGRpdGlvbiAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBhZGRpdGlvbnMucHVzaChncmVlbihcbiAgICAgICAgYCR7cGFkZGluZ30rJHtpbm5lclBhZGRpbmd9XCIke2tleX1cIjogJHtKU09OLnN0cmluZ2lmeShhZGRpdGlvbil9YCxcbiAgICAgICkpO1xuICAgIH1cbiAgfVxuICByZXR1cm4gW3JlbW92YWxzLmpvaW4ocmVkKFwiLFxcblwiKSksIGFkZGl0aW9ucy5qb2luKGdyZWVuKFwiLFxcblwiKSldLmpvaW4oXCJcXG5cIilcbiAgICAudHJpbSgpO1xufVxuXG5pbnRlcmZhY2UgQ2hhbmdlIHtcbiAga2V5OiBzdHJpbmc7XG4gIHJlbW92YWw/OiB1bmtub3duO1xuICBhZGRpdGlvbj86IHVua25vd247XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsa0VBQWtFO0FBRWxFLFNBQ0UsSUFBSSxFQUNKLE9BQU8sRUFDUCxPQUFPLEVBQ1AsS0FBSyxFQUNMLElBQUksRUFDSixLQUFLLEVBQ0wsT0FBTyxFQUNQLEdBQUcsRUFDSCxRQUFRLEVBQ1IsT0FBTyxRQUNGLGVBQWU7QUFDdEIsU0FBUyxLQUFLLFFBQVEsYUFBYTtBQUNuQyxTQUFTLEtBQUssUUFBUSx3QkFBd0I7QUFDOUMsU0FBUyxJQUFJLFFBQVEscUJBQXFCO0FBRTFDLE1BQU0sbUJBQW1CO0FBQ3pCLE1BQU0sc0JBQXNCO0VBQUM7RUFBa0I7Q0FBYTtBQVU1RCxNQUFNO0VBQ0osQ0FBQyxJQUFJLENBQVM7RUFDZCxDQUFDLE9BQU8sQ0FBMEI7RUFFbEMsWUFBWSxJQUFZLEVBQUUsT0FBZ0MsQ0FBRTtJQUMxRCxJQUFJLENBQUMsQ0FBQyxJQUFJLEdBQUc7SUFDYixJQUFJLENBQUMsQ0FBQyxPQUFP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