// Copyright 2021 Deno Land Inc. All rights reserved. MIT license.
import { error } from "./../error.ts";
import { semverGreaterThanOrEquals, semverParse, semverValid } from "./../../deps.ts";
import { VERSION } from "./../version.ts";
const help = `deployctl upgrade
Upgrade deployctl to the given version (defaults to latest).

To upgrade to latest version:
deployctl upgrade

To upgrade to specific version:
deployctl upgrade 1.2.3

The version is downloaded from https://deno.land/x/deploy/deployctl.ts

USAGE:
    deployctl upgrade [OPTIONS] [<version>]

OPTIONS:
    -h, --help        Prints help information

ARGS:
    <version>         The version to upgrade to (defaults to latest)
`;
// deno-lint-ignore no-explicit-any
export default async function(rawArgs) {
  const args = {
    help: !!rawArgs.help
  };
  const version = typeof rawArgs._[0] === "string" ? rawArgs._[0] : null;
  if (args.help) {
    console.log(help);
    Deno.exit();
  }
  if (rawArgs._.length > 1) {
    console.error(help);
    error("Too many positional arguments given.");
  }
  if (version && !semverValid(version)) {
    error(`The provided version is invalid.`);
  }
  const { latest, versions } = await getVersions().catch((err)=>{
    error(err.message);
  });
  if (version && !versions.includes(version)) {
    error("The provided version is not found.\n\nVisit https://github.com/denoland/deployctl/releases/ for available releases.");
  }
  if (!version && semverGreaterThanOrEquals(semverParse(VERSION), semverParse(latest))) {
    console.log("You're using the latest version.");
    Deno.exit();
  } else {
    const process = new Deno.Command(Deno.execPath(), {
      args: [
        "install",
        "--allow-read",
        "--allow-write",
        "--allow-env",
        "--allow-net",
        "--allow-run",
        "--allow-sys",
        "--no-check",
        "--force",
        "--quiet",
        `https://deno.land/x/deploy@${version ? version : latest}/deployctl.ts`
      ]
    }).spawn();
    await process.status;
  }
}
export async function getVersions() {
  const aborter = new AbortController();
  const timer = setTimeout(()=>aborter.abort(), 2500);
  const response = await fetch("https://cdn.deno.land/deploy/meta/versions.json", {
    signal: aborter.signal
  });
  if (!response.ok) {
    throw new Error("couldn't fetch the latest version - try again after sometime");
  }
  const data = await response.json();
  clearTimeout(timer);
  return data;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3N1YmNvbW1hbmRzL3VwZ3JhZGUudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gQ29weXJpZ2h0IDIwMjEgRGVubyBMYW5kIEluYy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gTUlUIGxpY2Vuc2UuXG5cbmltcG9ydCB7IGVycm9yIH0gZnJvbSBcIi4vLi4vZXJyb3IudHNcIjtcbmltcG9ydCB7XG4gIHNlbXZlckdyZWF0ZXJUaGFuT3JFcXVhbHMsXG4gIHNlbXZlclBhcnNlLFxuICBzZW12ZXJWYWxpZCxcbn0gZnJvbSBcIi4vLi4vLi4vZGVwcy50c1wiO1xuaW1wb3J0IHsgVkVSU0lPTiB9IGZyb20gXCIuLy4uL3ZlcnNpb24udHNcIjtcblxuY29uc3QgaGVscCA9IGBkZXBsb3ljdGwgdXBncmFkZVxuVXBncmFkZSBkZXBsb3ljdGwgdG8gdGhlIGdpdmVuIHZlcnNpb24gKGRlZmF1bHRzIHRvIGxhdGVzdCkuXG5cblRvIHVwZ3JhZGUgdG8gbGF0ZXN0IHZlcnNpb246XG5kZXBsb3ljdGwgdXBncmFkZVxuXG5UbyB1cGdyYWRlIHRvIHNwZWNpZmljIHZlcnNpb246XG5kZXBsb3ljdGwgdXBncmFkZSAxLjIuM1xuXG5UaGUgdmVyc2lvbiBpcyBkb3dubG9hZGVkIGZyb20gaHR0cHM6Ly9kZW5vLmxhbmQveC9kZXBsb3kvZGVwbG95Y3RsLnRzXG5cblVTQUdFOlxuICAgIGRlcGxveWN0bCB1cGdyYWRlIFtPUFRJT05TXSBbPHZlcnNpb24+XVxuXG5PUFRJT05TOlxuICAgIC1oLCAtLWhlbHAgICAgICAgIFByaW50cyBoZWxwIGluZm9ybWF0aW9uXG5cbkFSR1M6XG4gICAgPHZlcnNpb24+ICAgICAgICAgVGhlIHZlcnNpb24gdG8gdXBncmFkZSB0byAoZGVmYXVsdHMgdG8gbGF0ZXN0KVxuYDtcblxuZXhwb3J0IGludGVyZmFjZSBBcmdzIHtcbiAgaGVscDogYm9vbGVhbjtcbn1cblxuLy8gZGVuby1saW50LWlnbm9yZSBuby1leHBsaWNpdC1hbnlcbmV4cG9ydCBkZWZhdWx0IGFzeW5jIGZ1bmN0aW9uIChyYXdBcmdzOiBSZWNvcmQ8c3RyaW5nLCBhbnk+KTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IGFyZ3M6IEFyZ3MgPSB7XG4gICAgaGVscDogISFyYXdBcmdzLmhlbHAsXG4gIH07XG4gIGNvbnN0IHZlcnNpb24gPSB0eXBlb2YgcmF3QXJncy5fWzBdID09PSBcInN0cmluZ1wiID8gcmF3QXJncy5fWzBdIDogbnVsbDtcbiAgaWYgKGFyZ3MuaGVscCkge1xuICAgIGNvbnNvbGUubG9nKGhlbHApO1xuICAgIERlbm8uZXhpdCgpO1xuICB9XG4gIGlmIChyYXdBcmdzLl8ubGVuZ3RoID4gMSkge1xuICAgIGNvbnNvbGUuZXJyb3IoaGVscCk7XG4gICAgZXJyb3IoXCJUb28gbWFueSBwb3NpdGlvbmFsIGFyZ3VtZW50cyBnaXZlbi5cIik7XG4gIH1cbiAgaWYgKHZlcnNpb24gJiYgIXNlbXZlclZhbGlkKHZlcnNpb24pKSB7XG4gICAgZXJyb3IoYFRoZSBwcm92aWRlZCB2ZXJzaW9uIGlzIGludmFsaWQuYCk7XG4gIH1cblxuICBjb25zdCB7IGxhdGVzdCwgdmVyc2lvbnMgfSA9IGF3YWl0IGdldFZlcnNpb25zKCkuY2F0Y2goKGVycjogVHlwZUVycm9yKSA9PiB7XG4gICAgZXJyb3IoZXJyLm1lc3NhZ2UpO1xuICB9KTtcbiAgaWYgKHZlcnNpb24gJiYgIXZlcnNpb25zLmluY2x1ZGVzKHZlcnNpb24pKSB7XG4gICAgZXJyb3IoXG4gICAgICBcIlRoZSBwcm92aWRlZCB2ZXJzaW9uIGlzIG5vdCBmb3VuZC5cXG5cXG5WaXNpdCBodHRwczovL2dpdGh1Yi5jb20vZGVub2xhbmQvZGVwbG95Y3RsL3JlbGVhc2VzLyBmb3IgYXZhaWxhYmxlIHJlbGVhc2VzLlwiLFxuICAgICk7XG4gIH1cblxuICBpZiAoXG4gICAgIXZlcnNpb24gJiZcbiAgICBzZW12ZXJHcmVhdGVyVGhhbk9yRXF1YWxzKHNlbXZlclBhcnNlKFZFUlNJT04pLCBzZW12ZXJQYXJzZShsYXRlc3QpKVxuICApIHtcbiAgICBjb25zb2xlLmxvZyhcIllvdSdyZSB1c2luZyB0aGUgbGF0ZXN0IHZlcnNpb24uXCIpO1xuICAgIERlbm8uZXhpdCgpO1xuICB9IGVsc2Uge1xuICAgIGNvbnN0IHByb2Nlc3MgPSBuZXcgRGVuby5Db21tYW5kKERlbm8uZXhlY1BhdGgoKSwge1xuICAgICAgYXJnczogW1xuICAgICAgICBcImluc3RhbGxcIixcbiAgICAgICAgXCItLWFsbG93LXJlYWRcIixcbiAgICAgICAgXCItLWFsbG93LXdyaXRlXCIsXG4gICAgICAgIFwiLS1hbGxvdy1lbnZcIixcbiAgICAgICAgXCItLWFsbG93LW5ldFwiLFxuICAgICAgICBcIi0tYWxsb3ctcnVuXCIsXG4gICAgICAgIFwiLS1hbGxvdy1zeXNcIixcbiAgICAgICAgXCItLW5vLWNoZWNrXCIsXG4gICAgICAgIFwiLS1mb3JjZVwiLFxuICAgICAgICBcIi0tcXVpZXRcIixcbiAgICAgICAgYGh0dHBzOi8vZGVuby5sYW5kL3gvZGVwbG95QCR7dmVyc2lvbiA/IHZlcnNpb24gOiBsYXRlc3R9L2RlcGxveWN0bC50c2AsXG4gICAgICBdLFxuICAgIH0pLnNwYXduKCk7XG4gICAgYXdhaXQgcHJvY2Vzcy5zdGF0dXM7XG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGdldFZlcnNpb25zKCk6IFByb21pc2U8XG4gIHsgbGF0ZXN0OiBzdHJpbmc7IHZlcnNpb25zOiBzdHJpbmdbXSB9XG4+IHtcbiAgY29uc3QgYWJvcnRlciA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IGFib3J0ZXIuYWJvcnQoKSwgMjUwMCk7XG4gIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2goXG4gICAgXCJodHRwczovL2Nkbi5kZW5vLmxhbmQvZGVwbG95L21ldGEvdmVyc2lvbnMuanNvblwiLFxuICAgIHsgc2lnbmFsOiBhYm9ydGVyLnNpZ25hbCB9LFxuICApO1xuICBpZiAoIXJlc3BvbnNlLm9rKSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKFxuICAgICAgXCJjb3VsZG4ndCBmZXRjaCB0aGUgbGF0ZXN0IHZlcnNpb24gLSB0cnkgYWdhaW4gYWZ0ZXIgc29tZXRpbWVcIixcbiAgICApO1xuICB9XG4gIGNvbnN0IGRhdGEgPSBhd2FpdCByZXNwb25zZS5qc29uKCk7XG4gIGNsZWFyVGltZW91dCh0aW1lcik7XG4gIHJldHVybiBkYXRhO1xufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLGtFQUFrRTtBQUVsRSxTQUFTLEtBQUssUUFBUSxnQkFBZ0I7QUFDdEMsU0FDRSx5QkFBeUIsRUFDekIsV0FBVyxFQUNYLFdBQVcsUUFDTixrQkFBa0I7QUFDekIsU0FBUyxPQUFPLFFBQVEsa0JBQWtCO0FBRTFDLE1BQU0sT0FBTyxDQUFDOzs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBbUJkLENBQUM7QUFNRCxtQ0FBbUM7QUFDbkMsZUFBZSxlQUFnQixPQUE0QjtFQUN6RCxNQUFNLE9BQWE7SUFDakIsTUFBTSxDQUFDLENBQUMsUUFBUSxJQUFJO0VBQ3RCO0VBQ0EsTUFBTSxVQUFVLE9BQU8sUUFBUSxDQUFDLENBQUMsRUFBRSxLQUFLLFdBQVcsUUFBUSxDQUFDLENBQUMsRUFBRSxHQUFHO0VBQ2xFLElBQUksS0FBSyxJQUFJLEVBQUU7SUFDYixRQUFRLEdBQUcsQ0FBQztJQUNaLEtBQUssSUFBSTtFQUNYO0VBQ0EsSUFBSSxRQUFRLENBQUMsQ0FBQyxNQUFNLEdBQUcsR0FBRztJQUN4QixRQUFRLEtBQUssQ0FBQztJQUNkLE1BQU07RUFDUjtFQUNBLElBQUksV0FBVyxDQUFDLFlBQVksVUFBVTtJQUNwQyxNQUFNLENBQUMsZ0NBQWdDLENBQUM7RUFDMUM7RUFFQSxNQUFNLEVBQUUsTUFBTSxFQUFFLFFBQVEsRUFBRSxHQUFHLE1BQU0sY0FBYyxLQUFLLENBQUMsQ0FBQztJQUN0RCxNQUFNLElBQUksT0FBTztFQUNuQjtFQUNBLElBQUksV0FBVyxDQUFDLFNBQVMsUUFBUSxDQUFDLFVBQVU7SUFDMUMsTUFDRTtFQUVKO0VBRUEsSUFDRSxDQUFDLFdBQ0QsMEJBQTBCLFlBQVksVUFBVSxZQUFZLFVBQzVEO0lBQ0EsUUFBUSxHQUFHLENBQUM7SUFDWixLQUFLLElBQUk7RUFDWCxPQUFPO0lBQ0wsTUFBTSxVQUFVLElBQUksS0FBSyxPQUFPLENBQUMsS0FBSyxRQUFRLElBQUk7TUFDaEQsTUFBTTtRQUNKO1FBQ0E7UUFDQTtRQUNBO1FBQ0E7UUFDQTtRQUNBO1FBQ0E7UUFDQTtRQUNBO1FBQ0EsQ0FBQywyQkFBMkIsRUFBRSxVQUFVLFVBQVUsT0FBTyxhQUFhLENBQUM7T0FDeEU7SUFDSCxHQUFHLEtBQUs7SUFDUixNQUFNLFFBQVEsTUFBTTtFQUN0QjtBQUNGO0FBRUEsT0FBTyxlQUFlO0VBR3BCLE1BQU0sVUFBVSxJQUFJO0VBQ3BCLE1BQU0sUUFBUSxXQUFXLElBQU0sUUFBUSxLQUFLLElBQUk7RUFDaEQsTUFBTSxXQUFXLE1BQU0sTUFDckIsbURBQ0E7SUFBRSxRQUFRLFFBQVEsTUFBTTtFQUFDO0VBRTNCLElBQUksQ0FBQyxTQUFTLEVBQUUsRUFBRTtJQUNoQixNQUFNLElBQUksTUFDUjtFQUVKO0VBQ0EsTUFBTSxPQUFPLE1BQU0sU0FBUyxJQUFJO0VBQ2hDLGFBQWE7RUFDYixPQUFPO0FBQ1QifQ==