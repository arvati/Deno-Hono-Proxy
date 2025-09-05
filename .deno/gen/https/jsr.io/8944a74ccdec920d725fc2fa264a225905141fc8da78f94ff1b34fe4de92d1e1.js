// Copyright 2021 Deno Land Inc. All rights reserved. MIT license.
import { API } from "./../utils/api.ts";
import TokenProvisioner from "./../utils/access_token.ts";
import { wait } from "./../utils/spinner.ts";
import { delay, encodeHex, tty } from "./../../deps.ts";
import { error } from "./../error.ts";
import { sha256 } from "./../utils/hashing_encoding.ts";
import { isTerminal } from "./../utils/mod.ts";
const help = `
Project monitoring (ALPHA)

Definition of the table columns:

    idx         Instance discriminator. Opaque id to discriminate different executions running in the same region.
    Deployment  The id of the deployment running in the executing instance.
    Req/min     Requests per minute received by the project.
    CPU%        Percentage of CPU used by the project.
    CPU/req     CPU time per request, in milliseconds. 
    RSS/5min    Max RSS used by the project during the last 5 minutes, in MB. 
    Ingress/min Data received by the project per minute, in KB.
    Egress/min  Data outputed by the project per minute, in KB.
    KVr/min     KV reads performed by the project per minute.
    KVw/min     KV writes performed by the project per minute.
    QSenq/min   Queues enqueues performed by the project per minute.
    QSdeq/min   Queues dequeues performed by the project per minute.

USAGE:
    deployctl top [OPTIONS]

OPTIONS:
    -h, --help                    Prints this help information
    -p, --project=<NAME|ID>       The project to monitor.
        --token=<TOKEN>           The API token to use (defaults to DENO_DEPLOY_TOKEN env var)
        --config=<PATH>           Path to the file from where to load DeployCTL config. Defaults to 'deno.json'
        --color=<auto|always|off> Enable colored output. Defaults to 'auto' (colored when stdout is a tty)
        --format=<table|json>     Output the project stats in a table or JSON-encoded. Defaults to 'table' when stdout is a tty, and 'json' otherwise.
        --region=<REGION>         Show stats from only specific regions. Can be used multiple times (--region=us-east4 --region=us-west2).
                                  Can also be a substring (--region=us)
`;
export default async function topSubcommand(args) {
  if (args.help) {
    console.log(help);
    Deno.exit(0);
  }
  if (!args.project) {
    error("No project specified. Use --project to specify the project of which to stream the stats");
  }
  let format;
  switch(args.format){
    case "table":
    case "json":
      format = args.format;
      break;
    case undefined:
      format = isTerminal(Deno.stdout) ? "table" : "json";
      break;
    default:
      error(`Invalid format '${args.format}'. Supported values for the --format option are 'table' or 'json'`);
  }
  const spinner = wait(`Connecting to the stats stream of project '${args.project}'...`).start();
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  let stats;
  try {
    stats = await api.streamMetering(args.project);
  } catch (err) {
    spinner.fail(`Failed to connect to the stats stream of project '${args.project}': ${err.message}`);
    return Deno.exit(1);
  }
  spinner.succeed(`Connected to the stats stream of project '${args.project}'`);
  if (args.region.length !== 0) {
    const allStats = stats;
    const filter = args.region.flatMap((r)=>r.split(",")).map((r)=>r.trim());
    stats = async function*() {
      for await (const line of allStats){
        for (const region of filter){
          if (line.region.includes(region)) {
            yield line;
            break;
          }
        }
      }
    }();
  }
  switch(format){
    case "table":
      return await tabbed(stats);
    case "json":
      return await json(stats);
  }
}
async function tabbed(stats) {
  const table = {};
  const timeouts = {};
  const toDelete = [];
  const spinner = wait("Streaming...").start();
  let previousLength = 0;
  const renderStream = async function*() {
    // First render after 1 sec in case there's already data
    await delay(1_000);
    yield true;
    while(true){
      await delay(5_000);
      yield true;
    }
  }();
  try {
    let next = stats.next();
    let render = renderStream.next();
    while(true){
      const result = await Promise.race([
        next,
        render
      ]);
      const stat = result.value;
      if (stat === undefined) {
        // Only stats stream can end, returning undefined
        spinner.succeed("Stream ended");
        return;
      }
      if (typeof stat === "object") {
        next = stats.next();
        const id = encodeHex(await sha256(stat.id + stat.region + stat.deploymentId)).slice(0, 6);
        table[id] = {
          "deployment": stat.deploymentId,
          "region": stat.region,
          "Req/min": Math.ceil(stat.requestsPerMinute),
          "CPU%": parseFloat((stat.cpuTimePerSecond / 10).toFixed(2)),
          "CPU/req": parseFloat((stat.cpuTimePerRequest || 0).toFixed(2)),
          "RSS/5min": parseFloat((stat.maxRss5Minutes / 1_000_000).toFixed(3)),
          "Ingress/min": parseFloat((stat.ingressBytesPerMinute / 1_000).toFixed(3)),
          "Egress/min": parseFloat((stat.egressBytesPerMinute / 1_000).toFixed(3)),
          "KVr/min": Math.ceil(stat.kvReadUnitsPerMinute),
          "KVw/min": Math.ceil(stat.kvWriteUnitsPerMinute),
          "QSenq/min": Math.ceil(stat.enqueuePerMinute),
          "QSdeq/min": Math.ceil(stat.dequeuePerMinute)
        };
        clearTimeout(timeouts[id]);
        timeouts[id] = setTimeout((idToDelete)=>{
          toDelete.push(idToDelete);
        }, 30_000, id);
      } else {
        render = renderStream.next();
        while(toDelete.length > 0){
          const idToDelete = toDelete.pop();
          if (idToDelete) {
            delete table[idToDelete];
          }
        }
        const linesToClear = previousLength ? previousLength + 5 : 1;
        previousLength = Object.keys(table).length;
        tty.goUpSync(linesToClear, Deno.stdout);
        tty.clearDownSync(Deno.stdout);
        const entries = Object.entries(table);
        // Kinda sort the table
        entries.sort(([_aid, a], [_bid, b])=>a.region.localeCompare(b.region));
        if (Object.keys(table).length > 0) {
          console.table(Object.fromEntries(entries));
        }
        console.log();
      }
    }
  } catch (error) {
    spinner.fail(`Stream disconnected: ${error}`);
    Deno.exit(1);
  }
}
async function json(stats) {
  for await (const stat of stats){
    console.log(JSON.stringify(stat));
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3N1YmNvbW1hbmRzL3RvcC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvLyBDb3B5cmlnaHQgMjAyMSBEZW5vIExhbmQgSW5jLiBBbGwgcmlnaHRzIHJlc2VydmVkLiBNSVQgbGljZW5zZS5cblxuaW1wb3J0IHsgQXJncyB9IGZyb20gXCIuLy4uL2FyZ3MudHNcIjtcbmltcG9ydCB7IEFQSSB9IGZyb20gXCIuLy4uL3V0aWxzL2FwaS50c1wiO1xuaW1wb3J0IFRva2VuUHJvdmlzaW9uZXIgZnJvbSBcIi4vLi4vdXRpbHMvYWNjZXNzX3Rva2VuLnRzXCI7XG5pbXBvcnQgeyB3YWl0IH0gZnJvbSBcIi4vLi4vdXRpbHMvc3Bpbm5lci50c1wiO1xuaW1wb3J0IHsgZGVsYXksIGVuY29kZUhleCwgdHR5IH0gZnJvbSBcIi4vLi4vLi4vZGVwcy50c1wiO1xuaW1wb3J0IHsgZXJyb3IgfSBmcm9tIFwiLi8uLi9lcnJvci50c1wiO1xuaW1wb3J0IHsgUHJvamVjdFN0YXRzIH0gZnJvbSBcIi4vLi4vdXRpbHMvYXBpX3R5cGVzLnRzXCI7XG5pbXBvcnQgeyBzaGEyNTYgfSBmcm9tIFwiLi8uLi91dGlscy9oYXNoaW5nX2VuY29kaW5nLnRzXCI7XG5pbXBvcnQgeyBpc1Rlcm1pbmFsIH0gZnJvbSBcIi4vLi4vdXRpbHMvbW9kLnRzXCI7XG5cbmNvbnN0IGhlbHAgPSBgXG5Qcm9qZWN0IG1vbml0b3JpbmcgKEFMUEhBKVxuXG5EZWZpbml0aW9uIG9mIHRoZSB0YWJsZSBjb2x1bW5zOlxuXG4gICAgaWR4ICAgICAgICAgSW5zdGFuY2UgZGlzY3JpbWluYXRvci4gT3BhcXVlIGlkIHRvIGRpc2NyaW1pbmF0ZSBkaWZmZXJlbnQgZXhlY3V0aW9ucyBydW5uaW5nIGluIHRoZSBzYW1lIHJlZ2lvbi5cbiAgICBEZXBsb3ltZW50ICBUaGUgaWQgb2YgdGhlIGRlcGxveW1lbnQgcnVubmluZyBpbiB0aGUgZXhlY3V0aW5nIGluc3RhbmNlLlxuICAgIFJlcS9taW4gICAgIFJlcXVlc3RzIHBlciBtaW51dGUgcmVjZWl2ZWQgYnkgdGhlIHByb2plY3QuXG4gICAgQ1BVJSAgICAgICAgUGVyY2VudGFnZSBvZiBDUFUgdXNlZCBieSB0aGUgcHJvamVjdC5cbiAgICBDUFUvcmVxICAgICBDUFUgdGltZSBwZXIgcmVxdWVzdCwgaW4gbWlsbGlzZWNvbmRzLiBcbiAgICBSU1MvNW1pbiAgICBNYXggUlNTIHVzZWQgYnkgdGhlIHByb2plY3QgZHVyaW5nIHRoZSBsYXN0IDUgbWludXRlcywgaW4gTUIuIFxuICAgIEluZ3Jlc3MvbWluIERhdGEgcmVjZWl2ZWQgYnkgdGhlIHByb2plY3QgcGVyIG1pbnV0ZSwgaW4gS0IuXG4gICAgRWdyZXNzL21pbiAgRGF0YSBvdXRwdXRlZCBieSB0aGUgcHJvamVjdCBwZXIgbWludXRlLCBpbiBLQi5cbiAgICBLVnIvbWluICAgICBLViByZWFkcyBwZXJmb3JtZWQgYnkgdGhlIHByb2plY3QgcGVyIG1pbnV0ZS5cbiAgICBLVncvbWluICAgICBLViB3cml0ZXMgcGVyZm9ybWVkIGJ5IHRoZSBwcm9qZWN0IHBlciBtaW51dGUuXG4gICAgUVNlbnEvbWluICAgUXVldWVzIGVucXVldWVzIHBlcmZvcm1lZCBieSB0aGUgcHJvamVjdCBwZXIgbWludXRlLlxuICAgIFFTZGVxL21pbiAgIFF1ZXVlcyBkZXF1ZXVlcyBwZXJmb3JtZWQgYnkgdGhlIHByb2plY3QgcGVyIG1pbnV0ZS5cblxuVVNBR0U6XG4gICAgZGVwbG95Y3RsIHRvcCBbT1BUSU9OU11cblxuT1BUSU9OUzpcbiAgICAtaCwgLS1oZWxwICAgICAgICAgICAgICAgICAgICBQcmludHMgdGhpcyBoZWxwIGluZm9ybWF0aW9uXG4gICAgLXAsIC0tcHJvamVjdD08TkFNRXxJRD4gICAgICAgVGhlIHByb2plY3QgdG8gbW9uaXRvci5cbiAgICAgICAgLS10b2tlbj08VE9LRU4+ICAgICAgICAgICBUaGUgQVBJIHRva2VuIHRvIHVzZSAoZGVmYXVsdHMgdG8gREVOT19ERVBMT1lfVE9LRU4gZW52IHZhcilcbiAgICAgICAgLS1jb25maWc9PFBBVEg+ICAgICAgICAgICBQYXRoIHRvIHRoZSBmaWxlIGZyb20gd2hlcmUgdG8gbG9hZCBEZXBsb3lDVEwgY29uZmlnLiBEZWZhdWx0cyB0byAnZGVuby5qc29uJ1xuICAgICAgICAtLWNvbG9yPTxhdXRvfGFsd2F5c3xvZmY+IEVuYWJsZSBjb2xvcmVkIG91dHB1dC4gRGVmYXVsdHMgdG8gJ2F1dG8nIChjb2xvcmVkIHdoZW4gc3Rkb3V0IGlzIGEgdHR5KVxuICAgICAgICAtLWZvcm1hdD08dGFibGV8anNvbj4gICAgIE91dHB1dCB0aGUgcHJvamVjdCBzdGF0cyBpbiBhIHRhYmxlIG9yIEpTT04tZW5jb2RlZC4gRGVmYXVsdHMgdG8gJ3RhYmxlJyB3aGVuIHN0ZG91dCBpcyBhIHR0eSwgYW5kICdqc29uJyBvdGhlcndpc2UuXG4gICAgICAgIC0tcmVnaW9uPTxSRUdJT04+ICAgICAgICAgU2hvdyBzdGF0cyBmcm9tIG9ubHkgc3BlY2lmaWMgcmVnaW9ucy4gQ2FuIGJlIHVzZWQgbXVsdGlwbGUgdGltZXMgKC0tcmVnaW9uPXVzLWVhc3Q0IC0tcmVnaW9uPXVzLXdlc3QyKS5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBDYW4gYWxzbyBiZSBhIHN1YnN0cmluZyAoLS1yZWdpb249dXMpXG5gO1xuXG5leHBvcnQgZGVmYXVsdCBhc3luYyBmdW5jdGlvbiB0b3BTdWJjb21tYW5kKGFyZ3M6IEFyZ3MpIHtcbiAgaWYgKGFyZ3MuaGVscCkge1xuICAgIGNvbnNvbGUubG9nKGhlbHApO1xuICAgIERlbm8uZXhpdCgwKTtcbiAgfVxuICBpZiAoIWFyZ3MucHJvamVjdCkge1xuICAgIGVycm9yKFxuICAgICAgXCJObyBwcm9qZWN0IHNwZWNpZmllZC4gVXNlIC0tcHJvamVjdCB0byBzcGVjaWZ5IHRoZSBwcm9qZWN0IG9mIHdoaWNoIHRvIHN0cmVhbSB0aGUgc3RhdHNcIixcbiAgICApO1xuICB9XG4gIGxldCBmb3JtYXQ6IFwidGFibGVcIiB8IFwianNvblwiO1xuICBzd2l0Y2ggKGFyZ3MuZm9ybWF0KSB7XG4gICAgY2FzZSBcInRhYmxlXCI6XG4gICAgY2FzZSBcImpzb25cIjpcbiAgICAgIGZvcm1hdCA9IGFyZ3MuZm9ybWF0O1xuICAgICAgYnJlYWs7XG4gICAgY2FzZSB1bmRlZmluZWQ6XG4gICAgICBmb3JtYXQgPSBpc1Rlcm1pbmFsKERlbm8uc3Rkb3V0KSA/IFwidGFibGVcIiA6IFwianNvblwiO1xuICAgICAgYnJlYWs7XG4gICAgZGVmYXVsdDpcbiAgICAgIGVycm9yKFxuICAgICAgICBgSW52YWxpZCBmb3JtYXQgJyR7YXJncy5mb3JtYXR9Jy4gU3VwcG9ydGVkIHZhbHVlcyBmb3IgdGhlIC0tZm9ybWF0IG9wdGlvbiBhcmUgJ3RhYmxlJyBvciAnanNvbidgLFxuICAgICAgKTtcbiAgfVxuXG4gIGNvbnN0IHNwaW5uZXIgPSB3YWl0KFxuICAgIGBDb25uZWN0aW5nIHRvIHRoZSBzdGF0cyBzdHJlYW0gb2YgcHJvamVjdCAnJHthcmdzLnByb2plY3R9Jy4uLmAsXG4gICkuc3RhcnQoKTtcbiAgY29uc3QgYXBpID0gYXJncy50b2tlblxuICAgID8gQVBJLmZyb21Ub2tlbihhcmdzLnRva2VuKVxuICAgIDogQVBJLndpdGhUb2tlblByb3Zpc2lvbmVyKFRva2VuUHJvdmlzaW9uZXIpO1xuICBsZXQgc3RhdHM7XG4gIHRyeSB7XG4gICAgc3RhdHMgPSBhd2FpdCBhcGkuc3RyZWFtTWV0ZXJpbmcoYXJncy5wcm9qZWN0ISk7XG4gIH0gY2F0Y2ggKGVycikge1xuICAgIHNwaW5uZXIuZmFpbChcbiAgICAgIGBGYWlsZWQgdG8gY29ubmVjdCB0byB0aGUgc3RhdHMgc3RyZWFtIG9mIHByb2plY3QgJyR7YXJncy5wcm9qZWN0fSc6ICR7ZXJyLm1lc3NhZ2V9YCxcbiAgICApO1xuICAgIHJldHVybiBEZW5vLmV4aXQoMSk7XG4gIH1cbiAgc3Bpbm5lci5zdWNjZWVkKFxuICAgIGBDb25uZWN0ZWQgdG8gdGhlIHN0YXRzIHN0cmVhbSBvZiBwcm9qZWN0ICcke2FyZ3MucHJvamVjdH0nYCxcbiAgKTtcbiAgaWYgKGFyZ3MucmVnaW9uLmxlbmd0aCAhPT0gMCkge1xuICAgIGNvbnN0IGFsbFN0YXRzID0gc3RhdHM7XG4gICAgY29uc3QgZmlsdGVyID0gYXJncy5yZWdpb24uZmxhdE1hcCgocikgPT4gci5zcGxpdChcIixcIikpLm1hcCgocikgPT5cbiAgICAgIHIudHJpbSgpXG4gICAgKTtcbiAgICBzdGF0cyA9IGFzeW5jIGZ1bmN0aW9uKiAoKSB7XG4gICAgICBmb3IgYXdhaXQgKGNvbnN0IGxpbmUgb2YgYWxsU3RhdHMpIHtcbiAgICAgICAgZm9yIChjb25zdCByZWdpb24gb2YgZmlsdGVyKSB7XG4gICAgICAgICAgaWYgKGxpbmUucmVnaW9uLmluY2x1ZGVzKHJlZ2lvbikpIHtcbiAgICAgICAgICAgIHlpZWxkIGxpbmU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KCk7XG4gIH1cbiAgc3dpdGNoIChmb3JtYXQpIHtcbiAgICBjYXNlIFwidGFibGVcIjpcbiAgICAgIHJldHVybiBhd2FpdCB0YWJiZWQoc3RhdHMpO1xuICAgIGNhc2UgXCJqc29uXCI6XG4gICAgICByZXR1cm4gYXdhaXQganNvbihzdGF0cyk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gdGFiYmVkKHN0YXRzOiBBc3luY0dlbmVyYXRvcjxQcm9qZWN0U3RhdHMsIHZvaWQ+KSB7XG4gIGNvbnN0IHRhYmxlOiB7IFtpZDogc3RyaW5nXTogeyByZWdpb246IHN0cmluZzsgW290aGVyOiBzdHJpbmddOiB1bmtub3duIH0gfSA9XG4gICAge307XG4gIGNvbnN0IHRpbWVvdXRzOiB7IFtpZDogc3RyaW5nXTogbnVtYmVyIH0gPSB7fTtcbiAgY29uc3QgdG9EZWxldGU6IHN0cmluZ1tdID0gW107XG4gIGNvbnN0IHNwaW5uZXIgPSB3YWl0KFwiU3RyZWFtaW5nLi4uXCIpLnN0YXJ0KCk7XG4gIGxldCBwcmV2aW91c0xlbmd0aCA9IDA7XG4gIGNvbnN0IHJlbmRlclN0cmVhbSA9IGFzeW5jIGZ1bmN0aW9uKiAoKSB7XG4gICAgLy8gRmlyc3QgcmVuZGVyIGFmdGVyIDEgc2VjIGluIGNhc2UgdGhlcmUncyBhbHJlYWR5IGRhdGFcbiAgICBhd2FpdCBkZWxheSgxXzAwMCk7XG4gICAgeWllbGQgdHJ1ZTtcbiAgICB3aGlsZSAodHJ1ZSkge1xuICAgICAgYXdhaXQgZGVsYXkoNV8wMDApO1xuICAgICAgeWllbGQgdHJ1ZTtcbiAgICB9XG4gIH0oKTtcbiAgdHJ5IHtcbiAgICBsZXQgbmV4dCA9IHN0YXRzLm5leHQoKTtcbiAgICBsZXQgcmVuZGVyID0gcmVuZGVyU3RyZWFtLm5leHQoKTtcbiAgICB3aGlsZSAodHJ1ZSkge1xuICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgUHJvbWlzZS5yYWNlKFtuZXh0LCByZW5kZXJdKTtcbiAgICAgIGNvbnN0IHN0YXQgPSByZXN1bHQudmFsdWU7XG4gICAgICBpZiAoc3RhdCA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIC8vIE9ubHkgc3RhdHMgc3RyZWFtIGNhbiBlbmQsIHJldHVybmluZyB1bmRlZmluZWRcbiAgICAgICAgc3Bpbm5lci5zdWNjZWVkKFwiU3RyZWFtIGVuZGVkXCIpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodHlwZW9mIHN0YXQgPT09IFwib2JqZWN0XCIpIHtcbiAgICAgICAgbmV4dCA9IHN0YXRzLm5leHQoKTtcbiAgICAgICAgY29uc3QgaWQgPSBlbmNvZGVIZXgoXG4gICAgICAgICAgYXdhaXQgc2hhMjU2KHN0YXQuaWQgKyBzdGF0LnJlZ2lvbiArIHN0YXQuZGVwbG95bWVudElkKSxcbiAgICAgICAgKVxuICAgICAgICAgIC5zbGljZSgwLCA2KTtcbiAgICAgICAgdGFibGVbaWRdID0ge1xuICAgICAgICAgIFwiZGVwbG95bWVudFwiOiBzdGF0LmRlcGxveW1lbnRJZCxcbiAgICAgICAgICBcInJlZ2lvblwiOiBzdGF0LnJlZ2lvbixcbiAgICAgICAgICBcIlJlcS9taW5cIjogTWF0aC5jZWlsKHN0YXQucmVxdWVzdHNQZXJNaW51dGUpLFxuICAgICAgICAgIFwiQ1BVJVwiOiBwYXJzZUZsb2F0KChzdGF0LmNwdVRpbWVQZXJTZWNvbmQgLyAxMCkudG9GaXhlZCgyKSksXG4gICAgICAgICAgXCJDUFUvcmVxXCI6IHBhcnNlRmxvYXQoKHN0YXQuY3B1VGltZVBlclJlcXVlc3QgfHwgMCkudG9GaXhlZCgyKSksXG4gICAgICAgICAgXCJSU1MvNW1pblwiOiBwYXJzZUZsb2F0KFxuICAgICAgICAgICAgKHN0YXQubWF4UnNzNU1pbnV0ZXMgLyAxXzAwMF8wMDApLnRvRml4ZWQoMyksXG4gICAgICAgICAgKSxcbiAgICAgICAgICBcIkluZ3Jlc3MvbWluXCI6IHBhcnNlRmxvYXQoXG4gICAgICAgICAgICAoc3RhdC5pbmdyZXNzQnl0ZXNQZXJNaW51dGUgLyAxXzAwMCkudG9GaXhlZCgzKSxcbiAgICAgICAgICApLFxuICAgICAgICAgIFwiRWdyZXNzL21pblwiOiBwYXJzZUZsb2F0KFxuICAgICAgICAgICAgKHN0YXQuZWdyZXNzQnl0ZXNQZXJNaW51dGUgLyAxXzAwMCkudG9GaXhlZCgzKSxcbiAgICAgICAgICApLFxuICAgICAgICAgIFwiS1ZyL21pblwiOiBNYXRoLmNlaWwoc3RhdC5rdlJlYWRVbml0c1Blck1pbnV0ZSksXG4gICAgICAgICAgXCJLVncvbWluXCI6IE1hdGguY2VpbChzdGF0Lmt2V3JpdGVVbml0c1Blck1pbnV0ZSksXG4gICAgICAgICAgXCJRU2VucS9taW5cIjogTWF0aC5jZWlsKHN0YXQuZW5xdWV1ZVBlck1pbnV0ZSksXG4gICAgICAgICAgXCJRU2RlcS9taW5cIjogTWF0aC5jZWlsKHN0YXQuZGVxdWV1ZVBlck1pbnV0ZSksXG4gICAgICAgIH07XG5cbiAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVvdXRzW2lkXSk7XG4gICAgICAgIHRpbWVvdXRzW2lkXSA9IHNldFRpbWVvdXQoXG4gICAgICAgICAgKGlkVG9EZWxldGU6IHN0cmluZykgPT4ge1xuICAgICAgICAgICAgdG9EZWxldGUucHVzaChpZFRvRGVsZXRlKTtcbiAgICAgICAgICB9LFxuICAgICAgICAgIDMwXzAwMCxcbiAgICAgICAgICBpZCxcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJlbmRlciA9IHJlbmRlclN0cmVhbS5uZXh0KCk7XG4gICAgICAgIHdoaWxlICh0b0RlbGV0ZS5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgY29uc3QgaWRUb0RlbGV0ZSA9IHRvRGVsZXRlLnBvcCgpO1xuICAgICAgICAgIGlmIChpZFRvRGVsZXRlKSB7XG4gICAgICAgICAgICBkZWxldGUgdGFibGVbaWRUb0RlbGV0ZV07XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGxpbmVzVG9DbGVhciA9IHByZXZpb3VzTGVuZ3RoID8gcHJldmlvdXNMZW5ndGggKyA1IDogMTtcbiAgICAgICAgcHJldmlvdXNMZW5ndGggPSBPYmplY3Qua2V5cyh0YWJsZSkubGVuZ3RoO1xuICAgICAgICB0dHkuZ29VcFN5bmMobGluZXNUb0NsZWFyLCBEZW5vLnN0ZG91dCk7XG4gICAgICAgIHR0eS5jbGVhckRvd25TeW5jKERlbm8uc3Rkb3V0KTtcbiAgICAgICAgY29uc3QgZW50cmllcyA9IE9iamVjdC5lbnRyaWVzKHRhYmxlKTtcbiAgICAgICAgLy8gS2luZGEgc29ydCB0aGUgdGFibGVcbiAgICAgICAgZW50cmllcy5zb3J0KChbX2FpZCwgYV0sIFtfYmlkLCBiXSkgPT5cbiAgICAgICAgICBhLnJlZ2lvbi5sb2NhbGVDb21wYXJlKGIucmVnaW9uKVxuICAgICAgICApO1xuICAgICAgICBpZiAoT2JqZWN0LmtleXModGFibGUpLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICBjb25zb2xlLnRhYmxlKE9iamVjdC5mcm9tRW50cmllcyhlbnRyaWVzKSk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc29sZS5sb2coKTtcbiAgICAgIH1cbiAgICB9XG4gIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgc3Bpbm5lci5mYWlsKGBTdHJlYW0gZGlzY29ubmVjdGVkOiAke2Vycm9yfWApO1xuICAgIERlbm8uZXhpdCgxKTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBqc29uKHN0YXRzOiBBc3luY0dlbmVyYXRvcjxQcm9qZWN0U3RhdHM+KSB7XG4gIGZvciBhd2FpdCAoY29uc3Qgc3RhdCBvZiBzdGF0cykge1xuICAgIGNvbnNvbGUubG9nKEpTT04uc3RyaW5naWZ5KHN0YXQpKTtcbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLGtFQUFrRTtBQUdsRSxTQUFTLEdBQUcsUUFBUSxvQkFBb0I7QUFDeEMsT0FBTyxzQkFBc0IsNkJBQTZCO0FBQzFELFNBQVMsSUFBSSxRQUFRLHdCQUF3QjtBQUM3QyxTQUFTLEtBQUssRUFBRSxTQUFTLEVBQUUsR0FBRyxRQUFRLGtCQUFrQjtBQUN4RCxTQUFTLEtBQUssUUFBUSxnQkFBZ0I7QUFFdEMsU0FBUyxNQUFNLFFBQVEsaUNBQWlDO0FBQ3hELFNBQVMsVUFBVSxRQUFRLG9CQUFvQjtBQUUvQyxNQUFNLE9BQU8sQ0FBQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBOEJkLENBQUM7QUFFRCxlQUFlLGVBQWUsY0FBYyxJQUFVO0VBQ3BELElBQUksS0FBSyxJQUFJLEVBQUU7SUFDYixRQUFRLEdBQUcsQ0FBQztJQUNaLEtBQUssSUFBSSxDQUFDO0VBQ1o7RUFDQSxJQUFJLENBQUMsS0FBSyxPQUFPLEVBQUU7SUFDakIsTUFDRTtFQUVKO0VBQ0EsSUFBSTtFQUNKLE9BQVEsS0FBSyxNQUFNO0lBQ2pCLEtBQUs7SUFDTCxLQUFLO01BQ0gsU0FBUyxLQUFLLE1BQU07TUFDcEI7SUFDRixLQUFLO01BQ0gsU0FBUyxXQUFXLEtBQUssTUFBTSxJQUFJLFVBQVU7TUFDN0M7SUFDRjtNQUNFLE1BQ0UsQ0FBQyxnQkFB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