import { join } from "./../../deps.ts";
import { getVersions } from "./../subcommands/upgrade.ts";
export function getConfigPaths() {
  const homeDir = Deno.build.os == "windows" ? Deno.env.get("USERPROFILE") : Deno.env.get("HOME");
  const configDir = join(homeDir, ".deno", "deployctl");
  return {
    configDir,
    updatePath: join(configDir, "update.json"),
    credentialsPath: join(configDir, "credentials.json")
  };
}
export async function fetchReleases() {
  try {
    const { latest } = await getVersions();
    const updateInfo = {
      lastFetched: Date.now(),
      latest
    };
    const { updatePath, configDir } = getConfigPaths();
    await Deno.mkdir(configDir, {
      recursive: true
    });
    await Deno.writeFile(updatePath, new TextEncoder().encode(JSON.stringify(updateInfo, null, 2)));
  } catch (_) {
  // We will try again later when the fetch isn't successful,
  // so we shouldn't report errors.
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3V0aWxzL2luZm8udHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgam9pbiB9IGZyb20gXCIuLy4uLy4uL2RlcHMudHNcIjtcbmltcG9ydCB7IGdldFZlcnNpb25zIH0gZnJvbSBcIi4vLi4vc3ViY29tbWFuZHMvdXBncmFkZS50c1wiO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0Q29uZmlnUGF0aHMoKSB7XG4gIGNvbnN0IGhvbWVEaXIgPSBEZW5vLmJ1aWxkLm9zID09IFwid2luZG93c1wiXG4gICAgPyBEZW5vLmVudi5nZXQoXCJVU0VSUFJPRklMRVwiKSFcbiAgICA6IERlbm8uZW52LmdldChcIkhPTUVcIikhO1xuICBjb25zdCBjb25maWdEaXIgPSBqb2luKGhvbWVEaXIsIFwiLmRlbm9cIiwgXCJkZXBsb3ljdGxcIik7XG5cbiAgcmV0dXJuIHtcbiAgICBjb25maWdEaXIsXG4gICAgdXBkYXRlUGF0aDogam9pbihjb25maWdEaXIsIFwidXBkYXRlLmpzb25cIiksXG4gICAgY3JlZGVudGlhbHNQYXRoOiBqb2luKGNvbmZpZ0RpciwgXCJjcmVkZW50aWFscy5qc29uXCIpLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZmV0Y2hSZWxlYXNlcygpIHtcbiAgdHJ5IHtcbiAgICBjb25zdCB7IGxhdGVzdCB9ID0gYXdhaXQgZ2V0VmVyc2lvbnMoKTtcbiAgICBjb25zdCB1cGRhdGVJbmZvID0geyBsYXN0RmV0Y2hlZDogRGF0ZS5ub3coKSwgbGF0ZXN0IH07XG4gICAgY29uc3QgeyB1cGRhdGVQYXRoLCBjb25maWdEaXIgfSA9IGdldENvbmZpZ1BhdGhzKCk7XG4gICAgYXdhaXQgRGVuby5ta2Rpcihjb25maWdEaXIsIHsgcmVjdXJzaXZlOiB0cnVlIH0pO1xuICAgIGF3YWl0IERlbm8ud3JpdGVGaWxlKFxuICAgICAgdXBkYXRlUGF0aCxcbiAgICAgIG5ldyBUZXh0RW5jb2RlcigpLmVuY29kZShKU09OLnN0cmluZ2lmeSh1cGRhdGVJbmZvLCBudWxsLCAyKSksXG4gICAgKTtcbiAgfSBjYXRjaCAoXykge1xuICAgIC8vIFdlIHdpbGwgdHJ5IGFnYWluIGxhdGVyIHdoZW4gdGhlIGZldGNoIGlzbid0IHN1Y2Nlc3NmdWwsXG4gICAgLy8gc28gd2Ugc2hvdWxkbid0IHJlcG9ydCBlcnJvcnMuXG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxTQUFTLElBQUksUUFBUSxrQkFBa0I7QUFDdkMsU0FBUyxXQUFXLFFBQVEsOEJBQThCO0FBRTFELE9BQU8sU0FBUztFQUNkLE1BQU0sVUFBVSxLQUFLLEtBQUssQ0FBQyxFQUFFLElBQUksWUFDN0IsS0FBSyxHQUFHLENBQUMsR0FBRyxDQUFDLGlCQUNiLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQztFQUNqQixNQUFNLFlBQVksS0FBSyxTQUFTLFNBQVM7RUFFekMsT0FBTztJQUNMO0lBQ0EsWUFBWSxLQUFLLFdBQVc7SUFDNUIsaUJBQWlCLEtBQUssV0FBVztFQUNuQztBQUNGO0FBRUEsT0FBTyxlQUFlO0VBQ3BCLElBQUk7SUFDRixNQUFNLEVBQUUsTUFBTSxFQUFFLEdBQUcsTUFBTTtJQUN6QixNQUFNLGFBQWE7TUFBRSxhQUFhLEtBQUssR0FBRztNQUFJO0lBQU87SUFDckQsTUFBTSxFQUFFLFVBQVUsRUFBRSxTQUFTLEVBQUUsR0FBRztJQUNsQyxNQUFNLEtBQUssS0FBSyxDQUFDLFdBQVc7TUFBRSxXQUFXO0lBQUs7SUFDOUMsTUFBTSxLQUFLLFNBQVMsQ0FDbEIsWUFDQSxJQUFJLGNBQWMsTUFBTSxDQUFDLEtBQUssU0FBUyxDQUFDLFlBQVksTUFBTTtFQUU5RCxFQUFFLE9BQU8sR0FBRztFQUNWLDJEQUEyRDtFQUMzRCxpQ0FBaUM7RUFDbkM7QUFDRiJ9