import { API, APIError, endpoint } from "./../utils/api.ts";
import TokenProvisioner from "./../utils/access_token.ts";
import { wait } from "./../utils/spinner.ts";
import { bold, green, magenta, red } from "./../../deps.ts";
import { error } from "./../error.ts";
import organization from "./../utils/organization.ts";
import { renderCron } from "./../utils/crons.ts";
const help = `Manage projects in Deno Deploy

USAGE:
    deployctl projects <SUBCOMMAND> [OPTIONS]

SUBCOMMANDS:
    list               List the name of all the projects accessible by the user
    show   [NAME]      View details of a project. Specify the project using the positional argument or the --project option;
                       otherwise, it will show the details of the project specified in the config file
                       or try to guess it from the working context
    delete [NAME]      Delete a project. Specify the project in the same way as the show subcommand
    create [NAME]      Create a new project. Specify the project name in the same way as the show subcommand 
    rename [OLD] <NEW> Change the name of the project. Specify the project in the same way as the show subcommand


OPTIONS:
    -h, --help                      Prints this help information
    -p, --project=<NAME|ID>         The project selected. Can also be provided as positional argument
        --org=<ORG>                 Specify an organization. When creating a project, defaults to the user's personal organization.
                                    When listing projects, use "personal" to filter by the personal organization.
        --token=<TOKEN>             The API token to use (defaults to DENO_DEPLOY_TOKEN env var)
        --config=<PATH>             Path to the file from where to load DeployCTL config. Defaults to 'deno.json'
        --color=<auto|always|never> Enable or disable colored output. Defaults to 'auto' (colored when stdout is a tty)
        --force                     Automatically execute the command without waiting for confirmation.
`;
export default async function(args) {
  if (args.help) {
    console.log(help);
    Deno.exit(0);
  }
  const subcommand = args._.shift();
  switch(subcommand){
    case "list":
      await listProjects(args);
      break;
    case "show":
      await showProject(args);
      break;
    case "delete":
      await deleteProject(args);
      break;
    case "create":
      await createProject(args);
      break;
    case "rename":
      await renameProject(args);
      break;
    default:
      console.error(help);
      Deno.exit(1);
  }
}
async function listProjects(args) {
  const spinner = wait("Fetching organizations and projects...").start();
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  const orgs = (await api.listOrganizations()).filter((org)=>args.org ? org.name ? org.name === args.org : args.org.toLowerCase() === "personal" : true);
  const data = await Promise.all(orgs.map(async (org)=>[
      org,
      await api.listProjects(org.id)
    ]));
  spinner.succeed("Organizations and projects data ready:");
  data.sort(([_orga, projectsa], [_orgb, projectsb])=>projectsb.length - projectsa.length);
  for (const [org, projects] of data){
    if (projects.length === 0) continue;
    console.log();
    console.log(org.name && `'${bold(magenta(org.name))}' org:` || "Personal org:");
    for (const project of projects){
      console.log(`    ${green(project.name)}`);
    }
  }
}
async function showProject(args) {
  const positionalArg = args._.shift();
  if (positionalArg) {
    // Positional arguments supersedes --project flag
    args.project = positionalArg.toString();
  }
  if (!args.project) {
    error("No project specified. Use --project to specify the project of which to show the details");
  }
  const spinner = wait(`Fetching project '${args.project}'...`).start();
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  const [project, domains, buildsPage, databases, crons] = await Promise.all([
    api.getProject(args.project),
    api.getDomains(args.project),
    api.listDeployments(args.project),
    api.getProjectDatabases(args.project),
    api.getProjectCrons(args.project)
  ]).catch((err)=>{
    if (err instanceof APIError && err.code === "projectNotFound") {
      return [
        null,
        null,
        null,
        null,
        null
      ];
    }
    throw err;
  });
  if (!project || !domains || !buildsPage || !databases) {
    spinner.fail(`The project '${args.project}' does not exist, or you don't have access to it`);
    return Deno.exit(1);
  }
  const organizationName = project.organization.name ? magenta(project.organization.name) : `${magenta((await api.getOrganizationById(project.organization.id)).members[0].user.name)} [personal]`;
  spinner.succeed(`Project '${args.project}' found`);
  console.log();
  console.log(bold(project.name));
  console.log(new Array(project.name.length).fill("-").join(""));
  console.log(`Organization:\t${organizationName} (${project.organizationId})`);
  const ingressRoot = new URL(endpoint()).hostname.split(".").at(-2);
  domains.push({
    domain: `${project.name}.${ingressRoot}.dev`,
    isValidated: true
  });
  const validatedDomains = domains.filter((domain)=>domain.isValidated);
  console.log(`Domain(s):\t${validatedDomains.map((domain)=>`https://${domain.domain}`).join("\n\t\t")}`);
  console.log(`Dash URL:\t${endpoint()}/projects/${project.id}`);
  if (project.type === "playground") {
    console.log(`Playground:\t${endpoint()}/playground/${project.name}`);
  }
  if (project.git) {
    console.log(`Repository:\thttps://github.com/${project.git.repository.owner}/${project.git.repository.name}`);
  }
  if (databases.length > 0) {
    console.log(`Databases:\t${databases.map((db)=>`[${db.branch}] ${db.databaseId}`).join(`\n\t\t`)}`);
  }
  if (crons && crons.length > 0) {
    console.log(`Crons:\t\t${crons.map(renderCron).join("\n\t\t")}`);
  }
  if (buildsPage.list.length > 0) {
    console.log(`Deployments:${buildsPage.list.map((build, i)=>`${i !== 0 && i % 5 === 0 ? "\n\t\t" : "\t"}${build.deployment ? project.productionDeployment?.deployment?.id === build.deployment.id ? `${magenta(build.deployment.id)}*` : build.deployment.id : `${red("✖")} (failed)`}`).join("")}`);
  }
}
async function deleteProject(args) {
  const positionalArg = args._.shift();
  if (positionalArg) {
    // Positional arguments supersedes --project flag
    args.project = positionalArg.toString();
  }
  if (!args.project) {
    error("No project specified. Use --project to specify the project to delete");
  }
  const fetchSpinner = wait(`Fetching project '${args.project}' details...`).start();
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  const project = await api.getProject(args.project);
  if (!project) {
    fetchSpinner.fail(`Project '${args.project}' not found, or you don't have access to it`);
    return Deno.exit(1);
  }
  fetchSpinner.succeed(`Project '${project.name}' (${project.id}) found`);
  const confirmation = args.force ? true : confirm(`${magenta("?")} Are you sure you want to delete the project '${project.name}'?`);
  if (!confirmation) {
    wait("").fail("Delete canceled");
    return;
  }
  const spinner = wait(`Deleting project '${args.project}'...`).start();
  const deleted = await api.deleteProject(args.project);
  if (deleted) {
    spinner.succeed(`Project '${args.project}' deleted successfully`);
  } else {
    spinner.fail(`Project '${args.project}' not found, or you don't have access to it`);
  }
}
async function createProject(args) {
  const positionalArg = args._.shift();
  if (positionalArg) {
    // Positional arguments supersedes --project flag
    args.project = positionalArg.toString();
  }
  if (!args.project) {
    error("No project specified. Use --project to specify the project to create");
  }
  const spinner = wait(`Creating project '${args.project}'...`).start();
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  const org = args.org ? await organization.getByNameOrCreate(api, args.org) : null;
  try {
    await api.createProject(args.project, org?.id);
    spinner.succeed(`Project '${args.project}' created successfully ${org ? `in organization '${org.name}'` : ""}`);
  } catch (error) {
    spinner.fail(`Cannot create the project '${args.project}': ${error.message}`);
  }
}
async function renameProject(args) {
  let currentId = args._.shift()?.toString();
  let newName = args._.shift()?.toString();
  if (currentId && !newName) {
    // Only required positional argument is the new name
    newName = currentId;
    currentId = undefined;
  }
  if (currentId) {
    // Positional arguments supersedes --project flag
    args.project = currentId;
  }
  if (!args.project) {
    error("no project specified. Use --project to specify the project to rename");
  }
  const fetchSpinner = wait(`Fetching project '${args.project}' details...`).start();
  const api = args.token ? API.fromToken(args.token) : API.withTokenProvisioner(TokenProvisioner);
  const project = await api.getProject(args.project);
  if (!project) {
    fetchSpinner.fail(`Project ${args.project} not found, or you don't have access to it`);
    return Deno.exit(1);
  }
  const currentName = project.name;
  fetchSpinner.succeed(`Project '${currentName}' (${project.id}) found`);
  if (!newName) {
    newName = prompt(`${magenta("?")} New name for project '${currentName}':`);
  }
  if (!newName) {
    error("project name cannot be empty");
  }
  const spinner = wait(`Renaming project '${currentName}' to '${newName}'...`).start();
  try {
    await api.renameProject(args.project, newName);
    spinner.succeed(`Project '${currentName}' renamed to '${newName}'`);
  } catch (error) {
    spinner.fail(`Cannot rename the project '${currentName}' to '${newName}': ${error.message}`);
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3N1YmNvbW1hbmRzL3Byb2plY3RzLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IEFyZ3MgfSBmcm9tIFwiLi8uLi9hcmdzLnRzXCI7XG5pbXBvcnQgeyBBUEksIEFQSUVycm9yLCBlbmRwb2ludCB9IGZyb20gXCIuLy4uL3V0aWxzL2FwaS50c1wiO1xuaW1wb3J0IFRva2VuUHJvdmlzaW9uZXIgZnJvbSBcIi4vLi4vdXRpbHMvYWNjZXNzX3Rva2VuLnRzXCI7XG5pbXBvcnQgeyB3YWl0IH0gZnJvbSBcIi4vLi4vdXRpbHMvc3Bpbm5lci50c1wiO1xuaW1wb3J0IHsgT3JnYW5pemF0aW9uLCBQcm9qZWN0IH0gZnJvbSBcIi4vLi4vdXRpbHMvYXBpX3R5cGVzLnRzXCI7XG5pbXBvcnQgeyBib2xkLCBncmVlbiwgbWFnZW50YSwgcmVkIH0gZnJvbSBcIi4vLi4vLi4vZGVwcy50c1wiO1xuaW1wb3J0IHsgZXJyb3IgfSBmcm9tIFwiLi8uLi9lcnJvci50c1wiO1xuaW1wb3J0IG9yZ2FuaXphdGlvbiBmcm9tIFwiLi8uLi91dGlscy9vcmdhbml6YXRpb24udHNcIjtcbmltcG9ydCB7IHJlbmRlckNyb24gfSBmcm9tIFwiLi8uLi91dGlscy9jcm9ucy50c1wiO1xuXG5jb25zdCBoZWxwID0gYE1hbmFnZSBwcm9qZWN0cyBpbiBEZW5vIERlcGxveVxuXG5VU0FHRTpcbiAgICBkZXBsb3ljdGwgcHJvamVjdHMgPFNVQkNPTU1BTkQ+IFtPUFRJT05TXVxuXG5TVUJDT01NQU5EUzpcbiAgICBsaXN0ICAgICAgICAgICAgICAgTGlzdCB0aGUgbmFtZSBvZiBhbGwgdGhlIHByb2plY3RzIGFjY2Vzc2libGUgYnkgdGhlIHVzZXJcbiAgICBzaG93ICAgW05BTUVdICAgICAgVmlldyBkZXRhaWxzIG9mIGEgcHJvamVjdC4gU3BlY2lmeSB0aGUgcHJvamVjdCB1c2luZyB0aGUgcG9zaXRpb25hbCBhcmd1bWVudCBvciB0aGUgLS1wcm9qZWN0IG9wdGlvbjtcbiAgICAgICAgICAgICAgICAgICAgICAgb3RoZXJ3aXNlLCBpdCB3aWxsIHNob3cgdGhlIGRldGFpbHMgb2YgdGhlIHByb2plY3Qgc3BlY2lmaWVkIGluIHRoZSBjb25maWcgZmlsZVxuICAgICAgICAgICAgICAgICAgICAgICBvciB0cnkgdG8gZ3Vlc3MgaXQgZnJvbSB0aGUgd29ya2luZyBjb250ZXh0XG4gICAgZGVsZXRlIFtOQU1FXSAgICAgIERlbGV0ZSBhIHByb2plY3QuIFNwZWNpZnkgdGhlIHByb2plY3QgaW4gdGhlIHNhbWUgd2F5IGFzIHRoZSBzaG93IHN1YmNvbW1hbmRcbiAgICBjcmVhdGUgW05BTUVdICAgICAgQ3JlYXRlIGEgbmV3IHByb2plY3QuIFNwZWNpZnkgdGhlIHByb2plY3QgbmFtZSBpbiB0aGUgc2FtZSB3YXkgYXMgdGhlIHNob3cgc3ViY29tbWFuZCBcbiAgICByZW5hbWUgW09MRF0gPE5FVz4gQ2hhbmdlIHRoZSBuYW1lIG9mIHRoZSBwcm9qZWN0LiBTcGVjaWZ5IHRoZSBwcm9qZWN0IGluIHRoZSBzYW1lIHdheSBhcyB0aGUgc2hvdyBzdWJjb21tYW5kXG5cblxuT1BUSU9OUzpcbiAgICAtaCwgLS1oZWxwICAgICAgICAgICAgICAgICAgICAgIFByaW50cyB0aGlzIGhlbHAgaW5mb3JtYXRpb25cbiAgICAtcCwgLS1wcm9qZWN0PTxOQU1FfElEPiAgICAgICAgIFRoZSBwcm9qZWN0IHNlbGVjdGVkLiBDYW4gYWxzbyBiZSBwcm92aWRlZCBhcyBwb3NpdGlvbmFsIGFyZ3VtZW50XG4gICAgICAgIC0tb3JnPTxPUkc+ICAgICAgICAgICAgICAgICBTcGVjaWZ5IGFuIG9yZ2FuaXphdGlvbi4gV2hlbiBjcmVhdGluZyBhIHByb2plY3QsIGRlZmF1bHRzIHRvIHRoZSB1c2VyJ3MgcGVyc29uYWwgb3JnYW5pemF0aW9uLlxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgV2hlbiBsaXN0aW5nIHByb2plY3RzLCB1c2UgXCJwZXJzb25hbFwiIHRvIGZpbHRlciBieSB0aGUgcGVyc29uYWwgb3JnYW5pemF0aW9uLlxuICAgICAgICAtLXRva2VuPTxUT0tFTj4gICAgICAgICAgICAgVGhlIEFQSSB0b2tlbiB0byB1c2UgKGRlZmF1bHRzIHRvIERFTk9fREVQTE9ZX1RPS0VOIGVudiB2YXIpXG4gICAgICAgIC0tY29uZmlnPTxQQVRIPiAgICAgICAgICAgICBQYXRoIHRvIHRoZSBmaWxlIGZyb20gd2hlcmUgdG8gbG9hZCBEZXBsb3lDVEwgY29uZmlnLiBEZWZhdWx0cyB0byAnZGVuby5qc29uJ1xuICAgICAgICAtLWNvbG9yPTxhdXRvfGFsd2F5c3xuZXZlcj4gRW5hYmxlIG9yIGRpc2FibGUgY29sb3JlZCBvdXRwdXQuIERlZmF1bHRzIHRvICdhdXRvJyAoY29sb3JlZCB3aGVuIHN0ZG91dCBpcyBhIHR0eSlcbiAgICAgICAgLS1mb3JjZSAgICAgICAgICAgICAgICAgICAgIEF1dG9tYXRpY2FsbHkgZXhlY3V0ZSB0aGUgY29tbWFuZCB3aXRob3V0IHdhaXRpbmcgZm9yIGNvbmZpcm1hdGlvbi5cbmA7XG5cbmV4cG9ydCBkZWZhdWx0IGFzeW5jIGZ1bmN0aW9uIChhcmdzOiBBcmdzKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChhcmdzLmhlbHApIHtcbiAgICBjb25zb2xlLmxvZyhoZWxwKTtcbiAgICBEZW5vLmV4aXQoMCk7XG4gIH1cbiAgY29uc3Qgc3ViY29tbWFuZCA9IGFyZ3MuXy5zaGlmdCgpO1xuICBzd2l0Y2ggKHN1YmNvbW1hbmQpIHtcbiAgICBjYXNlIFwibGlzdFwiOlxuICAgICAgYXdhaXQgbGlzdFByb2plY3RzKGFyZ3MpO1xuICAgICAgYnJlYWs7XG4gICAgY2FzZSBcInNob3dcIjpcbiAgICAgIGF3YWl0IHNob3dQcm9qZWN0KGFyZ3MpO1xuICAgICAgYnJlYWs7XG4gICAgY2FzZSBcImRlbGV0ZVwiOlxuICAgICAgYXdhaXQgZGVsZXRlUHJvamVjdChhcmdzKTtcbiAgICAgIGJyZWFrO1xuICAgIGNhc2UgXCJjcmVhdGVcIjpcbiAgICAgIGF3YWl0IGNyZWF0ZVByb2plY3QoYXJncyk7XG4gICAgICBicmVhaztcbiAgICBjYXNlIFwicmVuYW1lXCI6XG4gICAgICBhd2FpdCByZW5hbWVQcm9qZWN0KGFyZ3MpO1xuICAgICAgYnJlYWs7XG4gICAgZGVmYXVsdDpcbiAgICAgIGNvbnNvbGUuZXJyb3IoaGVscCk7XG4gICAgICBEZW5vLmV4aXQoMSk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gbGlzdFByb2plY3RzKGFyZ3M6IEFyZ3MpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3Bpbm5lciA9IHdhaXQoXCJGZXRjaGluZyBvcmdhbml6YXRpb25zIGFuZCBwcm9qZWN0cy4uLlwiKS5zdGFydCgpO1xuICBjb25zdCBhcGkgPSBhcmdzLnRva2VuXG4gICAgPyBBUEkuZnJvbVRva2VuKGFyZ3MudG9rZW4pXG4gICAgOiBBUEkud2l0aFRva2VuUHJvdmlzaW9uZXIoVG9rZW5Qcm92aXNpb25lcik7XG4gIGNvbnN0IG9yZ3MgPSAoYXdhaXQgYXBpLmxpc3RPcmdhbml6YXRpb25zKCkpLmZpbHRlcigob3JnKSA9PlxuICAgIGFyZ3Mub3JnXG4gICAgICA/IChvcmcubmFtZVxuICAgICAgICA/IG9yZy5uYW1lID09PSBhcmdzLm9yZ1xuICAgICAgICA6IGFyZ3Mub3JnLnRvTG93ZXJDYXNlKCkgPT09IFwicGVyc29uYWxcIilcbiAgICAgIDogdHJ1ZVxuICApO1xuICBjb25zdCBkYXRhOiBbT3JnYW5pemF0aW9uLCBQcm9qZWN0W11dW10gPSBhd2FpdCBQcm9taXNlLmFsbChcbiAgICBvcmdzLm1hcChhc3luYyAob3JnKSA9PiBbb3JnLCBhd2FpdCBhcGkubGlzdFByb2plY3RzKG9yZy5pZCldKSxcbiAgKTtcbiAgc3Bpbm5lci5zdWNjZWVkKFwiT3JnYW5pemF0aW9ucyBhbmQgcHJvamVjdHMgZGF0YSByZWFkeTpcIik7XG4gIGRhdGEuc29ydCgoW19vcmdhLCBwcm9qZWN0c2FdLCBbX29yZ2IsIHByb2plY3RzYl0pID0+XG4gICAgcHJvamVjdHNiLmxlbmd0aCAtIHByb2plY3RzYS5sZW5ndGhcbiAgKTtcbiAgZm9yIChjb25zdCBbb3JnLCBwcm9qZWN0c10gb2YgZGF0YSkge1xuICAgIGlmIChwcm9qZWN0cy5sZW5ndGggPT09IDApIGNvbnRpbnVlO1xuICAgIGNvbnNvbGUubG9nKCk7XG4gICAgY29uc29sZS5sb2coXG4gICAgICBvcmcubmFtZSAmJiBgJyR7Ym9sZChtYWdlbnRhKG9yZy5uYW1lKSl9JyBvcmc6YCB8fCBcIlBlcnNvbmFsIG9yZzpcIixcbiAgICApO1xuICAgIGZvciAoY29uc3QgcHJvamVjdCBvZiBwcm9qZWN0cykge1xuICAgICAgY29uc29sZS5sb2coYCAgICAke2dyZWVuKHByb2plY3QubmFtZSl9YCk7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHNob3dQcm9qZWN0KGFyZ3M6IEFyZ3MpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgcG9zaXRpb25hbEFyZyA9IGFyZ3MuXy5zaGlmdCgpO1xuICBpZiAocG9zaXRpb25hbEFyZykge1xuICAgIC8vIFBvc2l0aW9uYWwgYXJndW1lbnRzIHN1cGVyc2VkZXMgLS1wcm9qZWN0IGZsYWdcbiAgICBhcmdzLnByb2plY3QgPSBwb3NpdGlvbmFsQXJnLnRvU3RyaW5nKCk7XG4gIH1cbiAgaWYgKCFhcmdzLnByb2plY3QpIHtcbiAgICBlcnJvcihcbiAgICAgIFwiTm8gcHJvamVjdCBzcGVjaWZpZWQuIFVzZSAtLXByb2plY3QgdG8gc3BlY2lmeSB0aGUgcHJvamVjdCBvZiB3aGljaCB0byBzaG93IHRoZSBkZXRhaWxzXCIsXG4gICAgKTtcbiAgfVxuICBjb25zdCBzcGlubmVyID0gd2FpdChgRmV0Y2hpbmcgcHJvamVjdCAnJHthcmdzLnByb2plY3R9Jy4uLmApLnN0YXJ0KCk7XG4gIGNvbnN0IGFwaSA9IGFyZ3MudG9rZW5cbiAgICA/IEFQSS5mcm9tVG9rZW4oYXJncy50b2tlbilcbiAgICA6IEFQSS53aXRoVG9rZW5Qcm92aXNpb25lcihUb2tlblByb3Zpc2lvbmVyKTtcbiAgY29uc3QgW3Byb2plY3QsIGRvbWFpbnMsIGJ1aWxkc1BhZ2UsIGRhdGFiYXNlcywgY3JvbnNdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgIGFwaS5nZXRQcm9qZWN0KGFyZ3MucHJvamVjdCksXG4gICAgYXBpLmdldERvbWFpbnMoYXJncy5wcm9qZWN0KSxcbiAgICBhcGkubGlzdERlcGxveW1lbnRzKGFyZ3MucHJvamVjdCksXG4gICAgYXBpLmdldFByb2plY3REYXRhYmFzZXMoYXJncy5wcm9qZWN0KSxcbiAgICBhcGkuZ2V0UHJvamVjdENyb25zKGFyZ3MucHJvamVjdCksXG4gIF0pLmNhdGNoKChlcnIpID0+IHtcbiAgICBpZiAoZXJyIGluc3RhbmNlb2YgQVBJRXJyb3IgJiYgZXJyLmNvZGUgPT09IFwicHJvamVjdE5vdEZvdW5kXCIpIHtcbiAgICAgIHJldHVybiBbbnVsbCwgbnVsbCwgbnVsbCwgbnVsbCwgbnVsbF07XG4gICAgfVxuICAgIHRocm93IGVycjtcbiAgfSk7XG5cbiAgaWYgKCFwcm9qZWN0IHx8ICFkb21haW5zIHx8ICFidWlsZHNQYWdlIHx8ICFkYXRhYmFzZXMpIHtcbiAgICBzcGlubmVyLmZhaWwoXG4gICAgICBgVGhlIHByb2plY3QgJyR7YXJncy5wcm9qZWN0fScgZG9lcyBub3QgZXhpc3QsIG9yIHlvdSBkb24ndCBoYXZlIGFjY2VzcyB0byBpdGAsXG4gICAgKTtcbiAgICByZXR1cm4gRGVuby5leGl0KDEpO1xuICB9XG4gIGNvbnN0IG9yZ2FuaXphdGlvbk5hbWUgPSBwcm9qZWN0Lm9yZ2FuaXphdGlvbi5uYW1lXG4gICAgPyBtYWdlbnRhKHByb2plY3Qub3JnYW5pemF0aW9uLm5hbWUpXG4gICAgOiBgJHtcbiAgICAgIG1hZ2VudGEoXG4gICAgICAgIChhd2FpdCBhcGkuZ2V0T3JnYW5pemF0aW9uQnlJZChwcm9qZWN0Lm9yZ2FuaXphdGlvbi5pZCkpLm1lbWJlcnNbMF1cbiAgICAgICAgICAudXNlclxuICAgICAgICAgIC5uYW1lLFxuICAgICAgKVxuICAgIH0gW3BlcnNvbmFsXWA7XG4gIHNwaW5uZXIuc3VjY2VlZChgUHJvamVjdCAnJHthcmdzLnByb2plY3R9JyBmb3VuZGApO1xuICBjb25zb2xlLmxvZygpO1xuICBjb25zb2xlLmxvZyhib2xkKHByb2plY3QubmFtZSkpO1xuICBjb25zb2xlLmxvZyhuZXcgQXJyYXkocHJvamVjdC5uYW1lLmxlbmd0aCkuZmlsbChcIi1cIikuam9pbihcIlwiKSk7XG4gIGNvbnNvbGUubG9nKGBPcmdhbml6YXRpb246XFx0JHtvcmdhbml6YXRpb25OYW1lfSAoJHtwcm9qZWN0Lm9yZ2FuaXphdGlvbklkfSlgKTtcbiAgY29uc3QgaW5ncmVzc1Jvb3QgPSBuZXcgVVJMKGVuZHBvaW50KCkpLmhvc3RuYW1lLnNwbGl0KFwiLlwiKS5hdCgtMik7XG4gIGRvbWFpbnMucHVzaCh7XG4gICAgZG9tYWluOiBgJHtwcm9qZWN0Lm5hbWV9LiR7aW5ncmVzc1Jvb3R9LmRldmAsXG4gICAgaXNWYWxpZGF0ZWQ6IHRydWUsXG4gIH0pO1xuICBjb25zdCB2YWxpZGF0ZWREb21haW5zID0gZG9tYWlucy5maWx0ZXIoKGRvbWFpbikgPT4gZG9tYWluLmlzVmFsaWRhdGVkKTtcbiAgY29uc29sZS5sb2coXG4gICAgYERvbWFpbihzKTpcXHQke1xuICAgICAgdmFsaWRhdGVkRG9tYWlucy5tYXAoKGRvbWFpbikgPT4gYGh0dHBzOi8vJHtkb21haW4uZG9tYWlufWApLmpvaW4oXG4gICAgICAgIFwiXFxuXFx0XFx0XCIsXG4gICAgICApXG4gICAgfWAsXG4gICk7XG4gIGNvbnNvbGUubG9nKGBEYXNoIFVSTDpcXHQke2VuZHBvaW50KCl9L3Byb2plY3RzLyR7cHJvamVjdC5pZH1gKTtcbiAgaWYgKHByb2plY3QudHlwZSA9PT0gXCJwbGF5Z3JvdW5kXCIpIHtcbiAgICBjb25zb2xlLmxvZyhgUGxheWdyb3VuZDpcXHQke2VuZHBvaW50KCl9L3BsYXlncm91bmQvJHtwcm9qZWN0Lm5hbWV9YCk7XG4gIH1cbiAgaWYgKHByb2plY3QuZ2l0KSB7XG4gICAgY29uc29sZS5sb2coXG4gICAgICBgUmVwb3NpdG9yeTpcXHRodHRwczovL2dpdGh1Yi5jb20vJHtwcm9qZWN0LmdpdC5yZXBvc2l0b3J5Lm93bmVyfS8ke3Byb2plY3QuZ2l0LnJlcG9zaXRvcnkubmFtZX1gLFxuICAgICk7XG4gIH1cbiAgaWYgKGRhdGFiYXNlcy5sZW5ndGggPiAwKSB7XG4gICAgY29uc29sZS5sb2coXG4gICAgICBgRGF0YWJhc2VzOlxcdCR7XG4gICAgICAgIGRhdGFiYXNlcy5tYXAoKGRiKSA9PiBgWyR7ZGIuYnJhbmNofV0gJHtkYi5kYXRhYmFzZUlkfWApLmpvaW4oYFxcblxcdFxcdGApXG4gICAgICB9YCxcbiAgICApO1xuICB9XG4gIGlmIChjcm9ucyAmJiBjcm9ucy5sZW5ndGggPiAwKSB7XG4gICAgY29uc29sZS5sb2coXG4gICAgICBgQ3JvbnM6XFx0XFx0JHtjcm9ucy5tYXAocmVuZGVyQ3Jvbikuam9pbihcIlxcblxcdFxcdFwiKX1gLFxuICAgICk7XG4gIH1cbiAgaWYgKGJ1aWxkc1BhZ2UubGlzdC5sZW5ndGggPiAwKSB7XG4gICAgY29uc29sZS5sb2coXG4gICAgICBgRGVwbG95bWVudHM6JHtcbiAgICAgICAgYnVpbGRzUGFnZS5saXN0Lm1hcCgoYnVpbGQsIGkpID0+XG4gICAgICAgICAgYCR7aSAhPT0gMCAmJiBpICUgNSA9PT0gMCA/IFwiXFxuXFx0XFx0XCIgOiBcIlxcdFwifSR7XG4gICAgICAgICAgICBidWlsZC5kZXBsb3ltZW50XG4gICAgICAgICAgICAgID8gcHJvamVjdC5wcm9kdWN0aW9uRGVwbG95bWVudD8uZGVwbG95bWVudD8uaWQgPT09XG4gICAgICAgICAgICAgICAgICBidWlsZC5kZXBsb3ltZW50LmlkXG4gICAgICAgICAgICAgICAgPyBgJHttYWdlbnRhKGJ1aWxkLmRlcGxveW1lbnQuaWQpfSpgXG4gICAgICAgICAgICAgICAgOiBidWlsZC5kZXBsb3ltZW50LmlkXG4gICAgICAgICAgICAgIDogYCR7cmVkKFwi4pyWXCIpfSAoZmFpbGVkKWBcbiAgICAgICAgICB9YFxuICAgICAgICApLmpvaW4oXCJcIilcbiAgICAgIH1gLFxuICAgICk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gZGVsZXRlUHJvamVjdChhcmdzOiBBcmdzKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHBvc2l0aW9uYWxBcmcgPSBhcmdzLl8uc2hpZnQoKTtcbiAgaWYgKHBvc2l0aW9uYWxBcmcpIHtcbiAgICAvLyBQb3NpdGlvbmFsIGFyZ3VtZW50cyBzdXBlcnNlZGVzIC0tcHJvamVjdCBmbGFnXG4gICAgYXJncy5wcm9qZWN0ID0gcG9zaXRpb25hbEFyZy50b1N0cmluZygpO1xuICB9XG4gIGlmICghYXJncy5wcm9qZWN0KSB7XG4gICAgZXJyb3IoXG4gICAgICBcIk5vIHByb2plY3Qgc3BlY2lmaWVkLiBVc2UgLS1wcm9qZWN0IHRvIHNwZWNpZnkgdGhlIHByb2plY3QgdG8gZGVsZXRlXCIsXG4gICAgKTtcbiAgfVxuICBjb25zdCBmZXRjaFNwaW5uZXIgPSB3YWl0KGBGZXRjaGluZyBwcm9qZWN0ICcke2FyZ3MucHJvamVjdH0nIGRldGFpbHMuLi5gKVxuICAgIC5zdGFydCgpO1xuICBjb25zdCBhcGkgPSBhcmdzLnRva2VuXG4gICAgPyBBUEkuZnJvbVRva2VuKGFyZ3MudG9rZW4pXG4gICAgOiBBUEkud2l0aFRva2VuUHJvdmlzaW9uZXIoVG9rZW5Qcm92aXNpb25lcik7XG4gIGNvbnN0IHByb2plY3QgPSBhd2FpdCBhcGkuZ2V0UHJvamVjdChhcmdzLnByb2plY3QpO1xuICBpZiAoIXByb2plY3QpIHtcbiAgICBmZXRjaFNwaW5uZXIuZmFpbChcbiAgICAgIGBQcm9qZWN0ICcke2FyZ3MucHJvamVjdH0nIG5vdCBmb3VuZCwgb3IgeW91IGRvbid0IGhhdmUgYWNjZXNzIHRvIGl0YCxcbiAgICApO1xuICAgIHJldHVybiBEZW5vLmV4aXQoMSk7XG4gIH1cbiAgZmV0Y2hTcGlubmVyLnN1Y2NlZWQoYFByb2plY3QgJyR7cHJvamVjdC5uYW1lfScgKCR7cHJvamVjdC5pZH0pIGZvdW5kYCk7XG4gIGNvbnN0IGNvbmZpcm1hdGlvbiA9IGFyZ3MuZm9yY2UgPyB0cnVlIDogY29uZmlybShcbiAgICBgJHtcbiAgICAgIG1hZ2VudGEoXCI/XCIpXG4gICAgfSBBcmUgeW91IHN1cmUgeW91IHdhbnQgdG8gZGVsZXRlIHRoZSBwcm9qZWN0ICcke3Byb2plY3QubmFtZX0nP2AsXG4gICk7XG4gIGlmICghY29uZmlybWF0aW9uKSB7XG4gICAgd2FpdChcIlwiKS5mYWlsKFwiRGVsZXRlIGNhbmNlbGVkXCIpO1xuICAgIHJldHVybjtcbiAgfVxuICBjb25zdCBzcGlubmVyID0gd2FpdChgRGVsZXRpbmcgcHJvamVjdCAnJHthcmdzLnByb2plY3R9Jy4uLmApLnN0YXJ0KCk7XG4gIGNvbnN0IGRlbGV0ZWQgPSBhd2FpdCBhcGkuZGVsZXRlUHJvamVjdChhcmdzLnByb2plY3QpO1xuICBpZiAoZGVsZXRlZCkge1xuICAgIHNwaW5uZXIuc3VjY2VlZChgUHJvamVjdCAnJHthcmdzLnByb2plY3R9JyBkZWxldGVkIHN1Y2Nlc3NmdWxseWApO1xuICB9IGVsc2Uge1xuICAgIHNwaW5uZXIuZmFpbChcbiAgICAgIGBQcm9qZWN0ICcke2FyZ3MucHJvamVjdH0nIG5vdCBmb3VuZCwgb3IgeW91IGRvbid0IGhhdmUgYWNjZXNzIHRvIGl0YCxcbiAgICApO1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGNyZWF0ZVByb2plY3QoYXJnczogQXJncyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBwb3NpdGlvbmFsQXJnID0gYXJncy5fLnNoaWZ0KCk7XG4gIGlmIChwb3NpdGlvbmFsQXJnKSB7XG4gICAgLy8gUG9zaXRpb25hbCBhcmd1bWVudHMgc3VwZXJzZWRlcyAtLXByb2plY3QgZmxhZ1xuICAgIGFyZ3MucHJvamVjdCA9IHBvc2l0aW9uYWxBcmcudG9TdHJpbmcoKTtcbiAgfVxuICBpZiAoIWFyZ3MucHJvamVjdCkge1xuICAgIGVycm9yKFxuICAgICAgXCJObyBwcm9qZWN0IHNwZWNpZmllZC4gVXNlIC0tcHJvamVjdCB0byBzcGVjaWZ5IHRoZSBwcm9qZWN0IHRvIGNyZWF0ZVwiLFxuICAgICk7XG4gIH1cbiAgY29uc3Qgc3Bpbm5lciA9IHdhaXQoYENyZWF0aW5nIHByb2plY3QgJyR7YXJncy5wcm9qZWN0fScuLi5gKS5zdGFydCgpO1xuICBjb25zdCBhcGkgPSBhcmdzLnRva2VuXG4gICAgPyBBUEkuZnJvbVRva2VuKGFyZ3MudG9rZW4pXG4gICAgOiBBUEkud2l0aFRva2VuUHJvdmlzaW9uZXIoVG9rZW5Qcm92aXNpb25lcik7XG4gIGNvbnN0IG9yZyA9IGFyZ3Mub3JnXG4gICAgPyBhd2FpdCBvcmdhbml6YXRpb24uZ2V0QnlOYW1lT3JDcmVhdGUoYXBpLCBhcmdzLm9yZylcbiAgICA6IG51bGw7XG4gIHRyeSB7XG4gICAgYXdhaXQgYXBpLmNyZWF0ZVByb2plY3QoYXJncy5wcm9qZWN0LCBvcmc/LmlkKTtcbiAgICBzcGlubmVyLnN1Y2NlZWQoXG4gICAgICBgUHJvamVjdCAnJHthcmdzLnByb2plY3R9JyBjcmVhdGVkIHN1Y2Nlc3NmdWxseSAke1xuICAgICAgICBvcmcgPyBgaW4gb3JnYW5pemF0aW9uICcke29yZy5uYW1lfSdgIDogXCJcIlxuICAgICAgfWAsXG4gICAgKTtcbiAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICBzcGlubmVyLmZhaWwoXG4gICAgICBgQ2Fubm90IGNyZWF0ZSB0aGUgcHJvamVjdCAnJHthcmdzLnByb2plY3R9JzogJHtlcnJvci5tZXNzYWdlfWAsXG4gICAgKTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiByZW5hbWVQcm9qZWN0KGFyZ3M6IEFyZ3MpOiBQcm9taXNlPHZvaWQ+IHtcbiAgbGV0IGN1cnJlbnRJZCA9IGFyZ3MuXy5zaGlmdCgpPy50b1N0cmluZygpO1xuICBsZXQgbmV3TmFtZTogc3RyaW5nIHwgbnVsbCB8IHVuZGVmaW5lZCA9IGFyZ3MuXy5zaGlmdCgpPy50b1N0cmluZygpO1xuICBpZiAoY3VycmVudElkICYmICFuZXdOYW1lKSB7XG4gICAgLy8gT25seSByZXF1aXJlZCBwb3NpdGlvbmFsIGFyZ3VtZW50IGlzIHRoZSBuZXcgbmFtZVxuICAgIG5ld05hbWUgPSBjdXJyZW50SWQ7XG4gICAgY3VycmVudElkID0gdW5kZWZpbmVkO1xuICB9XG4gIGlmIChjdXJyZW50SWQpIHtcbiAgICAvLyBQb3NpdGlvbmFsIGFyZ3VtZW50cyBzdXBlcnNlZGVzIC0tcHJvamVjdCBmbGFnXG4gICAgYXJncy5wcm9qZWN0ID0gY3VycmVudElkO1xuICB9XG4gIGlmICghYXJncy5wcm9qZWN0KSB7XG4gICAgZXJyb3IoXG4gICAgICBcIm5vIHByb2plY3Qgc3BlY2lmaWVkLiBVc2UgLS1wcm9qZWN0IHRvIHNwZWNpZnkgdGhlIHByb2plY3QgdG8gcmVuYW1lXCIsXG4gICAgKTtcbiAgfVxuICBjb25zdCBmZXRjaFNwaW5uZXIgPSB3YWl0KGBGZXRjaGluZyBwcm9qZWN0ICcke2FyZ3MucHJvamVjdH0nIGRldGFpbHMuLi5gKVxuICAgIC5zdGFydCgpO1xuICBjb25zdCBhcGkgPSBhcmdzLnRva2VuXG4gICAgPyBBUEkuZnJvbVRva2VuKGFyZ3MudG9rZW4pXG4gICAgOiBBUEkud2l0aFRva2VuUHJvdmlzaW9uZXIoVG9rZW5Qcm92aXNpb25lcik7XG4gIGNvbnN0IHByb2plY3QgPSBhd2FpdCBhcGkuZ2V0UHJvamVjdChhcmdzLnByb2plY3QpO1xuICBpZiAoIXByb2plY3QpIHtcbiAgICBmZXRjaFNwaW5uZXIuZmFpbChcbiAgICAgIGBQcm9qZWN0ICR7YXJncy5wcm9qZWN0fSBub3QgZm91bmQsIG9yIHlvdSBkb24ndCBoYXZlIGFjY2VzcyB0byBpdGAsXG4gICAgKTtcbiAgICByZXR1cm4gRGVuby5leGl0KDEpO1xuICB9XG4gIGNvbnN0IGN1cnJlbnROYW1lID0gcHJvamVjdC5uYW1lO1xuICBmZXRjaFNwaW5uZXIuc3VjY2VlZChgUHJvamVjdCAnJHtjdXJyZW50TmFtZX0nICgke3Byb2plY3QuaWR9KSBmb3VuZGApO1xuICBpZiAoIW5ld05hbWUpIHtcbiAgICBuZXdOYW1lID0gcHJvbXB0KGAke21hZ2VudGEoXCI/XCIpfSBOZXcgbmFtZSBmb3IgcHJvamVjdCAnJHtjdXJyZW50TmFtZX0nOmApO1xuICB9XG4gIGlmICghbmV3TmFtZSkge1xuICAgIGVycm9yKFwicHJvamVjdCBuYW1lIGNhbm5vdCBiZSBlbXB0eVwiKTtcbiAgfVxuICBjb25zdCBzcGlubmVyID0gd2FpdChgUmVuYW1pbmcgcHJvamVjdCAnJHtjdXJyZW50TmFtZX0nIHRvICcke25ld05hbWV9Jy4uLmApXG4gICAgLnN0YXJ0KCk7XG4gIHRyeSB7XG4gICAgYXdhaXQgYXBpLnJlbmFtZVByb2plY3QoYXJncy5wcm9qZWN0LCBuZXdOYW1lKTtcbiAgICBzcGlubmVyLnN1Y2NlZWQoYFByb2plY3QgJyR7Y3VycmVudE5hbWV9JyByZW5hbWVkIHRvICcke25ld05hbWV9J2ApO1xuICB9IGNhdGNoIChlcnJvcikge1xuICAgIHNwaW5uZXIuZmFpbChcbiAgICAgIGBDYW5ub3QgcmVuYW1lIHRoZSBwcm9qZWN0ICcke2N1cnJlbnROYW1lfScgdG8gJyR7bmV3TmFtZX0nOiAke2Vycm9yLm1lc3NhZ2V9YCxcbiAgICApO1xuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQ0EsU0FBUyxHQUFHLEVBQUUsUUFBUSxFQUFFLFFBQVEsUUFBUSxvQkFBb0I7QUFDNUQsT0FBTyxzQkFBc0IsNkJBQTZCO0FBQzFELFNBQVMsSUFBSSxRQUFRLHdCQUF3QjtBQUU3QyxTQUFTLElBQUksRUFBRSxLQUFLLEVBQUUsT0FBTyxFQUFFLEdBQUcsUUFBUSxrQkFBa0I7QUFDNUQsU0FBUyxLQUFLLFFBQVEsZ0JBQWdCO0FBQ3RDLE9BQU8sa0JBQWtCLDZCQUE2QjtBQUN0RCxTQUFTLFVBQVUsUUFBUSxzQkFBc0I7QUFFakQsTUFBTSxPQUFPLENBQUM7Ozs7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