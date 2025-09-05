import { dotenv } from "./../../deps.ts";
/**
 * Obtain the env variables provided by the user with the --env and --env-file options.
 *
 * Both --env and --env-file options can be used multiple times. In case of conflict, the last
 * option takes precedence. Env vars set with --env always takes precedence over envs in env files.
 */ export async function envVarsFromArgs(args) {
  const fileEnvs = (await Promise.all(args["env-file"].map((envFile)=>dotenv.load({
      ...envFile ? {
        envPath: envFile
      } : {}
    })))).reduce((a, b)=>Object.assign(a, b), {});
  const standaloneEnvs = dotenv.parse(args.env.join("\n"));
  const envVars = {
    ...fileEnvs,
    ...standaloneEnvs
  };
  return Object.keys(envVars).length > 0 ? envVars : null;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3V0aWxzL2Vudl92YXJzLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGRvdGVudiB9IGZyb20gXCIuLy4uLy4uL2RlcHMudHNcIjtcbmltcG9ydCB7IEFyZ3MgfSBmcm9tIFwiLi8uLi9hcmdzLnRzXCI7XG5cbi8qKlxuICogT2J0YWluIHRoZSBlbnYgdmFyaWFibGVzIHByb3ZpZGVkIGJ5IHRoZSB1c2VyIHdpdGggdGhlIC0tZW52IGFuZCAtLWVudi1maWxlIG9wdGlvbnMuXG4gKlxuICogQm90aCAtLWVudiBhbmQgLS1lbnYtZmlsZSBvcHRpb25zIGNhbiBiZSB1c2VkIG11bHRpcGxlIHRpbWVzLiBJbiBjYXNlIG9mIGNvbmZsaWN0LCB0aGUgbGFzdFxuICogb3B0aW9uIHRha2VzIHByZWNlZGVuY2UuIEVudiB2YXJzIHNldCB3aXRoIC0tZW52IGFsd2F5cyB0YWtlcyBwcmVjZWRlbmNlIG92ZXIgZW52cyBpbiBlbnYgZmlsZXMuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBlbnZWYXJzRnJvbUFyZ3MoXG4gIGFyZ3M6IEFyZ3MsXG4pOiBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHN0cmluZz4gfCBudWxsPiB7XG4gIGNvbnN0IGZpbGVFbnZzID0gKGF3YWl0IFByb21pc2UuYWxsKFxuICAgIGFyZ3NbXCJlbnYtZmlsZVwiXS5tYXAoKGVudkZpbGUpID0+XG4gICAgICBkb3RlbnYubG9hZCh7IC4uLmVudkZpbGUgPyB7IGVudlBhdGg6IGVudkZpbGUgfSA6IHt9IH0pXG4gICAgKSxcbiAgKSkucmVkdWNlKChhLCBiKSA9PiBPYmplY3QuYXNzaWduKGEsIGIpLCB7fSk7XG4gIGNvbnN0IHN0YW5kYWxvbmVFbnZzID0gZG90ZW52LnBhcnNlKGFyZ3MuZW52LmpvaW4oXCJcXG5cIikpO1xuICBjb25zdCBlbnZWYXJzID0ge1xuICAgIC4uLmZpbGVFbnZzLFxuICAgIC4uLnN0YW5kYWxvbmVFbnZzLFxuICB9O1xuICByZXR1cm4gT2JqZWN0LmtleXMoZW52VmFycykubGVuZ3RoID4gMCA/IGVudlZhcnMgOiBudWxsO1xufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFNBQVMsTUFBTSxRQUFRLGtCQUFrQjtBQUd6Qzs7Ozs7Q0FLQyxHQUNELE9BQU8sZUFBZSxnQkFDcEIsSUFBVTtFQUVWLE1BQU0sV0FBVyxDQUFDLE1BQU0sUUFBUSxHQUFHLENBQ2pDLElBQUksQ0FBQyxXQUFXLENBQUMsR0FBRyxDQUFDLENBQUMsVUFDcEIsT0FBTyxJQUFJLENBQUM7TUFBRSxHQUFHLFVBQVU7UUFBRSxTQUFTO01BQVEsSUFBSSxDQUFDLENBQUM7SUFBQyxJQUV4RCxFQUFFLE1BQU0sQ0FBQyxDQUFDLEdBQUcsSUFBTSxPQUFPLE1BQU0sQ0FBQyxHQUFHLElBQUksQ0FBQztFQUMxQyxNQUFNLGlCQUFpQixPQUFPLEtBQUssQ0FBQyxLQUFLLEdBQUcsQ0FBQyxJQUFJLENBQUM7RUFDbEQsTUFBTSxVQUFVO0lBQ2QsR0FBRyxRQUFRO0lBQ1gsR0FBRyxjQUFjO0VBQ25CO0VBQ0EsT0FBTyxPQUFPLElBQUksQ0FBQyxTQUFTLE1BQU0sR0FBRyxJQUFJLFVBQVU7QUFDckQifQ==