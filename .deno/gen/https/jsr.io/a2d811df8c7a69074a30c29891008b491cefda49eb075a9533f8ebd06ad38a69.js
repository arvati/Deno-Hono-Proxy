// Copyright 2021 Deno Land Inc. All rights reserved. MIT license.
import { fromFileUrl, globToRegExp, isGlob, normalize } from "./../../deps.ts";
import { envVarsFromArgs } from "./../utils/env_vars.ts";
import { wait } from "./../utils/spinner.ts";
import configFile from "./../config_file.ts";
import { error } from "./../error.ts";
import { API, APIError, endpoint } from "./../utils/api.ts";
import { parseEntrypoint } from "./../utils/entrypoint.ts";
import { walk } from "./../utils/walk.ts";
import TokenProvisioner from "./../utils/access_token.ts";
import organization from "./../utils/organization.ts";
const help = `deployctl deploy
Deploy a script with static files to Deno Deploy.

Basic usage:

    deployctl deploy

By default, deployctl will guess the project name based on the Git repo or directory it is in.
Similarly, it will guess the entrypoint by looking for files with common entrypoint names (main.ts, src/main.ts, etc).
After the first deployment, the settings used will be stored in a config file (by default deno.json). 

You can specify the project name and/or the entrypoint using the --project and --entrypoint arguments respectively:

    deployctl deploy --project=helloworld --entrypoint=src/entrypoint.ts

By default, deployctl deploys all the files in the current directory (recursively, except node_modules directories).
You can customize this behaviour using the --include and --exclude arguments (also supported in the
config file). Here are some examples:

- Include only source and static files:

    deployctl deploy --include=./src --include=./static

- Include only Typescript files:

    deployctl deploy --include=**/*.ts

- Exclude local tooling and artifacts

    deployctl deploy --exclude=./tools --exclude=./benches

A common pitfall is to not include the source code modules that need to be run (entrypoint and dependencies).
The following example will fail because main.ts is not included:

    deployctl deploy --include=./static --entrypoint=./main.ts

The entrypoint can also be a remote script. A common use case for this is to deploy an static site
using std/http/file_server.ts (more details in https://docs.deno.com/deploy/tutorials/static-site ):

    deployctl deploy --entrypoint=jsr:@std/http/file_server

You can set env variables for deployments to have access using Deno.env. You can use --env to set individual
environment variables, or --env-file to load one or more environment files. These options can be combined
and used multiple times:

    deployctl deploy --env-file --env-file=.other-env --env=DEPLOYMENT_TS=$(date +%s)

Be aware that the env variables set with --env and --env-file are merged with the env variables configured for the project.
If this does not suit your needs, please report your feedback at
https://github.com/denoland/deploy_feedback/issues/

USAGE:
    deployctl deploy [OPTIONS] [<ENTRYPOINT>]

OPTIONS:
        --exclude=<PATH[,PATH]>     Prevent the upload of these comma-separated paths. Can be used multiple times. Globs are supported
        --include=<PATH[,PATH]>     Only upload files in these comma-separated paths. Can be used multiple times. Globs are supported
        --import-map=<PATH>         Path to the import map file to use.
    -h, --help                      Prints this help information
        --prod                      Create a production deployment (default is preview deployment except the first deployment)
    -p, --project=<NAME|ID>         The project in which to deploy. If it does not exist yet, it will be created (see --org).
        --org=<ORG>                 The organization in which to create the project. Defaults to the user's personal organization
        --entrypoint=<PATH|URL>     The file that Deno Deploy will run. Also available as positional argument, which takes precedence
        --env=<KEY=VALUE>           Set individual environment variables in a KEY=VALUE format. Can be used multiple times
        --env-file[=FILE]           Set environment variables using a dotenv file. If the file name is not provided, defaults to '.env'. Can be used multiple times
        --token=<TOKEN>             The API token to use (defaults to DENO_DEPLOY_TOKEN env var)
        --dry-run                   Dry run the deployment process.
        --config=<PATH>             Path to the file from where to load DeployCTL config. Defaults to 'deno.json'
        --save-config               Persist the arguments used into the DeployCTL config file
        --color=<auto|always|never> Enable or disable colored output. Defaults to 'auto' (colored when stdout is a tty)
`;
export default async function(rawArgs) {
  const positionalEntrypoint = typeof rawArgs._[0] === "string" ? rawArgs._[0] : null;
  const args = {
    help: !!rawArgs.help,
    static: !!rawArgs.static,
    prod: !!rawArgs.prod,
    token: rawArgs.token ? String(rawArgs.token) : null,
    project: rawArgs.project ? String(rawArgs.project) : null,
    org: rawArgs.org,
    entrypoint: positionalEntrypoint !== null ? positionalEntrypoint : rawArgs["entrypoint"] ? String(rawArgs["entrypoint"]) : null,
    importMap: rawArgs["import-map"] ? String(rawArgs["import-map"]) : null,
    exclude: rawArgs.exclude.flatMap((e)=>e.split(",")),
    include: rawArgs.include.flatMap((i)=>i.split(",")),
    dryRun: !!rawArgs["dry-run"],
    config: rawArgs.config ? String(rawArgs.config) : null,
    saveConfig: !!rawArgs["save-config"]
  };
  if (args.help) {
    console.log(help);
    Deno.exit(0);
  }
  if (args.entrypoint === null) {
    error("Unable to guess the entrypoint of this project. Use the --entrypoint argument to provide one.");
  }
  if (rawArgs._.length > 1) {
    error("Too many positional arguments given.");
  }
  if (args.project === null) {
    error("Unable to guess a project name for this project. Use the --project argument to provide one.");
  }
  const opts = {
    entrypoint: args.entrypoint,
    importMapUrl: args.importMap === null ? null : await parseEntrypoint(args.importMap, undefined, "import map").catch((e)=>error(e)),
    static: args.static,
    prod: args.prod,
    token: args.token,
    project: args.project,
    org: args.org,
    include: args.include,
    exclude: args.exclude,
    dryRun: args.dryRun,
    config: args.config,
    saveConfig: args.saveConfig,
    envVars: await envVarsFromArgs(rawArgs)
  };
  await deploy(opts);
}
async function deploy(opts) {
  let url = await parseEntrypoint(opts.entrypoint).catch(error);
  if (opts.dryRun) {
    wait("").start().info("Performing dry run of deployment");
  }
  const projectInfoSpinner = wait(`Fetching project '${opts.project}' information...`).start();
  const api = opts.token ? API.fromToken(opts.token) : API.withTokenProvisioner(TokenProvisioner);
  let projectIsEmpty = false;
  let project = await api.getProject(opts.project);
  if (project === null) {
    const org = opts.org ? await organization.getByNameOrCreate(api, opts.org) : null;
    projectInfoSpinner.stop();
    const projectCreationSpinner = wait(`Project '${opts.project}' not found. Creating...`).start();
    try {
      project = await api.createProject(opts.project, org?.id);
    } catch (e) {
      error(e.message);
    }
    projectCreationSpinner.succeed(`Created new project '${opts.project}'.`);
    wait({
      text: "",
      indent: 3
    }).start().info(`You can configure the name, env vars, custom domains and more in ${endpoint()}/projects/${project.name}/settings`);
    projectIsEmpty = true;
  } else {
    if (opts.org && project.organization.name === null) {
      projectInfoSpinner.fail(`The project is in your personal organization and you requested the org '${opts.org}' in the args`);
      Deno.exit(1);
    } else if (opts.org && project.organization.name !== opts.org) {
      projectInfoSpinner.fail(`The project is in the organization '${project.organization.name}' and you requested the org '${opts.org}' in the args`);
      Deno.exit(1);
    }
    const buildsPage = await api.listDeployments(project.id, 0, 1);
    if (buildsPage === null) {
      projectInfoSpinner.fail("Project deployments details not found.");
      return Deno.exit(1);
    }
    projectInfoSpinner.succeed(`Deploying to project ${project.name}.`);
    if (buildsPage.list.length === 0) {
      projectIsEmpty = true;
    }
  }
  if (projectIsEmpty) {
    opts.prod = true;
    wait({
      text: "",
      indent: 3
    }).start().info("The project does not have a deployment yet. Automatically pushing initial deployment to production (use --prod for further updates).");
  }
  const cwd = Deno.cwd();
  if (url.protocol === "file:") {
    const path = fromFileUrl(url);
    if (!path.startsWith(cwd)) {
      wait("").start().fail(`Entrypoint: ${path}`);
      error("Entrypoint must be in the current working directory.");
    } else {
      wait("").start().succeed(`Entrypoint: ${path}`);
    }
    const entrypoint = path.slice(cwd.length);
    url = new URL(`file:///src${entrypoint}`);
  }
  let importMapUrl = opts.importMapUrl;
  if (importMapUrl && importMapUrl.protocol === "file:") {
    const path = fromFileUrl(importMapUrl);
    if (!path.startsWith(cwd)) {
      error("Import map must be in the current working directory.");
    }
    const entrypoint = path.slice(cwd.length);
    importMapUrl = new URL(`file:///src${entrypoint}`);
  }
  let uploadSpinner = null;
  const files = [];
  let manifest = undefined;
  if (opts.static) {
    wait("").start().info(`Uploading all files from the current dir (${cwd})`);
    const assetSpinner = wait("Finding static assets...").start();
    const assets = new Map();
    const include = opts.include.map((pattern)=>isGlob(pattern) ? RegExp(globToRegExp(normalize(pattern)).toString().slice(1, -2)) : RegExp(`^${normalize(pattern)}`));
    const exclude = opts.exclude.map((pattern)=>isGlob(pattern) ? RegExp(globToRegExp(normalize(pattern)).toString().slice(1, -2)) : RegExp(`^${normalize(pattern)}`));
    const entries = await walk(cwd, cwd, assets, {
      include,
      exclude
    });
    assetSpinner.succeed(`Found ${assets.size} asset${assets.size === 1 ? "" : "s"}.`);
    uploadSpinner = wait("Determining assets to upload...").start();
    const neededHashes = await api.projectNegotiateAssets(project.id, {
      entries
    });
    for (const hash of neededHashes){
      const path = assets.get(hash);
      if (path === undefined) {
        error(`Asset ${hash} not found.`);
      }
      const data = await Deno.readFile(path);
      files.push(data);
    }
    if (files.length === 0) {
      uploadSpinner.succeed("No new assets to upload.");
      uploadSpinner = null;
    } else {
      uploadSpinner.text = `${files.length} new asset${files.length === 1 ? "" : "s"} to upload.`;
    }
    manifest = {
      entries
    };
  }
  if (opts.dryRun) {
    uploadSpinner?.succeed(uploadSpinner?.text);
    return;
  }
  let deploySpinner = null;
  const req = {
    url: url.href,
    importMapUrl: importMapUrl ? importMapUrl.href : null,
    production: opts.prod,
    manifest
  };
  const progress = await api.pushDeploy(project.id, req, files);
  try {
    for await (const event of progress){
      switch(event.type){
        case "staticFile":
          {
            const percentage = event.currentBytes / event.totalBytes * 100;
            uploadSpinner.text = `Uploading ${files.length} asset${files.length === 1 ? "" : "s"}... (${percentage.toFixed(1)}%)`;
            break;
          }
        case "load":
          {
            if (uploadSpinner) {
              uploadSpinner.succeed(`Uploaded ${files.length} new asset${files.length === 1 ? "" : "s"}.`);
              uploadSpinner = null;
            }
            if (deploySpinner === null) {
              deploySpinner = wait("Deploying...").start();
            }
            const progress = event.seen / event.total * 100;
            deploySpinner.text = `Deploying... (${progress.toFixed(1)}%)`;
            break;
          }
        case "uploadComplete":
          deploySpinner.text = `Finishing deployment...`;
          break;
        case "success":
          {
            let domains;
            if (opts.envVars) {
              deploySpinner.text = "Setting environment variables...";
              // Hack while Deno Deploy implements settings env variables during deployment_with_assets
              const redeployed = await api.redeployDeployment(event.id, {
                env_vars: opts.envVars
              });
              // NULL SAFETY: deployment was just created
              domains = redeployed.domains;
              await api.deleteDeployment(event.id);
            } else {
              domains = event.domainMappings.map((m)=>m.domain);
            }
            const deploymentKind = opts.prod ? "Production" : "Preview";
            deploySpinner.succeed(`${deploymentKind} deployment complete.`);
            // We want to store the project id even if user provided project name
            // to facilitate project renaming.
            opts.project = project.id;
            await configFile.maybeWrite(opts.config, opts, opts.saveConfig);
            console.log("\nView at:");
            for (const domain of domains){
              console.log(` - https://${domain}`);
            }
            break;
          }
        case "error":
          if (uploadSpinner) {
            uploadSpinner.fail(`Upload failed.`);
            uploadSpinner = null;
          }
          if (deploySpinner) {
            deploySpinner.fail(`Deployment failed.`);
            deploySpinner = null;
          }
          error(event.ctx);
      }
    }
  } catch (err) {
    if (err instanceof APIError) {
      if (uploadSpinner) {
        uploadSpinner.fail(`Upload failed.`);
        uploadSpinner = null;
      }
      if (deploySpinner) {
        deploySpinner.fail(`Deployment failed.`);
        deploySpinner = null;
      }
      error(err.toString());
    }
    error(String(err));
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3N1YmNvbW1hbmRzL2RlcGxveS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvLyBDb3B5cmlnaHQgMjAyMSBEZW5vIExhbmQgSW5jLiBBbGwgcmlnaHRzIHJlc2VydmVkLiBNSVQgbGljZW5zZS5cblxuaW1wb3J0IHtcbiAgZnJvbUZpbGVVcmwsXG4gIGdsb2JUb1JlZ0V4cCxcbiAgaXNHbG9iLFxuICBub3JtYWxpemUsXG4gIFNwaW5uZXIsXG59IGZyb20gXCIuLy4uLy4uL2RlcHMudHNcIjtcbmltcG9ydCB7IGVudlZhcnNGcm9tQXJncyB9IGZyb20gXCIuLy4uL3V0aWxzL2Vudl92YXJzLnRzXCI7XG5pbXBvcnQgeyB3YWl0IH0gZnJvbSBcIi4vLi4vdXRpbHMvc3Bpbm5lci50c1wiO1xuaW1wb3J0IGNvbmZpZ0ZpbGUgZnJvbSBcIi4vLi4vY29uZmlnX2ZpbGUudHNcIjtcbmltcG9ydCB7IGVycm9yIH0gZnJvbSBcIi4vLi4vZXJyb3IudHNcIjtcbmltcG9ydCB7IEFQSSwgQVBJRXJyb3IsIGVuZHBvaW50IH0gZnJvbSBcIi4vLi4vdXRpbHMvYXBpLnRzXCI7XG5pbXBvcnQgeyBNYW5pZmVzdEVudHJ5IH0gZnJvbSBcIi4vLi4vdXRpbHMvYXBpX3R5cGVzLnRzXCI7XG5pbXBvcnQgeyBwYXJzZUVudHJ5cG9pbnQgfSBmcm9tIFwiLi8uLi91dGlscy9lbnRyeXBvaW50LnRzXCI7XG5pbXBvcnQgeyB3YWxrIH0gZnJvbSBcIi4vLi4vdXRpbHMvd2Fsay50c1wiO1xuaW1wb3J0IFRva2VuUHJvdmlzaW9uZXIgZnJvbSBcIi4vLi4vdXRpbHMvYWNjZXNzX3Rva2VuLnRzXCI7XG5pbXBvcnQgeyBBcmdzIGFzIFJhd0FyZ3MgfSBmcm9tIFwiLi8uLi9hcmdzLnRzXCI7XG5pbXBvcnQgb3JnYW5pemF0aW9uIGZyb20gXCIuLy4uL3V0aWxzL29yZ2FuaXphdGlvbi50c1wiO1xuXG5jb25zdCBoZWxwID0gYGRlcGxveWN0bCBkZXBsb3lcbkRlcGxveSBhIHNjcmlwdCB3aXRoIHN0YXRpYyBmaWxlcyB0byBEZW5vIERlcGxveS5cblxuQmFzaWMgdXNhZ2U6XG5cbiAgICBkZXBsb3ljdGwgZGVwbG95XG5cbkJ5IGRlZmF1bHQsIGRlcGxveWN0bCB3aWxsIGd1ZXNzIHRoZSBwcm9qZWN0IG5hbWUgYmFzZWQgb24gdGhlIEdpdCByZXBvIG9yIGRpcmVjdG9yeSBpdCBpcyBpbi5cblNpbWlsYXJseSwgaXQgd2lsbCBndWVzcyB0aGUgZW50cnlwb2ludCBieSBsb29raW5nIGZvciBmaWxlcyB3aXRoIGNvbW1vbiBlbnRyeXBvaW50IG5hbWVzIChtYWluLnRzLCBzcmMvbWFpbi50cywgZXRjKS5cbkFmdGVyIHRoZSBmaXJzdCBkZXBsb3ltZW50LCB0aGUgc2V0dGluZ3MgdXNlZCB3aWxsIGJlIHN0b3JlZCBpbiBhIGNvbmZpZyBmaWxlIChieSBkZWZhdWx0IGRlbm8uanNvbikuIFxuXG5Zb3UgY2FuIHNwZWNpZnkgdGhlIHByb2plY3QgbmFtZSBhbmQvb3IgdGhlIGVudHJ5cG9pbnQgdXNpbmcgdGhlIC0tcHJvamVjdCBhbmQgLS1lbnRyeXBvaW50IGFyZ3VtZW50cyByZXNwZWN0aXZlbHk6XG5cbiAgICBkZXBsb3ljdGwgZGVwbG95IC0tcHJvamVjdD1oZWxsb3dvcmxkIC0tZW50cnlwb2ludD1zcmMvZW50cnlwb2ludC50c1xuXG5CeSBkZWZhdWx0LCBkZXBsb3ljdGwgZGVwbG95cyBhbGwgdGhlIGZpbGVzIGluIHRoZSBjdXJyZW50IGRpcmVjdG9yeSAocmVjdXJzaXZlbHksIGV4Y2VwdCBub2RlX21vZHVsZXMgZGlyZWN0b3JpZXMpLlxuWW91IGNhbiBjdXN0b21pemUgdGhpcyBiZWhhdmlvdXIgdXNpbmcgdGhlIC0taW5jbHVkZSBhbmQgLS1leGNsdWRlIGFyZ3VtZW50cyAoYWxzbyBzdXBwb3J0ZWQgaW4gdGhlXG5jb25maWcgZmlsZSkuIEhlcmUgYXJlIHNvbWUgZXhhbXBsZXM6XG5cbi0gSW5jbHVkZSBvbmx5IHNvdXJjZSBhbmQgc3RhdGljIGZpbGVzOlxuXG4gICAgZGVwbG95Y3RsIGRlcGxveSAtLWluY2x1ZGU9Li9zcmMgLS1pbmNsdWRlPS4vc3RhdGljXG5cbi0gSW5jbHVkZSBvbmx5IFR5cGVzY3JpcHQgZmlsZXM6XG5cbiAgICBkZXBsb3ljdGwgZGVwbG95IC0taW5jbHVkZT0qKi8qLnRzXG5cbi0gRXhjbHVkZSBsb2NhbCB0b29saW5nIGFuZCBhcnRpZmFjdHNcblxuICAgIGRlcGxveWN0bCBkZXBsb3kgLS1leGNsdWRlPS4vdG9vbHMgLS1leGNsdWRlPS4vYmVuY2hlc1xuXG5BIGNvbW1vbiBwaXRmYWxsIGlzIHRvIG5vdCBpbmNsdWRlIHRoZSBzb3VyY2UgY29kZSBtb2R1bGVzIHRoYXQgbmVlZCB0byBiZSBydW4gKGVudHJ5cG9pbnQgYW5kIGRlcGVuZGVuY2llcykuXG5UaGUgZm9sbG93aW5nIGV4YW1wbGUgd2lsbCBmYWlsIGJlY2F1c2UgbWFpbi50cyBpcyBub3QgaW5jbHVkZWQ6XG5cbiAgICBkZXBsb3ljdGwgZGVwbG95IC0taW5jbHVkZT0uL3N0YXRpYyAtLWVudHJ5cG9pbnQ9Li9tYWluLnRzXG5cblRoZSBlbnRyeXBvaW50IGNhbiBhbHNvIGJlIGEgcmVtb3RlIHNjcmlwdC4gQSBjb21tb24gdXNlIGNhc2UgZm9yIHRoaXMgaXMgdG8gZGVwbG95IGFuIHN0YXRpYyBzaXRlXG51c2luZyBzdGQvaHR0cC9maWxlX3NlcnZlci50cyAobW9yZSBkZXRhaWxzIGluIGh0dHBzOi8vZG9jcy5kZW5vLmNvbS9kZXBsb3kvdHV0b3JpYWxzL3N0YXRpYy1zaXRlICk6XG5cbiAgICBkZXBsb3ljdGwgZGVwbG95IC0tZW50cnlwb2ludD1qc3I6QHN0ZC9odHRwL2ZpbGVfc2VydmVyXG5cbllvdSBjYW4gc2V0IGVudiB2YXJpYWJsZXMgZm9yIGRlcGxveW1lbnRzIHRvIGhhdmUgYWNjZXNzIHVzaW5nIERlbm8uZW52LiBZb3UgY2FuIHVzZSAtLWVudiB0byBzZXQgaW5kaXZpZHVhbFxuZW52aXJvbm1lbnQgdmFyaWFibGVzLCBvciAtLWVudi1maWxlIHRvIGxvYWQgb25lIG9yIG1vcmUgZW52aXJvbm1lbnQgZmlsZXMuIFRoZXNlIG9wdGlvbnMgY2FuIGJlIGNvbWJpbmVkXG5hbmQgdXNlZCBtdWx0aXBsZSB0aW1lczpcblxuICAgIGRlcGxveWN0bCBkZXBsb3kgLS1lbnYtZmlsZSAtLWVudi1maWxlPS5vdGhlci1lbnYgLS1lbnY9REVQTE9ZTUVOVF9UUz0kKGRhdGUgKyVzKVxuXG5CZSBhd2FyZSB0aGF0IHRoZSBlbnYgdmFyaWFibGVzIHNldCB3aXRoIC0tZW52IGFuZCAtLWVudi1maWxlIGFyZSBtZXJnZWQgd2l0aCB0aGUgZW52IHZhcmlhYmxlcyBjb25maWd1cmVkIGZvciB0aGUgcHJvamVjdC5cbklmIHRoaXMgZG9lcyBub3Qgc3VpdCB5b3VyIG5lZWRzLCBwbGVhc2UgcmVwb3J0IHlvdXIgZmVlZGJhY2sgYXRcbmh0dHBzOi8vZ2l0aHViLmNvbS9kZW5vbGFuZC9kZXBsb3lfZmVlZGJhY2svaXNzdWVzL1xuXG5VU0FHRTpcbiAgICBkZXBsb3ljdGwgZGVwbG95IFtPUFRJT05TXSBbPEVOVFJZUE9JTlQ+XVxuXG5PUFRJT05TOlxuICAgICAgICAtLWV4Y2x1ZGU9PFBBVEhbLFBBVEhdPiAgICAgUHJldmVudCB0aGUgdXBsb2FkIG9mIHRoZXNlIGNvbW1hLXNlcGFyYXRlZCBwYXRocy4gQ2FuIGJlIHVzZWQgbXVsdGlwbGUgdGltZXMuIEdsb2JzIGFyZSBzdXBwb3J0ZWRcbiAgICAgICAgLS1pbmNsdWRlPTxQQVRIWyxQQVRIXT4gICAgIE9ubHkgdXBsb2FkIGZpbGVzIGluIHRoZXNlIGNvbW1hLXNlcGFyYXRlZCBwYXRocy4gQ2FuIGJlIHVzZWQgbXVsdGlwbGUgdGltZXMuIEdsb2JzIGFyZSBzdXBwb3J0ZWRcbiAgICAgICAgLS1pbXBvcnQtbWFwPTxQQVRIPiAgICAgICAgIFBhdGggdG8gdGhlIGltcG9ydCBtYXAgZmlsZSB0byB1c2UuXG4gICAgLWgsIC0taGVscCAgICAgICAgICAgICAgICAgICAgICBQcmludHMgdGhpcyBoZWxwIGluZm9ybWF0aW9uXG4gICAgICAgIC0tcHJvZCAgICAgICAgICAgICAgICAgICAgICBDcmVhdGUgYSBwcm9kdWN0aW9uIGRlcGxveW1lbnQgKGRlZmF1bHQgaXMgcHJldmlldyBkZXBsb3ltZW50IGV4Y2VwdCB0aGUgZmlyc3QgZGVwbG95bWVudClcbiAgICAtcCwgLS1wcm9qZWN0PTxOQU1FfElEPiAgICAgICAgIFRoZSBwcm9qZWN0IGluIHdoaWNoIHRvIGRlcGxveS4gSWYgaXQgZG9lcyBub3QgZXhpc3QgeWV0LCBpdCB3aWxsIGJlIGNyZWF0ZWQgKHNlZSAtLW9yZykuXG4gICAgICAgIC0tb3JnPTxPUkc+ICAgICAgICAgICAgICAgICBUaGUgb3JnYW5pemF0aW9uIGluIHdoaWNoIHRvIGNyZWF0ZSB0aGUgcHJvamVjdC4gRGVmYXVsdHMgdG8gdGhlIHVzZXIncyBwZXJzb25hbCBvcmdhbml6YXRpb25cbiAgICAgICAgLS1lbnRyeXBvaW50PTxQQVRIfFVSTD4gICAgIFRoZSBmaWxlIHRoYXQgRGVubyBEZXBsb3kgd2lsbCBydW4uIEFsc28gYXZhaWxhYmxlIGFzIHBvc2l0aW9uYWwgYXJndW1lbnQsIHdoaWNoIHRha2VzIHByZWNlZGVuY2VcbiAgICAgICAgLS1lbnY9PEtFWT1WQUxVRT4gICAgICAgICAgIFNldCBpbmRpdmlkdWFsIGVudmlyb25tZW50IHZhcmlhYmxlcyBpbiBhIEtFWT1WQUxVRSBmb3JtYXQuIENhbiBiZSB1c2VkIG11bHRpcGxlIHRpbWVzXG4gICAgICAgIC0tZW52LWZpbGVbPUZJTEVdICAgICAgICAgICBTZXQgZW52aXJvbm1lbnQgdmFyaWFibGVzIHVzaW5nIGEgZG90ZW52IGZpbGUuIElmIHRoZSBmaWxlIG5hbWUgaXMgbm90IHByb3ZpZGVkLCBkZWZhdWx0cyB0byAnLmVudicuIENhbiBiZSB1c2VkIG11bHRpcGxlIHRpbWVzXG4gICAgICAgIC0tdG9rZW49PFRPS0VOPiAgICAgICAgICAgICBUaGUgQVBJIHRva2VuIHRvIHVzZSAoZGVmYXVsdHMgdG8gREVOT19ERVBMT1lfVE9LRU4gZW52IHZhcilcbiAgICAgICAgLS1kcnktcnVuICAgICAgICAgICAgICAgICAgIERyeSBydW4gdGhlIGRlcGxveW1lbnQgcHJvY2Vzcy5cbiAgICAgICAgLS1jb25maWc9PFBBVEg+ICAgICAgICAgICAgIFBhdGggdG8gdGhlIGZpbGUgZnJvbSB3aGVyZSB0byBsb2FkIERlcGxveUNUTCBjb25maWcuIERlZmF1bHRzIHRvICdkZW5vLmpzb24nXG4gICAgICAgIC0tc2F2ZS1jb25maWcgICAgICAgICAgICAgICBQZXJzaXN0IHRoZSBhcmd1bWVudHMgdXNlZCBpbnRvIHRoZSBEZXBsb3lDVEwgY29uZmlnIGZpbGVcbiAgICAgICAgLS1jb2xvcj08YXV0b3xhbHdheXN8bmV2ZXI+IEVuYWJsZSBvciBkaXNhYmxlIGNvbG9yZWQgb3V0cHV0LiBEZWZhdWx0cyB0byAnYXV0bycgKGNvbG9yZWQgd2hlbiBzdGRvdXQgaXMgYSB0dHkpXG5gO1xuXG5leHBvcnQgaW50ZXJmYWNlIEFyZ3Mge1xuICBoZWxwOiBib29sZWFuO1xuICBzdGF0aWM6IGJvb2xlYW47XG4gIHByb2Q6IGJvb2xlYW47XG4gIGV4Y2x1ZGU6IHN0cmluZ1tdO1xuICBpbmNsdWRlOiBzdHJpbmdbXTtcbiAgdG9rZW46IHN0cmluZyB8IG51bGw7XG4gIHByb2plY3Q6IHN0cmluZyB8IG51bGw7XG4gIG9yZz86IHN0cmluZztcbiAgZW50cnlwb2ludDogc3RyaW5nIHwgbnVsbDtcbiAgaW1wb3J0TWFwOiBzdHJpbmcgfCBudWxsO1xuICBkcnlSdW46IGJvb2xlYW47XG4gIGNvbmZpZzogc3RyaW5nIHwgbnVsbDtcbiAgc2F2ZUNvbmZpZzogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGRlZmF1bHQgYXN5bmMgZnVuY3Rpb24gKHJhd0FyZ3M6IFJhd0FyZ3MpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgcG9zaXRpb25hbEVudHJ5cG9pbnQ6IHN0cmluZyB8IG51bGwgPSB0eXBlb2YgcmF3QXJncy5fWzBdID09PSBcInN0cmluZ1wiXG4gICAgPyByYXdBcmdzLl9bMF1cbiAgICA6IG51bGw7XG4gIGNvbnN0IGFyZ3M6IEFyZ3MgPSB7XG4gICAgaGVscDogISFyYXdBcmdzLmhlbHAsXG4gICAgc3RhdGljOiAhIXJhd0FyZ3Muc3RhdGljLFxuICAgIHByb2Q6ICEhcmF3QXJncy5wcm9kLFxuICAgIHRva2VuOiByYXdBcmdzLnRva2VuID8gU3RyaW5nKHJhd0FyZ3MudG9rZW4pIDogbnVsbCxcbiAgICBwcm9qZWN0OiByYXdBcmdzLnByb2plY3QgPyBTdHJpbmcocmF3QXJncy5wcm9qZWN0KSA6IG51bGwsXG4gICAgb3JnOiByYXdBcmdzLm9yZyxcbiAgICBlbnRyeXBvaW50OiBwb3NpdGlvbmFsRW50cnlwb2ludCAhPT0gbnVsbFxuICAgICAgPyBwb3NpdGlvbmFsRW50cnlwb2ludFxuICAgICAgOiByYXdBcmdzW1wiZW50cnlwb2ludFwiXVxuICAgICAgPyBTdHJpbmcocmF3QXJnc1tcImVudHJ5cG9pbnRcIl0pXG4gICAgICA6IG51bGwsXG4gICAgaW1wb3J0TWFwOiByYXdBcmdzW1wiaW1wb3J0LW1hcFwiXSA/IFN0cmluZyhyYXdBcmdzW1wiaW1wb3J0LW1hcFwiXSkgOiBudWxsLFxuICAgIGV4Y2x1ZGU6IHJhd0FyZ3MuZXhjbHVkZS5mbGF0TWFwKChlKSA9PiBlLnNwbGl0KFwiLFwiKSksXG4gICAgaW5jbHVkZTogcmF3QXJncy5pbmNsdWRlLmZsYXRNYXAoKGkpID0+IGkuc3BsaXQoXCIsXCIpKSxcbiAgICBkcnlSdW46ICEhcmF3QXJnc1tcImRyeS1ydW5cIl0sXG4gICAgY29uZmlnOiByYXdBcmdzLmNvbmZpZyA/IFN0cmluZyhyYXdBcmdzLmNvbmZpZykgOiBudWxsLFxuICAgIHNhdmVDb25maWc6ICEhcmF3QXJnc1tcInNhdmUtY29uZmlnXCJdLFxuICB9O1xuXG4gIGlmIChhcmdzLmhlbHApIHtcbiAgICBjb25zb2xlLmxvZyhoZWxwKTtcbiAgICBEZW5vLmV4aXQoMCk7XG4gIH1cbiAgaWYgKGFyZ3MuZW50cnlwb2ludCA9PT0gbnVsbCkge1xuICAgIGVycm9yKFxuICAgICAgXCJVbmFibGUgdG8gZ3Vlc3MgdGhlIGVudHJ5cG9pbnQgb2YgdGhpcyBwcm9qZWN0LiBVc2UgdGhlIC0tZW50cnlwb2ludCBhcmd1bWVudCB0byBwcm92aWRlIG9uZS5cIixcbiAgICApO1xuICB9XG4gIGlmIChyYXdBcmdzLl8ubGVuZ3RoID4gMSkge1xuICAgIGVycm9yKFwiVG9vIG1hbnkgcG9zaXRpb25hbCBhcmd1bWVudHMgZ2l2ZW4uXCIpO1xuICB9XG4gIGlmIChhcmdzLnByb2plY3QgPT09IG51bGwpIHtcbiAgICBlcnJvcihcbiAgICAgIFwiVW5hYmxlIHRvIGd1ZXNzIGEgcHJvamVjdCBuYW1lIGZvciB0aGlzIHByb2plY3QuIFVzZSB0aGUgLS1wcm9qZWN0IGFyZ3VtZW50IHRvIHByb3ZpZGUgb25lLlwiLFxuICAgICk7XG4gIH1cblxuICBjb25zdCBvcHRzID0ge1xuICAgIGVudHJ5cG9pbnQ6IGFyZ3MuZW50cnlwb2ludCxcbiAgICBpbXBvcnRNYXBVcmw6IGFyZ3MuaW1wb3J0TWFwID09PSBudWxsXG4gICAgICA/IG51bGxcbiAgICAgIDogYXdhaXQgcGFyc2VFbnRyeXBvaW50KGFyZ3MuaW1wb3J0TWFwLCB1bmRlZmluZWQsIFwiaW1wb3J0IG1hcFwiKVxuICAgICAgICAuY2F0Y2goKGUpID0+IGVycm9yKGUpKSxcbiAgICBzdGF0aWM6IGFyZ3Muc3RhdGljLFxuICAgIHByb2Q6IGFyZ3MucHJvZCxcbiAgICB0b2tlbjogYXJncy50b2tlbixcbiAgICBwcm9qZWN0OiBhcmdzLnByb2plY3QsXG4gICAgb3JnOiBhcmdzLm9yZyxcbiAgICBpbmNsdWRlOiBhcmdzLmluY2x1ZGUsXG4gICAgZXhjbHVkZTogYXJncy5leGNsdWRlLFxuICAgIGRyeVJ1bjogYXJncy5kcnlSdW4sXG4gICAgY29uZmlnOiBhcmdzLmNvbmZpZyxcbiAgICBzYXZlQ29uZmlnOiBhcmdzLnNhdmVDb25maWcsXG4gICAgZW52VmFyczogYXdhaXQgZW52VmFyc0Zyb21BcmdzKHJhd0FyZ3MpLFxuICB9O1xuXG4gIGF3YWl0IGRlcGxveShvcHRzKTtcbn1cblxuaW50ZXJmYWNlIERlcGxveU9wdHMge1xuICBlbnRyeXBvaW50OiBzdHJpbmc7XG4gIGltcG9ydE1hcFVybDogVVJMIHwgbnVsbDtcbiAgc3RhdGljOiBib29sZWFuO1xuICBwcm9kOiBib29sZWFuO1xuICBleGNsdWRlOiBzdHJpbmdbXTtcbiAgaW5jbHVkZTogc3RyaW5nW107XG4gIHRva2VuOiBzdHJpbmcgfCBudWxsO1xuICBwcm9qZWN0OiBzdHJpbmc7XG4gIG9yZz86IHN0cmluZztcbiAgZHJ5UnVuOiBib29sZWFuO1xuICBjb25maWc6IHN0cmluZyB8IG51bGw7XG4gIHNhdmVDb25maWc6IGJvb2xlYW47XG4gIGVudlZhcnM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gfCBudWxsO1xufVxuXG5hc3luYyBmdW5jdGlvbiBkZXBsb3kob3B0czogRGVwbG95T3B0cyk6IFByb21pc2U8dm9pZD4ge1xuICBsZXQgdXJsID0gYXdhaXQgcGFyc2VFbnRyeXBvaW50KG9wdHMuZW50cnlwb2ludCkuY2F0Y2goZXJyb3IpO1xuICBpZiAob3B0cy5kcnlSdW4pIHtcbiAgICB3YWl0KFwiXCIpLnN0YXJ0KCkuaW5mbyhcIlBlcmZvcm1pbmcgZHJ5IHJ1biBvZiBkZXBsb3ltZW50XCIpO1xuICB9XG4gIGNvbnN0IHByb2plY3RJbmZvU3Bpbm5lciA9IHdhaXQoXG4gICAgYEZldGNoaW5nIHByb2plY3QgJyR7b3B0cy5wcm9qZWN0fScgaW5mb3JtYXRpb24uLi5gLFxuICApLnN0YXJ0KCk7XG4gIGNvbnN0IGFwaSA9IG9wdHMudG9rZW5cbiAgICA/IEFQSS5mcm9tVG9rZW4ob3B0cy50b2tlbilcbiAgICA6IEFQSS53aXRoVG9rZW5Qcm92aXNpb25lcihUb2tlblByb3Zpc2lvbmVyKTtcbiAgbGV0IHByb2plY3RJc0VtcHR5ID0gZmFsc2U7XG4gIGxldCBwcm9qZWN0ID0gYXdhaXQgYXBpLmdldFByb2plY3Qob3B0cy5wcm9qZWN0KTtcbiAgaWYgKHByb2plY3QgPT09IG51bGwpIHtcbiAgICBjb25zdCBvcmcgPSBvcHRzLm9yZ1xuICAgICAgPyBhd2FpdCBvcmdhbml6YXRpb24uZ2V0QnlOYW1lT3JDcmVhdGUoYXBpLCBvcHRzLm9yZylcbiAgICAgIDogbnVsbDtcbiAgICBwcm9qZWN0SW5mb1NwaW5uZXIuc3RvcCgpO1xuICAgIGNvbnN0IHByb2plY3RDcmVhdGlvblNwaW5uZXIgPSB3YWl0KFxuICAgICAgYFByb2plY3QgJyR7b3B0cy5wcm9qZWN0fScgbm90IGZvdW5kLiBDcmVhdGluZy4uLmAsXG4gICAgKS5zdGFydCgpO1xuICAgIHRyeSB7XG4gICAgICBwcm9qZWN0ID0gYXdhaXQgYXBpLmNyZWF0ZVByb2plY3Qob3B0cy5wcm9qZWN0LCBvcmc/LmlkKTtcbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICBlcnJvcihlLm1lc3NhZ2UpO1xuICAgIH1cbiAgICBwcm9qZWN0Q3JlYXRpb25TcGlubmVyLnN1Y2NlZWQoYENyZWF0ZWQgbmV3IHByb2plY3QgJyR7b3B0cy5wcm9qZWN0fScuYCk7XG4gICAgd2FpdCh7IHRleHQ6IFwiXCIsIGluZGVudDogMyB9KS5zdGFydCgpLmluZm8oXG4gICAgICBgWW91IGNhbiBjb25maWd1cmUgdGhlIG5hbWUsIGVudiB2YXJzLCBjdXN0b20gZG9tYWlucyBhbmQgbW9yZSBpbiAke2VuZHBvaW50KCl9L3Byb2plY3RzLyR7cHJvamVjdC5uYW1lfS9zZXR0aW5nc2AsXG4gICAgKTtcbiAgICBwcm9qZWN0SXNFbXB0eSA9IHRydWU7XG4gIH0gZWxzZSB7XG4gICAgaWYgKG9wdHMub3JnICYmIHByb2plY3Qub3JnYW5pemF0aW9uLm5hbWUgPT09IG51bGwpIHtcbiAgICAgIHByb2plY3RJbmZvU3Bpbm5lci5mYWlsKFxuICAgICAgICBgVGhlIHByb2plY3QgaXMgaW4geW91ciBwZXJzb25hbCBvcmdhbml6YXRpb24gYW5kIHlvdSByZXF1ZXN0ZWQgdGhlIG9yZyAnJHtvcHRzLm9yZ30nIGluIHRoZSBhcmdzYCxcbiAgICAgICk7XG4gICAgICBEZW5vLmV4aXQoMSk7XG4gICAgfSBlbHNlIGlmIChvcHRzLm9yZyAmJiBwcm9qZWN0Lm9yZ2FuaXphdGlvbi5uYW1lICE9PSBvcHRzLm9yZykge1xuICAgICAgcHJvamVjdEluZm9TcGlubmVyLmZhaWwoXG4gICAgICAgIGBUaGUgcHJvamVjdCBpcyBpbiB0aGUgb3JnYW5pemF0aW9uICcke3Byb2plY3Qub3JnYW5pemF0aW9uLm5hbWV9JyBhbmQgeW91IHJlcXVlc3RlZCB0aGUgb3JnICcke29wdHMub3JnfScgaW4gdGhlIGFyZ3NgLFxuICAgICAgKTtcbiAgICAgIERlbm8uZXhpdCgxKTtcbiAgICB9XG4gICAgY29uc3QgYnVpbGRzUGFnZSA9IGF3YWl0IGFwaS5saXN0RGVwbG95bWVudHMocHJvamVjdC5pZCwgMCwgMSk7XG4gICAgaWYgKGJ1aWxkc1BhZ2UgPT09IG51bGwpIHtcbiAgICAgIHByb2plY3RJbmZvU3Bpbm5lci5mYWlsKFwiUHJvamVjdCBkZXBsb3ltZW50cyBkZXRhaWxzIG5vdCBmb3VuZC5cIik7XG4gICAgICByZXR1cm4gRGVuby5leGl0KDEpO1xuICAgIH1cbiAgICBwcm9qZWN0SW5mb1NwaW5uZXIuc3VjY2VlZChgRGVwbG95aW5nIHRvIHByb2plY3QgJHtwcm9qZWN0Lm5hbWV9LmApO1xuXG4gICAgaWYgKGJ1aWxkc1BhZ2UubGlzdC5sZW5ndGggPT09IDApIHtcbiAgICAgIHByb2plY3RJc0VtcHR5ID0gdHJ1ZTtcbiAgICB9XG4gIH1cblxuICBpZiAocHJvamVjdElzRW1wdHkpIHtcbiAgICBvcHRzLnByb2QgPSB0cnVlO1xuICAgIHdhaXQoeyB0ZXh0OiBcIlwiLCBpbmRlbnQ6IDMgfSkuc3RhcnQoKS5pbmZvKFxuICAgICAgXCJUaGUgcHJvamVjdCBkb2VzIG5vdCBoYXZlIGEgZGVwbG95bWVudCB5ZXQuIEF1dG9tYXRpY2FsbHkgcHVzaGluZyBpbml0aWFsIGRlcGxveW1lbnQgdG8gcHJvZHVjdGlvbiAodXNlIC0tcHJvZCBmb3IgZnVydGhlciB1cGRhdGVzKS5cIixcbiAgICApO1xuICB9XG5cbiAgY29uc3QgY3dkID0gRGVuby5jd2QoKTtcbiAgaWYgKHVybC5wcm90b2NvbCA9PT0gXCJmaWxlOlwiKSB7XG4gICAgY29uc3QgcGF0aCA9IGZyb21GaWxlVXJsKHVybCk7XG4gICAgaWYgKCFwYXRoLnN0YXJ0c1dpdGgoY3dkKSkge1xuICAgICAgd2FpdChcIlwiKS5zdGFydCgpLmZhaWwoYEVudHJ5cG9pbnQ6ICR7cGF0aH1gKTtcbiAgICAgIGVycm9yKFwiRW50cnlwb2ludCBtdXN0IGJlIGluIHRoZSBjdXJyZW50IHdvcmtpbmcgZGlyZWN0b3J5LlwiKTtcbiAgICB9IGVsc2Uge1xuICAgICAgd2FpdChcIlwiKS5zdGFydCgpLnN1Y2NlZWQoYEVudHJ5cG9pbnQ6ICR7cGF0aH1gKTtcbiAgICB9XG4gICAgY29uc3QgZW50cnlwb2ludCA9IHBhdGguc2xpY2UoY3dkLmxlbmd0aCk7XG4gICAgdXJsID0gbmV3IFVSTChgZmlsZTovLy9zcmMke2VudHJ5cG9pbnR9YCk7XG4gIH1cbiAgbGV0IGltcG9ydE1hcFVybCA9IG9wdHMuaW1wb3J0TWFwVXJsO1xuICBpZiAoaW1wb3J0TWFwVXJsICYmIGltcG9ydE1hcFVybC5wcm90b2NvbCA9PT0gXCJmaWxlOlwiKSB7XG4gICAgY29uc3QgcGF0aCA9IGZyb21GaWxlVXJsKGltcG9ydE1hcFVybCk7XG4gICAgaWYgKCFwYXRoLnN0YXJ0c1dpdGgoY3dkKSkge1xuICAgICAgZXJyb3IoXCJJbXBvcnQgbWFwIG11c3QgYmUgaW4gdGhlIGN1cnJlbnQgd29ya2luZyBkaXJlY3RvcnkuXCIpO1xuICAgIH1cbiAgICBjb25zdCBlbnRyeXBvaW50ID0gcGF0aC5zbGljZShjd2QubGVuZ3RoKTtcbiAgICBpbXBvcnRNYXBVcmwgPSBuZXcgVVJMKGBmaWxlOi8vL3NyYyR7ZW50cnlwb2ludH1gKTtcbiAgfVxuXG4gIGxldCB1cGxvYWRTcGlubmVyOiBTcGlubmVyIHwgbnVsbCA9IG51bGw7XG4gIGNvbnN0IGZpbGVzID0gW107XG4gIGxldCBtYW5pZmVzdDogeyBlbnRyaWVzOiBSZWNvcmQ8c3RyaW5nLCBNYW5pZmVzdEVudHJ5PiB9IHwgdW5kZWZpbmVkID1cbiAgICB1bmRlZmluZWQ7XG5cbiAgaWYgKG9wdHMuc3RhdGljKSB7XG4gICAgd2FpdChcIlwiKS5zdGFydCgpLmluZm8oYFVwbG9hZGluZyBhbGwgZmlsZXMgZnJvbSB0aGUgY3VycmVudCBkaXIgKCR7Y3dkfSlgKTtcbiAgICBjb25zdCBhc3NldFNwaW5uZXIgPSB3YWl0KFwiRmluZGluZyBzdGF0aWMgYXNzZXRzLi4uXCIpLnN0YXJ0KCk7XG4gICAgY29uc3QgYXNzZXRzID0gbmV3IE1hcDxzdHJpbmcsIHN0cmluZz4oKTtcbiAgICBjb25zdCBpbmNsdWRlID0gb3B0cy5pbmNsdWRlLm1hcCgocGF0dGVybikgPT5cbiAgICAgIGlzR2xvYihwYXR0ZXJuKVxuICAgICAgICAvLyBzbGljZSBpcyB1c2VkIHRvIHJlbW92ZSB0aGUgZW5kLW9mLXN0cmluZyBhbmNob3IgJyQnXG4gICAgICAgID8gUmVnRXhwKGdsb2JUb1JlZ0V4cChub3JtYWxpemUocGF0dGVybikpLnRvU3RyaW5nKCkuc2xpY2UoMSwgLTIpKVxuICAgICAgICA6IFJlZ0V4cChgXiR7bm9ybWFsaXplKHBhdHRlcm4pfWApXG4gICAgKTtcbiAgICBjb25zdCBleGNsdWRlID0gb3B0cy5leGNsdWRlLm1hcCgocGF0dGVybikgPT5cbiAgICAgIGlzR2xvYihwYXR0ZXJuKVxuICAgICAgICAvLyBzbGljZSBpcyB1c2VkIHRvIHJlbW92ZSB0aGUgZW5kLW9mLXN0cmluZyBhbmNob3IgJyQnXG4gICAgICAgID8gUmVnRXhwKGdsb2JUb1JlZ0V4cChub3JtYWxpemUocGF0dGVybikpLnRvU3RyaW5nKCkuc2xpY2UoMSwgLTIpKVxuICAgICAgICA6IFJlZ0V4cChgXiR7bm9ybWFsaXplKHBhdHRlcm4pfWApXG4gICAgKTtcbiAgICBjb25zdCBlbnRyaWVzID0gYXdhaXQgd2Fsayhjd2QsIGN3ZCwgYXNzZXRzLCB7IGluY2x1ZGUsIGV4Y2x1ZGUgfSk7XG4gICAgYXNzZXRTcGlubmVyLnN1Y2NlZWQoXG4gICAgICBgRm91bmQgJHthc3NldHMuc2l6ZX0gYXNzZXQke2Fzc2V0cy5zaXplID09PSAxID8gXCJcIiA6IFwic1wifS5gLFxuICAgICk7XG5cbiAgICB1cGxvYWRTcGlubmVyID0gd2FpdChcIkRldGVybWluaW5nIGFzc2V0cyB0byB1cGxvYWQuLi5cIikuc3RhcnQoKTtcbiAgICBjb25zdCBuZWVkZWRIYXNoZXMgPSBhd2FpdCBhcGkucHJvamVjdE5lZ290aWF0ZUFzc2V0cyhwcm9qZWN0LmlkLCB7XG4gICAgICBlbnRyaWVzLFxuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCBoYXNoIG9mIG5lZWRlZEhhc2hlcykge1xuICAgICAgY29uc3QgcGF0aCA9IGFzc2V0cy5nZXQoaGFzaCk7XG4gICAgICBpZiAocGF0aCA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIGVycm9yKGBBc3NldCAke2hhc2h9IG5vdCBmb3VuZC5gKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBEZW5vLnJlYWRGaWxlKHBhdGgpO1xuICAgICAgZmlsZXMucHVzaChkYXRhKTtcbiAgICB9XG4gICAgaWYgKGZpbGVzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdXBsb2FkU3Bpbm5lci5zdWNjZWVkKFwiTm8gbmV3IGFzc2V0cyB0byB1cGxvYWQuXCIpO1xuICAgICAgdXBsb2FkU3Bpbm5lciA9IG51bGw7XG4gICAgfSBlbHNlIHtcbiAgICAgIHVwbG9hZFNwaW5uZXIudGV4dCA9IGAke2ZpbGVzLmxlbmd0aH0gbmV3IGFzc2V0JHtcbiAgICAgICAgZmlsZXMubGVuZ3RoID09PSAxID8gXCJcIiA6IFwic1wiXG4gICAgICB9IHRvIHVwbG9hZC5gO1xuICAgIH1cblxuICAgIG1hbmlmZXN0ID0geyBlbnRyaWVzIH07XG4gIH1cblxuICBpZiAob3B0cy5kcnlSdW4pIHtcbiAgICB1cGxvYWRTcGlubmVyPy5zdWNjZWVkKHVwbG9hZFNwaW5uZXI/LnRleHQpO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIGxldCBkZXBsb3lTcGlubmVyOiBTcGlubmVyIHwgbnVsbCA9IG51bGw7XG4gIGNvbnN0IHJlcSA9IHtcbiAgICB1cmw6IHVybC5ocmVmLFxuICAgIGltcG9ydE1hcFVybDogaW1wb3J0TWFwVXJsID8gaW1wb3J0TWFwVXJsLmhyZWYgOiBudWxsLFxuICAgIHByb2R1Y3Rpb246IG9wdHMucHJvZCxcbiAgICBtYW5pZmVzdCxcbiAgfTtcbiAgY29uc3QgcHJvZ3Jlc3MgPSBhd2FpdCBhcGkucHVzaERlcGxveShwcm9qZWN0LmlkLCByZXEsIGZpbGVzKTtcbiAgdHJ5IHtcbiAgICBmb3IgYXdhaXQgKGNvbnN0IGV2ZW50IG9mIHByb2dyZXNzKSB7XG4gICAgICBzd2l0Y2ggKGV2ZW50LnR5cGUpIHtcbiAgICAgICAgY2FzZSBcInN0YXRpY0ZpbGVcIjoge1xuICAgICAgICAgIGNvbnN0IHBlcmNlbnRhZ2UgPSAoZXZlbnQuY3VycmVudEJ5dGVzIC8gZXZlbnQudG90YWxCeXRlcykgKiAxMDA7XG4gICAgICAgICAgdXBsb2FkU3Bpbm5lciEudGV4dCA9IGBVcGxvYWRpbmcgJHtmaWxlcy5sZW5ndGh9IGFzc2V0JHtcbiAgICAgICAgICAgIGZpbGVzLmxlbmd0aCA9PT0gMSA/IFwiXCIgOiBcInNcIlxuICAgICAgICAgIH0uLi4gKCR7cGVyY2VudGFnZS50b0ZpeGVkKDEpfSUpYDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlIFwibG9hZFwiOiB7XG4gICAgICAgICAgaWYgKHVwbG9hZFNwaW5uZXIpIHtcbiAgICAgICAgICAgIHVwbG9hZFNwaW5uZXIuc3VjY2VlZChcbiAgICAgICAgICAgICAgYFVwbG9hZGVkICR7ZmlsZXMubGVuZ3RofSBuZXcgYXNzZXQke1xuICAgICAgICAgICAgICAgIGZpbGVzLmxlbmd0aCA9PT0gMSA/IFwiXCIgOiBcInNcIlxuICAgICAgICAgICAgICB9LmAsXG4gICAgICAgICAgICApO1xuICAgICAgICAgICAgdXBsb2FkU3Bpbm5lciA9IG51bGw7XG4gICAgICAgICAgfVxuICAgICAgICAgIGlmIChkZXBsb3lTcGlubmVyID09PSBudWxsKSB7XG4gICAgICAgICAgICBkZXBsb3lTcGlubmVyID0gd2FpdChcIkRlcGxveWluZy4uLlwiKS5zdGFydCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb25zdCBwcm9ncmVzcyA9IGV2ZW50LnNlZW4gLyBldmVudC50b3RhbCAqIDEwMDtcbiAgICAgICAgICBkZXBsb3lTcGlubmVyLnRleHQgPSBgRGVwbG95aW5nLi4uICgke3Byb2dyZXNzLnRvRml4ZWQoMSl9JSlgO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgXCJ1cGxvYWRDb21wbGV0ZVwiOlxuICAgICAgICAgIGRlcGxveVNwaW5uZXIhLnRleHQgPSBgRmluaXNoaW5nIGRlcGxveW1lbnQuLi5gO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlIFwic3VjY2Vzc1wiOiB7XG4gICAgICAgICAgbGV0IGRvbWFpbnM7XG4gICAgICAgICAgaWYgKG9wdHMuZW52VmFycykge1xuICAgICAgICAgICAgZGVwbG95U3Bpbm5lciEudGV4dCA9IFwiU2V0dGluZyBlbnZpcm9ubWVudCB2YXJpYWJsZXMuLi5cIjtcbiAgICAgICAgICAgIC8vIEhhY2sgd2hpbGUgRGVubyBEZXBsb3kgaW1wbGVtZW50cyBzZXR0aW5ncyBlbnYgdmFyaWFibGVzIGR1cmluZyBkZXBsb3ltZW50X3dpdGhfYXNzZXRzXG4gICAgICAgICAgICBjb25zdCByZWRlcGxveWVkID0gYXdhaXQgYXBpLnJlZGVwbG95RGVwbG95bWVudChldmVudC5pZCwge1xuICAgICAgICAgICAgICBlbnZfdmFyczogb3B0cy5lbnZWYXJzLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICAvLyBOVUxMIFNBRkVUWTogZGVwbG95bWVudCB3YXMganVzdCBjcmVhdGVkXG4gICAgICAgICAgICBkb21haW5zID0gcmVkZXBsb3llZCEuZG9tYWlucztcbiAgICAgICAgICAgIGF3YWl0IGFwaS5kZWxldGVEZXBsb3ltZW50KGV2ZW50LmlkKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgZG9tYWlucyA9IGV2ZW50LmRvbWFpbk1hcHBpbmdzLm1hcCgobSkgPT4gbS5kb21haW4pO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb25zdCBkZXBsb3ltZW50S2luZCA9IG9wdHMucHJvZCA/IFwiUHJvZHVjdGlvblwiIDogXCJQcmV2aWV3XCI7XG4gICAgICAgICAgZGVwbG95U3Bpbm5lciEuc3VjY2VlZChgJHtkZXBsb3ltZW50S2luZH0gZGVwbG95bWVudCBjb21wbGV0ZS5gKTtcblxuICAgICAgICAgIC8vIFdlIHdhbnQgdG8gc3RvcmUgdGhlIHByb2plY3QgaWQgZXZlbiBpZiB1c2VyIHByb3ZpZGVkIHByb2plY3QgbmFtZVxuICAgICAgICAgIC8vIHRvIGZhY2lsaXRhdGUgcHJvamVjdCByZW5hbWluZy5cbiAgICAgICAgICBvcHRzLnByb2plY3QgPSBwcm9qZWN0LmlkO1xuICAgICAgICAgIGF3YWl0IGNvbmZpZ0ZpbGUubWF5YmVXcml0ZShvcHRzLmNvbmZpZywgb3B0cywgb3B0cy5zYXZlQ29uZmlnKTtcbiAgICAgICAgICBjb25zb2xlLmxvZyhcIlxcblZpZXcgYXQ6XCIpO1xuICAgICAgICAgIGZvciAoY29uc3QgZG9tYWluIG9mIGRvbWFpbnMpIHtcbiAgICAgICAgICAgIGNvbnNvbGUubG9nKGAgLSBodHRwczovLyR7ZG9tYWlufWApO1xuICAgICAgICAgIH1cbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlIFwiZXJyb3JcIjpcbiAgICAgICAgICBpZiAodXBsb2FkU3Bpbm5lcikge1xuICAgICAgICAgICAgdXBsb2FkU3Bpbm5lci5mYWlsKGBVcGxvYWQgZmFpbGVkLmApO1xuICAgICAgICAgICAgdXBsb2FkU3Bpbm5lciA9IG51bGw7XG4gICAgICAgICAgfVxuICAgICAgICAgIGlmIChkZXBsb3lTcGlubmVyKSB7XG4gICAgICAgICAgICBkZXBsb3lTcGlubmVyLmZhaWwoYERlcGxveW1lbnQgZmFpbGVkLmApO1xuICAgICAgICAgICAgZGVwbG95U3Bpbm5lciA9IG51bGw7XG4gICAgICAgICAgfVxuICAgICAgICAgIGVycm9yKGV2ZW50LmN0eCk7XG4gICAgICB9XG4gICAgfVxuICB9IGNhdGNoIChlcnI6IHVua25vd24pIHtcbiAgICBpZiAoZXJyIGluc3RhbmNlb2YgQVBJRXJyb3IpIHtcbiAgICAgIGlmICh1cGxvYWRTcGlubmVyKSB7XG4gICAgICAgIHVwbG9hZFNwaW5uZXIuZmFpbChgVXBsb2FkIGZhaWxlZC5gKTtcbiAgICAgICAgdXBsb2FkU3Bpbm5lciA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGVwbG95U3Bpbm5lcikge1xuICAgICAgICBkZXBsb3lTcGlubmVyLmZhaWwoYERlcGxveW1lbnQgZmFpbGVkLmApO1xuICAgICAgICBkZXBsb3lTcGlubmVyID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGVycm9yKGVyci50b1N0cmluZygpKTtcbiAgICB9XG4gICAgZXJyb3IoU3RyaW5nKGVycikpO1xuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsa0VBQWtFO0FBRWxFLFNBQ0UsV0FBVyxFQUNYLFlBQVksRUFDWixNQUFNLEVBQ04sU0FBUyxRQUVKLGtCQUFrQjtBQUN6QixTQUFTLGVBQWUsUUFBUSx5QkFBeUI7QUFDekQsU0FBUyxJQUFJLFFBQVEsd0JBQXdCO0FBQzdDLE9BQU8sZ0JBQWdCLHNCQUFzQjtBQUM3QyxTQUFTLEtBQUssUUFBUSxnQkFBZ0I7QUFDdEMsU0FBUyxHQUFHLEVBQUUsUUFBUSxFQUFFLFFBQVEsUUFBUSxvQkFBb0I7QUFFNUQsU0FBUyxlQUFlLFFBQVEsMkJBQTJCO0FBQzNELFNBQVMsSUFBSSxRQUFRLHFCQUFxQjtBQUMxQyxPQUFPLHNCQUFzQiw2QkFBNkI7QUFFMUQsT0FBTyxrQkFBa0IsNkJBQTZCO0FBRXRELE1BQU0sT0FBTyxDQUFDOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBc0VkLENBQUM7QUFrQkQsZUFBZSxlQUFnQixPQUFnQjtFQUM3QyxNQUFNLHVCQUFzQyxPQUFPLFFBQVEsQ0FBQyxDQUFDLEVBQUUsS0FBSyxXQUNoRSxRQUFRLENBQUMsQ0FBQyxFQUFFLEdBQ1o7RUFDSixNQUFNLE9BQWE7SUFDakIsTUFBTSxDQUFDLENBQUMsUUFBUSxJQUFJO0lBQ3BCLFFBQVEsQ0FBQyxDQUFDLFFBQVEsTUFBTTtJQUN4QixNQUFNLENBQUMsQ0FBQyxRQUFRLElBQUk7SUFDcEIsT0FBTyxRQUFRLEtBQUssR0FBRyxPQUFPLFFBQVEsS0FBSyxJQUFJO0lBQy9DLFNBQVMsUUFBUSxPQUFPLEdBQUcsT0FBTyxRQUFRLE9BQU8sSUFBSTtJQUNyRCxLQUFLLFFBQVEsR0FBRztJQUNoQixZQUFZLHlCQUF5QixPQUNqQyx1QkFDQSxPQUFPLENBQUMsYUFBYSxHQUNyQixPQUFPLE9BQU8sQ0FBQyxhQUFhLElBQzVCO0lBQ0osV0FBVyxPQUFPLENBQUMsYUFBYSxHQUFHLE9BQU8sT0FBTyxDQUFDLGFBQWEsSUFBSTtJQUNuRSxTQUFTLFFBQVEsT0FBTyxDQUFDLE9BQU8sQ0FBQyxDQUFDLElBQU0sRUFBRSxLQUFLLENBQUM7SUFDaEQsU0FBUyxRQUFRLE9BQU8sQ0FBQyxPQUFPLENBQUMsQ0FBQyxJQUFNLEVBQUUsS0FBSyxDQUFDO0lBQ2hELFFBQVEsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxVQUFVO0lBQzVCLFFBQVEsUUFBUSxNQUFNLEdBQUcsT0FBTyxRQUFRLE1BQU0sSUFBSTtJQUNsRCxZQUFZLENBQUMsQ0FBQyxPQUFPLENBQUMsY0FBYztFQUN0QztFQUVBLElBQUksS0FBSyxJQUFJLEVBQUU7SUFDYixRQUFRLEdBQUcsQ0FBQztJQUNaLEtBQUssSUFBSSxDQUFDO0VBQ1o7RUFDQSxJQUFJLEtBQUssVUFBVSxLQUFLLE1BQU07SUFDNUIsTUFDRTtFQUVKO0VBQ0EsSUFBSSxRQUFRLENBQUMsQ0FBQyxNQUFNLEdBQUcsR0FBRztJQUN4QixNQUFNO0VBQ1I7RUFDQSxJQUFJLEtBQUssT0FBTyxLQUFLLE1BQU07SUFDekIsTUFDRTtFQUVKO0VBRUEsTUFBTSxPQUFPO0lBQ1gsWUFBWSxLQUFLLFVBQVU7SUFDM0IsY0FBYyxLQUFLLFNBQVMsS0FBSyxPQUM3QixPQUNBLE1BQU0sZ0JBQWdCLEtBQUssU0FBUyxFQUFFLFdBQVcsY0FDaEQsS0FBSyxDQUFDLENBQUMsSUFBTSxNQUFNO0lBQ3hCLFFBQVEsS0FBSyxNQUFNO0lBQ25CLE1BQU0sS0FBSyxJQUFJO0lBQ2YsT0FBTyxLQUFLLEtBQUs7SUFDakIsU0FBUyxLQUFLLE9BQU87SUFDckIsS0FBSyxLQUFLLEdBQUc7SUFDYixTQUFTLEtBQUssT0FBTztJQUNyQixTQUFTLEtBQUssT0FBTztJQUNyQixRQUFRLEtBQUssTUFBTTtJQUNuQixRQUFRLEtBQUssTUFBTTtJQUNuQixZQUFZLEtBQUssVUFBVTtJQUMzQixTQUFTLE1BQU0sZ0JBQWdCO0VBQ2pDO0VBRUEsTUFBTSxPQUFPO0FBQ2Y7QUFrQkEsZUFBZSxPQUFPLElBQWdCO0VBQ3BDLElBQUksTUFBTSxNQUFNLGdCQUFnQixLQUFLLFVBQVUsRUFBRSxLQUFLLENBQUM7RUFDdkQsSUFBSSxLQUFLLE1BQU0sRUFBRTtJQUNmLEtBQUssSUFBSSxLQUFLLEdBQUcsSUFBSSxDQUFDO0VBQ3hCO0VBQ0EsTUFBTSxxQkFBcUIsS0FDekIsQ0FBQyxrQkFBa0IsRUFBRSxLQUFLLE9BQU8sQ0FBQyxnQkFBZ0IsQ0FBQyxFQUNuRCxLQUFLO0VBQ1AsTUFBTSxNQUFNLEtBQUssS0FBSyxHQUNsQixJQUFJLFNBQVMsQ0FBQyxLQUFLLEtBQUssSUFDeEIsSUFBSSxvQkFBb0IsQ0FBQztFQUM3QixJQUFJLGlCQUFpQjtFQUNyQixJQUFJLFVBQVUsTUFBTSxJQUFJLFVBQVUsQ0FBQyxLQUFLLE9BQU87RUFDL0MsSUFBSSxZQUFZLE1BQU07SUFDcEIsTUFBTSxNQUFNLEtBQUssR0FBRyxHQUNoQixNQUFNLGFBQWEsaUJBQWlCLENBQUMsS0FBSyxLQUFLLEdBQUcsSUFDbEQ7SUFDSixtQkFBbUIsSUFBSTtJQUN2QixNQUFNLHlCQUF5QixLQUM3QixDQUFDLFNBQVMsRUFBRSxLQUFLLE9BQU8sQ0FBQyx3QkFBd0IsQ0FBQyxFQUNsRCxLQUFLO0lBQ1AsSUFBSTtNQUNGLFVBQVUsTUFBTSxJQUFJLGFBQWEsQ0FBQyxLQUFLLE9BQU8sRUFBRSxLQUFLO0lBQ3ZELEVBQUUsT0FBTyxHQUFHO01BQ1YsTUFBTSxFQUFFLE9BQU87SUFDakI7SUFDQSx1QkFBdUIsT0FBTyxDQUFDLENBQUMscUJBQXFCLEVBQUUsS0FBSyxPQUFPLENBQUMsRUFBRSxDQUFDO0lBQ3ZFLEtBQUs7TUFBRSxNQUFNO01BQUksUUFBUTtJQUFFLEdBQUcsS0FBSyxHQUFHLElBQUksQ0FDeEMsQ0FBQyxpRUFBaUUsRUFBRSxXQUFXLFVBQVUsRUFBRSxRQUFRLElBQUksQ0FBQyxTQUFTLENBQUM7SUFFcEgsaUJBQWlCO0VBQ25CLE9BQU87SUFDTCxJQUFJLEtBQUssR0FBRyxJQUFJLFFBQVEsWUFBWSxDQUFDLElBQUksS0FBSyxNQUFNO01BQ2xELG1CQUFtQixJQUFJLENBQ3JCLENBQUMsd0VBQXdFLEVBQUUsS0FBSyxHQUFHLENBQUMsYUFBYSxDQUFDO01BRXBHLEtBQUssSUFBSSxDQUFDO0lBQ1osT0FBTyxJQUFJLEtBQUssR0FBRyxJQUFJLFFBQVEsWUFBWSxDQUFDLElBQUksS0FBSyxLQUFLLEdBQUcsRUFBRTtNQUM3RCxtQkFBbUIsSUFBSSxDQUNyQixDQUFDLG9DQUFvQyxFQUFFLFFBQVEsWUFBWSxDQUFDLElBQUksQ0FBQyw2QkFBNkIsRUFBRSxLQUFLLEdBQUcsQ0FBQyxhQUFhLENBQUM7TUFFekgsS0FBSyxJQUFJLENBQUM7SUFDWjtJQUNBLE1BQU0sYUFBYSxNQUFNLElBQUksZUFBZSxDQUFDLFFBQVEsRUFBRSxFQUFFLEdBQUc7SUFDNUQsSUFBSSxlQUFlLE1BQU07TUFDdkIsbUJBQW1CLElBQUksQ0FBQztNQUN4QixPQUFPLEtBQUssSUFBSSxDQUFDO0lBQ25CO0lBQ0EsbUJBQW1CLE9BQU8sQ0FBQyxDQUFDLHFCQUFxQixFQUFFLFFBQVEsSUFBSSxDQUFDLENBQUMsQ0FBQztJQUVsRSxJQUFJLFdBQVcsSUFBSSxDQUFDLE1BQU0sS0FBSyxHQUFHO01BQ2hDLGlCQUFpQjtJQUNuQjtFQUNGO0VBRUEsSUFBSSxnQkFBZ0I7SUFDbEIsS0FBSyxJQUFJLEdBQUc7SUFDWixLQUFLO01BQUUsTUFBTTtNQUFJLFFBQVE7SUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJLENBQ3hDO0VBRUo7RUFFQSxNQUFNLE1BQU0sS0FBSyxHQUFHO0VBQ3BCLElBQUksSUFBSSxRQUFRLEtBQUssU0FBUztJQUM1QixNQUFNLE9BQU8sWUFBWTtJQUN6QixJQUFJLENBQUMsS0FBSyxVQUFVLENBQUMsTUFBTTtNQUN6QixLQUFLLElBQUksS0FBSyxHQUFHLElBQUksQ0FBQyxDQUFDLFlBQVksRUFBRSxLQUFLLENBQUM7TUFDM0MsTUFBTTtJQUNSLE9BQU87TUFDTCxLQUFLLElBQUksS0FBSyxHQUFHLE9BQU8sQ0FBQyxDQUFDLFlBQVksRUFBRSxLQUFLLENBQUM7SUFDaEQ7SUFDQSxNQUFNLGFBQWEsS0FBSyxLQUFLLENBQUMsSUFBSSxNQUFNO0lBQ3hDLE1BQU0sSUFBSSxJQUFJLENBQUMsV0FBVyxFQUFFLFdBQVcsQ0FBQztFQUMxQztFQUNBLElBQUksZUFBZSxLQUFLLFlBQVk7RUFDcEMsSUFBSSxnQkFBZ0IsYUFBYSxRQUFRLEtBQUssU0FBUztJQUNyRCxNQUFNLE9BQU8sWUFBWTtJQUN6QixJQUFJLENBQUMsS0FBSyxVQUFVLENBQUMsTUFBTTtNQUN6QixNQUFNO0lBQ1I7SUFDQSxNQUFNLGFBQWEsS0FBSyxLQUFLLENBQUMsSUFBSSxNQUFNO0lBQ3hDLGVBQWUsSUFBSSxJQUFJLENBQUMsV0FBVyxFQUFFLFdBQVcsQ0FBQztFQUNuRDtFQUVBLElBQUksZ0JBQWdDO0VBQ3BDLE1BQU0sUUFBUSxFQUFFO0VBQ2hCLElBQUksV0FDRjtFQUVGLElBQUksS0FBSyxNQUFNLEVBQUU7SUFDZixLQUFLLElBQUksS0FBSyxHQUFHLElBQUksQ0FBQyxDQUFDLDBDQUEwQyxFQUFFLElBQUksQ0FBQyxDQUFDO0lBQ3pFLE1BQU0sZUFBZSxLQUFLLDRCQUE0QixLQUFLO0lBQzNELE1BQU0sU0FBUyxJQUFJO0lBQ25CLE1BQU0sVUFBVSxLQUFLLE9BQU8sQ0FBQyxHQUFHLENBQUMsQ0FBQyxVQUNoQyxPQUFPLFdBRUgsT0FBTyxhQUFhLFVBQVUsVUFBVSxRQUFRLEdBQUcsS0FBSyxDQUFDLEdBQUcsQ0FBQyxNQUM3RCxPQUFPLENBQUMsQ0FBQyxFQUFFLFVBQVUsU0FBUyxDQUFDO0lBRXJDLE1BQU0sVUFBVSxLQUFLLE9BQU8sQ0FBQyxHQUFHLENBQUMsQ0FBQyxVQUNoQyxPQUFPLFdBRUgsT0FBTyxhQUFhLFVBQVUsVUFBVSxRQUFRLEdBQUcsS0FBSyxDQUFDLEdBQUcsQ0FBQyxNQUM3RCxPQUFPLENBQUMsQ0FBQyxFQUFFLFVBQVUsU0FBUyxDQUFDO0lBRXJDLE1BQU0sVUFBVSxNQUFNLEtBQUssS0FBSyxLQUFLLFFBQVE7TUFBRTtNQUFTO0lBQVE7SUFDaEUsYUFBYSxPQUFPLENBQ2xCLENBQUMsTUFBTSxFQUFFLE9BQU8sSUFBSSxDQUFDLE1BQU0sRUFBRSxPQUFPLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxDQUFDLENBQUM7SUFHOUQsZ0JBQWdCLEtBQUssbUNBQW1DLEtBQUs7SUFDN0QsTUFBTSxlQUFlLE1BQU0sSUFBSSxzQkFBc0IsQ0FBQyxRQUFRLEVBQUUsRUFBRTtNQUNoRTtJQUNGO0lBRUEsS0FBSyxNQUFNLFFBQVEsYUFBYztNQUMvQixNQUFNLE9BQU8sT0FBTyxHQUFHLENBQUM7TUFDeEIsSUFBSSxTQUFTLFdBQVc7UUFDdEIsTUFBTSxDQUFDLE1BQU0sRUFBRSxLQUFLLFdBQVcsQ0FBQztNQUNsQztNQUNBLE1BQU0sT0FBTyxNQUFNLEtBQUssUUFBUSxDQUFDO01BQ2pDLE1BQU0sSUFBSSxDQUFDO0lBQ2I7SUFDQSxJQUFJLE1BQU0sTUFBTSxLQUFLLEdBQUc7TUFDdEIsY0FBYyxPQUFPLENBQUM7TUFDdEIsZ0JBQWdCO0lBQ2xCLE9BQU87TUFDTCxjQUFjLElBQUksR0FBRyxDQUFDLEVBQUUsTUFBTSxNQUFNLENBQUMsVUFBVSxFQUM3QyxNQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssSUFDM0IsV0FBVyxDQUFDO0lBQ2Y7SUFFQSxXQUFXO01BQUU7SUFBUTtFQUN2QjtFQUVBLElBQUksS0FBSyxNQUFNLEVBQUU7SUFDZixlQUFlLFFBQVEsZUFBZTtJQUN0QztFQUNGO0VBRUEsSUFBSSxnQkFBZ0M7RUFDcEMsTUFBTSxNQUFNO0lBQ1YsS0FBSyxJQUFJLElBQUk7SUFDYixjQUFjLGVBQWUsYUFBYSxJQUFJLEdBQUc7SUFDakQsWUFBWSxLQUFLLElBQUk7SUFDckI7RUFDRjtFQUNBLE1BQU0sV0FBVyxNQUFNLElBQUksVUFBVSxDQUFDLFFBQVEsRUFBRSxFQUFFLEtBQUs7RUFDdkQsSUFBSTtJQUNGLFdBQVcsTUFBTSxTQUFTLFNBQVU7TUFDbEMsT0FBUSxNQUFNLElBQUk7UUFDaEIsS0FBSztVQUFjO1lBQ2pCLE1BQU0sYUFBYSxBQUFDLE1BQU0sWUFBWSxHQUFHLE1BQU0sVUFBVSxHQUFJO1lBQzdELGNBQWUsSUFBSSxHQUFHLENBQUMsVUFBVSxFQUFFLE1BQU0sTUFBTSxDQUFDLE1BQU0sRUFDcEQsTUFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLElBQzNCLEtBQUssRUFBRSxXQUFXLE9BQU8sQ0FBQyxHQUFHLEVBQUUsQ0FBQztZQUNqQztVQUNGO1FBQ0EsS0FBSztVQUFRO1lBQ1gsSUFBSSxlQUFlO2NBQ2pCLGNBQWMsT0FBTyxDQUNuQixDQUFDLFNBQVMsRUFBRSxNQUFNLE1BQU0sQ0FBQyxVQUFVLEVBQ2pDLE1BQU0sTUFBTSxLQUFLLElBQUksS0FBSyxJQUMzQixDQUFDLENBQUM7Y0FFTCxnQkFBZ0I7WUFDbEI7WUFDQSxJQUFJLGtCQUFrQixNQUFNO2NBQzFCLGdCQUFnQixLQUFLLGdCQUFnQixLQUFLO1lBQzVDO1lBQ0EsTUFBTSxXQUFXLE1BQU0sSUFBSSxHQUFHLE1BQU0sS0FBSyxHQUFHO1lBQzVDLGNBQWMsSUFBSSxHQUFHLENBQUMsY0FBYyxFQUFFLFNBQVMsT0FBTyxDQUFDLEdBQUcsRUFBRSxDQUFDO1lBQzdEO1VBQ0Y7UUFDQSxLQUFLO1VBQ0gsY0FBZSxJQUFJLEdBQUcsQ0FBQyx1QkFBdUIsQ0FBQztVQUMvQztRQUNGLEtBQUs7VUFBVztZQUNkLElBQUk7WUFDSixJQUFJLEtBQUssT0FBTyxFQUFFO2NBQ2hCLGNBQWUsSUFBSSxHQUFHO2NBQ3RCLHlGQUF5RjtjQUN6RixNQUFNLGFBQWEsTUFBTSxJQUFJLGtCQUFrQixDQUFDLE1BQU0sRUFBRSxFQUFFO2dCQUN4RCxVQUFVLEtBQUssT0FBTztjQUN4QjtjQUNBLDJDQUEyQztjQUMzQyxVQUFVLFdBQVksT0FBTztjQUM3QixNQUFNLElBQUksZ0JBQWdCLENBQUMsTUFBTSxFQUFFO1lBQ3JDLE9BQU87Y0FDTCxVQUFVLE1BQU0sY0FBYyxDQUFDLEdBQUcsQ0FBQyxDQUFDLElBQU0sRUFBRSxNQUFNO1lBQ3BEO1lBQ0EsTUFBTSxpQkFBaUIsS0FBSyxJQUFJLEdBQUcsZUFBZTtZQUNsRCxjQUFlLE9BQU8sQ0FBQyxDQUFDLEVBQUUsZUFBZSxxQkFBcUIsQ0FBQztZQUUvRCxxRUFBcUU7WUFDckUsa0NBQWtDO1lBQ2xDLEtBQUssT0FBTyxHQUFHLFFBQVEsRUFBRTtZQUN6QixNQUFNLFdBQVcsVUFBVSxDQUFDLEtBQUssTUFBTSxFQUFFLE1BQU0sS0FBSyxVQUFVO1lBQzlELFFBQVEsR0FBRyxDQUFDO1lBQ1osS0FBSyxNQUFNLFVBQVUsUUFBUztjQUM1QixRQUFRLEdBQUcsQ0FBQyxDQUFDLFdBQVcsRUFBRSxPQUFPLENBQUM7WUFDcEM7WUFDQTtVQUNGO1FBQ0EsS0FBSztVQUNILElBQUksZUFBZTtZQUNqQixjQUFjLElBQUksQ0FBQyxDQUFDLGNBQWMsQ0FBQztZQUNuQyxnQkFBZ0I7VUFDbEI7VUFDQSxJQUFJLGVBQWU7WUFDakIsY0FBYyxJQUFJLENBQUMsQ0FBQyxrQkFBa0IsQ0FBQztZQUN2QyxnQkFBZ0I7VUFDbEI7VUFDQSxNQUFNLE1BQU0sR0FBRztNQUNuQjtJQUNGO0VBQ0YsRUFBRSxPQUFPLEtBQWM7SUFDckIsSUFBSSxlQUFlLFVBQVU7TUFDM0IsSUFBSSxlQUFlO1FBQ2pCLGNBQWMsSUFBSSxDQUFDLENBQUMsY0FBYyxDQUFDO1FBQ25DLGdCQUFnQjtNQUNsQjtNQUNBLElBQUksZUFBZTtRQUNqQixjQUFjLElBQUksQ0FBQyxDQUFDLGtCQUFrQixDQUFDO1FBQ3ZDLGdCQUFnQjtNQUNsQjtNQUNBLE1BQU0sSUFBSSxRQUFRO0lBQ3BCO0lBQ0EsTUFBTSxPQUFPO0VBQ2Y7QUFDRiJ9