import { API, isTerminal } from "./../utils/mod.ts";
import TokenProvisioner from "./../utils/access_token.ts";
import { error } from "./../error.ts";
import { wait } from "./../utils/spinner.ts";
const help = `Perform API calls to any endpoint of the Deploy API (ALPHA)

EXAMPLES:

Get the details of an organization:

    deployctl api organizations/04f19625-35d3-4c05-857e-bcaa3b0af374

Create a project in an organization:

    deployctl --method=POST --body='{"name": "my-project"}' organizations/04f19625-35d3-4c05-857e-bcaa3b0af374/projects

You can find the specification of the API in https://apidocs.deno.com

USAGE:
    deployctl api [OPTIONS] <ENDPOINT>

OPTIONS:
    -h, --help                   Prints this help information
        --method=<HTTP-METHOD>   HTTP method to use (defaults to GET)
        --body=<JSON>            Body of the request. The provided string is sent as is to the API
        --format=<overview|body> Output an overview of the response with the headers and the (possibly truncated) body, or just the body (verbatim). 
                                 Defaults to 'overview' when stdout is a tty, and 'body' otherwise.  
        --token=<TOKEN>          The API token to use (defaults to auto-provisioned token)
`;
export default async function(args) {
  if (args.help) {
    console.log(help);
    Deno.exit(0);
  }
  let endpoint = args._.shift()?.toString();
  if (!endpoint) {
    error("Missing endpoint positional argument. USAGE: deployctl api <endpoint>");
  }
  let format;
  switch(args.format){
    case "overview":
    case "body":
      format = args.format;
      break;
    case undefined:
      format = isTerminal(Deno.stdout) ? "overview" : "body";
      break;
    default:
      error(`Invalid format '${args.format}'. Supported values for the --format option are 'overview' or 'body'`);
  }
  if (!endpoint.startsWith("/")) {
    endpoint = `/${endpoint}`;
  }
  if (!/^\/v\d+\//.test(endpoint)) {
    endpoint = `/v1${endpoint}`;
  }
  const method = (args.method || "GET").toUpperCase();
  const spinner = wait(`Requesting API endpoint '${endpoint}'...`).start();
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  try {
    const response = await api.request(endpoint, {
      method,
      body: args.body
    });
    spinner.succeed(`Received response from the API`);
    switch(format){
      case "overview":
        {
          const body = response.headers.get("Content-Type") === "application/json" ? await response.json() : await response.text();
          const headers = response.headers;
          console.log("-----[ HEADERS ]-----");
          console.log(method, response.url);
          console.log("Status:", response.status);
          console.log(headers);
          console.log("-----[ BODY ]--------");
          console.log(body);
          break;
        }
      case "body":
        {
          console.log(await response.text());
          break;
        }
    }
  } catch (err) {
    error(err);
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3N1YmNvbW1hbmRzL2FwaS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBBcmdzIH0gZnJvbSBcIi4vLi4vYXJncy50c1wiO1xuaW1wb3J0IHsgQVBJLCBpc1Rlcm1pbmFsIH0gZnJvbSBcIi4vLi4vdXRpbHMvbW9kLnRzXCI7XG5pbXBvcnQgVG9rZW5Qcm92aXNpb25lciBmcm9tIFwiLi8uLi91dGlscy9hY2Nlc3NfdG9rZW4udHNcIjtcbmltcG9ydCB7IGVycm9yIH0gZnJvbSBcIi4vLi4vZXJyb3IudHNcIjtcbmltcG9ydCB7IHdhaXQgfSBmcm9tIFwiLi8uLi91dGlscy9zcGlubmVyLnRzXCI7XG5cbmNvbnN0IGhlbHAgPSBgUGVyZm9ybSBBUEkgY2FsbHMgdG8gYW55IGVuZHBvaW50IG9mIHRoZSBEZXBsb3kgQVBJIChBTFBIQSlcblxuRVhBTVBMRVM6XG5cbkdldCB0aGUgZGV0YWlscyBvZiBhbiBvcmdhbml6YXRpb246XG5cbiAgICBkZXBsb3ljdGwgYXBpIG9yZ2FuaXphdGlvbnMvMDRmMTk2MjUtMzVkMy00YzA1LTg1N2UtYmNhYTNiMGFmMzc0XG5cbkNyZWF0ZSBhIHByb2plY3QgaW4gYW4gb3JnYW5pemF0aW9uOlxuXG4gICAgZGVwbG95Y3RsIC0tbWV0aG9kPVBPU1QgLS1ib2R5PSd7XCJuYW1lXCI6IFwibXktcHJvamVjdFwifScgb3JnYW5pemF0aW9ucy8wNGYxOTYyNS0zNWQzLTRjMDUtODU3ZS1iY2FhM2IwYWYzNzQvcHJvamVjdHNcblxuWW91IGNhbiBmaW5kIHRoZSBzcGVjaWZpY2F0aW9uIG9mIHRoZSBBUEkgaW4gaHR0cHM6Ly9hcGlkb2NzLmRlbm8uY29tXG5cblVTQUdFOlxuICAgIGRlcGxveWN0bCBhcGkgW09QVElPTlNdIDxFTkRQT0lOVD5cblxuT1BUSU9OUzpcbiAgICAtaCwgLS1oZWxwICAgICAgICAgICAgICAgICAgIFByaW50cyB0aGlzIGhlbHAgaW5mb3JtYXRpb25cbiAgICAgICAgLS1tZXRob2Q9PEhUVFAtTUVUSE9EPiAgIEhUVFAgbWV0aG9kIHRvIHVzZSAoZGVmYXVsdHMgdG8gR0VUKVxuICAgICAgICAtLWJvZHk9PEpTT04+ICAgICAgICAgICAgQm9keSBvZiB0aGUgcmVxdWVzdC4gVGhlIHByb3ZpZGVkIHN0cmluZyBpcyBzZW50IGFzIGlzIHRvIHRoZSBBUElcbiAgICAgICAgLS1mb3JtYXQ9PG92ZXJ2aWV3fGJvZHk+IE91dHB1dCBhbiBvdmVydmlldyBvZiB0aGUgcmVzcG9uc2Ugd2l0aCB0aGUgaGVhZGVycyBhbmQgdGhlIChwb3NzaWJseSB0cnVuY2F0ZWQpIGJvZHksIG9yIGp1c3QgdGhlIGJvZHkgKHZlcmJhdGltKS4gXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBEZWZhdWx0cyB0byAnb3ZlcnZpZXcnIHdoZW4gc3Rkb3V0IGlzIGEgdHR5LCBhbmQgJ2JvZHknIG90aGVyd2lzZS4gIFxuICAgICAgICAtLXRva2VuPTxUT0tFTj4gICAgICAgICAgVGhlIEFQSSB0b2tlbiB0byB1c2UgKGRlZmF1bHRzIHRvIGF1dG8tcHJvdmlzaW9uZWQgdG9rZW4pXG5gO1xuXG5leHBvcnQgZGVmYXVsdCBhc3luYyBmdW5jdGlvbiAoYXJnczogQXJncyk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoYXJncy5oZWxwKSB7XG4gICAgY29uc29sZS5sb2coaGVscCk7XG4gICAgRGVuby5leGl0KDApO1xuICB9XG4gIGxldCBlbmRwb2ludCA9IGFyZ3MuXy5zaGlmdCgpPy50b1N0cmluZygpO1xuICBpZiAoIWVuZHBvaW50KSB7XG4gICAgZXJyb3IoXG4gICAgICBcIk1pc3NpbmcgZW5kcG9pbnQgcG9zaXRpb25hbCBhcmd1bWVudC4gVVNBR0U6IGRlcGxveWN0bCBhcGkgPGVuZHBvaW50PlwiLFxuICAgICk7XG4gIH1cblxuICBsZXQgZm9ybWF0OiBcIm92ZXJ2aWV3XCIgfCBcImJvZHlcIjtcbiAgc3dpdGNoIChhcmdzLmZvcm1hdCkge1xuICAgIGNhc2UgXCJvdmVydmlld1wiOlxuICAgIGNhc2UgXCJib2R5XCI6XG4gICAgICBmb3JtYXQgPSBhcmdzLmZvcm1hdDtcbiAgICAgIGJyZWFrO1xuICAgIGNhc2UgdW5kZWZpbmVkOlxuICAgICAgZm9ybWF0ID0gaXNUZXJtaW5hbChEZW5vLnN0ZG91dCkgPyBcIm92ZXJ2aWV3XCIgOiBcImJvZHlcIjtcbiAgICAgIGJyZWFrO1xuICAgIGRlZmF1bHQ6XG4gICAgICBlcnJvcihcbiAgICAgICAgYEludmFsaWQgZm9ybWF0ICcke2FyZ3MuZm9ybWF0fScuIFN1cHBvcnRlZCB2YWx1ZXMgZm9yIHRoZSAtLWZvcm1hdCBvcHRpb24gYXJlICdvdmVydmlldycgb3IgJ2JvZHknYCxcbiAgICAgICk7XG4gIH1cblxuICBpZiAoIWVuZHBvaW50LnN0YXJ0c1dpdGgoXCIvXCIpKSB7XG4gICAgZW5kcG9pbnQgPSBgLyR7ZW5kcG9pbnR9YDtcbiAgfVxuICBpZiAoIS9eXFwvdlxcZCtcXC8vLnRlc3QoZW5kcG9pbnQpKSB7XG4gICAgZW5kcG9pbnQgPSBgL3YxJHtlbmRwb2ludH1gO1xuICB9XG4gIGNvbnN0IG1ldGhvZCA9IChhcmdzLm1ldGhvZCB8fCBcIkdFVFwiKS50b1VwcGVyQ2FzZSgpO1xuICBjb25zdCBzcGlubmVyID0gd2FpdChgUmVxdWVzdGluZyBBUEkgZW5kcG9pbnQgJyR7ZW5kcG9pbnR9Jy4uLmApLnN0YXJ0KCk7XG4gIGNvbnN0IGFwaSA9IGFyZ3MudG9rZW5cbiAgICA/IEFQSS5mcm9tVG9rZW4oYXJncy50b2tlbilcbiAgICA6IEFQSS53aXRoVG9rZW5Qcm92aXNpb25lcihUb2tlblByb3Zpc2lvbmVyKTtcbiAgdHJ5IHtcbiAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGFwaS5yZXF1ZXN0KGVuZHBvaW50LCB7XG4gICAgICBtZXRob2QsXG4gICAgICBib2R5OiBhcmdzLmJvZHksXG4gICAgfSk7XG4gICAgc3Bpbm5lci5zdWNjZWVkKGBSZWNlaXZlZCByZXNwb25zZSBmcm9tIHRoZSBBUElgKTtcbiAgICBzd2l0Y2ggKGZvcm1hdCkge1xuICAgICAgY2FzZSBcIm92ZXJ2aWV3XCI6IHtcbiAgICAgICAgY29uc3QgYm9keSA9IHJlc3BvbnNlLmhlYWRlcnMuZ2V0KFwiQ29udGVudC1UeXBlXCIpID09PSBcImFwcGxpY2F0aW9uL2pzb25cIlxuICAgICAgICAgID8gYXdhaXQgcmVzcG9uc2UuanNvbigpXG4gICAgICAgICAgOiBhd2FpdCByZXNwb25zZS50ZXh0KCk7XG4gICAgICAgIGNvbnN0IGhlYWRlcnMgPSByZXNwb25zZS5oZWFkZXJzO1xuICAgICAgICBjb25zb2xlLmxvZyhcIi0tLS0tWyBIRUFERVJTIF0tLS0tLVwiKTtcbiAgICAgICAgY29uc29sZS5sb2cobWV0aG9kLCByZXNwb25zZS51cmwpO1xuICAgICAgICBjb25zb2xlLmxvZyhcIlN0YXR1czpcIiwgcmVzcG9uc2Uuc3RhdHVzKTtcbiAgICAgICAgY29uc29sZS5sb2coaGVhZGVycyk7XG4gICAgICAgIGNvbnNvbGUubG9nKFwiLS0tLS1bIEJPRFkgXS0tLS0tLS0tXCIpO1xuICAgICAgICBjb25zb2xlLmxvZyhib2R5KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlIFwiYm9keVwiOiB7XG4gICAgICAgIGNvbnNvbGUubG9nKGF3YWl0IHJlc3BvbnNlLnRleHQoKSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgfSBjYXRjaCAoZXJyKSB7XG4gICAgZXJyb3IoZXJyKTtcbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUNBLFNBQVMsR0FBRyxFQUFFLFVBQVUsUUFBUSxvQkFBb0I7QUFDcEQsT0FBTyxzQkFBc0IsNkJBQTZCO0FBQzFELFNBQVMsS0FBSyxRQUFRLGdCQUFnQjtBQUN0QyxTQUFTLElBQUksUUFBUSx3QkFBd0I7QUFFN0MsTUFBTSxPQUFPLENBQUM7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQXdCZCxDQUFDO0FBRUQsZUFBZSxlQUFnQixJQUFVO0VBQ3ZDLElBQUksS0FBSyxJQUFJLEVBQUU7SUFDYixRQUFRLEdBQUcsQ0FBQztJQUNaLEtBQUssSUFBSSxDQUFDO0VBQ1o7RUFDQSxJQUFJLFdBQVcsS0FBSyxDQUFDLENBQUMsS0FBSyxJQUFJO0VBQy9CLElBQUksQ0FBQyxVQUFVO0lBQ2IsTUFDRTtFQUVKO0VBRUEsSUFBSTtFQUNKLE9BQVEsS0FBSyxNQUFNO0lBQ2pCLEtBQUs7SUFDTCxLQUFLO01BQ0gsU0FBUyxLQUFLLE1BQU07TUFDcEI7SUFDRixLQUFLO01BQ0gsU0FBUyxXQUFXLEtBQUssTUFBTSxJQUFJLGFBQWE7TUFDaEQ7SUFDRjtNQUNFLE1BQ0UsQ0FBQyxnQkFBZ0IsRUFBRSxLQUFLLE1BQU0sQ0FBQyxvRUFBb0UsQ0FBQztFQUUxRztFQUVBLElBQUksQ0FBQyxTQUFTLFVBQVUsQ0FBQyxNQUFNO0lBQzdCLFdBQVcsQ0FBQyxDQUFDLEVBQUUsU0FBUyxDQUFDO0VBQzNCO0VBQ0EsSUFBSSxDQUFDLFlBQVksSUFBSSxDQUFDLFdBQVc7SUFDL0IsV0FBVyxDQUFDLEdBQUcsRUFBRSxTQUFTLENBQUM7RUFDN0I7RUFDQSxNQUFNLFNBQVMsQ0FBQyxLQUFLLE1BQU0sSUFBSSxLQUFLLEVBQUUsV0FBVztFQUNqRCxNQUFNLFVBQVUsS0FBSyxDQUFDLHlCQUF5QixFQUFFLFNBQVMsSUFBSSxDQUFDLEVBQUUsS0FBSztFQUN0RSxNQUFNLE1BQU0sS0FBSyxLQUFLLEdBQ2xCLElBQUksU0FBUyxDQUFDLEtBQUssS0FBSyxJQUN4QixJQUFJLG9CQUFvQixDQUFDO0VBQzdCLElBQUk7SUFDRixNQUFNLFdBQVcsTUFBTSxJQUFJLE9BQU8sQ0FBQyxVQUFVO01BQzNDO01BQ0EsTUFBTSxLQUFLLElBQUk7SUFDakI7SUFDQSxRQUFRLE9BQU8sQ0FBQyxDQUFDLDhCQUE4QixDQUFDO0lBQ2hELE9BQVE7TUFDTixLQUFLO1FBQVk7VUFDZixNQUFNLE9BQU8sU0FBUyxPQUFPLENBQUMsR0FBRyxDQUFDLG9CQUFvQixxQkFDbEQsTUFBTSxTQUFTLElBQUksS0FDbkIsTUFBTSxTQUFTLElBQUk7VUFDdkIsTUFBTSxVQUFVLFNBQVMsT0FBTztVQUNoQyxRQUFRLEdBQUcsQ0FBQztVQUNaLFFBQVEsR0FBRyxDQUFDLFFBQVEsU0FBUyxHQUFHO1VBQ2hDLFFBQVEsR0FBRyxDQUFDLFdBQVcsU0FBUyxNQUFNO1VBQ3RDLFFBQVEsR0FBRyxDQUFDO1VBQ1osUUFBUSxHQUFHLENBQUM7VUFDWixRQUFRLEdBQUcsQ0FBQztVQUNaO1FBQ0Y7TUFDQSxLQUFLO1FBQVE7VUFDWCxRQUFRLEdBQUcsQ0FBQyxNQUFNLFNBQVMsSUFBSTtVQUMvQjtRQUNGO0lBQ0Y7RUFDRixFQUFFLE9BQU8sS0FBSztJQUNaLE1BQU07RUFDUjtBQUNGIn0=