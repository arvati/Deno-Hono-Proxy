// Copyright 2021 Deno Land Inc. All rights reserved. MIT license.
import { wait } from "./../utils/spinner.ts";
import { error } from "./../error.ts";
import { API, APIError } from "./../utils/api.ts";
import TokenProvisioner from "./../utils/access_token.ts";
const help = `deployctl logs
View logs for the given project. It supports both live logs where the logs are streamed to the console as they are
generated, and query persisted logs where the logs generated in the past are fetched.

To show the live logs of a project's latest deployment:
  deployctl logs --project=helloworld
  deployctl logs helloworld

To show the live logs of a particular deployment:
  deployctl logs --project=helloworld --deployment=1234567890ab

To show the live error & info level logs of the production deployment generated in particular regions:
  deployctl logs --project=helloworld --prod --levels=error,info --regions=region1,region2

To show the logs generated within the past two hours, up until 30 minutes ago, and containing the word "foo":
  [Linux]
  deployctl logs --project=helloworld --since=$(date -Iseconds --date='2 hours ago') --until=$(date -Iseconds --date='30 minutes ago') --grep=foo
  [macOS]
  deployctl logs --project=helloworld --since=$(date -Iseconds -v-2H) --until=$(date -Iseconds -v-30M) --grep=foo

USAGE:
    deployctl logs [OPTIONS] [<PROJECT>]

OPTIONS:
        --deployment=<DEPLOYMENT_ID>  The id of the deployment you want to get the logs (defaults to latest deployment)
        --prod                        Select the production deployment
    -p, --project=NAME                The project you want to get the logs
        --token=TOKEN                 The API token to use (defaults to DENO_DEPLOY_TOKEN env var)
        --since=<DATETIME>            The start time of the logs you want to get. RFC3339 format (e.g. 2023-07-17T06:10:38+09:00) is supported.
                                      NOTE: Logs generated over 24 hours ago are not available
        --until=<DATETIME>            The end time of the logs you want to get. RFC3339 format (e.g. 2023-07-17T06:10:38+09:00) is supported.
        --grep=<WORD>                 Filter logs by a word
                                      Multiple words can be specified for AND search. For example, "--grep=foo --grep=bar" will match logs containing both "foo" and "bar"
        --levels=<LEVELS>             Filter logs by log levels (defaults to all log levels)
                                      Mutliple levels can be specified, e.g. --levels=info,error
        --regions=<REGIONS>           Filter logs by regions (defaults to all regions)
                                      Multiple regions can be specified, e.g. --regions=region1,region2
        --limit=<LIMIT>               Limit the number of logs to return (defualts to 100)
                                      This flag is effective only when --since and/or --until is specified
`;
export default async function(args) {
  const logSubcommandArgs = parseArgsForLogSubcommand(args);
  if (logSubcommandArgs.help) {
    console.log(help);
    Deno.exit(0);
  }
  if (logSubcommandArgs.project === null) {
    console.error(help);
    error("Missing project ID.");
  }
  if (args._.length > 1) {
    console.error(help);
    error("Too many positional arguments given.");
  }
  if (logSubcommandArgs.prod && logSubcommandArgs.deployment) {
    error("You can't select a deployment and choose production flag at the same time");
  }
  if (logSubcommandArgs.since !== null && logSubcommandArgs.until !== null && logSubcommandArgs.since >= logSubcommandArgs.until) {
    error("--since must be earlier than --until");
  }
  const api = logSubcommandArgs.token ? API.fromToken(logSubcommandArgs.token) : API.withTokenProvisioner(TokenProvisioner);
  const { regionCodes } = await api.getMetadata();
  if (logSubcommandArgs.regions !== null) {
    const invalidRegions = getInvalidRegions(logSubcommandArgs.regions, regionCodes);
    if (invalidRegions.length > 0) {
      invalidRegionError(invalidRegions, regionCodes);
    }
  }
  const liveLogMode = logSubcommandArgs.since === null && logSubcommandArgs.until === null;
  if (liveLogMode) {
    await liveLogs(api, {
      prod: logSubcommandArgs.prod,
      deploymentId: logSubcommandArgs.deployment,
      projectId: logSubcommandArgs.project,
      grep: logSubcommandArgs.grep,
      levels: logSubcommandArgs.levels,
      regions: logSubcommandArgs.regions
    });
  } else {
    await queryLogs(api, {
      prod: logSubcommandArgs.prod,
      deploymentId: logSubcommandArgs.deployment,
      projectId: logSubcommandArgs.project,
      grep: logSubcommandArgs.grep,
      levels: logSubcommandArgs.levels,
      regions: logSubcommandArgs.regions,
      since: logSubcommandArgs.since,
      until: logSubcommandArgs.until,
      limit: logSubcommandArgs.limit
    });
  }
}
function getInvalidRegions(specifiedRegions, availableRegions) {
  const invalidRegions = [];
  for (const r of specifiedRegions){
    if (!availableRegions.includes(r)) {
      invalidRegions.push(r);
    }
  }
  return invalidRegions;
}
function invalidRegionError(invalidRegions, availableRegions) {
  const invalid = `--regions contains invalid region(s): ${invalidRegions.join(", ")}`;
  const availableRegionsList = availableRegions.map((r)=>`- ${r}`).join("\n");
  const available = `HINT: Available regions are:\n${availableRegionsList}`;
  error(`${invalid}\n${available}`);
}
export function parseArgsForLogSubcommand(args) {
  const DEFAULT_LIMIT = 100;
  const limit = args.limit ? parseInt(args.limit) : DEFAULT_LIMIT;
  let since = null;
  if (args.since !== undefined) {
    since = new Date(args.since);
    if (Number.isNaN(since.valueOf())) {
      console.error(help);
      error("Invalid format found in --since");
    }
  }
  let until = null;
  if (args.until !== undefined) {
    until = new Date(args.until);
    if (Number.isNaN(until.valueOf())) {
      console.error(help);
      error("Invalid format found in --until");
    }
  }
  let logLevels = null;
  if (args.levels !== undefined) {
    logLevels = args.levels.split(",");
  }
  let regions = null;
  if (args.regions !== undefined) {
    regions = args.regions.split(",");
  }
  let project = null;
  if (args.project !== undefined) {
    project = args.project;
  } else if (typeof args._[0] === "string") {
    project = args._[0];
  }
  return {
    help: !!args.help,
    prod: !!args.prod,
    token: args.token ? String(args.token) : null,
    deployment: args.deployment ? String(args.deployment) : null,
    project,
    since,
    until,
    grep: args.grep,
    levels: logLevels,
    regions,
    limit: Number.isNaN(limit) ? DEFAULT_LIMIT : limit
  };
}
async function fetchProjectInfo(api, projectId, onFailure) {
  const project = await api.getProject(projectId);
  if (project === null) {
    onFailure("Project not found.");
  }
  const projectDeployments = await api.listDeployments(projectId);
  if (projectDeployments === null) {
    onFailure("Project not found.");
  }
  return project;
}
async function liveLogs(api, opts) {
  const projectSpinner = wait("Fetching project information...").start();
  const project = await fetchProjectInfo(api, opts.projectId, (msg)=>{
    projectSpinner.fail(msg);
    Deno.exit(1);
  });
  if (opts.prod) {
    if (!project.hasProductionDeployment) {
      projectSpinner.fail("This project doesn't have a production deployment");
      Deno.exit(1);
    }
    opts.deploymentId = project.productionDeployment?.id ?? null;
  }
  projectSpinner.succeed(`Project: ${project.name}`);
  const logs = opts.deploymentId ? await api.getLogs(opts.projectId, opts.deploymentId) : await api.getLogs(opts.projectId, "latest");
  if (logs === null) {
    projectSpinner.fail("Project not found.");
    Deno.exit(1);
  }
  try {
    for await (const log of logs){
      if (log.type === "ready" || log.type === "ping") {
        continue;
      }
      if (opts.grep.some((word)=>!log.message.includes(word))) {
        continue;
      }
      if (opts.levels !== null && !opts.levels.includes(log.level)) {
        continue;
      }
      if (opts.regions !== null && !opts.regions.includes(log.region)) {
        continue;
      }
      printLog(log.level, log.time, log.region, log.message);
    }
  } catch (err) {
    if (err instanceof APIError) {
      error(err.toString());
    }
  } finally{
    console.log("%cconnection closed", "color: red");
  }
}
async function queryLogs(api, opts) {
  const projectSpinner = wait("Fetching project information...").start();
  const project = await fetchProjectInfo(api, opts.projectId, (msg)=>{
    projectSpinner.fail(msg);
    Deno.exit(1);
  });
  if (opts.prod) {
    if (!project.hasProductionDeployment) {
      projectSpinner.fail("This project doesn't have a production deployment");
      Deno.exit(1);
    }
    opts.deploymentId = project.productionDeployment?.id ?? null;
  }
  projectSpinner.succeed(`Project: ${project.name}`);
  const logSpinner = wait("Fetching logs...").start();
  try {
    const { logs } = await api.queryLogs(opts.projectId, opts.deploymentId ?? "latest", {
      regions: opts.regions ?? undefined,
      levels: opts.levels ?? undefined,
      since: opts.since?.toISOString(),
      until: opts.until?.toISOString(),
      q: opts.grep.length > 0 ? opts.grep : undefined,
      limit: opts.limit
    });
    if (logs.length === 0) {
      logSpinner.fail("No logs found matching the provided condition");
      return;
    }
    logSpinner.succeed(`Found ${logs.length} logs`);
    for (const log of logs){
      printLog(log.level, log.timestamp, log.region, log.message);
    }
  } catch (err) {
    logSpinner.fail("Failed to fetch logs");
    if (err instanceof APIError) {
      error(err.toString());
    } else {
      throw err;
    }
  }
}
function printLog(logLevel, timestamp, region, message) {
  const color = getLogColor(logLevel);
  console.log(`%c${timestamp}   %c${region}%c ${message.trim()}`, "color: aquamarine", "background-color: grey", `color: ${color}`);
}
function getLogColor(logLevel) {
  switch(logLevel){
    case "debug":
      {
        return "grey";
      }
    case "error":
      {
        return "red";
      }
    case "info":
      {
        return "blue";
      }
    default:
      {
        return "initial";
      }
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3N1YmNvbW1hbmRzL2xvZ3MudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gQ29weXJpZ2h0IDIwMjEgRGVubyBMYW5kIEluYy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gTUlUIGxpY2Vuc2UuXG5cbmltcG9ydCB0eXBlIHsgQXJncyB9IGZyb20gXCIuLy4uL2FyZ3MudHNcIjtcbmltcG9ydCB7IHdhaXQgfSBmcm9tIFwiLi8uLi91dGlscy9zcGlubmVyLnRzXCI7XG5pbXBvcnQgeyBlcnJvciB9IGZyb20gXCIuLy4uL2Vycm9yLnRzXCI7XG5pbXBvcnQgeyBBUEksIEFQSUVycm9yIH0gZnJvbSBcIi4vLi4vdXRpbHMvYXBpLnRzXCI7XG5pbXBvcnQgdHlwZSB7IFByb2plY3QgfSBmcm9tIFwiLi8uLi91dGlscy9hcGlfdHlwZXMudHNcIjtcbmltcG9ydCBUb2tlblByb3Zpc2lvbmVyIGZyb20gXCIuLy4uL3V0aWxzL2FjY2Vzc190b2tlbi50c1wiO1xuXG5jb25zdCBoZWxwID0gYGRlcGxveWN0bCBsb2dzXG5WaWV3IGxvZ3MgZm9yIHRoZSBnaXZlbiBwcm9qZWN0LiBJdCBzdXBwb3J0cyBib3RoIGxpdmUgbG9ncyB3aGVyZSB0aGUgbG9ncyBhcmUgc3RyZWFtZWQgdG8gdGhlIGNvbnNvbGUgYXMgdGhleSBhcmVcbmdlbmVyYXRlZCwgYW5kIHF1ZXJ5IHBlcnNpc3RlZCBsb2dzIHdoZXJlIHRoZSBsb2dzIGdlbmVyYXRlZCBpbiB0aGUgcGFzdCBhcmUgZmV0Y2hlZC5cblxuVG8gc2hvdyB0aGUgbGl2ZSBsb2dzIG9mIGEgcHJvamVjdCdzIGxhdGVzdCBkZXBsb3ltZW50OlxuICBkZXBsb3ljdGwgbG9ncyAtLXByb2plY3Q9aGVsbG93b3JsZFxuICBkZXBsb3ljdGwgbG9ncyBoZWxsb3dvcmxkXG5cblRvIHNob3cgdGhlIGxpdmUgbG9ncyBvZiBhIHBhcnRpY3VsYXIgZGVwbG95bWVudDpcbiAgZGVwbG95Y3RsIGxvZ3MgLS1wcm9qZWN0PWhlbGxvd29ybGQgLS1kZXBsb3ltZW50PTEyMzQ1Njc4OTBhYlxuXG5UbyBzaG93IHRoZSBsaXZlIGVycm9yICYgaW5mbyBsZXZlbCBsb2dzIG9mIHRoZSBwcm9kdWN0aW9uIGRlcGxveW1lbnQgZ2VuZXJhdGVkIGluIHBhcnRpY3VsYXIgcmVnaW9uczpcbiAgZGVwbG95Y3RsIGxvZ3MgLS1wcm9qZWN0PWhlbGxvd29ybGQgLS1wcm9kIC0tbGV2ZWxzPWVycm9yLGluZm8gLS1yZWdpb25zPXJlZ2lvbjEscmVnaW9uMlxuXG5UbyBzaG93IHRoZSBsb2dzIGdlbmVyYXRlZCB3aXRoaW4gdGhlIHBhc3QgdHdvIGhvdXJzLCB1cCB1bnRpbCAzMCBtaW51dGVzIGFnbywgYW5kIGNvbnRhaW5pbmcgdGhlIHdvcmQgXCJmb29cIjpcbiAgW0xpbnV4XVxuICBkZXBsb3ljdGwgbG9ncyAtLXByb2plY3Q9aGVsbG93b3JsZCAtLXNpbmNlPSQoZGF0ZSAtSXNlY29uZHMgLS1kYXRlPScyIGhvdXJzIGFnbycpIC0tdW50aWw9JChkYXRlIC1Jc2Vjb25kcyAtLWRhdGU9JzMwIG1pbnV0ZXMgYWdvJykgLS1ncmVwPWZvb1xuICBbbWFjT1NdXG4gIGRlcGxveWN0bCBsb2dzIC0tcHJvamVjdD1oZWxsb3dvcmxkIC0tc2luY2U9JChkYXRlIC1Jc2Vjb25kcyAtdi0ySCkgLS11bnRpbD0kKGRhdGUgLUlzZWNvbmRzIC12LTMwTSkgLS1ncmVwPWZvb1xuXG5VU0FHRTpcbiAgICBkZXBsb3ljdGwgbG9ncyBbT1BUSU9OU10gWzxQUk9KRUNUPl1cblxuT1BUSU9OUzpcbiAgICAgICAgLS1kZXBsb3ltZW50PTxERVBMT1lNRU5UX0lEPiAgVGhlIGlkIG9mIHRoZSBkZXBsb3ltZW50IHlvdSB3YW50IHRvIGdldCB0aGUgbG9ncyAoZGVmYXVsdHMgdG8gbGF0ZXN0IGRlcGxveW1lbnQpXG4gICAgICAgIC0tcHJvZCAgICAgICAgICAgICAgICAgICAgICAgIFNlbGVjdCB0aGUgcHJvZHVjdGlvbiBkZXBsb3ltZW50XG4gICAgLXAsIC0tcHJvamVjdD1OQU1FICAgICAgICAgICAgICAgIFRoZSBwcm9qZWN0IHlvdSB3YW50IHRvIGdldCB0aGUgbG9nc1xuICAgICAgICAtLXRva2VuPVRPS0VOICAgICAgICAgICAgICAgICBUaGUgQVBJIHRva2VuIHRvIHVzZSAoZGVmYXVsdHMgdG8gREVOT19ERVBMT1lfVE9LRU4gZW52IHZhcilcbiAgICAgICAgLS1zaW5jZT08REFURVRJTUU+ICAgICAgICAgICAgVGhlIHN0YXJ0IHRpbWUgb2YgdGhlIGxvZ3MgeW91IHdhbnQgdG8gZ2V0LiBSRkMzMzM5IGZvcm1hdCAoZS5nLiAyMDIzLTA3LTE3VDA2OjEwOjM4KzA5OjAwKSBpcyBzdXBwb3J0ZWQuXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIE5PVEU6IExvZ3MgZ2VuZXJhdGVkIG92ZXIgMjQgaG91cnMgYWdvIGFyZSBub3QgYXZhaWxhYmxlXG4gICAgICAgIC0tdW50aWw9PERBVEVUSU1FPiAgICAgICAgICAgIFRoZSBlbmQgdGltZSBvZiB0aGUgbG9ncyB5b3Ugd2FudCB0byBnZXQuIFJGQzMzMzkgZm9ybWF0IChlLmcuIDIwMjMtMDctMTdUMDY6MTA6MzgrMDk6MDApIGlzIHN1cHBvcnRlZC5cbiAgICAgICAgLS1ncmVwPTxXT1JEPiAgICAgICAgICAgICAgICAgRmlsdGVyIGxvZ3MgYnkgYSB3b3JkXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIE11bHRpcGxlIHdvcmRzIGNhbiBiZSBzcGVjaWZpZWQgZm9yIEFORCBzZWFyY2guIEZvciBleGFtcGxlLCBcIi0tZ3JlcD1mb28gLS1ncmVwPWJhclwiIHdpbGwgbWF0Y2ggbG9ncyBjb250YWluaW5nIGJvdGggXCJmb29cIiBhbmQgXCJiYXJcIlxuICAgICAgICAtLWxldmVscz08TEVWRUxTPiAgICAgICAgICAgICBGaWx0ZXIgbG9ncyBieSBsb2cgbGV2ZWxzIChkZWZhdWx0cyB0byBhbGwgbG9nIGxldmVscylcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgTXV0bGlwbGUgbGV2ZWxzIGNhbiBiZSBzcGVjaWZpZWQsIGUuZy4gLS1sZXZlbHM9aW5mbyxlcnJvclxuICAgICAgICAtLXJlZ2lvbnM9PFJFR0lPTlM+ICAgICAgICAgICBGaWx0ZXIgbG9ncyBieSByZWdpb25zIChkZWZhdWx0cyB0byBhbGwgcmVnaW9ucylcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgTXVsdGlwbGUgcmVnaW9ucyBjYW4gYmUgc3BlY2lmaWVkLCBlLmcuIC0tcmVnaW9ucz1yZWdpb24xLHJlZ2lvbjJcbiAgICAgICAgLS1saW1pdD08TElNSVQ+ICAgICAgICAgICAgICAgTGltaXQgdGhlIG51bWJlciBvZiBsb2dzIHRvIHJldHVybiAoZGVmdWFsdHMgdG8gMTAwKVxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBUaGlzIGZsYWcgaXMgZWZmZWN0aXZlIG9ubHkgd2hlbiAtLXNpbmNlIGFuZC9vciAtLXVudGlsIGlzIHNwZWNpZmllZFxuYDtcblxuZXhwb3J0IGludGVyZmFjZSBMb2dTdWJjb21tYW5kQXJncyB7XG4gIGhlbHA6IGJvb2xlYW47XG4gIHByb2Q6IGJvb2xlYW47XG4gIHRva2VuOiBzdHJpbmcgfCBudWxsO1xuICBkZXBsb3ltZW50OiBzdHJpbmcgfCBudWxsO1xuICBwcm9qZWN0OiBzdHJpbmcgfCBudWxsO1xuICBzaW5jZTogRGF0ZSB8IG51bGw7XG4gIHVudGlsOiBEYXRlIHwgbnVsbDtcbiAgZ3JlcDogc3RyaW5nW107XG4gIGxldmVsczogc3RyaW5nW10gfCBudWxsO1xuICByZWdpb25zOiBzdHJpbmdbXSB8IG51bGw7XG4gIGxpbWl0OiBudW1iZXI7XG59XG5cbnR5cGUgTG9nT3B0c0Jhc2UgPSB7XG4gIHByb2Q6IGJvb2xlYW47XG4gIGRlcGxveW1lbnRJZDogc3RyaW5nIHwgbnVsbDtcbiAgcHJvamVjdElkOiBzdHJpbmc7XG4gIGdyZXA6IHN0cmluZ1tdO1xuICBsZXZlbHM6IHN0cmluZ1tdIHwgbnVsbDtcbiAgcmVnaW9uczogc3RyaW5nW10gfCBudWxsO1xufTtcbnR5cGUgTGl2ZUxvZ09wdHMgPSBMb2dPcHRzQmFzZTtcbnR5cGUgUXVlcnlMb2dPcHRzID0gTG9nT3B0c0Jhc2UgJiB7XG4gIHNpbmNlOiBEYXRlIHwgbnVsbDtcbiAgdW50aWw6IERhdGUgfCBudWxsO1xuICBsaW1pdDogbnVtYmVyO1xufTtcblxuZXhwb3J0IGRlZmF1bHQgYXN5bmMgZnVuY3Rpb24gKGFyZ3M6IEFyZ3MpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgbG9nU3ViY29tbWFuZEFyZ3MgPSBwYXJzZUFyZ3NGb3JMb2dTdWJjb21tYW5kKGFyZ3MpO1xuXG4gIGlmIChsb2dTdWJjb21tYW5kQXJncy5oZWxwKSB7XG4gICAgY29uc29sZS5sb2coaGVscCk7XG4gICAgRGVuby5leGl0KDApO1xuICB9XG4gIGlmIChsb2dTdWJjb21tYW5kQXJncy5wcm9qZWN0ID09PSBudWxsKSB7XG4gICAgY29uc29sZS5lcnJvcihoZWxwKTtcbiAgICBlcnJvcihcIk1pc3NpbmcgcHJvamVjdCBJRC5cIik7XG4gIH1cbiAgaWYgKGFyZ3MuXy5sZW5ndGggPiAxKSB7XG4gICAgY29uc29sZS5lcnJvcihoZWxwKTtcbiAgICBlcnJvcihcIlRvbyBtYW55IHBvc2l0aW9uYWwgYXJndW1lbnRzIGdpdmVuLlwiKTtcbiAgfVxuXG4gIGlmIChsb2dTdWJjb21tYW5kQXJncy5wcm9kICYmIGxvZ1N1YmNvbW1hbmRBcmdzLmRlcGxveW1lbnQpIHtcbiAgICBlcnJvcihcbiAgICAgIFwiWW91IGNhbid0IHNlbGVjdCBhIGRlcGxveW1lbnQgYW5kIGNob29zZSBwcm9kdWN0aW9uIGZsYWcgYXQgdGhlIHNhbWUgdGltZVwiLFxuICAgICk7XG4gIH1cblxuICBpZiAoXG4gICAgbG9nU3ViY29tbWFuZEFyZ3Muc2luY2UgIT09IG51bGwgJiYgbG9nU3ViY29tbWFuZEFyZ3MudW50aWwgIT09IG51bGwgJiZcbiAgICBsb2dTdWJjb21tYW5kQXJncy5zaW5jZSA+PSBsb2dTdWJjb21tYW5kQXJncy51bnRpbFxuICApIHtcbiAgICBlcnJvcihcIi0tc2luY2UgbXVzdCBiZSBlYXJsaWVyIHRoYW4gLS11bnRpbFwiKTtcbiAgfVxuXG4gIGNvbnN0IGFwaSA9IGxvZ1N1YmNvbW1hbmRBcmdzLnRva2VuXG4gICAgPyBBUEkuZnJvbVRva2VuKGxvZ1N1YmNvbW1hbmRBcmdzLnRva2VuKVxuICAgIDogQVBJLndpdGhUb2tlblByb3Zpc2lvbmVyKFRva2VuUHJvdmlzaW9uZXIpO1xuICBjb25zdCB7IHJlZ2lvbkNvZGVzIH0gPSBhd2FpdCBhcGkuZ2V0TWV0YWRhdGEoKTtcbiAgaWYgKGxvZ1N1YmNvbW1hbmRBcmdzLnJlZ2lvbnMgIT09IG51bGwpIHtcbiAgICBjb25zdCBpbnZhbGlkUmVnaW9ucyA9IGdldEludmFsaWRSZWdpb25zKFxuICAgICAgbG9nU3ViY29tbWFuZEFyZ3MucmVnaW9ucyxcbiAgICAgIHJlZ2lvbkNvZGVzLFxuICAgICk7XG4gICAgaWYgKGludmFsaWRSZWdpb25zLmxlbmd0aCA+IDApIHtcbiAgICAgIGludmFsaWRSZWdpb25FcnJvcihpbnZhbGlkUmVnaW9ucywgcmVnaW9uQ29kZXMpO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGxpdmVMb2dNb2RlID0gbG9nU3ViY29tbWFuZEFyZ3Muc2luY2UgPT09IG51bGwgJiZcbiAgICBsb2dTdWJjb21tYW5kQXJncy51bnRpbCA9PT0gbnVsbDtcbiAgaWYgKGxpdmVMb2dNb2RlKSB7XG4gICAgYXdhaXQgbGl2ZUxvZ3MoYXBpLCB7XG4gICAgICBwcm9kOiBsb2dTdWJjb21tYW5kQXJncy5wcm9kLFxuICAgICAgZGVwbG95bWVudElkOiBsb2dTdWJjb21tYW5kQXJncy5kZXBsb3ltZW50LFxuICAgICAgcHJvamVjdElkOiBsb2dTdWJjb21tYW5kQXJncy5wcm9qZWN0LFxuICAgICAgZ3JlcDogbG9nU3ViY29tbWFuZEFyZ3MuZ3JlcCxcbiAgICAgIGxldmVsczogbG9nU3ViY29tbWFuZEFyZ3MubGV2ZWxzLFxuICAgICAgcmVnaW9uczogbG9nU3ViY29tbWFuZEFyZ3MucmVnaW9ucyxcbiAgICB9KTtcbiAgfSBlbHNlIHtcbiAgICBhd2FpdCBxdWVyeUxvZ3MoYXBpLCB7XG4gICAgICBwcm9kOiBsb2dTdWJjb21tYW5kQXJncy5wcm9kLFxuICAgICAgZGVwbG95bWVudElkOiBsb2dTdWJjb21tYW5kQXJncy5kZXBsb3ltZW50LFxuICAgICAgcHJvamVjdElkOiBsb2dTdWJjb21tYW5kQXJncy5wcm9qZWN0LFxuICAgICAgZ3JlcDogbG9nU3ViY29tbWFuZEFyZ3MuZ3JlcCxcbiAgICAgIGxldmVsczogbG9nU3ViY29tbWFuZEFyZ3MubGV2ZWxzLFxuICAgICAgcmVnaW9uczogbG9nU3ViY29tbWFuZEFyZ3MucmVnaW9ucyxcbiAgICAgIHNpbmNlOiBsb2dTdWJjb21tYW5kQXJncy5zaW5jZSxcbiAgICAgIHVudGlsOiBsb2dTdWJjb21tYW5kQXJncy51bnRpbCxcbiAgICAgIGxpbWl0OiBsb2dTdWJjb21tYW5kQXJncy5saW1pdCxcbiAgICB9KTtcbiAgfVxufVxuXG5mdW5jdGlvbiBnZXRJbnZhbGlkUmVnaW9ucyhcbiAgc3BlY2lmaWVkUmVnaW9uczogc3RyaW5nW10sXG4gIGF2YWlsYWJsZVJlZ2lvbnM6IHN0cmluZ1tdLFxuKTogc3RyaW5nW10ge1xuICBjb25zdCBpbnZhbGlkUmVnaW9ucyA9IFtdO1xuICBmb3IgKGNvbnN0IHIgb2Ygc3BlY2lmaWVkUmVnaW9ucykge1xuICAgIGlmICghYXZhaWxhYmxlUmVnaW9ucy5pbmNsdWRlcyhyKSkge1xuICAgICAgaW52YWxpZFJlZ2lvbnMucHVzaChyKTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIGludmFsaWRSZWdpb25zO1xufVxuXG5mdW5jdGlvbiBpbnZhbGlkUmVnaW9uRXJyb3IoXG4gIGludmFsaWRSZWdpb25zOiBzdHJpbmdbXSxcbiAgYXZhaWxhYmxlUmVnaW9uczogc3RyaW5nW10sXG4pOiBuZXZlciB7XG4gIGNvbnN0IGludmFsaWQgPSBgLS1yZWdpb25zIGNvbnRhaW5zIGludmFsaWQgcmVnaW9uKHMpOiAke1xuICAgIGludmFsaWRSZWdpb25zLmpvaW4oXCIsIFwiKVxuICB9YDtcbiAgY29uc3QgYXZhaWxhYmxlUmVnaW9uc0xpc3QgPSBhdmFpbGFibGVSZWdpb25zLm1hcCgocikgPT4gYC0gJHtyfWApLmpvaW4oXCJcXG5cIik7XG4gIGNvbnN0IGF2YWlsYWJsZSA9IGBISU5UOiBBdmFpbGFibGUgcmVnaW9ucyBhcmU6XFxuJHthdmFpbGFibGVSZWdpb25zTGlzdH1gO1xuXG4gIGVycm9yKGAke2ludmFsaWR9XFxuJHthdmFpbGFibGV9YCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwYXJzZUFyZ3NGb3JMb2dTdWJjb21tYW5kKGFyZ3M6IEFyZ3MpOiBMb2dTdWJjb21tYW5kQXJncyB7XG4gIGNvbnN0IERFRkFVTFRfTElNSVQgPSAxMDA7XG4gIGNvbnN0IGxpbWl0ID0gYXJncy5saW1pdCA/IHBhcnNlSW50KGFyZ3MubGltaXQpIDogREVGQVVMVF9MSU1JVDtcblxuICBsZXQgc2luY2U6IERhdGUgfCBudWxsID0gbnVsbDtcbiAgaWYgKGFyZ3Muc2luY2UgIT09IHVuZGVmaW5lZCkge1xuICAgIHNpbmNlID0gbmV3IERhdGUoYXJncy5zaW5jZSk7XG4gICAgaWYgKE51bWJlci5pc05hTihzaW5jZS52YWx1ZU9mKCkpKSB7XG4gICAgICBjb25zb2xlLmVycm9yKGhlbHApO1xuICAgICAgZXJyb3IoXCJJbnZhbGlkIGZvcm1hdCBmb3VuZCBpbiAtLXNpbmNlXCIpO1xuICAgIH1cbiAgfVxuXG4gIGxldCB1bnRpbDogRGF0ZSB8IG51bGwgPSBudWxsO1xuICBpZiAoYXJncy51bnRpbCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgdW50aWwgPSBuZXcgRGF0ZShhcmdzLnVudGlsKTtcbiAgICBpZiAoTnVtYmVyLmlzTmFOKHVudGlsLnZhbHVlT2YoKSkpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoaGVscCk7XG4gICAgICBlcnJvcihcIkludmFsaWQgZm9ybWF0IGZvdW5kIGluIC0tdW50aWxcIik7XG4gICAgfVxuICB9XG5cbiAgbGV0IGxvZ0xldmVsczogc3RyaW5nW10gfCBudWxsID0gbnVsbDtcbiAgaWYgKGFyZ3MubGV2ZWxzICE9PSB1bmRlZmluZWQpIHtcbiAgICBsb2dMZXZlbHMgPSBhcmdzLmxldmVscy5zcGxpdChcIixcIik7XG4gIH1cblxuICBsZXQgcmVnaW9uczogc3RyaW5nW10gfCBudWxsID0gbnVsbDtcbiAgaWYgKGFyZ3MucmVnaW9ucyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgcmVnaW9ucyA9IGFyZ3MucmVnaW9ucy5zcGxpdChcIixcIik7XG4gIH1cblxuICBsZXQgcHJvamVjdDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGlmIChhcmdzLnByb2plY3QgIT09IHVuZGVmaW5lZCkge1xuICAgIHByb2plY3QgPSBhcmdzLnByb2plY3Q7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGFyZ3MuX1swXSA9PT0gXCJzdHJpbmdcIikge1xuICAgIHByb2plY3QgPSBhcmdzLl9bMF07XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGhlbHA6ICEhYXJncy5oZWxwLFxuICAgIHByb2Q6ICEhYXJncy5wcm9kLFxuICAgIHRva2VuOiBhcmdzLnRva2VuID8gU3RyaW5nKGFyZ3MudG9rZW4pIDogbnVsbCxcbiAgICBkZXBsb3ltZW50OiBhcmdzLmRlcGxveW1lbnQgPyBTdHJpbmcoYXJncy5kZXBsb3ltZW50KSA6IG51bGwsXG4gICAgcHJvamVjdCxcbiAgICBzaW5jZSxcbiAgICB1bnRpbCxcbiAgICBncmVwOiBhcmdzLmdyZXAsXG4gICAgbGV2ZWxzOiBsb2dMZXZlbHMsXG4gICAgcmVnaW9ucyxcbiAgICBsaW1pdDogTnVtYmVyLmlzTmFOKGxpbWl0KSA/IERFRkFVTFRfTElNSVQgOiBsaW1pdCxcbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gZmV0Y2hQcm9qZWN0SW5mbyhcbiAgYXBpOiBBUEksXG4gIHByb2plY3RJZDogc3RyaW5nLFxuICBvbkZhaWx1cmU6IChtc2c6IHN0cmluZykgPT4gbmV2ZXIsXG4pOiBQcm9taXNlPFByb2plY3Q+IHtcbiAgY29uc3QgcHJvamVjdCA9IGF3YWl0IGFwaS5nZXRQcm9qZWN0KHByb2plY3RJZCk7XG4gIGlmIChwcm9qZWN0ID09PSBudWxsKSB7XG4gICAgb25GYWlsdXJlKFwiUHJvamVjdCBub3QgZm91bmQuXCIpO1xuICB9XG5cbiAgY29uc3QgcHJvamVjdERlcGxveW1lbnRzID0gYXdhaXQgYXBpLmxpc3REZXBsb3ltZW50cyhwcm9qZWN0SWQpO1xuICBpZiAocHJvamVjdERlcGxveW1lbnRzID09PSBudWxsKSB7XG4gICAgb25GYWlsdXJlKFwiUHJvamVjdCBub3QgZm91bmQuXCIpO1xuICB9XG5cbiAgcmV0dXJuIHByb2plY3Q7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGxpdmVMb2dzKGFwaTogQVBJLCBvcHRzOiBMaXZlTG9nT3B0cyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBwcm9qZWN0U3Bpbm5lciA9IHdhaXQoXCJGZXRjaGluZyBwcm9qZWN0IGluZm9ybWF0aW9uLi4uXCIpLnN0YXJ0KCk7XG4gIGNvbnN0IHByb2plY3QgPSBhd2FpdCBmZXRjaFByb2plY3RJbmZvKGFwaSwgb3B0cy5wcm9qZWN0SWQsIChtc2cpID0+IHtcbiAgICBwcm9qZWN0U3Bpbm5lci5mYWlsKG1zZyk7XG4gICAgRGVuby5leGl0KDEpO1xuICB9KTtcbiAgaWYgKG9wdHMucHJvZCkge1xuICAgIGlmICghcHJvamVjdC5oYXNQcm9kdWN0aW9uRGVwbG95bWVudCkge1xuICAgICAgcHJvamVjdFNwaW5uZXIuZmFpbChcIlRoaXMgcHJvamVjdCBkb2Vzbid0IGhhdmUgYSBwcm9kdWN0aW9uIGRlcGxveW1lbnRcIik7XG4gICAgICBEZW5vLmV4aXQoMSk7XG4gICAgfVxuICAgIG9wdHMuZGVwbG95bWVudElkID0gcHJvamVjdC5wcm9kdWN0aW9uRGVwbG95bWVudD8uaWQgPz8gbnVsbDtcbiAgfVxuICBwcm9qZWN0U3Bpbm5lci5zdWNjZWVkKGBQcm9qZWN0OiAke3Byb2plY3QubmFtZX1gKTtcbiAgY29uc3QgbG9ncyA9IG9wdHMuZGVwbG95bWVudElkXG4gICAgPyBhd2FpdCBhcGkuZ2V0TG9ncyhvcHRzLnByb2plY3RJZCwgb3B0cy5kZXBsb3ltZW50SWQpXG4gICAgOiBhd2FpdCBhcGkuZ2V0TG9ncyhvcHRzLnByb2plY3RJZCwgXCJsYXRlc3RcIik7XG4gIGlmIChsb2dzID09PSBudWxsKSB7XG4gICAgcHJvamVjdFNwaW5uZXIuZmFpbChcIlByb2plY3Qgbm90IGZvdW5kLlwiKTtcbiAgICBEZW5vLmV4aXQoMSk7XG4gIH1cbiAgdHJ5IHtcbiAgICBmb3IgYXdhaXQgKGNvbnN0IGxvZyBvZiBsb2dzKSB7XG4gICAgICBpZiAobG9nLnR5cGUgPT09IFwicmVhZHlcIiB8fCBsb2cudHlwZSA9PT0gXCJwaW5nXCIpIHtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGlmIChvcHRzLmdyZXAuc29tZSgod29yZCkgPT4gIWxvZy5tZXNzYWdlLmluY2x1ZGVzKHdvcmQpKSkge1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgaWYgKG9wdHMubGV2ZWxzICE9PSBudWxsICYmICFvcHRzLmxldmVscy5pbmNsdWRlcyhsb2cubGV2ZWwpKSB7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBpZiAob3B0cy5yZWdpb25zICE9PSBudWxsICYmICFvcHRzLnJlZ2lvbnMuaW5jbHVkZXMobG9nLnJlZ2lvbikpIHtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIHByaW50TG9nKGxvZy5sZXZlbCwgbG9nLnRpbWUsIGxvZy5yZWdpb24sIGxvZy5tZXNzYWdlKTtcbiAgICB9XG4gIH0gY2F0Y2ggKGVycjogdW5rbm93bikge1xuICAgIGlmIChcbiAgICAgIGVyciBpbnN0YW5jZW9mIEFQSUVycm9yXG4gICAgKSB7XG4gICAgICBlcnJvcihlcnIudG9TdHJpbmcoKSk7XG4gICAgfVxuICB9IGZpbmFsbHkge1xuICAgIGNvbnNvbGUubG9nKFwiJWNjb25uZWN0aW9uIGNsb3NlZFwiLCBcImNvbG9yOiByZWRcIik7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcXVlcnlMb2dzKGFwaTogQVBJLCBvcHRzOiBRdWVyeUxvZ09wdHMpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgcHJvamVjdFNwaW5uZXIgPSB3YWl0KFwiRmV0Y2hpbmcgcHJvamVjdCBpbmZvcm1hdGlvbi4uLlwiKS5zdGFydCgpO1xuICBjb25zdCBwcm9qZWN0ID0gYXdhaXQgZmV0Y2hQcm9qZWN0SW5mbyhhcGksIG9wdHMucHJvamVjdElkLCAobXNnKSA9PiB7XG4gICAgcHJvamVjdFNwaW5uZXIuZmFpbChtc2cpO1xuICAgIERlbm8uZXhpdCgxKTtcbiAgfSk7XG4gIGlmIChvcHRzLnByb2QpIHtcbiAgICBpZiAoIXByb2plY3QuaGFzUHJvZHVjdGlvbkRlcGxveW1lbnQpIHtcbiAgICAgIHByb2plY3RTcGlubmVyLmZhaWwoXCJUaGlzIHByb2plY3QgZG9lc24ndCBoYXZlIGEgcHJvZHVjdGlvbiBkZXBsb3ltZW50XCIpO1xuICAgICAgRGVuby5leGl0KDEpO1xuICAgIH1cbiAgICBvcHRzLmRlcGxveW1lbnRJZCA9IHByb2plY3QucHJvZHVjdGlvbkRlcGxveW1lbnQ/LmlkID8/IG51bGw7XG4gIH1cbiAgcHJvamVjdFNwaW5uZXIuc3VjY2VlZChgUHJvamVjdDogJHtwcm9qZWN0Lm5hbWV9YCk7XG5cbiAgY29uc3QgbG9nU3Bpbm5lciA9IHdhaXQoXCJGZXRjaGluZyBsb2dzLi4uXCIpLnN0YXJ0KCk7XG4gIHRyeSB7XG4gICAgY29uc3QgeyBsb2dzIH0gPSBhd2FpdCBhcGkucXVlcnlMb2dzKFxuICAgICAgb3B0cy5wcm9qZWN0SWQsXG4gICAgICBvcHRzLmRlcGxveW1lbnRJZCA/PyBcImxhdGVzdFwiLFxuICAgICAge1xuICAgICAgICByZWdpb25zOiBvcHRzLnJlZ2lvbnMgPz8gdW5kZWZpbmVkLFxuICAgICAgICBsZXZlbHM6IG9wdHMubGV2ZWxzID8/IHVuZGVmaW5lZCxcbiAgICAgICAgc2luY2U6IG9wdHMuc2luY2U/LnRvSVNPU3RyaW5nKCksXG4gICAgICAgIHVudGlsOiBvcHRzLnVudGlsPy50b0lTT1N0cmluZygpLFxuICAgICAgICBxOiBvcHRzLmdyZXAubGVuZ3RoID4gMCA/IG9wdHMuZ3JlcCA6IHVuZGVmaW5lZCxcbiAgICAgICAgbGltaXQ6IG9wdHMubGltaXQsXG4gICAgICB9LFxuICAgICk7XG5cbiAgICBpZiAobG9ncy5sZW5ndGggPT09IDApIHtcbiAgICAgIGxvZ1NwaW5uZXIuZmFpbChcIk5vIGxvZ3MgZm91bmQgbWF0Y2hpbmcgdGhlIHByb3ZpZGVkIGNvbmRpdGlvblwiKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBsb2dTcGlubmVyLnN1Y2NlZWQoYEZvdW5kICR7bG9ncy5sZW5ndGh9IGxvZ3NgKTtcbiAgICBmb3IgKGNvbnN0IGxvZyBvZiBsb2dzKSB7XG4gICAgICBwcmludExvZyhsb2cubGV2ZWwsIGxvZy50aW1lc3RhbXAsIGxvZy5yZWdpb24sIGxvZy5tZXNzYWdlKTtcbiAgICB9XG4gIH0gY2F0Y2ggKGVycjogdW5rbm93bikge1xuICAgIGxvZ1NwaW5uZXIuZmFpbChcIkZhaWxlZCB0byBmZXRjaCBsb2dzXCIpO1xuICAgIGlmIChlcnIgaW5zdGFuY2VvZiBBUElFcnJvcikge1xuICAgICAgZXJyb3IoZXJyLnRvU3RyaW5nKCkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aHJvdyBlcnI7XG4gICAgfVxuICB9XG59XG5cbmZ1bmN0aW9uIHByaW50TG9nKFxuICBsb2dMZXZlbDogc3RyaW5nLFxuICB0aW1lc3RhbXA6IHN0cmluZyxcbiAgcmVnaW9uOiBzdHJpbmcsXG4gIG1lc3NhZ2U6IHN0cmluZyxcbikge1xuICBjb25zdCBjb2xvciA9IGdldExvZ0NvbG9yKGxvZ0xldmVsKTtcbiAgY29uc29sZS5sb2coXG4gICAgYCVjJHt0aW1lc3RhbXB9ICAgJWMke3JlZ2lvbn0lYyAke21lc3NhZ2UudHJpbSgpfWAsXG4gICAgXCJjb2xvcjogYXF1YW1hcmluZVwiLFxuICAgIFwiYmFja2dyb3VuZC1jb2xvcjogZ3JleVwiLFxuICAgIGBjb2xvcjogJHtjb2xvcn1gLFxuICApO1xufVxuXG5mdW5jdGlvbiBnZXRMb2dDb2xvcihsb2dMZXZlbDogc3RyaW5nKSB7XG4gIHN3aXRjaCAobG9nTGV2ZWwpIHtcbiAgICBjYXNlIFwiZGVidWdcIjoge1xuICAgICAgcmV0dXJuIFwiZ3JleVwiO1xuICAgIH1cbiAgICBjYXNlIFwiZXJyb3JcIjoge1xuICAgICAgcmV0dXJuIFwicmVkXCI7XG4gICAgfVxuICAgIGNhc2UgXCJpbmZvXCI6IHtcbiAgICAgIHJldHVybiBcImJsdWVcIjtcbiAgICB9XG4gICAgZGVmYXVsdDoge1xuICAgICAgcmV0dXJuIFwiaW5pdGlhbFwiO1xuICAgIH1cbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLGtFQUFrRTtBQUdsRSxTQUFTLElBQUksUUFBUSx3QkFBd0I7QUFDN0MsU0FBUyxLQUFLLFFBQVEsZ0JBQWdCO0FBQ3RDLFNBQVMsR0FBRyxFQUFFLFFBQVEsUUFBUSxvQkFBb0I7QUFFbEQsT0FBTyxzQkFBc0IsNkJBQTZCO0FBRTFELE1BQU0sT0FBTyxDQUFDOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUF1Q2QsQ0FBQztBQStCRCxlQUFlLGVBQWdCLElBQVU7RUFDdkMsTUFBTSxvQkFBb0IsMEJBQTBCO0VBRXBELElBQUksa0JBQWtCLElBQUksRUFBRTtJQUMxQixRQUFRLEdBQUcsQ0FBQztJQUNaLEtBQUssSUFBSSxDQUFDO0VBQ1o7RUFDQSxJQUFJLGtCQUFrQixPQUFPLEtBQUssTUFBTTtJQUN0QyxRQUFRLEtBQUssQ0FBQztJQUNkLE1BQU07RUFDUjtFQUNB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