import { API, endpoint } from "./../utils/api.ts";
import TokenProvisioner from "./../utils/access_token.ts";
import { envVarsFromArgs } from "./../utils/env_vars.ts";
import { wait } from "./../utils/spinner.ts";
import { bold, cyan, fromFileUrl, green, magenta, red, stripAnsiCode, tty, yellow } from "./../../deps.ts";
import { error } from "./../error.ts";
import { isTerminal } from "./../utils/mod.ts";
import { renderCron } from "./../utils/crons.ts";
import { renderTimeDelta } from "./../utils/time.ts";
const help = `Manage deployments in Deno Deploy

## SHOW

The "deployments show" subcommand is used to see all the details of a deployment.

The simplest form of the command will show the details of the production deployment of the project
you are currently in (project will be picked up from the config file):

    deployctl deployments show

And you can also navigate the list of deployments using --prev and --next. --prev will show you 1 deployment before the current production
deployment:

    deployctl deployments show --prev

To see the deployment before that, you can either add another --prev, or use --prev=2:

    deployctl deployments show --prev --prev

You can also see the production deployment of any project using --project:

    deployctl deployments show --project=my-other-project

Or just show the details of a specific deployment, of any project, using --id. This can also be combined with --prev and --next too:

    deployctl deployments show --id=p63c39ck5feg --next

## List

The "deployments list" subcommand is used to list the deployments of a project. 

The simplest form of the command will list the first 20 deployments of the project you are currently
in (project will be picked up from the config file):

    deployctl deployments list

You can list the rest of the deployments using --page:

    deployctl deployments list --page=2

You can specify the project to list deployments of with the --project option:

    deployctl deployments list --project=my-other-project

## Redeploy

The "deployments redeploy" subcommand creates a new deployment reusing the build of an existing deployment. 

One important principle to understand when using Deno Deploy is that deployments are immutable. This
includes the source code but also the env vars, domain mappings*, the KV database, crons, etc. To
change any of these associated resources for an existing deployment, you must redeploy it. 

For example, to promote a preview deployment to production, use the --prod option:

    deployctl deployments redeploy --prod

If this is a GitHub deployment, it will have 2 databases, one for prod deployments and one for preview deployments.
When promoting a preview deployment to prod, by default it will automatically switch also to the prod database.
You can control the database with the --db option:

    deployctl deployments redeploy --prod --db=preview

If your organization has custom databases, you can also set them by UUID:

    deployctl deployments redeploy --db=5261e096-f9aa-4b72-8440-1c2b5b553def

Lastly, environment variables can also be changed using the redeploy functionality. You can use --env to set individual
environment variables, or --env-file to load one or more environment files:

    deployctl deployments redeploy --env-file --env-file=.other-env --env=DEPLOYMENT_TS=$(date +%s)

Be aware that when changing env variables, only the env variables set during the redeployment will be
used by the new deployment. Currently the project env variables are ignored during redeployment. If
this does not suit your needs, please report your feedback at https://github.com/denoland/deploy_feedback/issues/

USAGE:
    deployctl deployments <SUBCOMMAND> [OPTIONS]

SUBCOMMANDS:
    show [ID]     View details of a deployment. Specify the deployment with a positional argument or the --id option; otherwise, it will 
                  show the details of the current production deployment of the project specified in the config file or with the --project option.
                  Use --next and --prev to fetch the deployments deployed after or before the specified (or production) deployment.
    list          List the deployments of a project. Specify the project using --project. Pagination can be controlled with --page and --limit.
    delete [ID]   Delete a deployment. Same options to select the deployment as the show subcommand apply (--id, --project, --next and --prev).
    redeploy [ID] Create a new deployment reusing the build of an existing deployment. You can change various resources associated with the original
                  deployment using the options --prod, --db, --env and --env-file

OPTIONS:
    -h, --help                      Prints this help information
        --id=<deployment-id>        [show,delete,redeploy] Select a deployment by id.
    -p, --project=<NAME|ID>         [show,delete,redeploy] Select the production deployment of a project. Ignored if combined with --id
                                    [list] The project of which to list deployments.
        --next[=pos]                [show,delete,redeploy] Modifier that selects a deployment deployed chronologically after the deployment selected with --id or --project
                                    Can be used multiple times (--next --next is the same as --next=2)
        --prev[=pos]                [show,delete,redeploy] Modifier that selects a deployment deployed chronologically before the deployment selected with --id or --project
                                    Can be used multiple times (--prev --prev is the same as --prev=2)
        --page=<num>                [list] Page of the deployments list to fetch
        --limit=<num>               [list] Amount of deployments to include in the list
        --prod                      [redeploy] Set the production domain mappings to the new deployment. If the project has prod/preview databases and --db is not set
                                    this option also controls which database the new deployment uses.
        --db=<prod|preview|UUID>    [redeploy] Set the database of the new deployment. If not set, will use the preview database if it is a preview deployment and the project
                                    has a preview database, or production otherwise.
        --env=<KEY=VALUE>           [redeploy] Set individual environment variables in a KEY=VALUE format. Can be used multiple times
        --env-file[=FILE]           [redeploy] Set environment variables using a dotenv file. If the file name is not provided, defaults to '.env'. Can be used multiple times.
        --format=<overview|json>    Output the deployment details in an overview or JSON-encoded. Defaults to 'overview' when stdout is a tty, and 'json' otherwise.
        --token=<TOKEN>             The API token to use (defaults to DENO_DEPLOY_TOKEN env var)
        --config=<PATH>             Path to the file from where to load DeployCTL config. Defaults to 'deno.json'
        --color=<auto|always|never> Enable or disable colored output. Defaults to 'auto' (colored when stdout is a tty)
        --force                     [delete] Automatically execute the command without waiting for confirmation.
`;
export default async function(args) {
  if (args.help) {
    console.log(help);
    Deno.exit(0);
  }
  const subcommand = args._.shift();
  switch(subcommand){
    case "list":
      await listDeployments(args);
      break;
    case "show":
      await showDeployment(args);
      break;
    case "delete":
      await deleteDeployment(args);
      break;
    case "redeploy":
      await redeployDeployment(args);
      break;
    default:
      console.error(help);
      Deno.exit(1);
  }
}
async function listDeployments(args) {
  if (!args.project) {
    error("No project specified. Use --project to specify the project of which to list the deployments");
  }
  const relativeNext = args.next.reduce((prev, next)=>prev + parseInt(next || "1"), 0);
  if (Number.isNaN(relativeNext)) {
    error("Value of --next must be a number");
  }
  const relativePrev = args.prev.reduce((prev, next)=>prev + parseInt(next || "1"), 0);
  if (Number.isNaN(relativePrev)) {
    error("Value of --prev must be a number");
  }
  // User-facing page is 1-based. Paging in API is 0-based.
  const page = parseInt(args.page || "1") + relativeNext - relativePrev;
  if (Number.isNaN(page)) {
    error("Value of --page must be a number");
  }
  if (page < 1) {
    error(`The page cannot be lower than 1. You asked for page '${page}'`);
  }
  const apiPage = page - 1;
  const limit = args.limit ? parseInt(args.limit) : undefined;
  if (Number.isNaN(limit)) {
    error("Value of --limit must be a number");
  }
  let format;
  switch(args.format){
    case "overview":
    case "json":
      format = args.format;
      break;
    case undefined:
      format = isTerminal(Deno.stdout) ? "overview" : "json";
      break;
    default:
      error(`Invalid format '${args.format}'. Supported values for the --format option are 'overview' or 'json'`);
  }
  const spinner = wait(`Fetching page ${page} of the list of deployments of project '${args.project}'...`).start();
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  const [buildsPage, project, databases] = await Promise.all([
    api.listDeployments(args.project, apiPage, limit),
    api.getProject(args.project),
    api.getProjectDatabases(args.project)
  ]);
  if (!buildsPage || !project || !databases) {
    spinner.fail(`The project '${args.project}' does not exist, or you don't have access to it`);
    return Deno.exit(1);
  }
  spinner.succeed(`Page ${page} of the list of deployments of the project '${args.project}' is ready`);
  if (buildsPage.list.length === 0) {
    wait("").warn(`Page '${page}' is empty`);
    return;
  }
  switch(format){
    case "overview":
      renderListOverview(api, project, databases, buildsPage);
      break;
    case "json":
      console.log(JSON.stringify(buildsPage.list));
      break;
  }
}
// TODO: Show if active (and maybe some stats?)
async function showDeployment(args) {
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  let [deploymentId, projectId, build, project] = await resolveDeploymentId(args, api);
  let databases;
  let crons;
  const spinner = wait(`Fetching deployment '${deploymentId}' details...`).start();
  // Need to fetch project because the build.project does not include productionDeployment
  [build, project, databases, crons] = projectId ? await Promise.all([
    build ? Promise.resolve(build) : api.getDeployment(deploymentId),
    project ? Promise.resolve(project) : api.getProject(projectId),
    api.getProjectDatabases(projectId),
    api.getDeploymentCrons(projectId, deploymentId)
  ]) : await api.getDeployment(deploymentId).then(async (build)=>build ? [
      build,
      ...await Promise.all([
        api.getProject(build.project.id),
        api.getProjectDatabases(build.project.id),
        api.getDeploymentCrons(build.project.id, deploymentId)
      ])
    ] : [
      null,
      null,
      null,
      null
    ]);
  if (!build) {
    spinner.fail(`The deployment '${deploymentId}' does not exist, or you don't have access to it`);
    return Deno.exit(1);
  }
  if (!project) {
    spinner.fail(`The project '${projectId}' does not exist, or you don't have access to it`);
    return Deno.exit(1);
  }
  if (!databases) {
    spinner.fail(`Failed to fetch the databases of project '${projectId}'`);
    return Deno.exit(1);
  }
  if (!crons) {
    spinner.fail(`Failed to fetch the crons of project '${projectId}'`);
    return Deno.exit(1);
  }
  let organization = project.organization;
  if (!organization.name && !organization.members) {
    // project.organization does not incude members array, and we need it for naming personal orgs
    organization = await api.getOrganizationById(organization.id);
  }
  spinner.succeed(`The details of the deployment '${build.deploymentId}' are ready:`);
  let format;
  switch(args.format){
    case "overview":
    case "json":
      format = args.format;
      break;
    case undefined:
      format = isTerminal(Deno.stdout) ? "overview" : "json";
      break;
    default:
      error(`Invalid format '${args.format}'. Supported values for the --format option are 'overview' or 'json'`);
  }
  switch(format){
    case "overview":
      renderShowOverview(build, project, organization, databases, crons);
      break;
    case "json":
      renderShowJson(build, project, organization, databases, crons);
      break;
  }
}
async function deleteDeployment(args) {
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  const [deploymentId, _projectId, _build, _project] = await resolveDeploymentId(args, api);
  const confirmation = args.force ? true : confirm(`${magenta("?")} Are you sure you want to delete the deployment '${deploymentId}'?`);
  if (!confirmation) {
    wait("").fail("Delete canceled");
    return;
  }
  const spinner = wait(`Deleting deployment '${deploymentId}'...`).start();
  const deleted = await api.deleteDeployment(deploymentId);
  if (deleted) {
    spinner.succeed(`Deployment '${deploymentId}' deleted successfully`);
  } else {
    spinner.fail(`Deployment '${deploymentId}' not found, or you don't have access to it`);
  }
}
async function redeployDeployment(args) {
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  let [deploymentId, mProjectId, mBuild, mProject] = await resolveDeploymentId(args, api);
  const spinnerPrep = wait(`Preparing redeployment of '${deploymentId}'...`).start();
  let mDatabases;
  [mBuild, mProject, mDatabases] = await Promise.all([
    mBuild ? Promise.resolve(mBuild) : api.getDeployment(deploymentId),
    mProject === undefined && mProjectId ? api.getProject(mProjectId) : undefined,
    mProjectId ? api.getProjectDatabases(mProjectId) : undefined
  ]);
  if (!mBuild) {
    spinnerPrep.fail(`The deployment '${deploymentId}' does not exist, or you don't have access to it`);
    return Deno.exit(1);
  }
  const build = mBuild;
  const projectId = build.project.id;
  if (mProject === undefined || mDatabases === undefined) {
    // We didn't have projectId before. Now we do
    [mProject, mDatabases] = await Promise.all([
      mProject ? Promise.resolve(mProject) : api.getProject(projectId),
      mDatabases ? Promise.resolve(mDatabases) : api.getProjectDatabases(projectId)
    ]);
  }
  if (!mProject) {
    spinnerPrep.fail(`The project '${projectId}' does not exist, or you don't have access to it`);
    return Deno.exit(1);
  }
  const project = mProject;
  const databases = mDatabases;
  const alreadyProd = project.productionDeployment?.deploymentId === build.deploymentId;
  const prod = args.prod ?? alreadyProd;
  const prodDatabase = databases?.find((database)=>deploymentDatabaseEnv(project, database) === "Production");
  const previewDatabase = databases?.find((database)=>deploymentDatabaseEnv(project, database) === "Preview");
  const db = resolveDatabase(spinnerPrep, args, prod, project, prodDatabase, previewDatabase);
  const envVarsToAdd = await envVarsFromArgs(args) || {};
  const addedEnvs = Object.keys(envVarsToAdd);
  // If the redeployment sets some env vars, the remaining env vars in the deployment are deleted
  const envVarsToRemove = build.deployment && addedEnvs.length > 0 ? Object.fromEntries(build.deployment.envVars.filter((env)=>!addedEnvs.includes(env))// HOME is always set by Deno Deploy
  .filter((env)=>env !== "HOME").map((key)=>[
      key,
      null
    ])) : {};
  const removedEnvs = Object.keys(envVarsToRemove);
  const envVars = {
    ...envVarsToAdd,
    ...envVarsToRemove
  };
  spinnerPrep.succeed(`Redeployment of deployment '${deploymentId}' is ready to begin:`);
  const domainMappingDescription = prod ? "The new deployment will be the new production deployment" : "The new deployment will be a preview deployment";
  wait({
    text: "",
    indent: 3
  }).start().info(domainMappingDescription);
  if (db) {
    const dbTag = db === prodDatabase?.databaseId ? "production" : db === previewDatabase?.databaseId ? "preview" : "custom";
    wait({
      text: "",
      indent: 3
    }).start().info(`The new deployment will use the ${dbTag} database '${db}'`);
  }
  if (addedEnvs.length === 1) {
    wait({
      text: "",
      indent: 3
    }).start().info(`The new deployment will use the env variable ${addedEnvs[0]}`);
  } else if (addedEnvs.length > 1) {
    wait({
      text: "",
      indent: 3
    }).start().info(`The new deployment will use the env variables ${addedEnvs.slice(0, -1).join(", ")} and ${addedEnvs.at(-1)}`);
  }
  if (removedEnvs.length === 1) {
    wait({
      text: "",
      indent: 3
    }).start().info(`The new deployment will stop using the env variable ${removedEnvs[0]}`);
  } else if (removedEnvs.length > 1) {
    wait({
      text: "",
      indent: 3
    }).start().info(`The new deployment will stop using the env variables ${removedEnvs.slice(0, -1).join(", ")} and ${removedEnvs.at(-1)}`);
  }
  const spinner = wait(`Redeploying deployment '${deploymentId}'...`).start();
  const params = {
    prod,
    env_vars: envVars,
    databases: db ? {
      default: db
    } : undefined
  };
  const redeployed = await api.redeployDeployment(deploymentId, params);
  if (redeployed) {
    spinner.succeed(`Deployment '${deploymentId}' redeployed as '${redeployed.id}' successfully`);
  } else {
    spinner.fail(`Deployment '${deploymentId}' not found, or you don't have access to it`);
  }
}
async function searchRelativeDeployment(deployments, deploymentId, relativePos) {
  const buffer = [];
  for await (const build of deployments){
    if (relativePos === 0) {
      if (build.deploymentId === deploymentId) {
        return build;
      }
    }
    if (relativePos > 0) {
      if (build.deploymentId === deploymentId) {
        return buffer.pop();
      }
    }
    if (relativePos < 0) {
      if (buffer.pop()?.deploymentId === deploymentId) {
        return build;
      }
    }
    buffer.unshift(build);
    // Truncates array at given length
    buffer.length = Math.abs(relativePos);
  }
}
function renderShowOverview(build, project, organization, databases, crons) {
  const organizationName = organization.name && cyan(organization.name) || `${cyan(organization.members[0].user.name)} [personal]`;
  const buildError = deploymentError(build)?.ctx.replaceAll(/\s+/g, " ");
  const status = deploymentStatus(project, build);
  const coloredStatus = status === "Failed" ? red(bold(status.toUpperCase())) : status === "Pending" ? yellow(status) : status === "Production" ? green(bold(status)) : status;
  const database = deploymentDatabase(databases, build);
  const databaseEnv = database ? `${greenProd(deploymentDatabaseEnv(project, database))} (${database.databaseId})` : "n/a";
  const entrypoint = deploymentEntrypoint(build);
  const domains = build.deployment?.domainMappings.map((domain)=>`https://${domain.domain}`).sort((a, b)=>a.length - b.length) ?? [];
  if (domains.length === 0) {
    domains.push("n/a");
  }
  console.log();
  console.log(bold(build.deploymentId));
  console.log(new Array(build.deploymentId.length).fill("-").join(""));
  console.log(`Status:\t\t${coloredStatus}`);
  if (buildError) {
    console.log(`Error:\t\t${buildError}`);
  }
  console.log(`Date:\t\t${deploymentRelativeDate(build)} ago (${deploymentLocaleDate(build)})`);
  if (build.deployment?.description && build.deployment.description !== build.relatedCommit?.message) {
    console.log(`Description:\t${build.deployment.description}`);
  }
  console.log(`Project:\t${magenta(project.name)} (${project.id})`);
  console.log(`Organization:\t${organizationName} (${project.organizationId})`);
  console.log(`Domain(s):\t${domains.join("\n\t\t")}`);
  console.log(`Database:\t${databaseEnv}`);
  console.log(`Entrypoint:\t${entrypoint}`);
  console.log(`Env Vars:\t${build.deployment?.envVars.join("\n\t\t") ?? "n/a"}`);
  if (build.relatedCommit) {
    console.log(`Git`);
    console.log(`  Ref:\t\t${cyan(build.relatedCommit.branch ?? "??")} [${build.relatedCommit.hash.slice(0, 7)}]`);
    console.log(`  Message:\t${build.relatedCommit.message.split("\n")[0]}`);
    console.log(`  Author:\t${build.relatedCommit.authorName} @${magenta(build.relatedCommit.authorGithubUsername)} [mailto:${cyan(build.relatedCommit.authorEmail)}]`);
    console.log(`  Url:\t\t${build.relatedCommit.url}`);
  }
  // The API only shows the data of the cron in the production deployment regardless of the deployment queried
  if (status === "Production" && crons.length > 0) {
    console.log(`Crons:\t\t${crons.map(renderCron).join("\n\t\t")}`);
  }
}
function renderShowJson(build, project, organization, databases, crons) {
  console.log(JSON.stringify({
    build,
    project,
    organization,
    databases,
    crons
  }));
}
async function renderListOverview(api, project, databases, buildsPage) {
  const sld = new URL(endpoint()).hostname.split(".").at(-2);
  for(;;){
    const table = buildsPage.list.map((build)=>{
      const status = deploymentStatus(project, build);
      const colorByStatus = (s)=>status === "Failed" ? red(stripAnsiCode(s)) : status === "Production" ? green(s) : status === "Pending" ? yellow(s) : s;
      const database = deploymentDatabase(databases, build);
      const databaseEnv = database ? greenProd(deploymentDatabaseEnv(project, database)) : "n/a";
      const relativeDate = stripAnsiCode(deploymentRelativeDate(build).split(", ")[0].trim());
      const date = `${deploymentLocaleDate(build)} (${relativeDate})`;
      const row = {
        Deployment: colorByStatus(build.deploymentId),
        Date: colorByStatus(date),
        Status: colorByStatus(status),
        Database: colorByStatus(databaseEnv),
        Domain: colorByStatus(!isReady(status) ? "n/a" : `https://${project.name}-${build.deploymentId}.${sld}.dev`),
        Entrypoint: colorByStatus(deploymentEntrypoint(build)),
        ...build.relatedCommit ? {
          Branch: colorByStatus(build.relatedCommit.branch ?? "??"),
          Commit: colorByStatus(build.relatedCommit.hash.slice(0, 7))
        } : {}
      };
      return row;
    });
    renderTable(table);
    if (buildsPage.paging.page + 1 >= buildsPage.paging.totalPages) {
      return;
    }
    alert(`Press enter to fetch the next page`);
    tty.goUpSync(1, Deno.stdout);
    tty.clearDownSync(Deno.stdout);
    const nextPage = buildsPage.paging.page + 1;
    const spinner = wait(`Fetching page ${// API page param is 0-based
    nextPage + 1} of the list of deployments of project '${project.name}'...`).start();
    const buildsNextPage = await api.listDeployments(project.id, nextPage, buildsPage.paging.limit);
    if (!buildsNextPage) {
      spinner.fail(`The project '${project.name}' does not exist, or you don't have access to it`);
      return Deno.exit(1);
    }
    buildsPage = buildsNextPage;
    spinner.succeed(`Page ${buildsPage.paging.page + 1} of the list of deployments of the project '${project.name}' is ready`);
  }
}
function isCurrentProd(project, build) {
  return project.productionDeployment?.id === build.id;
}
function deploymentError(build) {
  return build.logs.find((log)=>log.type === "error");
}
function deploymentStatus(project, build) {
  const isError = deploymentError(build) !== undefined;
  const isPending = !isError && (build.deployment === null || build.deployment.domainMappings.length === 0);
  return isError ? "Failed" : isPending ? "Pending" : isCurrentProd(project, build) ? "Production" : "Preview";
}
function isReady(status) {
  return [
    "Production",
    "Preview"
  ].includes(status);
}
function deploymentDatabase(databases, build) {
  return databases.find((db)=>db.databaseId === build.deployment?.kvDatabases["default"]);
}
function deploymentLocaleDate(build) {
  return new Date(build.createdAt).toLocaleString(navigator.language, {
    timeZoneName: "short"
  });
}
function deploymentRelativeDate(build) {
  const createdAt = new Date(build.createdAt);
  return renderTimeDelta(new Date().getTime() - createdAt.getTime());
}
function deploymentEntrypoint(build) {
  return build.deployment ? build.deployment.url.startsWith("https://") ? build.deployment.url : fromFileUrl(build.deployment.url).replace("/src/", "") : "n/a";
}
function deploymentDatabaseEnv(project, database) {
  return project.git && project.git.productionBranch !== database.branch ? "Preview" : "Production";
}
function renderTable(table) {
  const headers = [];
  for (const row of table){
    for (const [i, key] of Object.keys(row).entries()){
      headers[i] = key;
    }
  }
  const widths = [];
  for (const rowData of table){
    for (const [i, value] of Object.values(rowData).entries()){
      widths[i] = Math.max(widths[i] ?? 0, stripAnsiCode(value).length, headers[i].length);
      widths[i] = widths[i] + widths[i] % 2;
    }
  }
  const headerRow = headers.map((header, i)=>{
    const pad = " ".repeat(Math.max(widths[i] - stripAnsiCode(header).length, 0) / 2);
    return `${pad}${header}${pad}`.padEnd(widths[i], " ");
  }).join(" \u2502 ");
  const divisor = "\u2500".repeat(widths.reduce((prev, next)=>prev + next, 0) + (headers.length - 1) * 3);
  console.log(`\u250c\u2500${divisor}\u2500\u2510`);
  console.log(`\u2502 ${headerRow} \u2502`);
  console.log(`\u251c\u2500${divisor}\u2500\u2524`);
  for (const rowData of table){
    const row = Array.from(Object.values(rowData).entries(), ([i, cell])=>{
      const pad = " ".repeat(widths[i] - stripAnsiCode(cell).length);
      return `${cell}${pad}`;
    }).join(" \u2502 ");
    console.log(`\u2502 ${row} \u2502`);
  }
  console.log(`\u2514\u2500${divisor}\u2500\u2518`);
}
async function resolveDeploymentId(args, api) {
  const deploymentIdArg = args._.shift()?.toString() || args.id;
  // Ignore --project if user also provided --id
  const projectIdArg = deploymentIdArg ? undefined : args.project;
  let deploymentId, projectId, build, project;
  if (deploymentIdArg) {
    deploymentId = deploymentIdArg;
  } else {
    // Default to showing the production deployment of the project or the last
    if (!projectIdArg) {
      error("No deployment or project specified. Use --id <deployment-id> or --project <project-name>");
    }
    projectId = projectIdArg;
    if (args.last) {
      const spinner = wait(`Searching the last deployment of project '${projectId}'...`).start();
      const buildsPage = await api.listDeployments(projectId, 0, 1);
      if (!buildsPage) {
        spinner.fail(`The project '${projectId}' does not exist, or you don't have access to it`);
        return Deno.exit(1);
      }
      if (buildsPage.list.length === 0) {
        spinner.fail(`The project '${projectId}' does not have any deployment yet`);
        return Deno.exit(1);
      }
      deploymentId = buildsPage.list[0].deploymentId;
      spinner.succeed(`The last deployment of the project '${projectId}' is '${deploymentId}'`);
    } else {
      const spinner = wait(`Searching the production deployment of project '${projectId}'...`).start();
      const maybeProject = await api.getProject(projectId);
      if (!maybeProject) {
        spinner.fail(`The project '${projectId}' does not exist, or you don't have access to it`);
        return Deno.exit(1);
      }
      project = maybeProject;
      if (!project.productionDeployment) {
        spinner.fail(`Project '${project.name}' does not have a production deployment. Use --id <deployment-id> to specify the deployment to show`);
        return Deno.exit(1);
      }
      deploymentId = project.productionDeployment.deploymentId;
      spinner.succeed(`The production deployment of the project '${project.name}' is '${deploymentId}'`);
    }
  }
  if (args.prev.length !== 0 || args.next.length !== 0) {
    // Search the deployment relative to the specified deployment
    if (!projectId) {
      // Fetch the deployment specified with --id, to know of which project to search the relative deployment
      // If user didn't use --id, they must have used --project, thus we already know the project-id
      const spinner_ = wait(`Fetching deployment '${deploymentId}'...`).start();
      const specifiedDeployment = await api.getDeployment(deploymentId);
      if (!specifiedDeployment) {
        spinner_.fail(`The deployment '${deploymentId}' does not exist, or you don't have access to it`);
        return Deno.exit(1);
      }
      spinner_.succeed(`Deployment '${deploymentId}' found`);
      projectId = specifiedDeployment.project.id;
    }
    let relativePos = 0;
    for (const prev of args.prev){
      relativePos -= parseInt(prev || "1");
    }
    for (const next of args.next){
      relativePos += parseInt(next || "1");
    }
    if (Number.isNaN(relativePos)) {
      error("Value of --next and --prev must be a number");
    }
    const relativePosString = relativePos.toLocaleString(navigator.language, {
      signDisplay: "exceptZero"
    });
    const spinner = wait(`Searching the deployment ${relativePosString} relative to '${deploymentId}'...`).start();
    const maybeBuild = await searchRelativeDeployment(api.listAllDeployments(projectId), deploymentId, relativePos);
    if (!maybeBuild) {
      spinner.fail(`The deployment '${deploymentId}' does not have a deployment ${relativePosString} relative to it`);
      return Deno.exit(1);
    }
    build = maybeBuild;
    spinner.succeed(`The deployment ${relativePosString} relative to '${deploymentId}' is '${build.deploymentId}'`);
    deploymentId = build.deploymentId;
  }
  return [
    deploymentId,
    projectId,
    build,
    project
  ];
}
function resolveDatabase(spinner, args, prod, project, prodDatabase, previewDatabase) {
  let db;
  switch(args.db?.toLowerCase().trim()){
    case "prod":
    case "production":
      {
        if (!prodDatabase) {
          spinner.fail(`Project '${project.name}' does not have a production database`);
          return Deno.exit(1);
        }
        db = prodDatabase.databaseId;
        break;
      }
    case "preview":
      {
        if (!previewDatabase) {
          spinner.fail(`Project '${project.name}' does not have a preview database`);
          return Deno.exit(1);
        }
        db = previewDatabase.databaseId;
        break;
      }
    default:
      db = args.db;
  }
  if (!db) {
    // For GitHub deployments, Deploy assigns the branch database also during redeployment
    // Unless the user is explicit about the db, we want to maintain the invariant status == databaseEnv
    if (prod) {
      db = prodDatabase?.databaseId;
    } else {
      db = previewDatabase?.databaseId;
    }
  }
  return db;
}
function greenProd(s) {
  return s === "Production" ? green(s) : s;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3N1YmNvbW1hbmRzL2RlcGxveW1lbnRzLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IEFyZ3MgfSBmcm9tIFwiLi8uLi9hcmdzLnRzXCI7XG5pbXBvcnQgeyBBUEksIGVuZHBvaW50IH0gZnJvbSBcIi4vLi4vdXRpbHMvYXBpLnRzXCI7XG5pbXBvcnQgVG9rZW5Qcm92aXNpb25lciBmcm9tIFwiLi8uLi91dGlscy9hY2Nlc3NfdG9rZW4udHNcIjtcbmltcG9ydCB7IGVudlZhcnNGcm9tQXJncyB9IGZyb20gXCIuLy4uL3V0aWxzL2Vudl92YXJzLnRzXCI7XG5pbXBvcnQgeyB3YWl0IH0gZnJvbSBcIi4vLi4vdXRpbHMvc3Bpbm5lci50c1wiO1xuaW1wb3J0IHtcbiAgQnVpbGQsXG4gIEJ1aWxkc1BhZ2UsXG4gIENyb24sXG4gIERhdGFiYXNlLFxuICBEZXBsb3ltZW50UHJvZ3Jlc3NFcnJvcixcbiAgT3JnYW5pemF0aW9uLFxuICBQcm9qZWN0LFxufSBmcm9tIFwiLi8uLi91dGlscy9hcGlfdHlwZXMudHNcIjtcbmltcG9ydCB7XG4gIGJvbGQsXG4gIGN5YW4sXG4gIGZyb21GaWxlVXJsLFxuICBncmVlbixcbiAgbWFnZW50YSxcbiAgcmVkLFxuICBTcGlubmVyLFxuICBzdHJpcEFuc2lDb2RlLFxuICB0dHksXG4gIHllbGxvdyxcbn0gZnJvbSBcIi4vLi4vLi4vZGVwcy50c1wiO1xuaW1wb3J0IHsgZXJyb3IgfSBmcm9tIFwiLi8uLi9lcnJvci50c1wiO1xuaW1wb3J0IHsgaXNUZXJtaW5hbCB9IGZyb20gXCIuLy4uL3V0aWxzL21vZC50c1wiO1xuaW1wb3J0IHsgcmVuZGVyQ3JvbiB9IGZyb20gXCIuLy4uL3V0aWxzL2Nyb25zLnRzXCI7XG5pbXBvcnQgeyByZW5kZXJUaW1lRGVsdGEgfSBmcm9tIFwiLi8uLi91dGlscy90aW1lLnRzXCI7XG5cbmNvbnN0IGhlbHAgPSBgTWFuYWdlIGRlcGxveW1lbnRzIGluIERlbm8gRGVwbG95XG5cbiMjIFNIT1dcblxuVGhlIFwiZGVwbG95bWVudHMgc2hvd1wiIHN1YmNvbW1hbmQgaXMgdXNlZCB0byBzZWUgYWxsIHRoZSBkZXRhaWxzIG9mIGEgZGVwbG95bWVudC5cblxuVGhlIHNpbXBsZXN0IGZvcm0gb2YgdGhlIGNvbW1hbmQgd2lsbCBzaG93IHRoZSBkZXRhaWxzIG9mIHRoZSBwcm9kdWN0aW9uIGRlcGxveW1lbnQgb2YgdGhlIHByb2plY3RcbnlvdSBhcmUgY3VycmVudGx5IGluIChwcm9qZWN0IHdpbGwgYmUgcGlja2VkIHVwIGZyb20gdGhlIGNvbmZpZyBmaWxlKTpcblxuICAgIGRlcGxveWN0bCBkZXBsb3ltZW50cyBzaG93XG5cbkFuZCB5b3UgY2FuIGFsc28gbmF2aWdhdGUgdGhlIGxpc3Qgb2YgZGVwbG95bWVudHMgdXNpbmcgLS1wcmV2IGFuZCAtLW5leHQuIC0tcHJldiB3aWxsIHNob3cgeW91IDEgZGVwbG95bWVudCBiZWZvcmUgdGhlIGN1cnJlbnQgcHJvZHVjdGlvblxuZGVwbG95bWVudDpcblxuICAgIGRlcGxveWN0bCBkZXBsb3ltZW50cyBzaG93IC0tcHJldlxuXG5UbyBzZWUgdGhlIGRlcGxveW1lbnQgYmVmb3JlIHRoYXQsIHlvdSBjYW4gZWl0aGVyIGFkZCBhbm90aGVyIC0tcHJldiwgb3IgdXNlIC0tcHJldj0yOlxuXG4gICAgZGVwbG95Y3RsIGRlcGxveW1lbnRzIHNob3cgLS1wcmV2IC0tcHJldlxuXG5Zb3UgY2FuIGFsc28gc2VlIHRoZSBwcm9kdWN0aW9uIGRlcGxveW1lbnQgb2YgYW55IHByb2plY3QgdXNpbmcgLS1wcm9qZWN0OlxuXG4gICAgZGVwbG95Y3RsIGRlcGxveW1lbnRzIHNob3cgLS1wcm9qZWN0PW15LW90aGVyLXByb2plY3RcblxuT3IganVzdCBzaG93IHRoZSBkZXRhaWxzIG9mIGEgc3BlY2lmaWMgZGVwbG95bWVudCwgb2YgYW55IHByb2plY3QsIHVzaW5nIC0taWQuIFRoaXMgY2FuIGFsc28gYmUgY29tYmluZWQgd2l0aCAtLXByZXYgYW5kIC0tbmV4dCB0b286XG5cbiAgICBkZXBsb3ljdGwgZGVwbG95bWVudHMgc2hvdyAtLWlkPXA2M2MzOWNrNWZlZyAtLW5leHRcblxuIyMgTGlzdFxuXG5UaGUgXCJkZXBsb3ltZW50cyBsaXN0XCIgc3ViY29tbWFuZCBpcyB1c2VkIHRvIGxpc3QgdGhlIGRlcGxveW1lbnRzIG9mIGEgcHJvamVjdC4gXG5cblRoZSBzaW1wbGVzdCBmb3JtIG9mIHRoZSBjb21tYW5kIHdpbGwgbGlzdCB0aGUgZmlyc3QgMjAgZGVwbG95bWVudHMgb2YgdGhlIHByb2plY3QgeW91IGFyZSBjdXJyZW50bHlcbmluIChwcm9qZWN0IHdpbGwgYmUgcGlja2VkIHVwIGZyb20gdGhlIGNvbmZpZyBmaWxlKTpcblxuICAgIGRlcGxveWN0bCBkZXBsb3ltZW50cyBsaXN0XG5cbllvdSBjYW4gbGlzdCB0aGUgcmVzdCBvZiB0aGUgZGVwbG95bWVudHMgdXNpbmcgLS1wYWdlOlxuXG4gICAgZGVwbG95Y3RsIGRlcGxveW1lbnRzIGxpc3QgLS1wYWdlPTJcblxuWW91IGNhbiBzcGVjaWZ5IHRoZSBwcm9qZWN0IHRvIGxpc3QgZGVwbG95bWVudHMgb2Ygd2l0aCB0aGUgLS1wcm9qZWN0IG9wdGlvbjpcblxuICAgIGRlcGxveWN0bCBkZXBsb3ltZW50cyBsaXN0IC0tcHJvamVjdD1teS1vdGhlci1wcm9qZWN0XG5cbiMjIFJlZGVwbG95XG5cblRoZSBcImRlcGxveW1lbnRzIHJlZGVwbG95XCIgc3ViY29tbWFuZCBjcmVhdGVzIGEgbmV3IGRlcGxveW1lbnQgcmV1c2luZyB0aGUgYnVpbGQgb2YgYW4gZXhpc3RpbmcgZGVwbG95bWVudC4gXG5cbk9uZSBpbXBvcnRhbnQgcHJpbmNpcGxlIHRvIHVuZGVyc3RhbmQgd2hlbiB1c2luZyBEZW5vIERlcGxveSBpcyB0aGF0IGRlcGxveW1lbnRzIGFyZSBpbW11dGFibGUuIFRoaXNcbmluY2x1ZGVzIHRoZSBzb3VyY2UgY29kZSBidXQgYWxzbyB0aGUgZW52IHZhcnMsIGRvbWFpbiBtYXBwaW5ncyosIHRoZSBLViBkYXRhYmFzZSwgY3JvbnMsIGV0Yy4gVG9cbmNoYW5nZSBhbnkgb2YgdGhlc2UgYXNzb2NpYXRlZCByZXNvdXJjZXMgZm9yIGFuIGV4aXN0aW5nIGRlcGxveW1lbnQsIHlvdSBtdXN0IHJlZGVwbG95IGl0LiBcblxuRm9yIGV4YW1wbGUsIHRvIHByb21vdGUgYSBwcmV2aWV3IGRlcGxveW1lbnQgdG8gcHJvZHVjdGlvbiwgdXNlIHRoZSAtLXByb2Qgb3B0aW9uOlxuXG4gICAgZGVwbG95Y3RsIGRlcGxveW1lbnRzIHJlZGVwbG95IC0tcHJvZFxuXG5JZiB0aGlzIGlzIGEgR2l0SHViIGRlcGxveW1lbnQsIGl0IHdpbGwgaGF2ZSAyIGRhdGFiYXNlcywgb25lIGZvciBwcm9kIGRlcGxveW1lbnRzIGFuZCBvbmUgZm9yIHByZXZpZXcgZGVwbG95bWVudHMuXG5XaGVuIHByb21vdGluZyBhIHByZXZpZXcgZGVwbG95bWVudCB0byBwcm9kLCBieSBkZWZhdWx0IGl0IHdpbGwgYXV0b21hdGljYWxseSBzd2l0Y2ggYWxzbyB0byB0aGUgcHJvZCBkYXRhYmFzZS5cbllvdSBjYW4gY29udHJvbCB0aGUgZGF0YWJhc2Ugd2l0aCB0aGUgLS1kYiBvcHRpb246XG5cbiAgICBkZXBsb3ljdGwgZGVwbG95bWVudHMgcmVkZXBsb3kgLS1wcm9kIC0tZGI9cHJldmlld1xuXG5JZiB5b3VyIG9yZ2FuaXphdGlvbiBoYXMgY3VzdG9tIGRhdGFiYXNlcywgeW91IGNhbiBhbHNvIHNldCB0aGVtIGJ5IFVVSUQ6XG5cbiAgICBkZXBsb3ljdGwgZGVwbG95bWVudHMgcmVkZXBsb3kgLS1kYj01MjYxZTA5Ni1mOWFhLTRiNzItODQ0MC0xYzJiNWI1NTNkZWZcblxuTGFzdGx5LCBlbnZpcm9ubWVudCB2YXJpYWJsZXMgY2FuIGFsc28gYmUgY2hhbmdlZCB1c2luZyB0aGUgcmVkZXBsb3kgZnVuY3Rpb25hbGl0eS4gWW91IGNhbiB1c2UgLS1lbnYgdG8gc2V0IGluZGl2aWR1YWxcbmVudmlyb25tZW50IHZhcmlhYmxlcywgb3IgLS1lbnYtZmlsZSB0byBsb2FkIG9uZSBvciBtb3JlIGVudmlyb25tZW50IGZpbGVzOlxuXG4gICAgZGVwbG95Y3RsIGRlcGxveW1lbnRzIHJlZGVwbG95IC0tZW52LWZpbGUgLS1lbnYtZmlsZT0ub3RoZXItZW52IC0tZW52PURFUExPWU1FTlRfVFM9JChkYXRlICslcylcblxuQmUgYXdhcmUgdGhhdCB3aGVuIGNoYW5naW5nIGVudiB2YXJpYWJsZXMsIG9ubHkgdGhlIGVudiB2YXJpYWJsZXMgc2V0IGR1cmluZyB0aGUgcmVkZXBsb3ltZW50IHdpbGwgYmVcbnVzZWQgYnkgdGhlIG5ldyBkZXBsb3ltZW50LiBDdXJyZW50bHkgdGhlIHByb2plY3QgZW52IHZhcmlhYmxlcyBhcmUgaWdub3JlZCBkdXJpbmcgcmVkZXBsb3ltZW50LiBJZlxudGhpcyBkb2VzIG5vdCBzdWl0IHlvdXIgbmVlZHMsIHBsZWFzZSByZXBvcnQgeW91ciBmZWVkYmFjayBhdCBodHRwczovL2dpdGh1Yi5jb20vZGVub2xhbmQvZGVwbG95X2ZlZWRiYWNrL2lzc3Vlcy9cblxuVVNBR0U6XG4gICAgZGVwbG95Y3RsIGRlcGxveW1lbnRzIDxTVUJDT01NQU5EPiBbT1BUSU9OU11cblxuU1VCQ09NTUFORFM6XG4gICAgc2hvdyBbSURdICAgICBWaWV3IGRldGFpbHMgb2YgYSBkZXBsb3ltZW50LiBTcGVjaWZ5IHRoZSBkZXBsb3ltZW50IHdpdGggYSBwb3NpdGlvbmFsIGFyZ3VtZW50IG9yIHRoZSAtLWlkIG9wdGlvbjsgb3RoZXJ3aXNlLCBpdCB3aWxsIFxuICAgICAgICAgICAgICAgICAgc2hvdyB0aGUgZGV0YWlscyBvZiB0aGUgY3VycmVudCBwcm9kdWN0aW9uIGRlcGxveW1lbnQgb2YgdGhlIHByb2plY3Qgc3BlY2lmaWVkIGluIHRoZSBjb25maWcgZmlsZSBvciB3aXRoIHRoZSAtLXByb2plY3Qgb3B0aW9uLlxuICAgICAgICAgICAgICAgICAgVXNlIC0tbmV4dCBhbmQgLS1wcmV2IHRvIGZldGNoIHRoZSBkZXBsb3ltZW50cyBkZXBsb3llZCBhZnRlciBvciBiZWZvcmUgdGhlIHNwZWNpZmllZCAob3IgcHJvZHVjdGlvbikgZGVwbG95bWVudC5cbiAgICBsaXN0ICAgICAgICAgIExpc3QgdGhlIGRlcGxveW1lbnRzIG9mIGEgcHJvamVjdC4gU3BlY2lmeSB0aGUgcHJvamVjdCB1c2luZyAtLXByb2plY3QuIFBhZ2luYXRpb24gY2FuIGJlIGNvbnRyb2xsZWQgd2l0aCAtLXBhZ2UgYW5kIC0tbGltaXQuXG4gICAgZGVsZXRlIFtJRF0gICBEZWxldGUgYSBkZXBsb3ltZW50LiBTYW1lIG9wdGlvbnMgdG8gc2VsZWN0IHRoZSBkZXBsb3ltZW50IGFzIHRoZSBzaG93IHN1YmNvbW1hbmQgYXBwbHkgKC0taWQsIC0tcHJvamVjdCwgLS1uZXh0IGFuZCAtLXByZXYpLlxuICAgIHJlZGVwbG95IFtJRF0gQ3JlYXRlIGEgbmV3IGRlcGxveW1lbnQgcmV1c2luZyB0aGUgYnVpbGQgb2YgYW4gZXhpc3RpbmcgZGVwbG95bWVudC4gWW91IGNhbiBjaGFuZ2UgdmFyaW91cyByZXNvdXJjZXMgYXNzb2NpYXRlZCB3aXRoIHRoZSBvcmlnaW5hbFxuICAgICAgICAgICAgICAgICAgZGVwbG95bWVudCB1c2luZyB0aGUgb3B0aW9ucyAtLXByb2QsIC0tZGIsIC0tZW52IGFuZCAtLWVudi1maWxlXG5cbk9QVElPTlM6XG4gICAgLWgsIC0taGVscCAgICAgICAgICAgICAgICAgICAgICBQcmludHMgdGhpcyBoZWxwIGluZm9ybWF0aW9uXG4gICAgICAgIC0taWQ9PGRlcGxveW1lbnQtaWQ+ICAgICAgICBbc2hvdyxkZWxldGUscmVkZXBsb3ldIFNlbGVjdCBhIGRlcGxveW1lbnQgYnkgaWQuXG4gICAgLXAsIC0tcHJvamVjdD08TkFNRXxJRD4gICAgICAgICBbc2hvdyxkZWxldGUscmVkZXBsb3ldIFNlbGVjdCB0aGUgcHJvZHVjdGlvbiBkZXBsb3ltZW50IG9mIGEgcHJvamVjdC4gSWdub3JlZCBpZiBjb21iaW5lZCB3aXRoIC0taWRcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIFtsaXN0XSBUaGUgcHJvamVjdCBvZiB3aGljaCB0byBsaXN0IGRlcGxveW1lbnRzLlxuICAgICAgICAtLW5leHRbPXBvc10gICAgICAgICAgICAgICAgW3Nob3csZGVsZXRlLHJlZGVwbG95XSBNb2RpZmllciB0aGF0IHNlbGVjdHMgYSBkZXBsb3ltZW50IGRlcGxveWVkIGNocm9ub2xvZ2ljYWxseSBhZnRlciB0aGUgZGVwbG95bWVudCBzZWxlY3RlZCB3aXRoIC0taWQgb3IgLS1wcm9qZWN0XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBDYW4gYmUgdXNlZCBtdWx0aXBsZSB0aW1lcyAoLS1uZXh0IC0tbmV4dCBpcyB0aGUgc2FtZSBhcyAtLW5leHQ9MilcbiAgICAgICAgLS1wcmV2Wz1wb3NdICAgICAgICAgICAgICAgIFtzaG93LGRlbGV0ZSxyZWRlcGxveV0gTW9kaWZpZXIgdGhhdCBzZWxlY3RzIGEgZGVwbG95bWVudCBkZXBsb3llZCBjaHJvbm9sb2dpY2FsbHkgYmVmb3JlIHRoZSBkZXBsb3ltZW50IHNlbGVjdGVkIHdpdGggLS1pZCBvciAtLXByb2plY3RcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIENhbiBiZSB1c2VkIG11bHRpcGxlIHRpbWVzICgtLXByZXYgLS1wcmV2IGlzIHRoZSBzYW1lIGFzIC0tcHJldj0yKVxuICAgICAgICAtLXBhZ2U9PG51bT4gICAgICAgICAgICAgICAgW2xpc3RdIFBhZ2Ugb2YgdGhlIGRlcGxveW1lbnRzIGxpc3QgdG8gZmV0Y2hcbiAgICAgICAgLS1saW1pdD08bnVtPiAgICAgICAgICAgICAgIFtsaXN0XSBBbW91bnQgb2YgZGVwbG95bWVudHMgdG8gaW5jbHVkZSBpbiB0aGUgbGlzdFxuICAgICAgICAtLXByb2QgICAgICAgICAgICAgICAgICAgICAgW3JlZGVwbG95XSBTZXQgdGhlIHByb2R1Y3Rpb24gZG9tYWluIG1hcHBpbmdzIHRvIHRoZSBuZXcgZGVwbG95bWVudC4gSWYgdGhlIHByb2plY3QgaGFzIHByb2QvcHJldmlldyBkYXRhYmFzZXMgYW5kIC0tZGIgaXMgbm90IHNldFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgdGhpcyBvcHRpb24gYWxzbyBjb250cm9scyB3aGljaCBkYXRhYmFzZSB0aGUgbmV3IGRlcGxveW1lbnQgdXNlcy5cbiAgICAgICAgLS1kYj08cHJvZHxwcmV2aWV3fFVVSUQ+ICAgIFtyZWRlcGxveV0gU2V0IHRoZSBkYXRhYmFzZSBvZiB0aGUgbmV3IGRlcGxveW1lbnQuIElmIG5vdCBzZXQsIHdpbGwgdXNlIHRoZSBwcmV2aWV3IGRhdGFiYXNlIGlmIGl0IGlzIGEgcHJldmlldyBkZXBsb3ltZW50IGFuZCB0aGUgcHJvamVjdFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgaGFzIGEgcHJldmlldyBkYXRhYmFzZSwgb3IgcHJvZHVjdGlvbiBvdGhlcndpc2UuXG4gICAgICAgIC0tZW52PTxLRVk9VkFMVUU+ICAgICAgICAgICBbcmVkZXBsb3ldIFNldCBpbmRpdmlkdWFsIGVudmlyb25tZW50IHZhcmlhYmxlcyBpbiBhIEtFWT1WQUxVRSBmb3JtYXQuIENhbiBiZSB1c2VkIG11bHRpcGxlIHRpbWVzXG4gICAgICAgIC0tZW52LWZpbGVbPUZJTEVdICAgICAgICAgICBbcmVkZXBsb3ldIFNldCBlbnZpcm9ubWVudCB2YXJpYWJsZXMgdXNpbmcgYSBkb3RlbnYgZmlsZS4gSWYgdGhlIGZpbGUgbmFtZSBpcyBub3QgcHJvdmlkZWQsIGRlZmF1bHRzIHRvICcuZW52Jy4gQ2FuIGJlIHVzZWQgbXVsdGlwbGUgdGltZXMuXG4gICAgICAgIC0tZm9ybWF0PTxvdmVydmlld3xqc29uPiAgICBPdXRwdXQgdGhlIGRlcGxveW1lbnQgZGV0YWlscyBpbiBhbiBvdmVydmlldyBvciBKU09OLWVuY29kZWQuIERlZmF1bHRzIHRvICdvdmVydmlldycgd2hlbiBzdGRvdXQgaXMgYSB0dHksIGFuZCAnanNvbicgb3RoZXJ3aXNlLlxuICAgICAgICAtLXRva2VuPTxUT0tFTj4gICAgICAgICAgICAgVGhlIEFQSSB0b2tlbiB0byB1c2UgKGRlZmF1bHRzIHRvIERFTk9fREVQTE9ZX1RPS0VOIGVudiB2YXIpXG4gICAgICAgIC0tY29uZmlnPTxQQVRIPiAgICAgICAgICAgICBQYXRoIHRvIHRoZSBmaWxlIGZyb20gd2hlcmUgdG8gbG9hZCBEZXBsb3lDVEwgY29uZmlnLiBEZWZhdWx0cyB0byAnZGVuby5qc29uJ1xuICAgICAgICAtLWNvbG9yPTxhdXRvfGFsd2F5c3xuZXZlcj4gRW5hYmxlIG9yIGRpc2FibGUgY29sb3JlZCBvdXRwdXQuIERlZmF1bHRzIHRvICdhdXRvJyAoY29sb3JlZCB3aGVuIHN0ZG91dCBpcyBhIHR0eSlcbiAgICAgICAgLS1mb3JjZSAgICAgICAgICAgICAgICAgICAgIFtkZWxldGVdIEF1dG9tYXRpY2FsbHkgZXhlY3V0ZSB0aGUgY29tbWFuZCB3aXRob3V0IHdhaXRpbmcgZm9yIGNvbmZpcm1hdGlvbi5cbmA7XG5cbmV4cG9ydCBkZWZhdWx0IGFzeW5jIGZ1bmN0aW9uIChhcmdzOiBBcmdzKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChhcmdzLmhlbHApIHtcbiAgICBjb25zb2xlLmxvZyhoZWxwKTtcbiAgICBEZW5vLmV4aXQoMCk7XG4gIH1cbiAgY29uc3Qgc3ViY29tbWFuZCA9IGFyZ3MuXy5zaGlmdCgpO1xuICBzd2l0Y2ggKHN1YmNvbW1hbmQpIHtcbiAgICBjYXNlIFwibGlzdFwiOlxuICAgICAgYXdhaXQgbGlzdERlcGxveW1lbnRzKGFyZ3MpO1xuICAgICAgYnJlYWs7XG4gICAgY2FzZSBcInNob3dcIjpcbiAgICAgIGF3YWl0IHNob3dEZXBsb3ltZW50KGFyZ3MpO1xuICAgICAgYnJlYWs7XG4gICAgY2FzZSBcImRlbGV0ZVwiOlxuICAgICAgYXdhaXQgZGVsZXRlRGVwbG95bWVudChhcmdzKTtcbiAgICAgIGJyZWFrO1xuICAgIGNhc2UgXCJyZWRlcGxveVwiOlxuICAgICAgYXdhaXQgcmVkZXBsb3lEZXBsb3ltZW50KGFyZ3MpO1xuICAgICAgYnJlYWs7XG4gICAgZGVmYXVsdDpcbiAgICAgIGNvbnNvbGUuZXJyb3IoaGVscCk7XG4gICAgICBEZW5vLmV4aXQoMSk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gbGlzdERlcGxveW1lbnRzKGFyZ3M6IEFyZ3MpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKCFhcmdzLnByb2plY3QpIHtcbiAgICBlcnJvcihcbiAgICAgIFwiTm8gcHJvamVjdCBzcGVjaWZpZWQuIFVzZSAtLXByb2plY3QgdG8gc3BlY2lmeSB0aGUgcHJvamVjdCBvZiB3aGljaCB0byBsaXN0IHRoZSBkZXBsb3ltZW50c1wiLFxuICAgICk7XG4gIH1cbiAgY29uc3QgcmVsYXRpdmVOZXh0ID0gYXJncy5uZXh0LnJlZHVjZShcbiAgICAocHJldiwgbmV4dCkgPT4gcHJldiArIHBhcnNlSW50KG5leHQgfHwgXCIxXCIpLFxuICAgIDAsXG4gICk7XG4gIGlmIChOdW1iZXIuaXNOYU4ocmVsYXRpdmVOZXh0KSkge1xuICAgIGVycm9yKFwiVmFsdWUgb2YgLS1uZXh0IG11c3QgYmUgYSBudW1iZXJcIik7XG4gIH1cbiAgY29uc3QgcmVsYXRpdmVQcmV2ID0gYXJncy5wcmV2LnJlZHVjZShcbiAgICAocHJldiwgbmV4dCkgPT4gcHJldiArIHBhcnNlSW50KG5leHQgfHwgXCIxXCIpLFxuICAgIDAsXG4gICk7XG4gIGlmIChOdW1iZXIuaXNOYU4ocmVsYXRpdmVQcmV2KSkge1xuICAgIGVycm9yKFwiVmFsdWUgb2YgLS1wcmV2IG11c3QgYmUgYSBudW1iZXJcIik7XG4gIH1cbiAgLy8gVXNlci1mYWNpbmcgcGFnZSBpcyAxLWJhc2VkLiBQYWdpbmcgaW4gQVBJIGlzIDAtYmFzZWQuXG4gIGNvbnN0IHBhZ2UgPSBwYXJzZUludChhcmdzLnBhZ2UgfHwgXCIxXCIpICsgcmVsYXRpdmVOZXh0IC0gcmVsYXRpdmVQcmV2O1xuICBpZiAoTnVtYmVyLmlzTmFOKHBhZ2UpKSB7XG4gICAgZXJyb3IoXCJWYWx1ZSBvZiAtLXBhZ2UgbXVzdCBiZSBhIG51bWJlclwiKTtcbiAgfVxuICBpZiAocGFnZSA8IDEpIHtcbiAgICBlcnJvcihgVGhlIHBhZ2UgY2Fubm90IGJlIGxvd2VyIHRoYW4gMS4gWW91IGFza2VkIGZvciBwYWdlICcke3BhZ2V9J2ApO1xuICB9XG4gIGNvbnN0IGFwaVBhZ2UgPSBwYWdlIC0gMTtcbiAgY29uc3QgbGltaXQgPSBhcmdzLmxpbWl0ID8gcGFyc2VJbnQoYXJncy5saW1pdCkgOiB1bmRlZmluZWQ7XG4gIGlmIChOdW1iZXIuaXNOYU4obGltaXQpKSB7XG4gICAgZXJyb3IoXCJWYWx1ZSBvZiAtLWxpbWl0IG11c3QgYmUgYSBudW1iZXJcIik7XG4gIH1cbiAgbGV0IGZvcm1hdDogXCJvdmVydmlld1wiIHwgXCJqc29uXCI7XG4gIHN3aXRjaCAoYXJncy5mb3JtYXQpIHtcbiAgICBjYXNlIFwib3ZlcnZpZXdcIjpcbiAgICBjYXNlIFwianNvblwiOlxuICAgICAgZm9ybWF0ID0gYXJncy5mb3JtYXQ7XG4gICAgICBicmVhaztcbiAgICBjYXNlIHVuZGVmaW5lZDpcbiAgICAgIGZvcm1hdCA9IGlzVGVybWluYWwoRGVuby5zdGRvdXQpID8gXCJvdmVydmlld1wiIDogXCJqc29uXCI7XG4gICAgICBicmVhaztcbiAgICBkZWZhdWx0OlxuICAgICAgZXJyb3IoXG4gICAgICAgIGBJbnZhbGlkIGZvcm1hdCAnJHthcmdzLmZvcm1hdH0nLiBTdXBwb3J0ZWQgdmFsdWVzIGZvciB0aGUgLS1mb3JtYXQgb3B0aW9uIGFyZSAnb3ZlcnZpZXcnIG9yICdqc29uJ2AsXG4gICAgICApO1xuICB9XG4gIGNvbnN0IHNwaW5uZXIgPSB3YWl0KFxuICAgIGBGZXRjaGluZyBwYWdlICR7cGFnZX0gb2YgdGhlIGxpc3Qgb2YgZGVwbG95bWVudHMgb2YgcHJvamVjdCAnJHthcmdzLnByb2plY3R9Jy4uLmAsXG4gIClcbiAgICAuc3RhcnQoKTtcbiAgY29uc3QgYXBpID0gYXJncy50b2tlblxuICAgID8gQVBJLmZyb21Ub2tlbihhcmdzLnRva2VuKVxuICAgIDogQVBJLndpdGhUb2tlblByb3Zpc2lvbmVyKFRva2VuUHJvdmlzaW9uZXIpO1xuICBjb25zdCBbYnVpbGRzUGFnZSwgcHJvamVjdCwgZGF0YWJhc2VzXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICBhcGkubGlzdERlcGxveW1lbnRzKFxuICAgICAgYXJncy5wcm9qZWN0LFxuICAgICAgYXBpUGFnZSxcbiAgICAgIGxpbWl0LFxuICAgICksXG4gICAgYXBpLmdldFByb2plY3QoYXJncy5wcm9qZWN0KSxcbiAgICBhcGkuZ2V0UHJvamVjdERhdGFiYXNlcyhhcmdzLnByb2plY3QpLFxuICBdKTtcbiAgaWYgKCFidWlsZHNQYWdlIHx8ICFwcm9qZWN0IHx8ICFkYXRhYmFzZXMpIHtcbiAgICBzcGlubmVyLmZhaWwoXG4gICAgICBgVGhlIHByb2plY3QgJyR7YXJncy5wcm9qZWN0fScgZG9lcyBub3QgZXhpc3QsIG9yIHlvdSBkb24ndCBoYXZlIGFjY2VzcyB0byBpdGAsXG4gICAgKTtcbiAgICByZXR1cm4gRGVuby5leGl0KDEpO1xuICB9XG4gIHNwaW5uZXIuc3VjY2VlZChcbiAgICBgUGFnZSAke3BhZ2V9IG9mIHRoZSBsaXN0IG9mIGRlcGxveW1lbnRzIG9mIHRoZSBwcm9qZWN0ICcke2FyZ3MucHJvamVjdH0nIGlzIHJlYWR5YCxcbiAgKTtcblxuICBpZiAoYnVpbGRzUGFnZS5saXN0Lmxlbmd0aCA9PT0gMCkge1xuICAgIHdhaXQoXCJcIikud2FybihgUGFnZSAnJHtwYWdlfScgaXMgZW1wdHlgKTtcbiAgICByZXR1cm47XG4gIH1cblxuICBzd2l0Y2ggKGZvcm1hdCkge1xuICAgIGNhc2UgXCJvdmVydmlld1wiOlxuICAgICAgcmVuZGVyTGlzdE92ZXJ2aWV3KFxuICAgICAgICBhcGksXG4gICAgICAgIHByb2plY3QsXG4gICAgICAgIGRhdGFiYXNlcyxcbiAgICAgICAgYnVpbGRzUGFnZSxcbiAgICAgICk7XG4gICAgICBicmVhaztcbiAgICBjYXNlIFwianNvblwiOlxuICAgICAgY29uc29sZS5sb2coSlNPTi5zdHJpbmdpZnkoYnVpbGRzUGFnZS5saXN0KSk7XG4gICAgICBicmVhaztcbiAgfVxufVxuXG4vLyBUT0RPOiBTaG93IGlmIGFjdGl2ZSAoYW5kIG1heWJlIHNvbWUgc3RhdHM/KVxuYXN5bmMgZnVuY3Rpb24gc2hvd0RlcGxveW1lbnQoYXJnczogQXJncyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBhcGkgPSBhcmdzLnRva2VuXG4gICAgPyBBUEkuZnJvbVRva2VuKGFyZ3MudG9rZW4pXG4gICAgOiBBUEkud2l0aFRva2VuUHJvdmlzaW9uZXIoVG9rZW5Qcm92aXNpb25lcik7XG5cbiAgbGV0IFtkZXBsb3ltZW50SWQsIHByb2plY3RJZCwgYnVpbGQsIHByb2plY3RdOiBbXG4gICAgc3RyaW5nLFxuICAgIHN0cmluZyB8IHVuZGVmaW5lZCxcbiAgICBCdWlsZCB8IG51bGwgfCB1bmRlZmluZWQsXG4gICAgUHJvamVjdCB8IG51bGwgfCB1bmRlZmluZWQsXG4gIF0gPSBhd2FpdCByZXNvbHZlRGVwbG95bWVudElkKFxuICAgIGFyZ3MsXG4gICAgYXBpLFxuICApO1xuICBsZXQgZGF0YWJhc2VzOiBEYXRhYmFzZVtdIHwgbnVsbDtcbiAgbGV0IGNyb25zOiBDcm9uW10gfCBudWxsO1xuXG4gIGNvbnN0IHNwaW5uZXIgPSB3YWl0KGBGZXRjaGluZyBkZXBsb3ltZW50ICcke2RlcGxveW1lbnRJZH0nIGRldGFpbHMuLi5gKVxuICAgIC5zdGFydCgpO1xuXG4gIC8vIE5lZWQgdG8gZmV0Y2ggcHJvamVjdCBiZWNhdXNlIHRoZSBidWlsZC5wcm9qZWN0IGRvZXMgbm90IGluY2x1ZGUgcHJvZHVjdGlvbkRlcGxveW1lbnRcbiAgW2J1aWxkLCBwcm9qZWN0LCBkYXRhYmFzZXMsIGNyb25zXSA9IHByb2plY3RJZFxuICAgID8gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgYnVpbGQgPyBQcm9taXNlLnJlc29sdmUoYnVpbGQpIDogYXBpLmdldERlcGxveW1lbnQoZGVwbG95bWVudElkKSxcbiAgICAgIHByb2plY3QgPyBQcm9taXNlLnJlc29sdmUocHJvamVjdCkgOiBhcGkuZ2V0UHJvamVjdChwcm9qZWN0SWQpLFxuICAgICAgYXBpLmdldFByb2plY3REYXRhYmFzZXMocHJvamVjdElkKSxcbiAgICAgIGFwaS5nZXREZXBsb3ltZW50Q3JvbnMocHJvamVjdElkLCBkZXBsb3ltZW50SWQpLFxuICAgIF0pXG4gICAgOiBhd2FpdCBhcGkuZ2V0RGVwbG95bWVudChkZXBsb3ltZW50SWQpLnRoZW4oYXN5bmMgKGJ1aWxkKSA9PlxuICAgICAgYnVpbGRcbiAgICAgICAgPyBbXG4gICAgICAgICAgYnVpbGQsXG4gICAgICAgICAgLi4uYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgICAgICAgYXBpLmdldFByb2plY3QoYnVpbGQucHJvamVjdC5pZCksXG4gICAgICAgICAgICBhcGkuZ2V0UHJvamVjdERhdGFiYXNlcyhidWlsZC5wcm9qZWN0LmlkKSxcbiAgICAgICAgICAgIGFwaS5nZXREZXBsb3ltZW50Q3JvbnMoYnVpbGQucHJvamVjdC5pZCwgZGVwbG95bWVudElkKSxcbiAgICAgICAgICBdKSxcbiAgICAgICAgXVxuICAgICAgICA6IFtudWxsLCBudWxsLCBudWxsLCBudWxsXVxuICAgICk7XG5cbiAgaWYgKCFidWlsZCkge1xuICAgIHNwaW5uZXIuZmFpbChcbiAgICAgIGBUaGUgZGVwbG95bWVudCAnJHtkZXBsb3ltZW50SWR9JyBkb2VzIG5vdCBleGlzdCwgb3IgeW91IGRvbid0IGhhdmUgYWNjZXNzIHRvIGl0YCxcbiAgICApO1xuICAgIHJldHVybiBEZW5vLmV4aXQoMSk7XG4gIH1cbiAgaWYgKCFwcm9qZWN0KSB7XG4gICAgc3Bpbm5lci5mYWlsKFxuICAgICAgYFRoZSBwcm9qZWN0ICcke3Byb2plY3RJZH0nIGRvZXMgbm90IGV4aXN0LCBvciB5b3UgZG9uJ3QgaGF2ZSBhY2Nlc3MgdG8gaXRgLFxuICAgICk7XG4gICAgcmV0dXJuIERlbm8uZXhpdCgxKTtcbiAgfVxuICBpZiAoIWRhdGFiYXNlcykge1xuICAgIHNwaW5uZXIuZmFpbChcbiAgICAgIGBGYWlsZWQgdG8gZmV0Y2ggdGhlIGRhdGFiYXNlcyBvZiBwcm9qZWN0ICcke3Byb2plY3RJZH0nYCxcbiAgICApO1xuICAgIHJldHVybiBEZW5vLmV4aXQoMSk7XG4gIH1cbiAgaWYgKCFjcm9ucykge1xuICAgIHNwaW5uZXIuZmFpbChcbiAgICAgIGBGYWlsZWQgdG8gZmV0Y2ggdGhlIGNyb25zIG9mIHByb2plY3QgJyR7cHJvamVjdElkfSdgLFxuICAgICk7XG4gICAgcmV0dXJuIERlbm8uZXhpdCgxKTtcbiAgfVxuICBsZXQgb3JnYW5pemF0aW9uID0gcHJvamVjdC5vcmdhbml6YXRpb247XG4gIGlmICghb3JnYW5pemF0aW9uLm5hbWUgJiYgIW9yZ2FuaXphdGlvbi5tZW1iZXJzKSB7XG4gICAgLy8gcHJvamVjdC5vcmdhbml6YXRpb24gZG9lcyBub3QgaW5jdWRlIG1lbWJlcnMgYXJyYXksIGFuZCB3ZSBuZWVkIGl0IGZvciBuYW1pbmcgcGVyc29uYWwgb3Jnc1xuICAgIG9yZ2FuaXphdGlvbiA9IGF3YWl0IGFwaS5nZXRPcmdhbml6YXRpb25CeUlkKG9yZ2FuaXphdGlvbi5pZCk7XG4gIH1cbiAgc3Bpbm5lci5zdWNjZWVkKFxuICAgIGBUaGUgZGV0YWlscyBvZiB0aGUgZGVwbG95bWVudCAnJHtidWlsZC5kZXBsb3ltZW50SWR9JyBhcmUgcmVhZHk6YCxcbiAgKTtcblxuICBsZXQgZm9ybWF0OiBcIm92ZXJ2aWV3XCIgfCBcImpzb25cIjtcbiAgc3dpdGNoIChhcmdzLmZvcm1hdCkge1xuICAgIGNhc2UgXCJvdmVydmlld1wiOlxuICAgIGNhc2UgXCJqc29uXCI6XG4gICAgICBmb3JtYXQgPSBhcmdzLmZvcm1hdDtcbiAgICAgIGJyZWFrO1xuICAgIGNhc2UgdW5kZWZpbmVkOlxuICAgICAgZm9ybWF0ID0gaXNUZXJtaW5hbChEZW5vLnN0ZG91dCkgPyBcIm92ZXJ2aWV3XCIgOiBcImpzb25cIjtcbiAgICAgIGJyZWFrO1xuICAgIGRlZmF1bHQ6XG4gICAgICBlcnJvcihcbiAgICAgICAgYEludmFsaWQgZm9ybWF0ICcke2FyZ3MuZm9ybWF0fScuIFN1cHBvcnRlZCB2YWx1ZXMgZm9yIHRoZSAtLWZvcm1hdCBvcHRpb24gYXJlICdvdmVydmlldycgb3IgJ2pzb24nYCxcbiAgICAgICk7XG4gIH1cblxuICBzd2l0Y2ggKGZvcm1hdCkge1xuICAgIGNhc2UgXCJvdmVydmlld1wiOlxuICAgICAgcmVuZGVyU2hvd092ZXJ2aWV3KGJ1aWxkLCBwcm9qZWN0LCBvcmdhbml6YXRpb24sIGRhdGFiYXNlcywgY3JvbnMpO1xuICAgICAgYnJlYWs7XG4gICAgY2FzZSBcImpzb25cIjpcbiAgICAgIHJlbmRlclNob3dKc29uKGJ1aWxkLCBwcm9qZWN0LCBvcmdhbml6YXRpb24sIGRhdGFiYXNlcywgY3JvbnMpO1xuICAgICAgYnJlYWs7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gZGVsZXRlRGVwbG95bWVudChhcmdzOiBBcmdzKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IGFwaSA9IGFyZ3MudG9rZW5cbiAgICA/IEFQSS5mcm9tVG9rZW4oYXJncy50b2tlbilcbiAgICA6IEFQSS53aXRoVG9rZW5Qcm92aXNpb25lcihUb2tlblByb3Zpc2lvbmVyKTtcbiAgY29uc3QgW2RlcGxveW1lbnRJZCwgX3Byb2plY3RJZCwgX2J1aWxkLCBfcHJvamVjdF0gPVxuICAgIGF3YWl0IHJlc29sdmVEZXBsb3ltZW50SWQoXG4gICAgICBhcmdzLFxuICAgICAgYXBpLFxuICAgICk7XG4gIGNvbnN0IGNvbmZpcm1hdGlvbiA9IGFyZ3MuZm9yY2UgPyB0cnVlIDogY29uZmlybShcbiAgICBgJHtcbiAgICAgIG1hZ2VudGEoXCI/XCIpXG4gICAgfSBBcmUgeW91IHN1cmUgeW91IHdhbnQgdG8gZGVsZXRlIHRoZSBkZXBsb3ltZW50ICcke2RlcGxveW1lbnRJZH0nP2AsXG4gICk7XG4gIGlmICghY29uZmlybWF0aW9uKSB7XG4gICAgd2FpdChcIlwiKS5mYWlsKFwiRGVsZXRlIGNhbmNlbGVkXCIpO1xuICAgIHJldHVybjtcbiAgfVxuICBjb25zdCBzcGlubmVyID0gd2FpdChgRGVsZXRpbmcgZGVwbG95bWVudCAnJHtkZXBsb3ltZW50SWR9Jy4uLmApLnN0YXJ0KCk7XG4gIGNvbnN0IGRlbGV0ZWQgPSBhd2FpdCBhcGkuZGVsZXRlRGVwbG95bWVudChkZXBsb3ltZW50SWQpO1xuICBpZiAoZGVsZXRlZCkge1xuICAgIHNwaW5uZXIuc3VjY2VlZChgRGVwbG95bWVudCAnJHtkZXBsb3ltZW50SWR9JyBkZWxldGVkIHN1Y2Nlc3NmdWxseWApO1xuICB9IGVsc2Uge1xuICAgIHNwaW5uZXIuZmFpbChcbiAgICAgIGBEZXBsb3ltZW50ICcke2RlcGxveW1lbnRJZH0nIG5vdCBmb3VuZCwgb3IgeW91IGRvbid0IGhhdmUgYWNjZXNzIHRvIGl0YCxcbiAgICApO1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlZGVwbG95RGVwbG95bWVudChhcmdzOiBBcmdzKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IGFwaSA9IGFyZ3MudG9rZW5cbiAgICA/IEFQSS5mcm9tVG9rZW4oYXJncy50b2tlbilcbiAgICA6IEFQSS53aXRoVG9rZW5Qcm92aXNpb25lcihUb2tlblByb3Zpc2lvbmVyKTtcbiAgbGV0IFtkZXBsb3ltZW50SWQsIG1Qcm9qZWN0SWQsIG1CdWlsZCwgbVByb2plY3RdOiBbXG4gICAgc3RyaW5nLFxuICAgIHN0cmluZyB8IHVuZGVmaW5lZCxcbiAgICBCdWlsZCB8IG51bGwgfCB1bmRlZmluZWQsXG4gICAgUHJvamVjdCB8IG51bGwgfCB1bmRlZmluZWQsXG4gIF0gPSBhd2FpdCByZXNvbHZlRGVwbG95bWVudElkKFxuICAgIGFyZ3MsXG4gICAgYXBpLFxuICApO1xuICBjb25zdCBzcGlubmVyUHJlcCA9IHdhaXQoYFByZXBhcmluZyByZWRlcGxveW1lbnQgb2YgJyR7ZGVwbG95bWVudElkfScuLi5gKVxuICAgIC5zdGFydCgpO1xuICBsZXQgbURhdGFiYXNlcztcbiAgW21CdWlsZCwgbVByb2plY3QsIG1EYXRhYmFzZXNdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgIG1CdWlsZCA/IFByb21pc2UucmVzb2x2ZShtQnVpbGQpIDogYXBpLmdldERlcGxveW1lbnQoZGVwbG95bWVudElkKSxcbiAgICBtUHJvamVjdCA9PT0gdW5kZWZpbmVkICYmIG1Qcm9qZWN0SWRcbiAgICAgID8gYXBpLmdldFByb2plY3QobVByb2plY3RJZClcbiAgICAgIDogdW5kZWZpbmVkLFxuICAgIG1Qcm9qZWN0SWQgPyBhcGkuZ2V0UHJvamVjdERhdGFiYXNlcyhtUHJvamVjdElkKSA6IHVuZGVmaW5lZCxcbiAgXSk7XG4gIGlmICghbUJ1aWxkKSB7XG4gICAgc3Bpbm5lclByZXAuZmFpbChcbiAgICAgIGBUaGUgZGVwbG95bWVudCAnJHtkZXBsb3ltZW50SWR9JyBkb2VzIG5vdCBleGlzdCwgb3IgeW91IGRvbid0IGhhdmUgYWNjZXNzIHRvIGl0YCxcbiAgICApO1xuICAgIHJldHVybiBEZW5vLmV4aXQoMSk7XG4gIH1cbiAgY29uc3QgYnVpbGQgPSBtQnVpbGQ7XG4gIGNvbnN0IHByb2plY3RJZCA9IGJ1aWxkLnByb2plY3QuaWQ7XG4gIGlmIChtUHJvamVjdCA9PT0gdW5kZWZpbmVkIHx8IG1EYXRhYmFzZXMgPT09IHVuZGVmaW5lZCkge1xuICAgIC8vIFdlIGRpZG4ndCBoYXZlIHByb2plY3RJZCBiZWZvcmUuIE5vdyB3ZSBkb1xuICAgIFttUHJvamVjdCwgbURhdGFiYXNlc10gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICBtUHJvamVjdCA/IFByb21pc2UucmVzb2x2ZShtUHJvamVjdCkgOiBhcGkuZ2V0UHJvamVjdChwcm9qZWN0SWQpLFxuICAgICAgbURhdGFiYXNlc1xuICAgICAgICA/IFByb21pc2UucmVzb2x2ZShtRGF0YWJhc2VzKVxuICAgICAgICA6IGFwaS5nZXRQcm9qZWN0RGF0YWJhc2VzKHByb2plY3RJZCksXG4gICAgXSk7XG4gIH1cbiAgaWYgKCFtUHJvamVjdCkge1xuICAgIHNwaW5uZXJQcmVwLmZhaWwoXG4gICAgICBgVGhlIHByb2plY3QgJyR7cHJvamVjdElkfScgZG9lcyBub3QgZXhpc3QsIG9yIHlvdSBkb24ndCBoYXZlIGFjY2VzcyB0byBpdGAsXG4gICAgKTtcbiAgICByZXR1cm4gRGVuby5leGl0KDEpO1xuICB9XG4gIGNvbnN0IHByb2plY3QgPSBtUHJvamVjdDtcbiAgY29uc3QgZGF0YWJhc2VzID0gbURhdGFiYXNlcztcblxuICBjb25zdCBhbHJlYWR5UHJvZCA9XG4gICAgcHJvamVjdC5wcm9kdWN0aW9uRGVwbG95bWVudD8uZGVwbG95bWVudElkID09PSBidWlsZC5kZXBsb3ltZW50SWQ7XG4gIGNvbnN0IHByb2QgPSBhcmdzLnByb2QgPz8gYWxyZWFkeVByb2Q7XG5cbiAgY29uc3QgcHJvZERhdGFiYXNlID0gZGF0YWJhc2VzPy5maW5kKChkYXRhYmFzZSkgPT5cbiAgICBkZXBsb3ltZW50RGF0YWJhc2VFbnYocHJvamVjdCwgZGF0YWJhc2UpID09PSBcIlByb2R1Y3Rpb25cIlxuICApO1xuICBjb25zdCBwcmV2aWV3RGF0YWJhc2UgPSBkYXRhYmFzZXM/LmZpbmQoKGRhdGFiYXNlKSA9PlxuICAgIGRlcGxveW1lbnREYXRhYmFzZUVudihwcm9qZWN0LCBkYXRhYmFzZSkgPT09IFwiUHJldmlld1wiXG4gICk7XG4gIGNvbnN0IGRiID0gcmVzb2x2ZURhdGFiYXNlKFxuICAgIHNwaW5uZXJQcmVwLFxuICAgIGFyZ3MsXG4gICAgcHJvZCxcbiAgICBwcm9qZWN0LFxuICAgIHByb2REYXRhYmFzZSxcbiAgICBwcmV2aWV3RGF0YWJhc2UsXG4gICk7XG5cbiAgY29uc3QgZW52VmFyc1RvQWRkID0gYXdhaXQgZW52VmFyc0Zyb21BcmdzKGFyZ3MpIHx8IHt9O1xuICBjb25zdCBhZGRlZEVudnMgPSBPYmplY3Qua2V5cyhlbnZWYXJzVG9BZGQpO1xuICAvLyBJZiB0aGUgcmVkZXBsb3ltZW50IHNldHMgc29tZSBlbnYgdmFycywgdGhlIHJlbWFpbmluZyBlbnYgdmFycyBpbiB0aGUgZGVwbG95bWVudCBhcmUgZGVsZXRlZFxuICBjb25zdCBlbnZWYXJzVG9SZW1vdmUgPSBidWlsZC5kZXBsb3ltZW50ICYmIGFkZGVkRW52cy5sZW5ndGggPiAwXG4gICAgPyBPYmplY3QuZnJvbUVudHJpZXMoXG4gICAgICBidWlsZC5kZXBsb3ltZW50LmVudlZhcnNcbiAgICAgICAgLmZpbHRlcigoZW52KSA9PiAhYWRkZWRFbnZzLmluY2x1ZGVzKGVudikpXG4gICAgICAgIC8vIEhPTUUgaXMgYWx3YXlzIHNldCBieSBEZW5vIERlcGxveVxuICAgICAgICAuZmlsdGVyKChlbnYpID0+IGVudiAhPT0gXCJIT01FXCIpXG4gICAgICAgIC5tYXAoKGtleSkgPT4gW2tleSwgbnVsbF0pLFxuICAgIClcbiAgICA6IHt9O1xuICBjb25zdCByZW1vdmVkRW52cyA9IE9iamVjdC5rZXlzKGVudlZhcnNUb1JlbW92ZSk7XG5cbiAgY29uc3QgZW52VmFycyA9IHtcbiAgICAuLi5lbnZWYXJzVG9BZGQsXG4gICAgLi4uZW52VmFyc1RvUmVtb3ZlLFxuICB9O1xuXG4gIHNwaW5uZXJQcmVwLnN1Y2NlZWQoXG4gICAgYFJlZGVwbG95bWVudCBvZiBkZXBsb3ltZW50ICcke2RlcGxveW1lbnRJZH0nIGlzIHJlYWR5IHRvIGJlZ2luOmAsXG4gICk7XG5cbiAgY29uc3QgZG9tYWluTWFwcGluZ0Rlc2NyaXB0aW9uID0gcHJvZFxuICAgID8gXCJUaGUgbmV3IGRlcGxveW1lbnQgd2lsbCBiZSB0aGUgbmV3IHByb2R1Y3Rpb24gZGVwbG95bWVudFwiXG4gICAgOiBcIlRoZSBuZXcgZGVwbG95bWVudCB3aWxsIGJlIGEgcHJldmlldyBkZXBsb3ltZW50XCI7XG5cbiAgd2FpdCh7IHRleHQ6IFwiXCIsIGluZGVudDogMyB9KS5zdGFydCgpLmluZm8oZG9tYWluTWFwcGluZ0Rlc2NyaXB0aW9uKTtcbiAgaWYgKGRiKSB7XG4gICAgY29uc3QgZGJUYWcgPSBkYiA9PT0gcHJvZERhdGFiYXNlPy5kYXRhYmFzZUlkXG4gICAgICA/IFwicHJvZHVjdGlvblwiXG4gICAgICA6IGRiID09PSBwcmV2aWV3RGF0YWJhc2U/LmRhdGFiYXNlSWRcbiAgICAgID8gXCJwcmV2aWV3XCJcbiAgICAgIDogXCJjdXN0b21cIjtcbiAgICB3YWl0KHsgdGV4dDogXCJcIiwgaW5kZW50OiAzIH0pLnN0YXJ0KCkuaW5mbyhcbiAgICAgIGBUaGUgbmV3IGRlcGxveW1lbnQgd2lsbCB1c2UgdGhlICR7ZGJUYWd9IGRhdGFiYXNlICcke2RifSdgLFxuICAgICk7XG4gIH1cblxuICBpZiAoYWRkZWRFbnZzLmxlbmd0aCA9PT0gMSkge1xuICAgIHdhaXQoeyB0ZXh0OiBcIlwiLCBpbmRlbnQ6IDMgfSkuc3RhcnQoKS5pbmZvKFxuICAgICAgYFRoZSBuZXcgZGVwbG95bWVudCB3aWxsIHVzZSB0aGUgZW52IHZhcmlhYmxlICR7YWRkZWRFbnZzWzBdfWAsXG4gICAgKTtcbiAgfSBlbHNlIGlmIChhZGRlZEVudnMubGVuZ3RoID4gMSkge1xuICAgIHdhaXQoeyB0ZXh0OiBcIlwiLCBpbmRlbnQ6IDMgfSkuc3RhcnQoKS5pbmZvKFxuICAgICAgYFRoZSBuZXcgZGVwbG95bWVudCB3aWxsIHVzZSB0aGUgZW52IHZhcmlhYmxlcyAke1xuICAgICAgICBhZGRlZEVudnMuc2xpY2UoMCwgLTEpLmpvaW4oXCIsIFwiKVxuICAgICAgfSBhbmQgJHthZGRlZEVudnMuYXQoLTEpfWAsXG4gICAgKTtcbiAgfVxuICBpZiAocmVtb3ZlZEVudnMubGVuZ3RoID09PSAxKSB7XG4gICAgd2FpdCh7IHRleHQ6IFwiXCIsIGluZGVudDogMyB9KS5zdGFydCgpLmluZm8oXG4gICAgICBgVGhlIG5ldyBkZXBsb3ltZW50IHdpbGwgc3RvcCB1c2luZyB0aGUgZW52IHZhcmlhYmxlICR7cmVtb3ZlZEVudnNbMF19YCxcbiAgICApO1xuICB9IGVsc2UgaWYgKHJlbW92ZWRFbnZzLmxlbmd0aCA+IDEpIHtcbiAgICB3YWl0KHsgdGV4dDogXCJcIiwgaW5kZW50OiAzIH0pLnN0YXJ0KCkuaW5mbyhcbiAgICAgIGBUaGUgbmV3IGRlcGxveW1lbnQgd2lsbCBzdG9wIHVzaW5nIHRoZSBlbnYgdmFyaWFibGVzICR7XG4gICAgICAgIHJlbW92ZWRFbnZzLnNsaWNlKDAsIC0xKS5qb2luKFwiLCBcIilcbiAgICAgIH0gYW5kICR7cmVtb3ZlZEVudnMuYXQoLTEpfWAsXG4gICAgKTtcbiAgfVxuXG4gIGNvbnN0IHNwaW5uZXIgPSB3YWl0KGBSZWRlcGxveWluZyBkZXBsb3ltZW50ICcke2RlcGxveW1lbnRJZH0nLi4uYCkuc3RhcnQoKTtcbiAgY29uc3QgcGFyYW1zID0ge1xuICAgIHByb2QsXG4gICAgZW52X3ZhcnM6IGVudlZhcnMsXG4gICAgZGF0YWJhc2VzOiBkYiA/IHsgZGVmYXVsdDogZGIgfSA6IHVuZGVmaW5lZCxcbiAgfTtcbiAgY29uc3QgcmVkZXBsb3llZCA9IGF3YWl0IGFwaS5yZWRlcGxveURlcGxveW1lbnQoZGVwbG95bWVudElkLCBwYXJhbXMpO1xuICBpZiAocmVkZXBsb3llZCkge1xuICAgIHNwaW5uZXIuc3VjY2VlZChcbiAgICAgIGBEZXBsb3ltZW50ICcke2RlcGxveW1lbnRJZH0nIHJlZGVwbG95ZWQgYXMgJyR7cmVkZXBsb3llZC5pZH0nIHN1Y2Nlc3NmdWxseWAsXG4gICAgKTtcbiAgfSBlbHNlIHtcbiAgICBzcGlubmVyLmZhaWwoXG4gICAgICBgRGVwbG95bWVudCAnJHtkZXBsb3ltZW50SWR9JyBub3QgZm91bmQsIG9yIHlvdSBkb24ndCBoYXZlIGFjY2VzcyB0byBpdGAsXG4gICAgKTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBzZWFyY2hSZWxhdGl2ZURlcGxveW1lbnQoXG4gIGRlcGxveW1lbnRzOiBBc3luY0dlbmVyYXRvcjxCdWlsZD4sXG4gIGRlcGxveW1lbnRJZDogc3RyaW5nLFxuICByZWxhdGl2ZVBvczogbnVtYmVyLFxuKTogUHJvbWlzZTxCdWlsZCB8IHVuZGVmaW5lZD4ge1xuICBjb25zdCBidWZmZXIgPSBbXTtcbiAgZm9yIGF3YWl0IChjb25zdCBidWlsZCBvZiBkZXBsb3ltZW50cykge1xuICAgIGlmIChyZWxhdGl2ZVBvcyA9PT0gMCkge1xuICAgICAgaWYgKGJ1aWxkLmRlcGxveW1lbnRJZCA9PT0gZGVwbG95bWVudElkKSB7XG4gICAgICAgIHJldHVybiBidWlsZDtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHJlbGF0aXZlUG9zID4gMCkge1xuICAgICAgaWYgKGJ1aWxkLmRlcGxveW1lbnRJZCA9PT0gZGVwbG95bWVudElkKSB7XG4gICAgICAgIHJldHVybiBidWZmZXIucG9wKCk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChyZWxhdGl2ZVBvcyA8IDApIHtcbiAgICAgIGlmIChidWZmZXIucG9wKCk/LmRlcGxveW1lbnRJZCA9PT0gZGVwbG95bWVudElkKSB7XG4gICAgICAgIHJldHVybiBidWlsZDtcbiAgICAgIH1cbiAgICB9XG4gICAgYnVmZmVyLnVuc2hpZnQoYnVpbGQpO1xuICAgIC8vIFRydW5jYXRlcyBhcnJheSBhdCBnaXZlbiBsZW5ndGhcbiAgICBidWZmZXIubGVuZ3RoID0gTWF0aC5hYnMocmVsYXRpdmVQb3MpO1xuICB9XG59XG5cbmZ1bmN0aW9uIHJlbmRlclNob3dPdmVydmlldyhcbiAgYnVpbGQ6IEJ1aWxkLFxuICBwcm9qZWN0OiBQcm9qZWN0LFxuICBvcmdhbml6YXRpb246IE9yZ2FuaXphdGlvbixcbiAgZGF0YWJhc2VzOiBEYXRhYmFzZVtdLFxuICBjcm9uczogQ3JvbltdLFxuKSB7XG4gIGNvbnN0IG9yZ2FuaXphdGlvbk5hbWUgPSBvcmdhbml6YXRpb24ubmFtZSAmJiBjeWFuKG9yZ2FuaXphdGlvbi5uYW1lKSB8fFxuICAgIGAke2N5YW4ob3JnYW5pemF0aW9uLm1lbWJlcnNbMF0udXNlci5uYW1lKX0gW3BlcnNvbmFsXWA7XG4gIGNvbnN0IGJ1aWxkRXJyb3IgPSBkZXBsb3ltZW50RXJyb3IoYnVpbGQpPy5jdHgucmVwbGFjZUFsbCgvXFxzKy9nLCBcIiBcIik7XG4gIGNvbnN0IHN0YXR1cyA9IGRlcGxveW1lbnRTdGF0dXMocHJvamVjdCwgYnVpbGQpO1xuICBjb25zdCBjb2xvcmVkU3RhdHVzID0gc3RhdHVzID09PSBcIkZhaWxlZFwiXG4gICAgPyByZWQoYm9sZChzdGF0dXMudG9VcHBlckNhc2UoKSkpXG4gICAgOiBzdGF0dXMgPT09IFwiUGVuZGluZ1wiXG4gICAgPyB5ZWxsb3coc3RhdHVzKVxuICAgIDogc3RhdHVzID09PSBcIlByb2R1Y3Rpb25cIlxuICAgID8gZ3JlZW4oYm9sZChzdGF0dXMpKVxuICAgIDogc3RhdHVzO1xuICBjb25zdCBkYXRhYmFzZSA9IGRlcGxveW1lbnREYXRhYmFzZShkYXRhYmFzZXMsIGJ1aWxkKTtcbiAgY29uc3QgZGF0YWJhc2VFbnYgPSBkYXRhYmFzZVxuICAgID8gYCR7XG4gICAgICBncmVlblByb2QoZGVwbG95bWVudERhdGFiYXNlRW52KHByb2plY3QsIGRhdGFiYXNlKSlcbiAgICB9ICgke2RhdGFiYXNlLmRhdGFiYXNlSWR9KWBcbiAgICA6IFwibi9hXCI7XG4gIGNvbnN0IGVudHJ5cG9pbnQgPSBkZXBsb3ltZW50RW50cnlwb2ludChidWlsZCk7XG4gIGNvbnN0IGRvbWFpbnMgPVxuICAgIGJ1aWxkLmRlcGxveW1lbnQ/LmRvbWFpbk1hcHBpbmdzLm1hcCgoZG9tYWluKSA9PiBgaHR0cHM6Ly8ke2RvbWFpbi5kb21haW59YClcbiAgICAgIC5zb3J0KChhLCBiKSA9PiBhLmxlbmd0aCAtIGIubGVuZ3RoKSA/PyBbXTtcbiAgaWYgKGRvbWFpbnMubGVuZ3RoID09PSAwKSB7XG4gICAgZG9tYWlucy5wdXNoKFwibi9hXCIpO1xuICB9XG4gIGNvbnNvbGUubG9nKCk7XG4gIGNvbnNvbGUubG9nKGJvbGQoYnVpbGQuZGVwbG95bWVudElkKSk7XG4gIGNvbnNvbGUubG9nKG5ldyBBcnJheShidWlsZC5kZXBsb3ltZW50SWQubGVuZ3RoKS5maWxsKFwiLVwiKS5qb2luKFwiXCIpKTtcbiAgY29uc29sZS5sb2coYFN0YXR1czpcXHRcXHQke2NvbG9yZWRTdGF0dXN9YCk7XG4gIGlmIChidWlsZEVycm9yKSB7XG4gICAgY29uc29sZS5sb2coYEVycm9yOlxcdFxcdCR7YnVpbGRFcnJvcn1gKTtcbiAgfVxuICBjb25zb2xlLmxvZyhcbiAgICBgRGF0ZTpcXHRcXHQke2RlcGxveW1lbnRSZWxhdGl2ZURhdGUoYnVpbGQpfSBhZ28gKCR7XG4gICAgICBkZXBsb3ltZW50TG9jYWxlRGF0ZShidWlsZClcbiAgICB9KWAsXG4gICk7XG4gIGlmIChcbiAgICBidWlsZC5kZXBsb3ltZW50Py5kZXNjcmlwdGlvbiAmJlxuICAgIGJ1aWxkLmRlcGxveW1lbnQuZGVzY3JpcHRpb24gIT09IGJ1aWxkLnJlbGF0ZWRDb21taXQ/Lm1lc3NhZ2VcbiAgKSB7XG4gICAgY29uc29sZS5sb2coYERlc2NyaXB0aW9uOlxcdCR7YnVpbGQuZGVwbG95bWVudC5kZXNjcmlwdGlvbn1gKTtcbiAgfVxuICBjb25zb2xlLmxvZyhgUHJvamVjdDpcXHQke21hZ2VudGEocHJvamVjdC5uYW1lKX0gKCR7cHJvamVjdC5pZH0pYCk7XG4gIGNvbnNvbGUubG9nKFxuICAgIGBPcmdhbml6YXRpb246XFx0JHtvcmdhbml6YXRpb25OYW1lfSAoJHtwcm9qZWN0Lm9yZ2FuaXphdGlvbklkfSlgLFxuICApO1xuICBjb25zb2xlLmxvZyhcbiAgICBgRG9tYWluKHMpOlxcdCR7ZG9tYWlucy5qb2luKFwiXFxuXFx0XFx0XCIpfWAsXG4gICk7XG4gIGNvbnNvbGUubG9nKGBEYXRhYmFzZTpcXHQke2RhdGFiYXNlRW52fWApO1xuICBjb25zb2xlLmxvZyhgRW50cnlwb2ludDpcXHQke2VudHJ5cG9pbnR9YCk7XG4gIGNvbnNvbGUubG9nKFxuICAgIGBFbnYgVmFyczpcXHQke2J1aWxkLmRlcGxveW1lbnQ/LmVudlZhcnMuam9pbihcIlxcblxcdFxcdFwiKSA/PyBcIm4vYVwifWAsXG4gICk7XG4gIGlmIChidWlsZC5yZWxhdGVkQ29tbWl0KSB7XG4gICAgY29uc29sZS5sb2coYEdpdGApO1xuICAgIGNvbnNvbGUubG9nKFxuICAgICAgYCAgUmVmOlxcdFxcdCR7Y3lhbihidWlsZC5yZWxhdGVkQ29tbWl0LmJyYW5jaCA/PyBcIj8/XCIpfSBbJHtcbiAgICAgICAgYnVpbGQucmVsYXRlZENvbW1pdC5oYXNoLnNsaWNlKDAsIDcpXG4gICAgICB9XWAsXG4gICAgKTtcbiAgICBjb25zb2xlLmxvZyhcbiAgICAgIGAgIE1lc3NhZ2U6XFx0JHtidWlsZC5yZWxhdGVkQ29tbWl0Lm1lc3NhZ2Uuc3BsaXQoXCJcXG5cIilbMF19YCxcbiAgICApO1xuICAgIGNvbnNvbGUubG9nKFxuICAgICAgYCAgQXV0aG9yOlxcdCR7YnVpbGQucmVsYXRlZENvbW1pdC5hdXRob3JOYW1lfSBAJHtcbiAgICAgICAgbWFnZW50YShidWlsZC5yZWxhdGVkQ29tbWl0LmF1dGhvckdpdGh1YlVzZXJuYW1lKVxuICAgICAgfSBbbWFpbHRvOiR7Y3lhbihidWlsZC5yZWxhdGVkQ29tbWl0LmF1dGhvckVtYWlsKX1dYCxcbiAgICApO1xuICAgIGNvbnNvbGUubG9nKGAgIFVybDpcXHRcXHQke2J1aWxkLnJlbGF0ZWRDb21taXQudXJsfWApO1xuICB9XG4gIC8vIFRoZSBBUEkgb25seSBzaG93cyB0aGUgZGF0YSBvZiB0aGUgY3JvbiBpbiB0aGUgcHJvZHVjdGlvbiBkZXBsb3ltZW50IHJlZ2FyZGxlc3Mgb2YgdGhlIGRlcGxveW1lbnQgcXVlcmllZFxuICBpZiAoc3RhdHVzID09PSBcIlByb2R1Y3Rpb25cIiAmJiBjcm9ucy5sZW5ndGggPiAwKSB7XG4gICAgY29uc29sZS5sb2coXG4gICAgICBgQ3JvbnM6XFx0XFx0JHtjcm9ucy5tYXAocmVuZGVyQ3Jvbikuam9pbihcIlxcblxcdFxcdFwiKX1gLFxuICAgICk7XG4gIH1cbn1cblxuZnVuY3Rpb24gcmVuZGVyU2hvd0pzb24oXG4gIGJ1aWxkOiBCdWlsZCxcbiAgcHJvamVjdDogUHJvamVjdCxcbiAgb3JnYW5pemF0aW9uOiBPcmdhbml6YXRpb24sXG4gIGRhdGFiYXNlczogRGF0YWJhc2VbXSxcbiAgY3JvbnM6IENyb25bXSxcbikge1xuICBjb25zb2xlLmxvZyhcbiAgICBKU09OLnN0cmluZ2lmeSh7IGJ1aWxkLCBwcm9qZWN0LCBvcmdhbml6YXRpb24sIGRhdGFiYXNlcywgY3JvbnMgfSksXG4gICk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlbmRlckxpc3RPdmVydmlldyhcbiAgYXBpOiBBUEksXG4gIHByb2plY3Q6IFByb2plY3QsXG4gIGRhdGFiYXNlczogRGF0YWJhc2VbXSxcbiAgYnVpbGRzUGFnZTogQnVpbGRzUGFnZSxcbikge1xuICBjb25zdCBzbGQgPSBuZXcgVVJMKGVuZHBvaW50KCkpLmhvc3RuYW1lLnNwbGl0KFwiLlwiKS5hdCgtMik7XG4gIGZvciAoOzspIHtcbiAgICBjb25zdCB0YWJsZSA9IGJ1aWxkc1BhZ2UubGlzdC5tYXAoKGJ1aWxkKSA9PiB7XG4gICAgICBjb25zdCBzdGF0dXMgPSBkZXBsb3ltZW50U3RhdHVzKHByb2plY3QsIGJ1aWxkKTtcbiAgICAgIGNvbnN0IGNvbG9yQnlTdGF0dXMgPSAoczogc3RyaW5nKSA9PlxuICAgICAgICBzdGF0dXMgPT09IFwiRmFpbGVkXCJcbiAgICAgICAgICA/IHJlZChzdHJpcEFuc2lDb2RlKHMpKVxuICAgICAgICAgIDogc3RhdHVzID09PSBcIlByb2R1Y3Rpb25cIlxuICAgICAgICAgID8gZ3JlZW4ocylcbiAgICAgICAgICA6IHN0YXR1cyA9PT0gXCJQZW5kaW5nXCJcbiAgICAgICAgICA/IHllbGxvdyhzKVxuICAgICAgICAgIDogcztcbiAgICAgIGNvbnN0IGRhdGFiYXNlID0gZGVwbG95bWVudERhdGFiYXNlKGRhdGFiYXNlcywgYnVpbGQpO1xuICAgICAgY29uc3QgZGF0YWJhc2VFbnYgPSBkYXRhYmFzZVxuICAgICAgICA/IGdyZWVuUHJvZChkZXBsb3ltZW50RGF0YWJhc2VFbnYocHJvamVjdCwgZGF0YWJhc2UpKVxuICAgICAgICA6IFwibi9hXCI7XG4gICAgICBjb25zdCByZWxhdGl2ZURhdGUgPSBzdHJpcEFuc2lDb2RlKFxuICAgICAgICBkZXBsb3ltZW50UmVsYXRpdmVEYXRlKGJ1aWxkKS5zcGxpdChcIiwgXCIpWzBdLnRyaW0oKSxcbiAgICAgICk7XG4gICAgICBjb25zdCBkYXRlID0gYCR7ZGVwbG95bWVudExvY2FsZURhdGUoYnVpbGQpfSAoJHtyZWxhdGl2ZURhdGV9KWA7XG4gICAgICBjb25zdCByb3cgPSB7XG4gICAgICAgIERlcGxveW1lbnQ6IGNvbG9yQnlTdGF0dXMoYnVpbGQuZGVwbG95bWVudElkKSxcbiAgICAgICAgRGF0ZTogY29sb3JCeVN0YXR1cyhkYXRlKSxcbiAgICAgICAgU3RhdHVzOiBjb2xvckJ5U3RhdHVzKHN0YXR1cyksXG4gICAgICAgIERhdGFiYXNlOiBjb2xvckJ5U3RhdHVzKGRhdGFiYXNlRW52KSxcbiAgICAgICAgRG9tYWluOiBjb2xvckJ5U3RhdHVzKFxuICAgICAgICAgICFpc1JlYWR5KHN0YXR1cylcbiAgICAgICAgICAgID8gXCJuL2FcIlxuICAgICAgICAgICAgOiBgaHR0cHM6Ly8ke3Byb2plY3QubmFtZX0tJHtidWlsZC5kZXBsb3ltZW50SWR9LiR7c2xkfS5kZXZgLFxuICAgICAgICApLFxuICAgICAgICBFbnRyeXBvaW50OiBjb2xvckJ5U3RhdHVzKGRlcGxveW1lbnRFbnRyeXBvaW50KGJ1aWxkKSksXG4gICAgICAgIC4uLmJ1aWxkLnJlbGF0ZWRDb21taXRcbiAgICAgICAgICA/IHtcbiAgICAgICAgICAgIEJyYW5jaDogY29sb3JCeVN0YXR1cyhidWlsZC5yZWxhdGVkQ29tbWl0LmJyYW5jaCA/PyBcIj8/XCIpLFxuICAgICAgICAgICAgQ29tbWl0OiBjb2xvckJ5U3RhdHVzKGJ1aWxkLnJlbGF0ZWRDb21taXQuaGFzaC5zbGljZSgwLCA3KSksXG4gICAgICAgICAgfVxuICAgICAgICAgIDoge30sXG4gICAgICB9O1xuICAgICAgcmV0dXJuIHJvdztcbiAgICB9KTtcbiAgICByZW5kZXJUYWJsZSh0YWJsZSk7XG5cbiAgICBpZiAoYnVpbGRzUGFnZS5wYWdpbmcucGFnZSArIDEgPj0gYnVpbGRzUGFnZS5wYWdpbmcudG90YWxQYWdlcykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBhbGVydChgUHJlc3MgZW50ZXIgdG8gZmV0Y2ggdGhlIG5leHQgcGFnZWApO1xuICAgIHR0eS5nb1VwU3luYygxLCBEZW5vLnN0ZG91dCk7XG4gICAgdHR5LmNsZWFyRG93blN5bmMoRGVuby5zdGRvdXQpO1xuICAgIGNvbnN0IG5leHRQYWdlID0gYnVpbGRzUGFnZS5wYWdpbmcucGFnZSArIDE7XG4gICAgY29uc3Qgc3Bpbm5lciA9IHdhaXQoXG4gICAgICBgRmV0Y2hpbmcgcGFnZSAke1xuICAgICAgICAvLyBBUEkgcGFnZSBwYXJhbSBpcyAwLWJhc2VkXG4gICAgICAgIG5leHRQYWdlICtcbiAgICAgICAgMX0gb2YgdGhlIGxpc3Qgb2YgZGVwbG95bWVudHMgb2YgcHJvamVjdCAnJHtwcm9qZWN0Lm5hbWV9Jy4uLmAsXG4gICAgKVxuICAgICAgLnN0YXJ0KCk7XG4gICAgY29uc3QgYnVpbGRzTmV4dFBhZ2UgPSBhd2FpdCBhcGkubGlzdERlcGxveW1lbnRzKFxuICAgICAgcHJvamVjdC5pZCxcbiAgICAgIG5leHRQYWdlLFxuICAgICAgYnVpbGRzUGFnZS5wYWdpbmcubGltaXQsXG4gICAgKTtcbiAgICBpZiAoIWJ1aWxkc05leHRQYWdlKSB7XG4gICAgICBzcGlubmVyLmZhaWwoXG4gICAgICAgIGBUaGUgcHJvamVjdCAnJHtwcm9qZWN0Lm5hbWV9JyBkb2VzIG5vdCBleGlzdCwgb3IgeW91IGRvbid0IGhhdmUgYWNjZXNzIHRvIGl0YCxcbiAgICAgICk7XG4gICAgICByZXR1cm4gRGVuby5leGl0KDEpO1xuICAgIH1cbiAgICBidWlsZHNQYWdlID0gYnVpbGRzTmV4dFBhZ2U7XG4gICAgc3Bpbm5lci5zdWNjZWVkKFxuICAgICAgYFBhZ2UgJHtcbiAgICAgICAgYnVpbGRzUGFnZS5wYWdpbmcucGFnZSArIDFcbiAgICAgIH0gb2YgdGhlIGxpc3Qgb2YgZGVwbG95bWVudHMgb2YgdGhlIHByb2plY3QgJyR7cHJvamVjdC5uYW1lfScgaXMgcmVhZHlgLFxuICAgICk7XG4gIH1cbn1cblxuZnVuY3Rpb24gaXNDdXJyZW50UHJvZChwcm9qZWN0OiBQcm9qZWN0LCBidWlsZDogQnVpbGQpOiBib29sZWFuIHtcbiAgcmV0dXJuIHByb2plY3QucHJvZHVjdGlvbkRlcGxveW1lbnQ/LmlkID09PSBidWlsZC5pZDtcbn1cblxuZnVuY3Rpb24gZGVwbG95bWVudEVycm9yKGJ1aWxkOiBCdWlsZCk6IERlcGxveW1lbnRQcm9ncmVzc0Vycm9yIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIGJ1aWxkLmxvZ3MuZmluZCgobG9nKTogbG9nIGlzIERlcGxveW1lbnRQcm9ncmVzc0Vycm9yID0+XG4gICAgbG9nLnR5cGUgPT09IFwiZXJyb3JcIlxuICApO1xufVxuXG5mdW5jdGlvbiBkZXBsb3ltZW50U3RhdHVzKFxuICBwcm9qZWN0OiBQcm9qZWN0LFxuICBidWlsZDogQnVpbGQsXG4pOiBEZXBsb3ltZW50U3RhdHVzIHtcbiAgY29uc3QgaXNFcnJvciA9IGRlcGxveW1lbnRFcnJvcihidWlsZCkgIT09IHVuZGVmaW5lZDtcbiAgY29uc3QgaXNQZW5kaW5nID0gIWlzRXJyb3IgJiZcbiAgICAoYnVpbGQuZGVwbG95bWVudCA9PT0gbnVsbCB8fFxuICAgICAgYnVpbGQuZGVwbG95bWVudC5kb21haW5NYXBwaW5ncy5sZW5ndGggPT09IDApO1xuICByZXR1cm4gaXNFcnJvclxuICAgID8gXCJGYWlsZWRcIlxuICAgIDogaXNQZW5kaW5nXG4gICAgPyBcIlBlbmRpbmdcIlxuICAgIDogaXNDdXJyZW50UHJvZChwcm9qZWN0LCBidWlsZClcbiAgICA/IFwiUHJvZHVjdGlvblwiXG4gICAgOiBcIlByZXZpZXdcIjtcbn1cblxuZnVuY3Rpb24gaXNSZWFkeShzdGF0dXM6IERlcGxveW1lbnRTdGF0dXMpOiBib29sZWFuIHtcbiAgcmV0dXJuIFtcIlByb2R1Y3Rpb25cIiwgXCJQcmV2aWV3XCJdLmluY2x1ZGVzKHN0YXR1cyk7XG59XG5cbmZ1bmN0aW9uIGRlcGxveW1lbnREYXRhYmFzZShcbiAgZGF0YWJhc2VzOiBEYXRhYmFzZVtdLFxuICBidWlsZDogQnVpbGQsXG4pOiBEYXRhYmFzZSB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiBkYXRhYmFzZXMuZmluZCgoZGIpID0+XG4gICAgZGIuZGF0YWJhc2VJZCA9PT0gYnVpbGQuZGVwbG95bWVudD8ua3ZEYXRhYmFzZXNbXCJkZWZhdWx0XCJdXG4gICk7XG59XG5cbmZ1bmN0aW9uIGRlcGxveW1lbnRMb2NhbGVEYXRlKGJ1aWxkOiBCdWlsZCk6IHN0cmluZyB7XG4gIHJldHVybiBuZXcgRGF0ZShidWlsZC5jcmVhdGVkQXQpLnRvTG9jYWxlU3RyaW5nKG5hdmlnYXRvci5sYW5ndWFnZSwge1xuICAgIHRpbWVab25lTmFtZTogXCJzaG9ydFwiLFxuICB9KTtcbn1cblxuZnVuY3Rpb24gZGVwbG95bWVudFJlbGF0aXZlRGF0ZShidWlsZDogQnVpbGQpOiBzdHJpbmcge1xuICBjb25zdCBjcmVhdGVkQXQgPSBuZXcgRGF0ZShidWlsZC5jcmVhdGVkQXQpO1xuICByZXR1cm4gcmVuZGVyVGltZURlbHRhKG5ldyBEYXRlKCkuZ2V0VGltZSgpIC0gY3JlYXRlZEF0LmdldFRpbWUoKSk7XG59XG5cbmZ1bmN0aW9uIGRlcGxveW1lbnRFbnRyeXBvaW50KGJ1aWxkOiBCdWlsZCk6IHN0cmluZyB7XG4gIHJldHVybiBidWlsZC5kZXBsb3ltZW50XG4gICAgPyBidWlsZC5kZXBsb3ltZW50LnVybC5zdGFydHNXaXRoKFwiaHR0cHM6Ly9cIilcbiAgICAgID8gYnVpbGQuZGVwbG95bWVudC51cmxcbiAgICAgIDogZnJvbUZpbGVVcmwoYnVpbGQuZGVwbG95bWVudC51cmwpLnJlcGxhY2UoXCIvc3JjL1wiLCBcIlwiKVxuICAgIDogXCJuL2FcIjtcbn1cblxuZnVuY3Rpb24gZGVwbG95bWVudERhdGFiYXNlRW52KFxuICBwcm9qZWN0OiBQcm9qZWN0LFxuICBkYXRhYmFzZTogRGF0YWJhc2UsXG4pOiBEYXRhYmFzZUVudiB7XG4gIHJldHVybiBwcm9qZWN0LmdpdCAmJiBwcm9qZWN0LmdpdC5wcm9kdWN0aW9uQnJhbmNoICE9PSBkYXRhYmFzZSEuYnJhbmNoXG4gICAgPyBcIlByZXZpZXdcIlxuICAgIDogXCJQcm9kdWN0aW9uXCI7XG59XG5cbmZ1bmN0aW9uIHJlbmRlclRhYmxlKHRhYmxlOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+W10pIHtcbiAgY29uc3QgaGVhZGVycyA9IFtdO1xuICBmb3IgKGNvbnN0IHJvdyBvZiB0YWJsZSkge1xuICAgIGZvciAoY29uc3QgW2ksIGtleV0gb2YgT2JqZWN0LmtleXMocm93KS5lbnRyaWVzKCkpIHtcbiAgICAgIGhlYWRlcnNbaV0gPSBrZXk7XG4gICAgfVxuICB9XG4gIGNvbnN0IHdpZHRoczogbnVtYmVyW10gPSBbXTtcbiAgZm9yIChjb25zdCByb3dEYXRhIG9mIHRhYmxlKSB7XG4gICAgZm9yIChjb25zdCBbaSwgdmFsdWVdIG9mIE9iamVjdC52YWx1ZXMocm93RGF0YSkuZW50cmllcygpKSB7XG4gICAgICB3aWR0aHNbaV0gPSBNYXRoLm1heChcbiAgICAgICAgd2lkdGhzW2ldID8/IDAsXG4gICAgICAgIHN0cmlwQW5zaUNvZGUodmFsdWUpLmxlbmd0aCxcbiAgICAgICAgaGVhZGVyc1tpXS5sZW5ndGgsXG4gICAgICApO1xuICAgICAgd2lkdGhzW2ldID0gd2lkdGhzW2ldICsgd2lkdGhzW2ldICUgMjtcbiAgICB9XG4gIH1cbiAgY29uc3QgaGVhZGVyUm93ID0gaGVhZGVycy5tYXAoKGhlYWRlciwgaSkgPT4ge1xuICAgIGNvbnN0IHBhZCA9IFwiIFwiLnJlcGVhdChcbiAgICAgIE1hdGgubWF4KHdpZHRoc1tpXSAtIHN0cmlwQW5zaUNvZGUoaGVhZGVyKS5sZW5ndGgsIDApIC8gMixcbiAgICApO1xuICAgIHJldHVybiBgJHtwYWR9JHtoZWFkZXJ9JHtwYWR9YC5wYWRFbmQod2lkdGhzW2ldLCBcIiBcIik7XG4gIH0pLmpvaW4oXCIgXFx1MjUwMiBcIik7XG4gIGNvbnN0IGRpdmlzb3IgPSBcIlxcdTI1MDBcIi5yZXBlYXQoXG4gICAgd2lkdGhzLnJlZHVjZSgocHJldiwgbmV4dCkgPT4gcHJldiArIG5leHQsIDApICsgKGhlYWRlcnMubGVuZ3RoIC0gMSkgKiAzLFxuICApO1xuICBjb25zb2xlLmxvZyhgXFx1MjUwY1xcdTI1MDAke2Rpdmlzb3J9XFx1MjUwMFxcdTI1MTBgKTtcbiAgY29uc29sZS5sb2coYFxcdTI1MDIgJHtoZWFkZXJSb3d9IFxcdTI1MDJgKTtcbiAgY29uc29sZS5sb2coYFxcdTI1MWNcXHUyNTAwJHtkaXZpc29yfVxcdTI1MDBcXHUyNTI0YCk7XG4gIGZvciAoY29uc3Qgcm93RGF0YSBvZiB0YWJsZSkge1xuICAgIGNvbnN0IHJvdyA9IEFycmF5LmZyb20oT2JqZWN0LnZhbHVlcyhyb3dEYXRhKS5lbnRyaWVzKCksIChbaSwgY2VsbF0pID0+IHtcbiAgICAgIGNvbnN0IHBhZCA9IFwiIFwiLnJlcGVhdCh3aWR0aHNbaV0gLSBzdHJpcEFuc2lDb2RlKGNlbGwpLmxlbmd0aCk7XG4gICAgICByZXR1cm4gYCR7Y2VsbH0ke3BhZH1gO1xuICAgIH0pLmpvaW4oXCIgXFx1MjUwMiBcIik7XG4gICAgY29uc29sZS5sb2coYFxcdTI1MDIgJHtyb3d9IFxcdTI1MDJgKTtcbiAgfVxuICBjb25zb2xlLmxvZyhgXFx1MjUxNFxcdTI1MDAke2Rpdmlzb3J9XFx1MjUwMFxcdTI1MThgKTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZURlcGxveW1lbnRJZChcbiAgYXJnczogQXJncyxcbiAgYXBpOiBBUEksXG4pOiBQcm9taXNlPFxuICBbRGVwbG95bWVudElkLCBQcm9qZWN0SWQgfCB1bmRlZmluZWQsIEJ1aWxkIHwgdW5kZWZpbmVkLCBQcm9qZWN0IHwgdW5kZWZpbmVkXVxuPiB7XG4gIGNvbnN0IGRlcGxveW1lbnRJZEFyZyA9IGFyZ3MuXy5zaGlmdCgpPy50b1N0cmluZygpIHx8IGFyZ3MuaWQ7XG4gIC8vIElnbm9yZSAtLXByb2plY3QgaWYgdXNlciBhbHNvIHByb3ZpZGVkIC0taWRcbiAgY29uc3QgcHJvamVjdElkQXJnID0gZGVwbG95bWVudElkQXJnID8gdW5kZWZpbmVkIDogYXJncy5wcm9qZWN0O1xuXG4gIGxldCBkZXBsb3ltZW50SWQsXG4gICAgcHJvamVjdElkOiBzdHJpbmcgfCB1bmRlZmluZWQsXG4gICAgYnVpbGQ6IEJ1aWxkIHwgdW5kZWZpbmVkLFxuICAgIHByb2plY3Q6IFByb2plY3QgfCB1bmRlZmluZWQ7XG5cbiAgaWYgKGRlcGxveW1lbnRJZEFyZykge1xuICAgIGRlcGxveW1lbnRJZCA9IGRlcGxveW1lbnRJZEFyZztcbiAgfSBlbHNlIHtcbiAgICAvLyBEZWZhdWx0IHRvIHNob3dpbmcgdGhlIHByb2R1Y3Rpb24gZGVwbG95bWVudCBvZiB0aGUgcHJvamVjdCBvciB0aGUgbGFzdFxuICAgIGlmICghcHJvamVjdElkQXJnKSB7XG4gICAgICBlcnJvcihcbiAgICAgICAgXCJObyBkZXBsb3ltZW50IG9yIHByb2plY3Qgc3BlY2lmaWVkLiBVc2UgLS1pZCA8ZGVwbG95bWVudC1pZD4gb3IgLS1wcm9qZWN0IDxwcm9qZWN0LW5hbWU+XCIsXG4gICAgICApO1xuICAgIH1cbiAgICBwcm9qZWN0SWQgPSBwcm9qZWN0SWRBcmc7XG5cbiAgICBpZiAoYXJncy5sYXN0KSB7XG4gICAgICBjb25zdCBzcGlubmVyID0gd2FpdChcbiAgICAgICAgYFNlYXJjaGluZyB0aGUgbGFzdCBkZXBsb3ltZW50IG9mIHByb2plY3QgJyR7cHJvamVjdElkfScuLi5gLFxuICAgICAgKS5zdGFydCgpO1xuICAgICAgY29uc3QgYnVpbGRzUGFnZSA9IGF3YWl0IGFwaS5saXN0RGVwbG95bWVudHMocHJvamVjdElkLCAwLCAxKTtcbiAgICAgIGlmICghYnVpbGRzUGFnZSkge1xuICAgICAgICBzcGlubmVyLmZhaWwoXG4gICAgICAgICAgYFRoZSBwcm9qZWN0ICcke3Byb2plY3RJZH0nIGRvZXMgbm90IGV4aXN0LCBvciB5b3UgZG9uJ3QgaGF2ZSBhY2Nlc3MgdG8gaXRgLFxuICAgICAgICApO1xuICAgICAgICByZXR1cm4gRGVuby5leGl0KDEpO1xuICAgICAgfVxuICAgICAgaWYgKGJ1aWxkc1BhZ2UubGlzdC5sZW5ndGggPT09IDApIHtcbiAgICAgICAgc3Bpbm5lci5mYWlsKFxuICAgICAgICAgIGBUaGUgcHJvamVjdCAnJHtwcm9qZWN0SWR9JyBkb2VzIG5vdCBoYXZlIGFueSBkZXBsb3ltZW50IHlldGAsXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybiBEZW5vLmV4aXQoMSk7XG4gICAgICB9XG4gICAgICBkZXBsb3ltZW50SWQgPSBidWlsZHNQYWdlLmxpc3RbMF0uZGVwbG95bWVudElkO1xuICAgICAgc3Bpbm5lci5zdWNjZWVkKFxuICAgICAgICBgVGhlIGxhc3QgZGVwbG95bWVudCBvZiB0aGUgcHJvamVjdCAnJHtwcm9qZWN0SWR9JyBpcyAnJHtkZXBsb3ltZW50SWR9J2AsXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBzcGlubmVyID0gd2FpdChcbiAgICAgICAgYFNlYXJjaGluZyB0aGUgcHJvZHVjdGlvbiBkZXBsb3ltZW50IG9mIHByb2plY3QgJyR7cHJvamVjdElkfScuLi5gLFxuICAgICAgKS5zdGFydCgpO1xuICAgICAgY29uc3QgbWF5YmVQcm9qZWN0ID0gYXdhaXQgYXBpLmdldFByb2plY3QocHJvamVjdElkKTtcbiAgICAgIGlmICghbWF5YmVQcm9qZWN0KSB7XG4gICAgICAgIHNwaW5uZXIuZmFpbChcbiAgICAgICAgICBgVGhlIHByb2plY3QgJyR7cHJvamVjdElkfScgZG9lcyBub3QgZXhpc3QsIG9yIHlvdSBkb24ndCBoYXZlIGFjY2VzcyB0byBpdGAsXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybiBEZW5vLmV4aXQoMSk7XG4gICAgICB9XG4gICAgICBwcm9qZWN0ID0gbWF5YmVQcm9qZWN0O1xuICAgICAgaWYgKCFwcm9qZWN0LnByb2R1Y3Rpb25EZXBsb3ltZW50KSB7XG4gICAgICAgIHNwaW5uZXIuZmFpbChcbiAgICAgICAgICBgUHJvamVjdCAnJHtwcm9qZWN0Lm5hbWV9JyBkb2VzIG5vdCBoYXZlIGEgcHJvZHVjdGlvbiBkZXBsb3ltZW50LiBVc2UgLS1pZCA8ZGVwbG95bWVudC1pZD4gdG8gc3BlY2lmeSB0aGUgZGVwbG95bWVudCB0byBzaG93YCxcbiAgICAgICAgKTtcbiAgICAgICAgcmV0dXJuIERlbm8uZXhpdCgxKTtcbiAgICAgIH1cbiAgICAgIGRlcGxveW1lbnRJZCA9IHByb2plY3QucHJvZHVjdGlvbkRlcGxveW1lbnQuZGVwbG95bWVudElkO1xuICAgICAgc3Bpbm5lci5zdWNjZWVkKFxuICAgICAgICBgVGhlIHByb2R1Y3Rpb24gZGVwbG95bWVudCBvZiB0aGUgcHJvamVjdCAnJHtwcm9qZWN0Lm5hbWV9JyBpcyAnJHtkZXBsb3ltZW50SWR9J2AsXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIGlmIChhcmdzLnByZXYubGVuZ3RoICE9PSAwIHx8IGFyZ3MubmV4dC5sZW5ndGggIT09IDApIHtcbiAgICAvLyBTZWFyY2ggdGhlIGRlcGxveW1lbnQgcmVsYXRpdmUgdG8gdGhlIHNwZWNpZmllZCBkZXBsb3ltZW50XG4gICAgaWYgKCFwcm9qZWN0SWQpIHtcbiAgICAgIC8vIEZldGNoIHRoZSBkZXBsb3ltZW50IHNwZWNpZmllZCB3aXRoIC0taWQsIHRvIGtub3cgb2Ygd2hpY2ggcHJvamVjdCB0byBzZWFyY2ggdGhlIHJlbGF0aXZlIGRlcGxveW1lbnRcbiAgICAgIC8vIElmIHVzZXIgZGlkbid0IHVzZSAtLWlkLCB0aGV5IG11c3QgaGF2ZSB1c2VkIC0tcHJvamVjdCwgdGh1cyB3ZSBhbHJlYWR5IGtub3cgdGhlIHByb2plY3QtaWRcbiAgICAgIGNvbnN0IHNwaW5uZXJfID0gd2FpdChgRmV0Y2hpbmcgZGVwbG95bWVudCAnJHtkZXBsb3ltZW50SWR9Jy4uLmApXG4gICAgICAgIC5zdGFydCgpO1xuICAgICAgY29uc3Qgc3BlY2lmaWVkRGVwbG95bWVudCA9IGF3YWl0IGFwaS5nZXREZXBsb3ltZW50KGRlcGxveW1lbnRJZCk7XG4gICAgICBpZiAoIXNwZWNpZmllZERlcGxveW1lbnQpIHtcbiAgICAgICAgc3Bpbm5lcl8uZmFpbChcbiAgICAgICAgICBgVGhlIGRlcGxveW1lbnQgJyR7ZGVwbG95bWVudElkfScgZG9lcyBub3QgZXhpc3QsIG9yIHlvdSBkb24ndCBoYXZlIGFjY2VzcyB0byBpdGAsXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybiBEZW5vLmV4aXQoMSk7XG4gICAgICB9XG4gICAgICBzcGlubmVyXy5zdWNjZWVkKGBEZXBsb3ltZW50ICcke2RlcGxveW1lbnRJZH0nIGZvdW5kYCk7XG4gICAgICBwcm9qZWN0SWQgPSBzcGVjaWZpZWREZXBsb3ltZW50LnByb2plY3QuaWQ7XG4gICAgfVxuICAgIGxldCByZWxhdGl2ZVBvcyA9IDA7XG4gICAgZm9yIChjb25zdCBwcmV2IG9mIGFyZ3MucHJldikge1xuICAgICAgcmVsYXRpdmVQb3MgLT0gcGFyc2VJbnQocHJldiB8fCBcIjFcIik7XG4gICAgfVxuICAgIGZvciAoY29uc3QgbmV4dCBvZiBhcmdzLm5leHQpIHtcbiAgICAgIHJlbGF0aXZlUG9zICs9IHBhcnNlSW50KG5leHQgfHwgXCIxXCIpO1xuICAgIH1cbiAgICBpZiAoTnVtYmVyLmlzTmFOKHJlbGF0aXZlUG9zKSkge1xuICAgICAgZXJyb3IoXCJWYWx1ZSBvZiAtLW5leHQgYW5kIC0tcHJldiBtdXN0IGJlIGEgbnVtYmVyXCIpO1xuICAgIH1cbiAgICBjb25zdCByZWxhdGl2ZVBvc1N0cmluZyA9IHJlbGF0aXZlUG9zLnRvTG9jYWxlU3RyaW5nKG5hdmlnYXRvci5sYW5ndWFnZSwge1xuICAgICAgc2lnbkRpc3BsYXk6IFwiZXhjZXB0WmVyb1wiLFxuICAgIH0pO1xuICAgIGNvbnN0IHNwaW5uZXIgPSB3YWl0KFxuICAgICAgYFNlYXJjaGluZyB0aGUgZGVwbG95bWVudCAke3JlbGF0aXZlUG9zU3RyaW5nfSByZWxhdGl2ZSB0byAnJHtkZXBsb3ltZW50SWR9Jy4uLmAsXG4gICAgKS5zdGFydCgpO1xuICAgIGNvbnN0IG1heWJlQnVpbGQgPSBhd2FpdCBzZWFyY2hSZWxhdGl2ZURlcGxveW1lbnQoXG4gICAgICBhcGkubGlzdEFsbERlcGxveW1lbnRzKHByb2plY3RJZCksXG4gICAgICBkZXBsb3ltZW50SWQsXG4gICAgICByZWxhdGl2ZVBvcyxcbiAgICApO1xuICAgIGlmICghbWF5YmVCdWlsZCkge1xuICAgICAgc3Bpbm5lci5mYWlsKFxuICAgICAgICBgVGhlIGRlcGxveW1lbnQgJyR7ZGVwbG95bWVudElkfScgZG9lcyBub3QgaGF2ZSBhIGRlcGxveW1lbnQgJHtyZWxhdGl2ZVBvc1N0cmluZ30gcmVsYXRpdmUgdG8gaXRgLFxuICAgICAgKTtcbiAgICAgIHJldHVybiBEZW5vLmV4aXQoMSk7XG4gICAgfVxuICAgIGJ1aWxkID0gbWF5YmVCdWlsZDtcbiAgICBzcGlubmVyLnN1Y2NlZWQoXG4gICAgICBgVGhlIGRlcGxveW1lbnQgJHtyZWxhdGl2ZVBvc1N0cmluZ30gcmVsYXRpdmUgdG8gJyR7ZGVwbG95bWVudElkfScgaXMgJyR7YnVpbGQuZGVwbG95bWVudElkfSdgLFxuICAgICk7XG4gICAgZGVwbG95bWVudElkID0gYnVpbGQuZGVwbG95bWVudElkO1xuICB9XG4gIHJldHVybiBbZGVwbG95bWVudElkLCBwcm9qZWN0SWQsIGJ1aWxkLCBwcm9qZWN0XTtcbn1cblxuZnVuY3Rpb24gcmVzb2x2ZURhdGFiYXNlKFxuICBzcGlubmVyOiBTcGlubmVyLFxuICBhcmdzOiBBcmdzLFxuICBwcm9kOiBib29sZWFuLFxuICBwcm9qZWN0OiBQcm9qZWN0LFxuICBwcm9kRGF0YWJhc2U6IERhdGFiYXNlIHwgdW5kZWZpbmVkLFxuICBwcmV2aWV3RGF0YWJhc2U6IERhdGFiYXNlIHwgdW5kZWZpbmVkLFxuKTogc3RyaW5nIHwgdW5kZWZpbmVkIHtcbiAgbGV0IGRiO1xuICBzd2l0Y2ggKGFyZ3MuZGI/LnRvTG93ZXJDYXNlKCkudHJpbSgpKSB7XG4gICAgY2FzZSBcInByb2RcIjpcbiAgICBjYXNlIFwicHJvZHVjdGlvblwiOiB7XG4gICAgICBpZiAoIXByb2REYXRhYmFzZSkge1xuICAgICAgICBzcGlubmVyLmZhaWwoXG4gICAgICAgICAgYFByb2plY3QgJyR7cHJvamVjdC5uYW1lfScgZG9lcyBub3QgaGF2ZSBhIHByb2R1Y3Rpb24gZGF0YWJhc2VgLFxuICAgICAgICApO1xuICAgICAgICByZXR1cm4gRGVuby5leGl0KDEpO1xuICAgICAgfVxuICAgICAgZGIgPSBwcm9kRGF0YWJhc2UuZGF0YWJhc2VJZDtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgICBjYXNlIFwicHJldmlld1wiOiB7XG4gICAgICBpZiAoIXByZXZpZXdEYXRhYmFzZSkge1xuICAgICAgICBzcGlubmVyLmZhaWwoXG4gICAgICAgICAgYFByb2plY3QgJyR7cHJvamVjdC5uYW1lfScgZG9lcyBub3QgaGF2ZSBhIHByZXZpZXcgZGF0YWJhc2VgLFxuICAgICAgICApO1xuICAgICAgICByZXR1cm4gRGVuby5leGl0KDEpO1xuICAgICAgfVxuICAgICAgZGIgPSBwcmV2aWV3RGF0YWJhc2UuZGF0YWJhc2VJZDtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgICBkZWZhdWx0OlxuICAgICAgZGIgPSBhcmdzLmRiO1xuICB9XG5cbiAgaWYgKCFkYikge1xuICAgIC8vIEZvciBHaXRIdWIgZGVwbG95bWVudHMsIERlcGxveSBhc3NpZ25zIHRoZSBicmFuY2ggZGF0YWJhc2UgYWxzbyBkdXJpbmcgcmVkZXBsb3ltZW50XG4gICAgLy8gVW5sZXNzIHRoZSB1c2VyIGlzIGV4cGxpY2l0IGFib3V0IHRoZSBkYiwgd2Ugd2FudCB0byBtYWludGFpbiB0aGUgaW52YXJpYW50IHN0YXR1cyA9PSBkYXRhYmFzZUVudlxuICAgIGlmIChwcm9kKSB7XG4gICAgICBkYiA9IHByb2REYXRhYmFzZT8uZGF0YWJhc2VJZDtcbiAgICB9IGVsc2Uge1xuICAgICAgZGIgPSBwcmV2aWV3RGF0YWJhc2U/LmRhdGFiYXNlSWQ7XG4gICAgfVxuICB9XG4gIHJldHVybiBkYjtcbn1cblxuZnVuY3Rpb24gZ3JlZW5Qcm9kKHM6IFwiUHJvZHVjdGlvblwiIHwgc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHMgPT09IFwiUHJvZHVjdGlvblwiID8gZ3JlZW4ocykgOiBzO1xufVxuXG50eXBlIERlcGxveW1lbnRTdGF0dXMgPSBcIkZhaWxlZFwiIHwgXCJQZW5kaW5nXCIgfCBcIlByb2R1Y3Rpb25cIiB8IFwiUHJldmlld1wiO1xudHlwZSBEYXRhYmFzZUVudiA9IFwiUHJvZHVjdGlvblwiIHwgXCJQcmV2aWV3XCI7XG50eXBlIERlcGxveW1lbnRJZCA9IHN0cmluZztcbnR5cGUgUHJvamVjdElkID0gc3RyaW5nO1xuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUNBLFNBQVMsR0FBRyxFQUFFLFFBQVEsUUFBUSxvQkFBb0I7QUFDbEQsT0FBTyxzQkFBc0IsNkJBQTZCO0FBQzFELFNBQVMsZUFBZSxRQUFRLHlCQUF5QjtBQUN6RCxTQUFTLElBQUksUUFBUSx3QkFBd0I7QUFVN0MsU0FDRSxJQUFJLEVBQ0osSUFBSSxFQUNKLFdBQVcsRUFDWCxLQUFLLEVBQ0wsT0FBTyxFQUNQLEdBQUcsRUFFSCxhQUFhLEVBQ2IsR0FBRyxFQUNILE1BQU0sUUFDRCxrQkFBa0I7QUFDekIsU0FBUyxLQUFLLFFBQVEsZ0JBQWdCO0FBQ3RDLFNBQVMsVUFBVSxRQUFRLG9CQUFvQjtBQUMvQyxTQUFTLFVBQVUsUUFBUSxzQkFBc0I7QUFDakQsU0FBUyxlQUFlLFFBQVEscUJBQXFCO0FBRXJELE1BQU0sT0FBTyxDQUFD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