// Copyright 2021 Deno Land Inc. All rights reserved. MIT license.
import { parse } from "./../deps.ts";
export function parseArgs(args) {
  const parsed = parse(args, {
    alias: {
      "help": "h",
      "version": "V",
      "project": "p"
    },
    boolean: [
      "help",
      "prod",
      "last",
      "static",
      "version",
      "dry-run",
      "save-config",
      "force"
    ],
    string: [
      "project",
      "token",
      "include",
      "exclude",
      "import-map",
      "deployment",
      "since",
      "until",
      "grep",
      "levels",
      "regions",
      "limit",
      "page",
      "config",
      "entrypoint",
      "org",
      "format",
      "color",
      "region",
      "id",
      "prev",
      "next",
      "method",
      "body",
      "db",
      "env",
      "env-file"
    ],
    collect: [
      "grep",
      "include",
      "exclude",
      "region",
      "prev",
      "next",
      "env",
      "env-file"
    ],
    default: {
      static: true,
      config: Deno.env.get("DEPLOYCTL_CONFIG_FILE"),
      token: Deno.env.get("DENO_DEPLOY_TOKEN"),
      org: Deno.env.get("DEPLOYCTL_ORGANIZATION"),
      color: "auto"
    }
  });
  return parsed;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL2FyZ3MudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gQ29weXJpZ2h0IDIwMjEgRGVubyBMYW5kIEluYy4gQWxsIHJpZ2h0cyByZXNlcnZlZC4gTUlUIGxpY2Vuc2UuXG5cbmltcG9ydCB7IHBhcnNlIH0gZnJvbSBcIi4vLi4vZGVwcy50c1wiO1xuXG5leHBvcnQgZnVuY3Rpb24gcGFyc2VBcmdzKGFyZ3M6IHN0cmluZ1tdKSB7XG4gIGNvbnN0IHBhcnNlZCA9IHBhcnNlKGFyZ3MsIHtcbiAgICBhbGlhczoge1xuICAgICAgXCJoZWxwXCI6IFwiaFwiLFxuICAgICAgXCJ2ZXJzaW9uXCI6IFwiVlwiLFxuICAgICAgXCJwcm9qZWN0XCI6IFwicFwiLFxuICAgIH0sXG4gICAgYm9vbGVhbjogW1xuICAgICAgXCJoZWxwXCIsXG4gICAgICBcInByb2RcIixcbiAgICAgIFwibGFzdFwiLFxuICAgICAgXCJzdGF0aWNcIixcbiAgICAgIFwidmVyc2lvblwiLFxuICAgICAgXCJkcnktcnVuXCIsXG4gICAgICBcInNhdmUtY29uZmlnXCIsXG4gICAgICBcImZvcmNlXCIsXG4gICAgXSxcbiAgICBzdHJpbmc6IFtcbiAgICAgIFwicHJvamVjdFwiLFxuICAgICAgXCJ0b2tlblwiLFxuICAgICAgXCJpbmNsdWRlXCIsXG4gICAgICBcImV4Y2x1ZGVcIixcbiAgICAgIFwiaW1wb3J0LW1hcFwiLFxuICAgICAgXCJkZXBsb3ltZW50XCIsXG4gICAgICBcInNpbmNlXCIsXG4gICAgICBcInVudGlsXCIsXG4gICAgICBcImdyZXBcIixcbiAgICAgIFwibGV2ZWxzXCIsXG4gICAgICBcInJlZ2lvbnNcIixcbiAgICAgIFwibGltaXRcIixcbiAgICAgIFwicGFnZVwiLFxuICAgICAgXCJjb25maWdcIixcbiAgICAgIFwiZW50cnlwb2ludFwiLFxuICAgICAgXCJvcmdcIixcbiAgICAgIFwiZm9ybWF0XCIsXG4gICAgICBcImNvbG9yXCIsXG4gICAgICBcInJlZ2lvblwiLFxuICAgICAgXCJpZFwiLFxuICAgICAgXCJwcmV2XCIsXG4gICAgICBcIm5leHRcIixcbiAgICAgIFwibWV0aG9kXCIsXG4gICAgICBcImJvZHlcIixcbiAgICAgIFwiZGJcIixcbiAgICAgIFwiZW52XCIsXG4gICAgICBcImVudi1maWxlXCIsXG4gICAgXSxcbiAgICBjb2xsZWN0OiBbXG4gICAgICBcImdyZXBcIixcbiAgICAgIFwiaW5jbHVkZVwiLFxuICAgICAgXCJleGNsdWRlXCIsXG4gICAgICBcInJlZ2lvblwiLFxuICAgICAgXCJwcmV2XCIsXG4gICAgICBcIm5leHRcIixcbiAgICAgIFwiZW52XCIsXG4gICAgICBcImVudi1maWxlXCIsXG4gICAgXSxcbiAgICBkZWZhdWx0OiB7XG4gICAgICBzdGF0aWM6IHRydWUsXG4gICAgICBjb25maWc6IERlbm8uZW52LmdldChcIkRFUExPWUNUTF9DT05GSUdfRklMRVwiKSxcbiAgICAgIHRva2VuOiBEZW5vLmVudi5nZXQoXCJERU5PX0RFUExPWV9UT0tFTlwiKSxcbiAgICAgIG9yZzogRGVuby5lbnYuZ2V0KFwiREVQTE9ZQ1RMX09SR0FOSVpBVElPTlwiKSxcbiAgICAgIGNvbG9yOiBcImF1dG9cIixcbiAgICB9LFxuICB9KTtcbiAgcmV0dXJuIHBhcnNlZDtcbn1cblxuZXhwb3J0IHR5cGUgQXJncyA9IFJldHVyblR5cGU8dHlwZW9mIHBhcnNlQXJncz47XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsa0VBQWtFO0FBRWxFLFNBQVMsS0FBSyxRQUFRLGVBQWU7QUFFckMsT0FBTyxTQUFTLFVBQVUsSUFBYztFQUN0QyxNQUFNLFNBQVMsTUFBTSxNQUFNO0lBQ3pCLE9BQU87TUFDTCxRQUFRO01BQ1IsV0FBVztNQUNYLFdBQVc7SUFDYjtJQUNBLFNBQVM7TUFDUDtNQUNBO01BQ0E7TUFDQTtNQUNBO01BQ0E7TUFDQTtNQUNBO0tBQ0Q7SUFDRCxRQUFRO01BQ047TUFDQTtNQUNBO01BQ0E7TUFDQTtNQUNBO01BQ0E7TUFDQTtNQUNBO01BQ0E7TUFDQTtNQUNBO01BQ0E7TUFDQTtNQUNBO01BQ0E7TUFDQTtNQUNBO01BQ0E7TUFDQTtNQUNBO01BQ0E7TUFDQTtNQUNBO01BQ0E7TUFDQTtNQUNBO0tBQ0Q7SUFDRCxTQUFTO01BQ1A7TUFDQTtNQUNBO01BQ0E7TUFDQTtNQUNBO01BQ0E7TUFDQTtLQUNEO0lBQ0QsU0FBUztNQUNQLFFBQVE7TUFDUixRQUFRLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQztNQUNyQixPQUFPLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQztNQUNwQixLQUFLLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQztNQUNsQixPQUFPO0lBQ1Q7RUFDRjtFQUNBLE9BQU87QUFDVCJ9