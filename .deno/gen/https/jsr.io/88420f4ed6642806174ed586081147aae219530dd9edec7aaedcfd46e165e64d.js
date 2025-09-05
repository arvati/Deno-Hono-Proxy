// Copyright 2021 Deno Land Inc. All rights reserved. MIT license.
import { basename, magenta } from "./../deps.ts";
import { API, APIError, endpoint } from "./utils/api.ts";
import TokenProvisioner from "./utils/access_token.ts";
import { wait } from "./utils/spinner.ts";
import { error } from "./error.ts";
import organization from "./utils/organization.ts";
const NONAMES = [
  "src",
  "lib",
  "code",
  "dist",
  "build",
  "shared",
  "public"
];
/**
 * Infer name of the project.
 *
 * The name of the project is inferred from either of the following options, in order:
 * - If the project is in a git repo, infer `<org-name>-<repo-name>`
 * - Otherwise, use the directory name from where DeployCTL is being executed,
 *   unless the name is useless like "src" or "dist".
 */ async function inferProject(api, dryRun, orgName) {
  wait("").start().warn("No project name or ID provided with either the --project arg or a config file.");
  let projectName = await inferProjectFromOriginUrl() || inferProjectFromCWD();
  if (!projectName) {
    return;
  }
  if (dryRun) {
    wait("").start().succeed(`Guessed project name '${projectName}'.`);
    wait({
      text: "",
      indent: 3
    }).start().info("This is a dry run. In a live run the guessed name might be different if this one is invalid or already used.");
    return projectName;
  }
  const org = orgName ? await organization.getByNameOrCreate(api, orgName) : null;
  for(;;){
    let spinner;
    if (projectName) {
      spinner = wait(`Guessing project name '${projectName}': creating project...`).start();
    } else {
      spinner = wait("Creating new project with a random name...").start();
    }
    try {
      const project = await api.createProject(projectName, org?.id);
      if (projectName) {
        spinner.succeed(`Guessed project name '${project.name}'.`);
      } else {
        spinner.succeed(`Created new project '${project.name}'`);
      }
      wait({
        text: "",
        indent: 3
      }).start().info(`You can always change the project name with 'deployctl projects rename new-name' or in ${endpoint()}/projects/${project.name}/settings`);
      return project.name;
    } catch (e) {
      if (e instanceof APIError && e.code == "projectNameInUse") {
        spinner.stop();
        spinner = wait(`Guessing project name '${projectName}': this project name is already used. Checking ownership...`).start();
        const hasAccess = projectName && await api.getProject(projectName) !== null;
        if (hasAccess) {
          spinner.stop();
          const confirmation = confirm(`${magenta("?")} Guessing project name '${projectName}': you already own this project. Should I deploy to it?`);
          if (confirmation) {
            return projectName;
          }
        }
        projectName = `${projectName}-${Math.floor(Math.random() * 100)}`;
        spinner.stop();
      } else if (e instanceof APIError && e.code == "slugInvalid") {
        // Fallback to random name given by the API
        projectName = undefined;
        spinner.stop();
      } else {
        spinner.fail(`Guessing project name '${projectName}': Creating project...`);
        error(e);
      }
    }
  }
}
async function inferProjectFromOriginUrl() {
  let originUrl = await getOriginUrlUsingGitCmd();
  if (!originUrl) {
    originUrl = await getOriginUrlUsingFS();
  }
  if (!originUrl) {
    return;
  }
  const result = originUrl.match(/[:\/]+(?<org>[^\/]+)\/(?<repo>[^\/]+?)(?:\.git)?$/)?.groups;
  if (result) {
    return `${result.org}-${result.repo}`;
  }
}
function inferProjectFromCWD() {
  const projectName = basename(Deno.cwd()).toLowerCase().replaceAll(/[\s_]/g, "-").replaceAll(/[^a-z,A-Z,-]/g, "").slice(0, 26);
  if (NONAMES.every((n)=>n !== projectName)) {
    return projectName;
  }
}
/** Try getting the origin remote URL using the git command */ async function getOriginUrlUsingGitCmd() {
  try {
    const cmd = await new Deno.Command("git", {
      args: [
        "remote",
        "get-url",
        "origin"
      ]
    }).output();
    if (cmd.stdout.length !== 0) {
      return new TextDecoder().decode(cmd.stdout).trim();
    }
  } catch (_) {
    return;
  }
}
/** Try getting the origin remote URL reading the .git/config file */ async function getOriginUrlUsingFS() {
  // We assume cwd is the root of the repo. We favor false-negatives over false-positives, and this
  // is a last-resort fallback anyway
  try {
    const config = await Deno.readTextFile(".git/config");
    const originSectionStart = config.indexOf('[remote "origin"]');
    const originSectionEnd = config.indexOf("[", originSectionStart + 1);
    return config.slice(originSectionStart, originSectionEnd).match(/url\s*=\s*(?<url>.+)/)?.groups?.url?.trim();
  } catch  {
    return;
  }
}
const ENTRYPOINT_PATHS = [
  "main",
  "index",
  "src/main",
  "src/index"
];
const ENTRYPOINT_EXTENSIONS = [
  "ts",
  "js",
  "tsx",
  "jsx"
];
/**
 * Infer the entrypoint of the project
 *
 * The current algorithm infers the entrypoint if one and only one of the following
 * files is found:
 * - main.[tsx|ts|jsx|js]
 * - index.[tsx|ts|jsx|js]
 * - src/main.[tsx|ts|jsx|js]
 * - src/index.[tsx|ts|jsx|js]
 */ async function inferEntrypoint() {
  const candidates = [];
  for (const path of ENTRYPOINT_PATHS){
    for (const extension of ENTRYPOINT_EXTENSIONS){
      candidates.push(present(`${path}.${extension}`));
    }
  }
  const candidatesPresent = (await Promise.all(candidates)).filter((c)=>c !== undefined);
  if (candidatesPresent.length === 1) {
    return candidatesPresent[0];
  } else {
    return;
  }
}
async function present(path) {
  try {
    await Deno.lstat(path);
    return path;
  } catch  {
    return;
  }
}
export default async function inferConfig(args) {
  if (args.help || args.version) {
    return;
  }
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  if (args.project === undefined) {
    args.project = await inferProject(api, !!args["dry-run"], args.org);
  }
  if (args.entrypoint === undefined) {
    args.entrypoint = await inferEntrypoint();
    if (args.entrypoint) {
      wait("").start().warn(`No entrypoint provided with either the --entrypoint arg or a config file. I've guessed '${args.entrypoint}' for you.`);
      wait({
        text: "",
        indent: 3
      }).start().info("Is this wrong? Please let us know in https://github.com/denoland/deployctl/issues/new");
    }
  }
  if (!args.include.some((i)=>i.includes("node_modules"))) {
    args.exclude.push("**/node_modules");
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL2NvbmZpZ19pbmZlcmVuY2UudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gQ29weXJpZ2h0IDIwMjEgRGVubyBMYW5kIEluYy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gTUlUIGxpY2Vuc2UuXG5cbmltcG9ydCB7IGJhc2VuYW1lLCBtYWdlbnRhIH0gZnJvbSBcIi4vLi4vZGVwcy50c1wiO1xuaW1wb3J0IHsgQVBJLCBBUElFcnJvciwgZW5kcG9pbnQgfSBmcm9tIFwiLi91dGlscy9hcGkudHNcIjtcbmltcG9ydCBUb2tlblByb3Zpc2lvbmVyIGZyb20gXCIuL3V0aWxzL2FjY2Vzc190b2tlbi50c1wiO1xuaW1wb3J0IHsgd2FpdCB9IGZyb20gXCIuL3V0aWxzL3NwaW5uZXIudHNcIjtcbmltcG9ydCB7IGVycm9yIH0gZnJvbSBcIi4vZXJyb3IudHNcIjtcbmltcG9ydCBvcmdhbml6YXRpb24gZnJvbSBcIi4vdXRpbHMvb3JnYW5pemF0aW9uLnRzXCI7XG5cbmNvbnN0IE5PTkFNRVMgPSBbXCJzcmNcIiwgXCJsaWJcIiwgXCJjb2RlXCIsIFwiZGlzdFwiLCBcImJ1aWxkXCIsIFwic2hhcmVkXCIsIFwicHVibGljXCJdO1xuXG4vKiogQXJndW1lbnRzIGluZmVycmVkIGZyb20gY29udGV4dCAqL1xuaW50ZXJmYWNlIEluZmVycmVkQXJncyB7XG4gIHByb2plY3Q/OiBzdHJpbmc7XG4gIGVudHJ5cG9pbnQ/OiBzdHJpbmc7XG4gIGV4Y2x1ZGU6IHN0cmluZ1tdO1xuICBpbmNsdWRlOiBzdHJpbmdbXTtcbn1cblxuLyoqXG4gKiBJbmZlciBuYW1lIG9mIHRoZSBwcm9qZWN0LlxuICpcbiAqIFRoZSBuYW1lIG9mIHRoZSBwcm9qZWN0IGlzIGluZmVycmVkIGZyb20gZWl0aGVyIG9mIHRoZSBmb2xsb3dpbmcgb3B0aW9ucywgaW4gb3JkZXI6XG4gKiAtIElmIHRoZSBwcm9qZWN0IGlzIGluIGEgZ2l0IHJlcG8sIGluZmVyIGA8b3JnLW5hbWU+LTxyZXBvLW5hbWU+YFxuICogLSBPdGhlcndpc2UsIHVzZSB0aGUgZGlyZWN0b3J5IG5hbWUgZnJvbSB3aGVyZSBEZXBsb3lDVEwgaXMgYmVpbmcgZXhlY3V0ZWQsXG4gKiAgIHVubGVzcyB0aGUgbmFtZSBpcyB1c2VsZXNzIGxpa2UgXCJzcmNcIiBvciBcImRpc3RcIi5cbiAqL1xuYXN5bmMgZnVuY3Rpb24gaW5mZXJQcm9qZWN0KGFwaTogQVBJLCBkcnlSdW46IGJvb2xlYW4sIG9yZ05hbWU/OiBzdHJpbmcpIHtcbiAgd2FpdChcIlwiKS5zdGFydCgpLndhcm4oXG4gICAgXCJObyBwcm9qZWN0IG5hbWUgb3IgSUQgcHJvdmlkZWQgd2l0aCBlaXRoZXIgdGhlIC0tcHJvamVjdCBhcmcgb3IgYSBjb25maWcgZmlsZS5cIixcbiAgKTtcbiAgbGV0IHByb2plY3ROYW1lID0gYXdhaXQgaW5mZXJQcm9qZWN0RnJvbU9yaWdpblVybCgpIHx8IGluZmVyUHJvamVjdEZyb21DV0QoKTtcbiAgaWYgKCFwcm9qZWN0TmFtZSkge1xuICAgIHJldHVybjtcbiAgfVxuICBpZiAoZHJ5UnVuKSB7XG4gICAgd2FpdChcIlwiKS5zdGFydCgpLnN1Y2NlZWQoXG4gICAgICBgR3Vlc3NlZCBwcm9qZWN0IG5hbWUgJyR7cHJvamVjdE5hbWV9Jy5gLFxuICAgICk7XG4gICAgd2FpdCh7IHRleHQ6IFwiXCIsIGluZGVudDogMyB9KS5zdGFydCgpLmluZm8oXG4gICAgICBcIlRoaXMgaXMgYSBkcnkgcnVuLiBJbiBhIGxpdmUgcnVuIHRoZSBndWVzc2VkIG5hbWUgbWlnaHQgYmUgZGlmZmVyZW50IGlmIHRoaXMgb25lIGlzIGludmFsaWQgb3IgYWxyZWFkeSB1c2VkLlwiLFxuICAgICk7XG4gICAgcmV0dXJuIHByb2plY3ROYW1lO1xuICB9XG4gIGNvbnN0IG9yZyA9IG9yZ05hbWVcbiAgICA/IGF3YWl0IG9yZ2FuaXphdGlvbi5nZXRCeU5hbWVPckNyZWF0ZShhcGksIG9yZ05hbWUpXG4gICAgOiBudWxsO1xuICBmb3IgKDs7KSB7XG4gICAgbGV0IHNwaW5uZXI7XG4gICAgaWYgKHByb2plY3ROYW1lKSB7XG4gICAgICBzcGlubmVyID0gd2FpdChcbiAgICAgICAgYEd1ZXNzaW5nIHByb2plY3QgbmFtZSAnJHtwcm9qZWN0TmFtZX0nOiBjcmVhdGluZyBwcm9qZWN0Li4uYCxcbiAgICAgICkuc3RhcnQoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgc3Bpbm5lciA9IHdhaXQoXCJDcmVhdGluZyBuZXcgcHJvamVjdCB3aXRoIGEgcmFuZG9tIG5hbWUuLi5cIikuc3RhcnQoKTtcbiAgICB9XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHByb2plY3QgPSBhd2FpdCBhcGkuY3JlYXRlUHJvamVjdChwcm9qZWN0TmFtZSwgb3JnPy5pZCk7XG4gICAgICBpZiAocHJvamVjdE5hbWUpIHtcbiAgICAgICAgc3Bpbm5lci5zdWNjZWVkKFxuICAgICAgICAgIGBHdWVzc2VkIHByb2plY3QgbmFtZSAnJHtwcm9qZWN0Lm5hbWV9Jy5gLFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3Bpbm5lci5zdWNjZWVkKGBDcmVhdGVkIG5ldyBwcm9qZWN0ICcke3Byb2plY3QubmFtZX0nYCk7XG4gICAgICB9XG4gICAgICB3YWl0KHsgdGV4dDogXCJcIiwgaW5kZW50OiAzIH0pLnN0YXJ0KCkuaW5mbyhcbiAgICAgICAgYFlvdSBjYW4gYWx3YXlzIGNoYW5nZSB0aGUgcHJvamVjdCBuYW1lIHdpdGggJ2RlcGxveWN0bCBwcm9qZWN0cyByZW5hbWUgbmV3LW5hbWUnIG9yIGluICR7ZW5kcG9pbnQoKX0vcHJvamVjdHMvJHtwcm9qZWN0Lm5hbWV9L3NldHRpbmdzYCxcbiAgICAgICk7XG4gICAgICByZXR1cm4gcHJvamVjdC5uYW1lO1xuICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgIGlmIChlIGluc3RhbmNlb2YgQVBJRXJyb3IgJiYgZS5jb2RlID09IFwicHJvamVjdE5hbWVJblVzZVwiKSB7XG4gICAgICAgIHNwaW5uZXIuc3RvcCgpO1xuICAgICAgICBzcGlubmVyID0gd2FpdChcbiAgICAgICAgICBgR3Vlc3NpbmcgcHJvamVjdCBuYW1lICcke3Byb2plY3ROYW1lfSc6IHRoaXMgcHJvamVjdCBuYW1lIGlzIGFscmVhZHkgdXNlZC4gQ2hlY2tpbmcgb3duZXJzaGlwLi4uYCxcbiAgICAgICAgKS5zdGFydCgpO1xuICAgICAgICBjb25zdCBoYXNBY2Nlc3MgPSBwcm9qZWN0TmFtZSAmJlxuICAgICAgICAgIChhd2FpdCBhcGkuZ2V0UHJvamVjdChwcm9qZWN0TmFtZSkpICE9PSBudWxsO1xuICAgICAgICBpZiAoaGFzQWNjZXNzKSB7XG4gICAgICAgICAgc3Bpbm5lci5zdG9wKCk7XG4gICAgICAgICAgY29uc3QgY29uZmlybWF0aW9uID0gY29uZmlybShcbiAgICAgICAgICAgIGAke1xuICAgICAgICAgICAgICBtYWdlbnRhKFwiP1wiKVxuICAgICAgICAgICAgfSBHdWVzc2luZyBwcm9qZWN0IG5hbWUgJyR7cHJvamVjdE5hbWV9JzogeW91IGFscmVhZHkgb3duIHRoaXMgcHJvamVjdC4gU2hvdWxkIEkgZGVwbG95IHRvIGl0P2AsXG4gICAgICAgICAgKTtcbiAgICAgICAgICBpZiAoY29uZmlybWF0aW9uKSB7XG4gICAgICAgICAgICByZXR1cm4gcHJvamVjdE5hbWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHByb2plY3ROYW1lID0gYCR7cHJvamVjdE5hbWV9LSR7TWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogMTAwKX1gO1xuICAgICAgICBzcGlubmVyLnN0b3AoKTtcbiAgICAgIH0gZWxzZSBpZiAoZSBpbnN0YW5jZW9mIEFQSUVycm9yICYmIGUuY29kZSA9PSBcInNsdWdJbnZhbGlkXCIpIHtcbiAgICAgICAgLy8gRmFsbGJhY2sgdG8gcmFuZG9tIG5hbWUgZ2l2ZW4gYnkgdGhlIEFQSVxuICAgICAgICBwcm9qZWN0TmFtZSA9IHVuZGVmaW5lZDtcbiAgICAgICAgc3Bpbm5lci5zdG9wKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzcGlubmVyLmZhaWwoXG4gICAgICAgICAgYEd1ZXNzaW5nIHByb2plY3QgbmFtZSAnJHtwcm9qZWN0TmFtZX0nOiBDcmVhdGluZyBwcm9qZWN0Li4uYCxcbiAgICAgICAgKTtcbiAgICAgICAgZXJyb3IoZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGluZmVyUHJvamVjdEZyb21PcmlnaW5VcmwoKSB7XG4gIGxldCBvcmlnaW5VcmwgPSBhd2FpdCBnZXRPcmlnaW5VcmxVc2luZ0dpdENtZCgpO1xuICBpZiAoIW9yaWdpblVybCkge1xuICAgIG9yaWdpblVybCA9IGF3YWl0IGdldE9yaWdpblVybFVzaW5nRlMoKTtcbiAgfVxuICBpZiAoIW9yaWdpblVybCkge1xuICAgIHJldHVybjtcbiAgfVxuICBjb25zdCByZXN1bHQgPSBvcmlnaW5VcmwubWF0Y2goXG4gICAgL1s6XFwvXSsoPzxvcmc+W15cXC9dKylcXC8oPzxyZXBvPlteXFwvXSs/KSg/OlxcLmdpdCk/JC8sXG4gICk/Lmdyb3VwcztcbiAgaWYgKHJlc3VsdCkge1xuICAgIHJldHVybiBgJHtyZXN1bHQub3JnfS0ke3Jlc3VsdC5yZXBvfWA7XG4gIH1cbn1cblxuZnVuY3Rpb24gaW5mZXJQcm9qZWN0RnJvbUNXRCgpIHtcbiAgY29uc3QgcHJvamVjdE5hbWUgPSBiYXNlbmFtZShEZW5vLmN3ZCgpKVxuICAgIC50b0xvd2VyQ2FzZSgpXG4gICAgLnJlcGxhY2VBbGwoL1tcXHNfXS9nLCBcIi1cIilcbiAgICAucmVwbGFjZUFsbCgvW15hLXosQS1aLC1dL2csIFwiXCIpXG4gICAgLnNsaWNlKDAsIDI2KTtcbiAgaWYgKE5PTkFNRVMuZXZlcnkoKG4pID0+IG4gIT09IHByb2plY3ROYW1lKSkge1xuICAgIHJldHVybiBwcm9qZWN0TmFtZTtcbiAgfVxufVxuXG4vKiogVHJ5IGdldHRpbmcgdGhlIG9yaWdpbiByZW1vdGUgVVJMIHVzaW5nIHRoZSBnaXQgY29tbWFuZCAqL1xuYXN5bmMgZnVuY3Rpb24gZ2V0T3JpZ2luVXJsVXNpbmdHaXRDbWQoKTogUHJvbWlzZTxzdHJpbmcgfCB1bmRlZmluZWQ+IHtcbiAgdHJ5IHtcbiAgICBjb25zdCBjbWQgPSBhd2FpdCBuZXcgRGVuby5Db21tYW5kKFwiZ2l0XCIsIHtcbiAgICAgIGFyZ3M6IFtcInJlbW90ZVwiLCBcImdldC11cmxcIiwgXCJvcmlnaW5cIl0sXG4gICAgfSkub3V0cHV0KCk7XG4gICAgaWYgKGNtZC5zdGRvdXQubGVuZ3RoICE9PSAwKSB7XG4gICAgICByZXR1cm4gbmV3IFRleHREZWNvZGVyKCkuZGVjb2RlKGNtZC5zdGRvdXQpLnRyaW0oKTtcbiAgICB9XG4gIH0gY2F0Y2ggKF8pIHtcbiAgICByZXR1cm47XG4gIH1cbn1cblxuLyoqIFRyeSBnZXR0aW5nIHRoZSBvcmlnaW4gcmVtb3RlIFVSTCByZWFkaW5nIHRoZSAuZ2l0L2NvbmZpZyBmaWxlICovXG5hc3luYyBmdW5jdGlvbiBnZXRPcmlnaW5VcmxVc2luZ0ZTKCk6IFByb21pc2U8c3RyaW5nIHwgdW5kZWZpbmVkPiB7XG4gIC8vIFdlIGFzc3VtZSBjd2QgaXMgdGhlIHJvb3Qgb2YgdGhlIHJlcG8uIFdlIGZhdm9yIGZhbHNlLW5lZ2F0aXZlcyBvdmVyIGZhbHNlLXBvc2l0aXZlcywgYW5kIHRoaXNcbiAgLy8gaXMgYSBsYXN0LXJlc29ydCBmYWxsYmFjayBhbnl3YXlcbiAgdHJ5IHtcbiAgICBjb25zdCBjb25maWc6IHN0cmluZyA9IGF3YWl0IERlbm8ucmVhZFRleHRGaWxlKFwiLmdpdC9jb25maWdcIik7XG4gICAgY29uc3Qgb3JpZ2luU2VjdGlvblN0YXJ0ID0gY29uZmlnLmluZGV4T2YoJ1tyZW1vdGUgXCJvcmlnaW5cIl0nKTtcbiAgICBjb25zdCBvcmlnaW5TZWN0aW9uRW5kID0gY29uZmlnLmluZGV4T2YoXCJbXCIsIG9yaWdpblNlY3Rpb25TdGFydCArIDEpO1xuICAgIHJldHVybiBjb25maWcuc2xpY2Uob3JpZ2luU2VjdGlvblN0YXJ0LCBvcmlnaW5TZWN0aW9uRW5kKS5tYXRjaChcbiAgICAgIC91cmxcXHMqPVxccyooPzx1cmw+LispLyxcbiAgICApXG4gICAgICA/Lmdyb3Vwc1xuICAgICAgPy51cmxcbiAgICAgID8udHJpbSgpO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm47XG4gIH1cbn1cblxuY29uc3QgRU5UUllQT0lOVF9QQVRIUyA9IFtcIm1haW5cIiwgXCJpbmRleFwiLCBcInNyYy9tYWluXCIsIFwic3JjL2luZGV4XCJdO1xuY29uc3QgRU5UUllQT0lOVF9FWFRFTlNJT05TID0gW1widHNcIiwgXCJqc1wiLCBcInRzeFwiLCBcImpzeFwiXTtcblxuLyoqXG4gKiBJbmZlciB0aGUgZW50cnlwb2ludCBvZiB0aGUgcHJvamVjdFxuICpcbiAqIFRoZSBjdXJyZW50IGFsZ29yaXRobSBpbmZlcnMgdGhlIGVudHJ5cG9pbnQgaWYgb25lIGFuZCBvbmx5IG9uZSBvZiB0aGUgZm9sbG93aW5nXG4gKiBmaWxlcyBpcyBmb3VuZDpcbiAqIC0gbWFpbi5bdHN4fHRzfGpzeHxqc11cbiAqIC0gaW5kZXguW3RzeHx0c3xqc3h8anNdXG4gKiAtIHNyYy9tYWluLlt0c3h8dHN8anN4fGpzXVxuICogLSBzcmMvaW5kZXguW3RzeHx0c3xqc3h8anNdXG4gKi9cbmFzeW5jIGZ1bmN0aW9uIGluZmVyRW50cnlwb2ludCgpIHtcbiAgY29uc3QgY2FuZGlkYXRlcyA9IFtdO1xuICBmb3IgKGNvbnN0IHBhdGggb2YgRU5UUllQT0lOVF9QQVRIUykge1xuICAgIGZvciAoY29uc3QgZXh0ZW5zaW9uIG9mIEVOVFJZUE9JTlRfRVhURU5TSU9OUykge1xuICAgICAgY2FuZGlkYXRlcy5wdXNoKHByZXNlbnQoYCR7cGF0aH0uJHtleHRlbnNpb259YCkpO1xuICAgIH1cbiAgfVxuICBjb25zdCBjYW5kaWRhdGVzUHJlc2VudCA9IChhd2FpdCBQcm9taXNlLmFsbChjYW5kaWRhdGVzKSkuZmlsdGVyKChjKSA9PlxuICAgIGMgIT09IHVuZGVmaW5lZFxuICApO1xuICBpZiAoY2FuZGlkYXRlc1ByZXNlbnQubGVuZ3RoID09PSAxKSB7XG4gICAgcmV0dXJuIGNhbmRpZGF0ZXNQcmVzZW50WzBdO1xuICB9IGVsc2Uge1xuICAgIHJldHVybjtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwcmVzZW50KHBhdGg6IHN0cmluZyk6IFByb21pc2U8c3RyaW5nIHwgdW5kZWZpbmVkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgRGVuby5sc3RhdChwYXRoKTtcbiAgICByZXR1cm4gcGF0aDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuO1xuICB9XG59XG5cbmV4cG9ydCBkZWZhdWx0IGFzeW5jIGZ1bmN0aW9uIGluZmVyQ29uZmlnKFxuICBhcmdzOiBJbmZlcnJlZEFyZ3MgJiB7XG4gICAgdG9rZW4/OiBzdHJpbmc7XG4gICAgaGVscD86IGJvb2xlYW47XG4gICAgdmVyc2lvbj86IGJvb2xlYW47XG4gICAgXCJkcnktcnVuXCI/OiBib29sZWFuO1xuICAgIG9yZz86IHN0cmluZztcbiAgfSxcbikge1xuICBpZiAoYXJncy5oZWxwIHx8IGFyZ3MudmVyc2lvbikge1xuICAgIHJldHVybjtcbiAgfVxuICBjb25zdCBhcGkgPSBhcmdzLnRva2VuXG4gICAgPyBBUEkuZnJvbVRva2VuKGFyZ3MudG9rZW4pXG4gICAgOiBBUEkud2l0aFRva2VuUHJvdmlzaW9uZXIoVG9rZW5Qcm92aXNpb25lcik7XG4gIGlmIChhcmdzLnByb2plY3QgPT09IHVuZGVmaW5lZCkge1xuICAgIGFyZ3MucHJvamVjdCA9IGF3YWl0IGluZmVyUHJvamVjdChhcGksICEhYXJnc1tcImRyeS1ydW5cIl0sIGFyZ3Mub3JnKTtcbiAgfVxuXG4gIGlmIChhcmdzLmVudHJ5cG9pbnQgPT09IHVuZGVmaW5lZCkge1xuICAgIGFyZ3MuZW50cnlwb2ludCA9IGF3YWl0IGluZmVyRW50cnlwb2ludCgpO1xuICAgIGlmIChhcmdzLmVudHJ5cG9pbnQpIHtcbiAgICAgIHdhaXQoXCJcIikuc3RhcnQoKS53YXJuKFxuICAgICAgICBgTm8gZW50cnlwb2ludCBwcm92aWRlZCB3aXRoIGVpdGhlciB0aGUgLS1lbnRyeXBvaW50IGFyZyBvciBhIGNvbmZpZyBmaWxlLiBJJ3ZlIGd1ZXNzZWQgJyR7YXJncy5lbnRyeXBvaW50fScgZm9yIHlvdS5gLFxuICAgICAgKTtcbiAgICAgIHdhaXQoeyB0ZXh0OiBcIlwiLCBpbmRlbnQ6IDMgfSkuc3RhcnQoKS5pbmZvKFxuICAgICAgICBcIklzIHRoaXMgd3Jvbmc/IFBsZWFzZSBsZXQgdXMga25vdyBpbiBodHRwczovL2dpdGh1Yi5jb20vZGVub2xhbmQvZGVwbG95Y3RsL2lzc3Vlcy9uZXdcIixcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgaWYgKCFhcmdzLmluY2x1ZGUuc29tZSgoaSkgPT4gaS5pbmNsdWRlcyhcIm5vZGVfbW9kdWxlc1wiKSkpIHtcbiAgICBhcmdzLmV4Y2x1ZGUucHVzaChcIioqL25vZGVfbW9kdWxlc1wiKTtcbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLGtFQUFrRTtBQUVsRSxTQUFTLFFBQVEsRUFBRSxPQUFPLFFBQVEsZUFBZTtBQUNqRCxTQUFTLEdBQUcsRUFBRSxRQUFRLEVBQUUsUUFBUSxRQUFRLGlCQUFpQjtBQUN6RCxPQUFPLHNCQUFzQiwwQkFBMEI7QUFDdkQsU0FBUyxJQUFJLFFBQVEscUJBQXFCO0FBQzFDLFNBQVMsS0FBSyxRQUFRLGFBQWE7QUFDbkMsT0FBTyxrQkFBa0IsMEJBQTBCO0FBRW5ELE1BQU0sVUFBVTtFQUFDO0VBQU87RUFBTztFQUFRO0VBQVE7RUFBUztFQUFVO0NBQVM7QUFVM0U7Ozs7Ozs7Q0FPQyxHQUNELGVBQWUsYUFBYSxHQUFRLEVBQUUsTUFBZSxFQUFFLE9BQWdCO0VBQ3JFLEtBQUssSUFBSSxLQUFLLEdBQUcsSUFBSSxDQUNuQjtFQUVGLElBQUksY0FBYyxNQUFNLCtCQUErQjtFQUN2RCxJQUFJLENBQUMsYUFBYTtJQUNoQjtFQUNGO0VBQ0Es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