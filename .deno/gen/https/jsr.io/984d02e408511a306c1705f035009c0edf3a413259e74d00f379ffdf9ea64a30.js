#!/usr/bin/env -S deno run --allow-read --allow-write --allow-env --allow-net --allow-run --allow-sys --quiet
// Copyright 2021 Deno Land Inc. All rights reserved. MIT license.
import { semverGreaterThanOrEquals, semverParse, setColorEnabled } from "./deps.ts";
import { parseArgs } from "./src/args.ts";
import { error } from "./src/error.ts";
import deploySubcommand from "./src/subcommands/deploy.ts";
import upgradeSubcommand from "./src/subcommands/upgrade.ts";
import logsSubcommand from "./src/subcommands/logs.ts";
import topSubcommand from "./src/subcommands/top.ts";
import projectsSubcommand from "./src/subcommands/projects.ts";
import deploymentsSubcommand from "./src/subcommands/deployments.ts";
import apiSubcommand from "./src/subcommands/api.ts";
import { MINIMUM_DENO_VERSION, VERSION } from "./src/version.ts";
import { fetchReleases, getConfigPaths } from "./src/utils/info.ts";
import configFile from "./src/config_file.ts";
import inferConfig from "./src/config_inference.ts";
import { wait } from "./src/utils/spinner.ts";
import { isTerminal } from "./src/utils/mod.ts";
const help = `deployctl ${VERSION}
Command line tool for Deno Deploy.

SUBCOMMANDS:
    deploy      Deploy a script with static files to Deno Deploy
    projects    Manage projects
    deployments Manage deployments
    logs        View logs for the given project
    top         Monitor projects resource usage in real time
    upgrade     Upgrade deployctl to the given version (defaults to latest)
    api         Perform raw HTTP requests against the Deploy API 

For more detailed help on each subcommand, use:

    deployctl <SUBCOMMAND> -h
`;
if (!semverGreaterThanOrEquals(semverParse(Deno.version.deno), semverParse(MINIMUM_DENO_VERSION))) {
  error(`The Deno version you are using is too old. Please update to Deno ${MINIMUM_DENO_VERSION} or later. To do this run \`deno upgrade\`.`);
}
const args = parseArgs(Deno.args);
setColoring(args);
if (isTerminal(Deno.stdin)) {
  let latestVersion;
  // Get the path to the update information json file.
  const { updatePath } = getConfigPaths();
  // Try to read the json file.
  const updateInfoJson = await Deno.readTextFile(updatePath).catch((error)=>{
    if (error.name == "NotFound") return null;
    console.error(error);
  });
  if (updateInfoJson) {
    const updateInfo = JSON.parse(updateInfoJson);
    const moreThanADay = Math.abs(Date.now() - updateInfo.lastFetched) > 24 * 60 * 60 * 1000;
    // Fetch the latest release if it has been more than a day since the last
    // time the information about new version is fetched.
    if (moreThanADay) {
      fetchReleases();
    } else {
      latestVersion = updateInfo.latest;
    }
  } else {
    fetchReleases();
  }
  // If latestVersion is set we need to inform the user about a new release.
  if (latestVersion && !semverGreaterThanOrEquals(semverParse(VERSION), semverParse(latestVersion.toString()))) {
    console.error([
      `A new release of deployctl is available: ${VERSION} -> ${latestVersion}`,
      "To upgrade, run `deployctl upgrade`",
      `https://github.com/denoland/deployctl/releases/tag/${latestVersion}\n`
    ].join("\n"));
  }
}
const subcommand = args._.shift();
switch(subcommand){
  case "deploy":
    await setDefaultsFromConfigFile(args);
    await inferConfig(args);
    await deploySubcommand(args);
    break;
  case "upgrade":
    await setDefaultsFromConfigFile(args);
    await upgradeSubcommand(args);
    break;
  case "logs":
    await setDefaultsFromConfigFile(args);
    await logsSubcommand(args);
    break;
  case "top":
    await setDefaultsFromConfigFile(args);
    await topSubcommand(args);
    break;
  case "projects":
    await setDefaultsFromConfigFile(args);
    await projectsSubcommand(args);
    break;
  case "deployments":
    await setDefaultsFromConfigFile(args);
    await deploymentsSubcommand(args);
    break;
  case "api":
    await apiSubcommand(args);
    break;
  default:
    if (args.version) {
      console.log(`deployctl ${VERSION}`);
      Deno.exit(0);
    }
    if (args.help) {
      console.log(help);
      Deno.exit(0);
    }
    console.error(help);
    Deno.exit(1);
}
async function setDefaultsFromConfigFile(args) {
  const loadFileConfig = !args.version && !args.help;
  if (loadFileConfig) {
    const config = await configFile.read(args.config ?? configFile.cwdOrAncestors());
    if (config === null && args.config !== undefined && !args["save-config"]) {
      error(`Could not find or read the config file '${args.config}'. Use --save-config to create it.`);
    }
    if (config !== null) {
      wait("").start().info(`Using config file '${config.path()}'`);
      config.useAsDefaultFor(args);
      // Set the effective config path for the rest of the execution
      args.config = config.path();
    }
  }
}
function setColoring(args) {
  switch(args.color){
    case "auto":
      setAutoColoring();
      break;
    case "always":
      setColorEnabled(true);
      break;
    case "never":
      setColorEnabled(false);
      break;
    default:
      wait("").start().warn(`'${args.color}' value for the --color option is not valid. Valid values are 'auto', 'always' and 'never'. Defaulting to 'auto'`);
      setAutoColoring();
  }
}
function setAutoColoring() {
  if (isTerminal(Deno.stdout)) {
    setColorEnabled(true);
  } else {
    setColorEnabled(false);
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvZGVwbG95Y3RsLnRzIl0sInNvdXJjZXNDb250ZW50IjpbIiMhL3Vzci9iaW4vZW52IC1TIGRlbm8gcnVuIC0tYWxsb3ctcmVhZCAtLWFsbG93LXdyaXRlIC0tYWxsb3ctZW52IC0tYWxsb3ctbmV0IC0tYWxsb3ctcnVuIC0tYWxsb3ctc3lzIC0tcXVpZXRcblxuLy8gQ29weXJpZ2h0IDIwMjEgRGVubyBMYW5kIEluYy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gTUlUIGxpY2Vuc2UuXG5cbmltcG9ydCB7XG4gIHNlbXZlckdyZWF0ZXJUaGFuT3JFcXVhbHMsXG4gIHNlbXZlclBhcnNlLFxuICBzZXRDb2xvckVuYWJsZWQsXG59IGZyb20gXCIuL2RlcHMudHNcIjtcbmltcG9ydCB7IEFyZ3MsIHBhcnNlQXJncyB9IGZyb20gXCIuL3NyYy9hcmdzLnRzXCI7XG5pbXBvcnQgeyBlcnJvciB9IGZyb20gXCIuL3NyYy9lcnJvci50c1wiO1xuaW1wb3J0IGRlcGxveVN1YmNvbW1hbmQgZnJvbSBcIi4vc3JjL3N1YmNvbW1hbmRzL2RlcGxveS50c1wiO1xuaW1wb3J0IHVwZ3JhZGVTdWJjb21tYW5kIGZyb20gXCIuL3NyYy9zdWJjb21tYW5kcy91cGdyYWRlLnRzXCI7XG5pbXBvcnQgbG9nc1N1YmNvbW1hbmQgZnJvbSBcIi4vc3JjL3N1YmNvbW1hbmRzL2xvZ3MudHNcIjtcbmltcG9ydCB0b3BTdWJjb21tYW5kIGZyb20gXCIuL3NyYy9zdWJjb21tYW5kcy90b3AudHNcIjtcbmltcG9ydCBwcm9qZWN0c1N1YmNvbW1hbmQgZnJvbSBcIi4vc3JjL3N1YmNvbW1hbmRzL3Byb2plY3RzLnRzXCI7XG5pbXBvcnQgZGVwbG95bWVudHNTdWJjb21tYW5kIGZyb20gXCIuL3NyYy9zdWJjb21tYW5kcy9kZXBsb3ltZW50cy50c1wiO1xuaW1wb3J0IGFwaVN1YmNvbW1hbmQgZnJvbSBcIi4vc3JjL3N1YmNvbW1hbmRzL2FwaS50c1wiO1xuaW1wb3J0IHsgTUlOSU1VTV9ERU5PX1ZFUlNJT04sIFZFUlNJT04gfSBmcm9tIFwiLi9zcmMvdmVyc2lvbi50c1wiO1xuaW1wb3J0IHsgZmV0Y2hSZWxlYXNlcywgZ2V0Q29uZmlnUGF0aHMgfSBmcm9tIFwiLi9zcmMvdXRpbHMvaW5mby50c1wiO1xuaW1wb3J0IGNvbmZpZ0ZpbGUgZnJvbSBcIi4vc3JjL2NvbmZpZ19maWxlLnRzXCI7XG5pbXBvcnQgaW5mZXJDb25maWcgZnJvbSBcIi4vc3JjL2NvbmZpZ19pbmZlcmVuY2UudHNcIjtcbmltcG9ydCB7IHdhaXQgfSBmcm9tIFwiLi9zcmMvdXRpbHMvc3Bpbm5lci50c1wiO1xuaW1wb3J0IHsgaXNUZXJtaW5hbCB9IGZyb20gXCIuL3NyYy91dGlscy9tb2QudHNcIjtcblxuY29uc3QgaGVscCA9IGBkZXBsb3ljdGwgJHtWRVJTSU9OfVxuQ29tbWFuZCBsaW5lIHRvb2wgZm9yIERlbm8gRGVwbG95LlxuXG5TVUJDT01NQU5EUzpcbiAgICBkZXBsb3kgICAgICBEZXBsb3kgYSBzY3JpcHQgd2l0aCBzdGF0aWMgZmlsZXMgdG8gRGVubyBEZXBsb3lcbiAgICBwcm9qZWN0cyAgICBNYW5hZ2UgcHJvamVjdHNcbiAgICBkZXBsb3ltZW50cyBNYW5hZ2UgZGVwbG95bWVudHNcbiAgICBsb2dzICAgICAgICBWaWV3IGxvZ3MgZm9yIHRoZSBnaXZlbiBwcm9qZWN0XG4gICAgdG9wICAgICAgICAgTW9uaXRvciBwcm9qZWN0cyByZXNvdXJjZSB1c2FnZSBpbiByZWFsIHRpbWVcbiAgICB1cGdyYWRlICAgICBVcGdyYWRlIGRlcGxveWN0bCB0byB0aGUgZ2l2ZW4gdmVyc2lvbiAoZGVmYXVsdHMgdG8gbGF0ZXN0KVxuICAgIGFwaSAgICAgICAgIFBlcmZvcm0gcmF3IEhUVFAgcmVxdWVzdHMgYWdhaW5zdCB0aGUgRGVwbG95IEFQSSBcblxuRm9yIG1vcmUgZGV0YWlsZWQgaGVscCBvbiBlYWNoIHN1YmNvbW1hbmQsIHVzZTpcblxuICAgIGRlcGxveWN0bCA8U1VCQ09NTUFORD4gLWhcbmA7XG5cbmlmIChcbiAgIXNlbXZlckdyZWF0ZXJUaGFuT3JFcXVhbHMoXG4gICAgc2VtdmVyUGFyc2UoRGVuby52ZXJzaW9uLmRlbm8pLFxuICAgIHNlbXZlclBhcnNlKE1JTklNVU1fREVOT19WRVJTSU9OKSxcbiAgKVxuKSB7XG4gIGVycm9yKFxuICAgIGBUaGUgRGVubyB2ZXJzaW9uIHlvdSBhcmUgdXNpbmcgaXMgdG9vIG9sZC4gUGxlYXNlIHVwZGF0ZSB0byBEZW5vICR7TUlOSU1VTV9ERU5PX1ZFUlNJT059IG9yIGxhdGVyLiBUbyBkbyB0aGlzIHJ1biBcXGBkZW5vIHVwZ3JhZGVcXGAuYCxcbiAgKTtcbn1cblxuY29uc3QgYXJncyA9IHBhcnNlQXJncyhEZW5vLmFyZ3MpO1xuXG5zZXRDb2xvcmluZyhhcmdzKTtcblxuaWYgKGlzVGVybWluYWwoRGVuby5zdGRpbikpIHtcbiAgbGV0IGxhdGVzdFZlcnNpb247XG4gIC8vIEdldCB0aGUgcGF0aCB0byB0aGUgdXBkYXRlIGluZm9ybWF0aW9uIGpzb24gZmlsZS5cbiAgY29uc3QgeyB1cGRhdGVQYXRoIH0gPSBnZXRDb25maWdQYXRocygpO1xuICAvLyBUcnkgdG8gcmVhZCB0aGUganNvbiBmaWxlLlxuICBjb25zdCB1cGRhdGVJbmZvSnNvbiA9IGF3YWl0IERlbm8ucmVhZFRleHRGaWxlKHVwZGF0ZVBhdGgpLmNhdGNoKChlcnJvcikgPT4ge1xuICAgIGlmIChlcnJvci5uYW1lID09IFwiTm90Rm91bmRcIikgcmV0dXJuIG51bGw7XG4gICAgY29uc29sZS5lcnJvcihlcnJvcik7XG4gIH0pO1xuICBpZiAodXBkYXRlSW5mb0pzb24pIHtcbiAgICBjb25zdCB1cGRhdGVJbmZvID0gSlNPTi5wYXJzZSh1cGRhdGVJbmZvSnNvbikgYXMge1xuICAgICAgbGFzdEZldGNoZWQ6IG51bWJlcjtcbiAgICAgIGxhdGVzdDogbnVtYmVyO1xuICAgIH07XG4gICAgY29uc3QgbW9yZVRoYW5BRGF5ID1cbiAgICAgIE1hdGguYWJzKERhdGUubm93KCkgLSB1cGRhdGVJbmZvLmxhc3RGZXRjaGVkKSA+IDI0ICogNjAgKiA2MCAqIDEwMDA7XG4gICAgLy8gRmV0Y2ggdGhlIGxhdGVzdCByZWxlYXNlIGlmIGl0IGhhcyBiZWVuIG1vcmUgdGhhbiBhIGRheSBzaW5jZSB0aGUgbGFzdFxuICAgIC8vIHRpbWUgdGhlIGluZm9ybWF0aW9uIGFib3V0IG5ldyB2ZXJzaW9uIGlzIGZldGNoZWQuXG4gICAgaWYgKG1vcmVUaGFuQURheSkge1xuICAgICAgZmV0Y2hSZWxlYXNlcygpO1xuICAgIH0gZWxzZSB7XG4gICAgICBsYXRlc3RWZXJzaW9uID0gdXBkYXRlSW5mby5sYXRlc3Q7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZldGNoUmVsZWFzZXMoKTtcbiAgfVxuXG4gIC8vIElmIGxhdGVzdFZlcnNpb24gaXMgc2V0IHdlIG5lZWQgdG8gaW5mb3JtIHRoZSB1c2VyIGFib3V0IGEgbmV3IHJlbGVhc2UuXG4gIGlmIChcbiAgICBsYXRlc3RWZXJzaW9uICYmXG4gICAgIShzZW12ZXJHcmVhdGVyVGhhbk9yRXF1YWxzKFxuICAgICAgc2VtdmVyUGFyc2UoVkVSU0lPTiksXG4gICAgICBzZW12ZXJQYXJzZShsYXRlc3RWZXJzaW9uLnRvU3RyaW5nKCkpLFxuICAgICkpXG4gICkge1xuICAgIGNvbnNvbGUuZXJyb3IoXG4gICAgICBbXG4gICAgICAgIGBBIG5ldyByZWxlYXNlIG9mIGRlcGxveWN0bCBpcyBhdmFpbGFibGU6ICR7VkVSU0lPTn0gLT4gJHtsYXRlc3RWZXJzaW9ufWAsXG4gICAgICAgIFwiVG8gdXBncmFkZSwgcnVuIGBkZXBsb3ljdGwgdXBncmFkZWBcIixcbiAgICAgICAgYGh0dHBzOi8vZ2l0aHViLmNvbS9kZW5vbGFuZC9kZXBsb3ljdGwvcmVsZWFzZXMvdGFnLyR7bGF0ZXN0VmVyc2lvbn1cXG5gLFxuICAgICAgXS5qb2luKFwiXFxuXCIpLFxuICAgICk7XG4gIH1cbn1cblxuY29uc3Qgc3ViY29tbWFuZCA9IGFyZ3MuXy5zaGlmdCgpO1xuc3dpdGNoIChzdWJjb21tYW5kKSB7XG4gIGNhc2UgXCJkZXBsb3lcIjpcbiAgICBhd2FpdCBzZXREZWZhdWx0c0Zyb21Db25maWdGaWxlKGFyZ3MpO1xuICAgIGF3YWl0IGluZmVyQ29uZmlnKGFyZ3MpO1xuICAgIGF3YWl0IGRlcGxveVN1YmNvbW1hbmQoYXJncyk7XG4gICAgYnJlYWs7XG4gIGNhc2UgXCJ1cGdyYWRlXCI6XG4gICAgYXdhaXQgc2V0RGVmYXVsdHNGcm9tQ29uZmlnRmlsZShhcmdzKTtcbiAgICBhd2FpdCB1cGdyYWRlU3ViY29tbWFuZChhcmdzKTtcbiAgICBicmVhaztcbiAgY2FzZSBcImxvZ3NcIjpcbiAgICBhd2FpdCBzZXREZWZhdWx0c0Zyb21Db25maWdGaWxlKGFyZ3MpO1xuICAgIGF3YWl0IGxvZ3NTdWJjb21tYW5kKGFyZ3MpO1xuICAgIGJyZWFrO1xuICBjYXNlIFwidG9wXCI6XG4gICAgYXdhaXQgc2V0RGVmYXVsdHNGcm9tQ29uZmlnRmlsZShhcmdzKTtcbiAgICBhd2FpdCB0b3BTdWJjb21tYW5kKGFyZ3MpO1xuICAgIGJyZWFrO1xuICBjYXNlIFwicHJvamVjdHNcIjpcbiAgICBhd2FpdCBzZXREZWZhdWx0c0Zyb21Db25maWdGaWxlKGFyZ3MpO1xuICAgIGF3YWl0IHByb2plY3RzU3ViY29tbWFuZChhcmdzKTtcbiAgICBicmVhaztcbiAgY2FzZSBcImRlcGxveW1lbnRzXCI6XG4gICAgYXdhaXQgc2V0RGVmYXVsdHNGcm9tQ29uZmlnRmlsZShhcmdzKTtcbiAgICBhd2FpdCBkZXBsb3ltZW50c1N1YmNvbW1hbmQoYXJncyk7XG4gICAgYnJlYWs7XG4gIGNhc2UgXCJhcGlcIjpcbiAgICBhd2FpdCBhcGlTdWJjb21tYW5kKGFyZ3MpO1xuICAgIGJyZWFrO1xuICBkZWZhdWx0OlxuICAgIGlmIChhcmdzLnZlcnNpb24pIHtcbiAgICAgIGNvbnNvbGUubG9nKGBkZXBsb3ljdGwgJHtWRVJTSU9OfWApO1xuICAgICAgRGVuby5leGl0KDApO1xuICAgIH1cbiAgICBpZiAoYXJncy5oZWxwKSB7XG4gICAgICBjb25zb2xlLmxvZyhoZWxwKTtcbiAgICAgIERlbm8uZXhpdCgwKTtcbiAgICB9XG4gICAgY29uc29sZS5lcnJvcihoZWxwKTtcbiAgICBEZW5vLmV4aXQoMSk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHNldERlZmF1bHRzRnJvbUNvbmZpZ0ZpbGUoYXJnczogQXJncykge1xuICBjb25zdCBsb2FkRmlsZUNvbmZpZyA9ICFhcmdzLnZlcnNpb24gJiYgIWFyZ3MuaGVscDtcbiAgaWYgKGxvYWRGaWxlQ29uZmlnKSB7XG4gICAgY29uc3QgY29uZmlnID0gYXdhaXQgY29uZmlnRmlsZS5yZWFkKFxuICAgICAgYXJncy5jb25maWcgPz8gY29uZmlnRmlsZS5jd2RPckFuY2VzdG9ycygpLFxuICAgICk7XG4gICAgaWYgKGNvbmZpZyA9PT0gbnVsbCAmJiBhcmdzLmNvbmZpZyAhPT0gdW5kZWZpbmVkICYmICFhcmdzW1wic2F2ZS1jb25maWdcIl0pIHtcbiAgICAgIGVycm9yKFxuICAgICAgICBgQ291bGQgbm90IGZpbmQgb3IgcmVhZCB0aGUgY29uZmlnIGZpbGUgJyR7YXJncy5jb25maWd9Jy4gVXNlIC0tc2F2ZS1jb25maWcgdG8gY3JlYXRlIGl0LmAsXG4gICAgICApO1xuICAgIH1cbiAgICBpZiAoY29uZmlnICE9PSBudWxsKSB7XG4gICAgICB3YWl0KFwiXCIpLnN0YXJ0KCkuaW5mbyhgVXNpbmcgY29uZmlnIGZpbGUgJyR7Y29uZmlnLnBhdGgoKX0nYCk7XG4gICAgICBjb25maWcudXNlQXNEZWZhdWx0Rm9yKGFyZ3MpO1xuICAgICAgLy8gU2V0IHRoZSBlZmZlY3RpdmUgY29uZmlnIHBhdGggZm9yIHRoZSByZXN0IG9mIHRoZSBleGVjdXRpb25cbiAgICAgIGFyZ3MuY29uZmlnID0gY29uZmlnLnBhdGgoKTtcbiAgICB9XG4gIH1cbn1cblxuZnVuY3Rpb24gc2V0Q29sb3JpbmcoYXJnczogQXJncykge1xuICBzd2l0Y2ggKGFyZ3MuY29sb3IpIHtcbiAgICBjYXNlIFwiYXV0b1wiOlxuICAgICAgc2V0QXV0b0NvbG9yaW5nKCk7XG4gICAgICBicmVhaztcbiAgICBjYXNlIFwiYWx3YXlzXCI6XG4gICAgICBzZXRDb2xvckVuYWJsZWQodHJ1ZSk7XG4gICAgICBicmVhaztcbiAgICBjYXNlIFwibmV2ZXJcIjpcbiAgICAgIHNldENvbG9yRW5hYmxlZChmYWxzZSk7XG4gICAgICBicmVhaztcbiAgICBkZWZhdWx0OlxuICAgICAgd2FpdChcIlwiKS5zdGFydCgpLndhcm4oXG4gICAgICAgIGAnJHthcmdzLmNvbG9yfScgdmFsdWUgZm9yIHRoZSAtLWNvbG9yIG9wdGlvbiBpcyBub3QgdmFsaWQuIFZhbGlkIHZhbHVlcyBhcmUgJ2F1dG8nLCAnYWx3YXlzJyBhbmQgJ25ldmVyJy4gRGVmYXVsdGluZyB0byAnYXV0bydgLFxuICAgICAgKTtcbiAgICAgIHNldEF1dG9Db2xvcmluZygpO1xuICB9XG59XG5cbmZ1bmN0aW9uIHNldEF1dG9Db2xvcmluZygpIHtcbiAgaWYgKGlzVGVybWluYWwoRGVuby5zdGRvdXQpKSB7XG4gICAgc2V0Q29sb3JFbmFibGVkKHRydWUpO1xuICB9IGVsc2Uge1xuICAgIHNldENvbG9yRW5hYmxlZChmYWxzZSk7XG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiO0FBRUEsa0VBQWtFO0FBRWxFLFNBQ0UseUJBQXlCLEVBQ3pCLFdBQVcsRUFDWCxlQUFlLFFBQ1YsWUFBWTtBQUNuQixTQUFlLFNBQVMsUUFBUSxnQkFBZ0I7QUFDaEQsU0FBUyxLQUFLLFFBQVEsaUJBQWlCO0FBQ3ZDLE9BQU8sc0JBQXNCLDhCQUE4QjtBQUMzRCxPQUFPLHVCQUF1QiwrQkFBK0I7QUFDN0QsT0FBTyxvQkFBb0IsNEJBQTRCO0FBQ3ZELE9BQU8sbUJBQW1CLDJCQUEyQjtBQUNyRCxPQUFPLHdCQUF3QixnQ0FBZ0M7QUFDL0QsT0FBTywyQkFBMkIsbUNBQW1DO0FBQ3JFLE9BQU8sbUJBQW1CLDJCQUEyQjtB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