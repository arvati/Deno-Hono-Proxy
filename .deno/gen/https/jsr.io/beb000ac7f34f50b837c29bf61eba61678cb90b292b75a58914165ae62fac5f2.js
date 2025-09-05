import { interruptSpinner, wait } from "./spinner.ts";
import { error } from "./../error.ts";
import { endpoint, USER_AGENT } from "./api.ts";
import tokenStorage from "./token_storage.ts";
import { base64url, sha256 } from "./hashing_encoding.ts";
export default {
  get: tokenStorage.get,
  async provision () {
    // Synchronize provision routine
    // to prevent multiple authorization flows from triggering concurrently
    this.provisionPromise ??= provision();
    const token = await this.provisionPromise;
    this.provisionPromise = null;
    return token;
  },
  provisionPromise: null,
  revoke: tokenStorage.remove
};
async function provision() {
  const spinnerInterrupted = interruptSpinner();
  wait("").start().info("Provisioning a new access token...");
  const randomBytes = crypto.getRandomValues(new Uint8Array(32));
  const claimVerifier = base64url(randomBytes);
  const claimChallenge = base64url(await sha256(claimVerifier));
  const tokenStream = await fetch(`${endpoint()}/api/signin/cli/access_token`, {
    method: "POST",
    headers: {
      "User-Agent": USER_AGENT
    },
    body: claimVerifier
  });
  if (!tokenStream.ok) {
    error(`when requesting an access token: ${await tokenStream.statusText}`);
  }
  const url = `${endpoint()}/signin/cli?claim_challenge=${claimChallenge}`;
  wait("").start().info(`Authorization URL: ${url}`);
  let openCmd;
  const args = [];
  // TODO(arnauorriols): use npm:open or deno.land/x/open when either is compatible
  switch(Deno.build.os){
    case "darwin":
      {
        openCmd = "open";
        break;
      }
    case "linux":
      {
        openCmd = "xdg-open";
        break;
      }
    case "windows":
      {
        // Windows Start-Process is a cmdlet of PowerShell
        openCmd = "PowerShell.exe";
        args.push("Start-Process");
        break;
      }
  }
  args.push(url);
  let open;
  if (openCmd !== undefined) {
    try {
      open = new Deno.Command(openCmd, {
        args,
        stderr: "piped",
        stdout: "piped"
      }).spawn();
    } catch (error) {
      wait("").start().warn("Unexpected error while trying to open the authorization URL in your default browser. Please report it at https://github.com/denoland/deployctl/issues/new.");
      wait({
        text: "",
        indent: 3
      }).start().fail(error.toString());
    }
  }
  if (open == undefined) {
    const warn = "Cannot open the authorization URL automatically. Please navigate to it manually using your usual browser";
    wait("").start().info(warn);
  } else if (!(await open.status).success) {
    const warn = "Failed to open the authorization URL in your default browser. Please navigate to it manually";
    wait("").start().warn(warn);
    let error = new TextDecoder().decode((await open.output()).stderr);
    const errIndent = 2;
    const elipsis = "...";
    const maxErrLength = warn.length - errIndent;
    if (error.length > maxErrLength) {
      error = error.slice(0, maxErrLength - elipsis.length) + elipsis;
    }
    // resulting indentation is 1 less than configured
    wait({
      text: "",
      indent: errIndent + 1
    }).start().fail(error);
  }
  const spinner = wait("Waiting for authorization...").start();
  const tokenOrError = await tokenStream.json();
  if (tokenOrError.error) {
    error(`could not provision the access token: ${tokenOrError.error}`);
  }
  await tokenStorage.store(tokenOrError.token);
  spinner.succeed("Token obtained successfully");
  spinnerInterrupted.resume();
  return tokenOrError.token;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3V0aWxzL2FjY2Vzc190b2tlbi50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBpbnRlcnJ1cHRTcGlubmVyLCB3YWl0IH0gZnJvbSBcIi4vc3Bpbm5lci50c1wiO1xuaW1wb3J0IHsgZXJyb3IgfSBmcm9tIFwiLi8uLi9lcnJvci50c1wiO1xuaW1wb3J0IHsgZW5kcG9pbnQsIFVTRVJfQUdFTlQgfSBmcm9tIFwiLi9hcGkudHNcIjtcbmltcG9ydCB0b2tlblN0b3JhZ2UgZnJvbSBcIi4vdG9rZW5fc3RvcmFnZS50c1wiO1xuaW1wb3J0IHsgYmFzZTY0dXJsLCBzaGEyNTYgfSBmcm9tIFwiLi9oYXNoaW5nX2VuY29kaW5nLnRzXCI7XG5cbmV4cG9ydCBkZWZhdWx0IHtcbiAgZ2V0OiB0b2tlblN0b3JhZ2UuZ2V0LFxuXG4gIGFzeW5jIHByb3Zpc2lvbigpIHtcbiAgICAvLyBTeW5jaHJvbml6ZSBwcm92aXNpb24gcm91dGluZVxuICAgIC8vIHRvIHByZXZlbnQgbXVsdGlwbGUgYXV0aG9yaXphdGlvbiBmbG93cyBmcm9tIHRyaWdnZXJpbmcgY29uY3VycmVudGx5XG4gICAgdGhpcy5wcm92aXNpb25Qcm9taXNlID8/PSBwcm92aXNpb24oKTtcbiAgICBjb25zdCB0b2tlbiA9IGF3YWl0IHRoaXMucHJvdmlzaW9uUHJvbWlzZTtcbiAgICB0aGlzLnByb3Zpc2lvblByb21pc2UgPSBudWxsO1xuICAgIHJldHVybiB0b2tlbjtcbiAgfSxcbiAgcHJvdmlzaW9uUHJvbWlzZTogbnVsbCBhcyBQcm9taXNlPHN0cmluZz4gfCBudWxsLFxuXG4gIHJldm9rZTogdG9rZW5TdG9yYWdlLnJlbW92ZSxcbn07XG5cbmFzeW5jIGZ1bmN0aW9uIHByb3Zpc2lvbigpOiBQcm9taXNlPHN0cmluZz4ge1xuICBjb25zdCBzcGlubmVySW50ZXJydXB0ZWQgPSBpbnRlcnJ1cHRTcGlubmVyKCk7XG4gIHdhaXQoXCJcIikuc3RhcnQoKS5pbmZvKFwiUHJvdmlzaW9uaW5nIGEgbmV3IGFjY2VzcyB0b2tlbi4uLlwiKTtcbiAgY29uc3QgcmFuZG9tQnl0ZXMgPSBjcnlwdG8uZ2V0UmFuZG9tVmFsdWVzKG5ldyBVaW50OEFycmF5KDMyKSk7XG4gIGNvbnN0IGNsYWltVmVyaWZpZXIgPSBiYXNlNjR1cmwocmFuZG9tQnl0ZXMpO1xuICBjb25zdCBjbGFpbUNoYWxsZW5nZSA9IGJhc2U2NHVybChhd2FpdCBzaGEyNTYoY2xhaW1WZXJpZmllcikpO1xuXG4gIGNvbnN0IHRva2VuU3RyZWFtID0gYXdhaXQgZmV0Y2goXG4gICAgYCR7ZW5kcG9pbnQoKX0vYXBpL3NpZ25pbi9jbGkvYWNjZXNzX3Rva2VuYCxcbiAgICB7XG4gICAgICBtZXRob2Q6IFwiUE9TVFwiLFxuICAgICAgaGVhZGVyczogeyBcIlVzZXItQWdlbnRcIjogVVNFUl9BR0VOVCB9LFxuICAgICAgYm9keTogY2xhaW1WZXJpZmllcixcbiAgICB9LFxuICApO1xuICBpZiAoIXRva2VuU3RyZWFtLm9rKSB7XG4gICAgZXJyb3IoXG4gICAgICBgd2hlbiByZXF1ZXN0aW5nIGFuIGFjY2VzcyB0b2tlbjogJHthd2FpdCB0b2tlblN0cmVhbS5zdGF0dXNUZXh0fWAsXG4gICAgKTtcbiAgfVxuICBjb25zdCB1cmwgPSBgJHtlbmRwb2ludCgpfS9zaWduaW4vY2xpP2NsYWltX2NoYWxsZW5nZT0ke2NsYWltQ2hhbGxlbmdlfWA7XG5cbiAgd2FpdChcIlwiKS5zdGFydCgpLmluZm8oYEF1dGhvcml6YXRpb24gVVJMOiAke3VybH1gKTtcbiAgbGV0IG9wZW5DbWQ7XG4gIGNvbnN0IGFyZ3MgPSBbXTtcbiAgLy8gVE9ETyhhcm5hdW9ycmlvbHMpOiB1c2UgbnBtOm9wZW4gb3IgZGVuby5sYW5kL3gvb3BlbiB3aGVuIGVpdGhlciBpcyBjb21wYXRpYmxlXG4gIHN3aXRjaCAoRGVuby5idWlsZC5vcykge1xuICAgIGNhc2UgXCJkYXJ3aW5cIjoge1xuICAgICAgb3BlbkNtZCA9IFwib3BlblwiO1xuICAgICAgYnJlYWs7XG4gICAgfVxuICAgIGNhc2UgXCJsaW51eFwiOiB7XG4gICAgICBvcGVuQ21kID0gXCJ4ZGctb3BlblwiO1xuICAgICAgYnJlYWs7XG4gICAgfVxuICAgIGNhc2UgXCJ3aW5kb3dzXCI6IHtcbiAgICAgIC8vIFdpbmRvd3MgU3RhcnQtUHJvY2VzcyBpcyBhIGNtZGxldCBvZiBQb3dlclNoZWxsXG4gICAgICBvcGVuQ21kID0gXCJQb3dlclNoZWxsLmV4ZVwiO1xuICAgICAgYXJncy5wdXNoKFwiU3RhcnQtUHJvY2Vzc1wiKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuICBhcmdzLnB1c2godXJsKTtcbiAgbGV0IG9wZW47XG4gIGlmIChvcGVuQ21kICE9PSB1bmRlZmluZWQpIHtcbiAgICB0cnkge1xuICAgICAgb3BlbiA9IG5ldyBEZW5vLkNvbW1hbmQob3BlbkNtZCwge1xuICAgICAgICBhcmdzLFxuICAgICAgICBzdGRlcnI6IFwicGlwZWRcIixcbiAgICAgICAgc3Rkb3V0OiBcInBpcGVkXCIsXG4gICAgICB9KVxuICAgICAgICAuc3Bhd24oKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgd2FpdChcIlwiKS5zdGFydCgpLndhcm4oXG4gICAgICAgIFwiVW5leHBlY3RlZCBlcnJvciB3aGlsZSB0cnlpbmcgdG8gb3BlbiB0aGUgYXV0aG9yaXphdGlvbiBVUkwgaW4geW91ciBkZWZhdWx0IGJyb3dzZXIuIFBsZWFzZSByZXBvcnQgaXQgYXQgaHR0cHM6Ly9naXRodWIuY29tL2Rlbm9sYW5kL2RlcGxveWN0bC9pc3N1ZXMvbmV3LlwiLFxuICAgICAgKTtcbiAgICAgIHdhaXQoeyB0ZXh0OiBcIlwiLCBpbmRlbnQ6IDMgfSkuc3RhcnQoKS5mYWlsKGVycm9yLnRvU3RyaW5nKCkpO1xuICAgIH1cbiAgfVxuICBpZiAob3BlbiA9PSB1bmRlZmluZWQpIHtcbiAgICBjb25zdCB3YXJuID1cbiAgICAgIFwiQ2Fubm90IG9wZW4gdGhlIGF1dGhvcml6YXRpb24gVVJMIGF1dG9tYXRpY2FsbHkuIFBsZWFzZSBuYXZpZ2F0ZSB0byBpdCBtYW51YWxseSB1c2luZyB5b3VyIHVzdWFsIGJyb3dzZXJcIjtcbiAgICB3YWl0KFwiXCIpLnN0YXJ0KCkuaW5mbyh3YXJuKTtcbiAgfSBlbHNlIGlmICghKGF3YWl0IG9wZW4uc3RhdHVzKS5zdWNjZXNzKSB7XG4gICAgY29uc3Qgd2FybiA9XG4gICAgICBcIkZhaWxlZCB0byBvcGVuIHRoZSBhdXRob3JpemF0aW9uIFVSTCBpbiB5b3VyIGRlZmF1bHQgYnJvd3Nlci4gUGxlYXNlIG5hdmlnYXRlIHRvIGl0IG1hbnVhbGx5XCI7XG4gICAgd2FpdChcIlwiKS5zdGFydCgpLndhcm4od2Fybik7XG4gICAgbGV0IGVycm9yID0gbmV3IFRleHREZWNvZGVyKCkuZGVjb2RlKChhd2FpdCBvcGVuLm91dHB1dCgpKS5zdGRlcnIpO1xuICAgIGNvbnN0IGVyckluZGVudCA9IDI7XG4gICAgY29uc3QgZWxpcHNpcyA9IFwiLi4uXCI7XG4gICAgY29uc3QgbWF4RXJyTGVuZ3RoID0gd2Fybi5sZW5ndGggLSBlcnJJbmRlbnQ7XG4gICAgaWYgKGVycm9yLmxlbmd0aCA+IG1heEVyckxlbmd0aCkge1xuICAgICAgZXJyb3IgPSBlcnJvci5zbGljZSgwLCBtYXhFcnJMZW5ndGggLSBlbGlwc2lzLmxlbmd0aCkgKyBlbGlwc2lzO1xuICAgIH1cbiAgICAvLyByZXN1bHRpbmcgaW5kZW50YXRpb24gaXMgMSBsZXNzIHRoYW4gY29uZmlndXJlZFxuICAgIHdhaXQoeyB0ZXh0OiBcIlwiLCBpbmRlbnQ6IGVyckluZGVudCArIDEgfSkuc3RhcnQoKS5mYWlsKGVycm9yKTtcbiAgfVxuXG4gIGNvbnN0IHNwaW5uZXIgPSB3YWl0KFwiV2FpdGluZyBmb3IgYXV0aG9yaXphdGlvbi4uLlwiKS5zdGFydCgpO1xuXG4gIGNvbnN0IHRva2VuT3JFcnJvciA9IGF3YWl0IHRva2VuU3RyZWFtLmpzb24oKTtcblxuICBpZiAodG9rZW5PckVycm9yLmVycm9yKSB7XG4gICAgZXJyb3IoYGNvdWxkIG5vdCBwcm92aXNpb24gdGhlIGFjY2VzcyB0b2tlbjogJHt0b2tlbk9yRXJyb3IuZXJyb3J9YCk7XG4gIH1cblxuICBhd2FpdCB0b2tlblN0b3JhZ2Uuc3RvcmUodG9rZW5PckVycm9yLnRva2VuKTtcbiAgc3Bpbm5lci5zdWNjZWVkKFwiVG9rZW4gb2J0YWluZWQgc3VjY2Vzc2Z1bGx5XCIpO1xuICBzcGlubmVySW50ZXJydXB0ZWQucmVzdW1lKCk7XG4gIHJldHVybiB0b2tlbk9yRXJyb3IudG9rZW47XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsU0FBUyxnQkFBZ0IsRUFBRSxJQUFJLFFBQVEsZUFBZTtBQUN0RCxTQUFTLEtBQUssUUFBUSxnQkFBZ0I7QUFDdEMsU0FBUyxRQUFRLEVBQUUsVUFBVSxRQUFRLFdBQVc7QUFDaEQsT0FBTyxrQkFBa0IscUJBQXFCO0FBQzlDLFNBQVMsU0FBUyxFQUFFLE1BQU0sUUFBUSx3QkFBd0I7QUFFMUQsZUFBZTtFQUNiLEtBQUssYUFBYSxHQUFHO0VBRXJCLE1BQU07SUFDSixnQ0FBZ0M7SUFDaEMsdUVBQXVFO0lBQ3ZFLElBQUksQ0FBQyxnQkFBZ0IsS0FBSztJQUMxQixNQUFNLFFBQVEsTUFBTSxJQUFJLENBQUMsZ0JBQWdCO0lBQ3pDLElBQUksQ0FBQyxnQkFBZ0IsR0FBRztJQUN4QixPQUFPO0VBQ1Q7RUFDQSxrQkFBa0I7RUFFbEIsUUFBUSxhQUFhLE1BQU07QUFDN0IsRUFBRTtBQUVGLGVBQWU7RUFDYixNQUFNLHFCQUFxQjtFQUMzQixLQUFLLElBQUksS0FBSyxHQUFHLElBQUksQ0FBQztFQUN0QixNQUFNLGNBQWMsT0FBTyxlQUFlLENBQUMsSUFBSSxXQUFXO0VBQzFELE1BQU0sZ0JBQWdCLFVBQVU7RUFDaEMsTUFBTSxpQkFBaUIsVUFBVSxNQUFNLE9BQU87RUFFOUMsTUFBTSxjQUFjLE1BQU0sTUFDeEIsQ0FBQyxFQUFFLFdBQVcsNEJBQTRCLENBQUMsRUFDM0M7SUFDRSxRQUFRO0lBQ1IsU0FBUztNQUFFLGNBQWM7SUFBVztJQUNwQyxNQUFNO0VBQ1I7RUFFRixJQUFJLENBQUMsWUFBWSxFQUFFLEVBQUU7SUFDbkIsTUFDRSxDQUFDLGlDQUFpQyxFQUFFLE1BQU0sWUFBWSxVQUFVLENBQUMsQ0FBQztFQUV0RTtFQUNBLE1BQU0sTUFBTSxDQUFDLEVBQUUsV0FBVyw0QkFBNEIsRUFBRSxlQUFlLENBQUM7RUFFeEUsS0FBSyxJQUFJLEtBQUssR0FBRyxJQUFJLENBQUMsQ0FBQyxtQkFBbUIsRUFBRSxJQUFJLENBQUM7RUFDakQsSUFBSTtFQUNKLE1BQU0sT0FBTyxFQUFFO0VBQ2YsaUZBQWlGO0VBQ2pGLE9BQVEsS0FBSyxLQUFLLENBQUMsRUFBRTtJQUNuQixLQUFLO01BQVU7UUFDYixVQUFVO1FBQ1Y7TUFDRjtJQUNBLEtBQUs7TUFBUztRQUNaLFVBQVU7UUFDVjtNQUNGO0lBQ0EsS0FBSztNQUFXO1FBQ2Qsa0RBQWtEO1FBQ2xELFVBQVU7UUFDVixLQUFLLElBQUksQ0FBQztRQUNWO01BQ0Y7RUFDRjtFQUNBLEtBQUssSUFBSSxDQUFDO0VBQ1YsSUFBSTtFQUNKLElBQUksWUFBWSxXQUFXO0lBQ3pCLElBQUk7TUFDRixPQUFPLElBQUksS0FBSyxPQUFPLENBQUMsU0FBUztRQUMvQjtRQUNBLFFBQVE7UUFDUixRQUFRO01BQ1YsR0FDRyxLQUFLO0lBQ1YsRUFBRSxPQUFPLE9BQU87TUFDZCxLQUFLLElBQUksS0FBSyxHQUFHLElBQUksQ0FDbkI7TUFFRixLQUFLO1FBQUUsTUFBTTtRQUFJLFFBQVE7TUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJLENBQUMsTUFBTSxRQUFRO0lBQzNEO0VBQ0Y7RUFDQSxJQUFJLFFBQVEsV0FBVztJQUNyQixNQUFNLE9BQ0o7SUFDRixLQUFLLElBQUksS0FBSyxHQUFHLElBQUksQ0FBQztFQUN4QixPQUFPLElBQUksQ0FBQyxDQUFDLE1BQU0sS0FBSyxNQUFNLEVBQUUsT0FBTyxFQUFFO0lBQ3ZDLE1BQU0sT0FDSjtJQUNGLEtBQUssSUFBSSxLQUFLLEdBQUcsSUFBSSxDQUFDO0lBQ3RCLElBQUksUUFBUSxJQUFJLGNBQWMsTUFBTSxDQUFDLENBQUMsTUFBTSxLQUFLLE1BQU0sRUFBRSxFQUFFLE1BQU07SUFDakUsTUFBTSxZQUFZO0lBQ2xCLE1BQU0sVUFBVTtJQUNoQixNQUFNLGVBQWUsS0FBSyxNQUFNLEdBQUc7SUFDbkMsSUFBSSxNQUFNLE1BQU0sR0FBRyxjQUFjO01BQy9CLFFBQVEsTUFBTSxLQUFLLENBQUMsR0FBRyxlQUFlLFFBQVEsTUFBTSxJQUFJO0lBQzFEO0lBQ0Esa0RBQWtEO0lBQ2xELEtBQUs7TUFBRSxNQUFNO01BQUksUUFBUSxZQUFZO0lBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSSxDQUFDO0VBQ3pEO0VBRUEsTUFBTSxVQUFVLEtBQUssZ0NBQWdDLEtBQUs7RUFFMUQsTUFBTSxlQUFlLE1BQU0sWUFBWSxJQUFJO0VBRTNDLElBQUksYUFBYSxLQUFLLEVBQUU7SUFDdEIsTUFBTSxDQUFDLHNDQUFzQyxFQUFFLGFBQWEsS0FBSyxDQUFDLENBQUM7RUFDckU7RUFFQSxNQUFNLGFBQWEsS0FBSyxDQUFDLGFBQWEsS0FBSztFQUMzQyxRQUFRLE9BQU8sQ0FBQztFQUNoQixtQkFBbUIsTUFBTTtFQUN6QixPQUFPLGFBQWEsS0FBSztBQUMzQiJ9