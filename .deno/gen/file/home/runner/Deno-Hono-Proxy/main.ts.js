import { Hono } from 'hono';
import { basicAuth } from 'hono/middleware';
import { compare as comparePromise, compareSync } from "bcrypt";
const app = new Hono();
const isRunningInDenoDeploy = globalThis.Worker === undefined;
//console.log("isRunningInDenoDeploy: ", isRunningInDenoDeploy);
// https://coda.deno.dev/
const kv = isRunningInDenoDeploy ? await Deno.openKv() : await Deno.openKv("https://api.deno.com/databases/bbfca219-8f52-419c-8475-7e306f6053f9/connect");
const compare = isRunningInDenoDeploy ? (plaintext, hash)=>new Promise((res)=>res(compareSync(plaintext, hash))) : comparePromise;
// https://stackoverflow.com/a/45287523/3501074
function renameKeys(obj, newKeys) {
  const keyValues = Object.keys(obj).map((key)=>{
    const newKey = newKeys[key] || key;
    return {
      [newKey]: obj[key]
    };
  });
  return Object.assign({}, ...keyValues);
}
app.use(basicAuth({
  verifyUser: async (username, password, c)=>{
    const headers = new Headers({
      'Authorization': 'Bearer ' + Deno.env.get('TOKEN'),
      'Content-Type': 'application/json'
    });
    const searchParams = new URLSearchParams([
      [
        'query',
        'c-Ph9duv1JFF:"' + username + '"'
      ],
      [
        'useColumnNames',
        'false'
      ],
      [
        'sortBy',
        'natural'
      ],
      [
        'valueFormat',
        'simple'
      ],
      [
        'limit',
        '1000'
      ]
    ]);
    const url = new URL('apis/v1/docs/llmstt4eD5/tables/grid-oWcRi78hoq/rows', 'https://coda.io/');
    url.search = "?" + searchParams.toString();
    const response = await fetch(url, {
      headers
    });
    const { items } = await response.json();
    const auth_table_rename = {
      "c-Ph9duv1JFF": "username",
      "c-URFKBl1BQ4": "hash",
      "c-yAH-zupt5c": "email",
      "c-7cV0nwdImo": "nome",
      "c-ufki6mr186": "tabelas"
    };
    const auth = items.map((item)=>{
      const row = Object.assign(item.values, {
        id: item.id
      });
      return renameKeys(row, auth_table_rename);
    });
    //console.log(auth);
    c.set('auth', auth[0]);
    const verifyPassword = await compare(password, auth[0].hash);
    return verifyPassword;
  }
}));
app.get('/table/:table', async (c)=>{
  const auth = c.get('auth');
  //console.log(auth)
  const table = c.req.param('table');
  //const getTabela = await kv.get(["tabela", table]);
  const getTabela = JSON.parse(auth.tabelas)[table];
  console.log(getTabela);
  const pathname = "apis/v1/docs/" + getTabela.doc + "/tables/" + getTabela.table + "/rows";
  const url = new URL(pathname, 'https://coda.io/');
  const request = c.req.raw;
  const { search } = new URL(request.url);
  const searchParams = new URLSearchParams(search);
  if (!searchParams.has("useColumnNames")) {
    searchParams.append("useColumnNames", getTabela.useColumnNames);
  }
  if (!searchParams.has("sortBy")) {
    searchParams.append("sortBy", getTabela.sortBy);
  }
  if (!searchParams.has("valueFormat")) {
    searchParams.append("valueFormat", getTabela.valueFormat);
  }
  if (!searchParams.has("limit")) {
    searchParams.append("limit", getTabela.limit);
  }
  if (!searchParams.has("visibleOnly")) {
    searchParams.append("visibleOnly", getTabela.visibleOnly);
  }
  searchParams.delete("visibleOnly", "false");
  url.search = "?" + searchParams.toString();
  const headers = new Headers(request.headers);
  headers.set('Host', url.hostname);
  headers.set('Authorization', "Bearer " + getTabela.token);
  //console.debug('proxy %o', url.toString(), headers)
  let response = await fetch(url, {
    method: request.method,
    headers,
    body: request.body,
    redirect: 'manual'
  });
  let coda = await response.json();
  //console.debug('response %o', coda.items[0]);
  return c.json(coda.items.map((item)=>{
    const row = Object.assign(item.values, {
      id: item.id
    });
    return renameKeys(row, getTabela.rename);
  }));
});
const port = 3000;
Deno.serve({
  port: port
}, app.fetch);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImZpbGU6Ly8vaG9tZS9ydW5uZXIvRGVuby1Ib25vLVByb3h5L21haW4udHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgSG9ubyB9IGZyb20gJ2hvbm8nO1xuaW1wb3J0IHsgYmFzaWNBdXRoIH0gZnJvbSAnaG9uby9taWRkbGV3YXJlJztcbmltcG9ydCB7XG4gIGNvbXBhcmUgYXMgY29tcGFyZVByb21pc2UsXG4gIGNvbXBhcmVTeW5jLFxufSBmcm9tIFwiYmNyeXB0XCI7XG5cbmNvbnN0IGFwcCA9IG5ldyBIb25vKClcblxuY29uc3QgaXNSdW5uaW5nSW5EZW5vRGVwbG95ID0gKGdsb2JhbFRoaXMgYXMgYW55KS5Xb3JrZXIgPT09IHVuZGVmaW5lZDtcbi8vY29uc29sZS5sb2coXCJpc1J1bm5pbmdJbkRlbm9EZXBsb3k6IFwiLCBpc1J1bm5pbmdJbkRlbm9EZXBsb3kpO1xuXG4vLyBodHRwczovL2NvZGEuZGVuby5kZXYvXG5jb25zdCBrdiA9IGlzUnVubmluZ0luRGVub0RlcGxveSA/IGF3YWl0IERlbm8ub3Blbkt2KCkgOiBhd2FpdCBEZW5vLm9wZW5LdihcImh0dHBzOi8vYXBpLmRlbm8uY29tL2RhdGFiYXNlcy9iYmZjYTIxOS04ZjUyLTQxOWMtODQ3NS03ZTMwNmY2MDUzZjkvY29ubmVjdFwiKTtcblxuY29uc3QgY29tcGFyZTogdHlwZW9mIGNvbXBhcmVQcm9taXNlID0gaXNSdW5uaW5nSW5EZW5vRGVwbG95ID8gKHBsYWludGV4dDogc3RyaW5nLCBoYXNoOiBzdHJpbmcpID0+IG5ldyBQcm9taXNlKChyZXMpID0+IHJlcyhjb21wYXJlU3luYyhwbGFpbnRleHQsIGhhc2gpKSkgOiBjb21wYXJlUHJvbWlzZTtcblxuLy8gaHR0cHM6Ly9zdGFja292ZXJmbG93LmNvbS9hLzQ1Mjg3NTIzLzM1MDEwNzRcbmZ1bmN0aW9uIHJlbmFtZUtleXMob2JqLCBuZXdLZXlzKSB7XG4gIGNvbnN0IGtleVZhbHVlcyA9IE9iamVjdC5rZXlzKG9iaikubWFwKGtleSA9PiB7XG4gICAgY29uc3QgbmV3S2V5ID0gbmV3S2V5c1trZXldIHx8IGtleTtcbiAgICByZXR1cm4geyBbbmV3S2V5XTogb2JqW2tleV0gfTtcbiAgfSk7XG4gIHJldHVybiBPYmplY3QuYXNzaWduKHt9LCAuLi5rZXlWYWx1ZXMpO1xufVxuXG5hcHAudXNlKFxuICBiYXNpY0F1dGgoe1xuICAgIHZlcmlmeVVzZXI6IGFzeW5jICh1c2VybmFtZSwgcGFzc3dvcmQsIGMpID0+IHtcbiAgICAgIGNvbnN0IGhlYWRlcnMgPSBuZXcgSGVhZGVycyh7XG4gICAgICAgICdBdXRob3JpemF0aW9uJzogJ0JlYXJlciAnICsgRGVuby5lbnYuZ2V0KCdUT0tFTicpLFxuICAgICAgICAnQ29udGVudC1UeXBlJzogJ2FwcGxpY2F0aW9uL2pzb24nLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBzZWFyY2hQYXJhbXM9bmV3IFVSTFNlYXJjaFBhcmFtcyhbXG4gICAgICAgIFsncXVlcnknLCAnYy1QaDlkdXYxSkZGOlwiJysgdXNlcm5hbWUgKyAnXCInXSwgXG4gICAgICAgIFsndXNlQ29sdW1uTmFtZXMnLCAnZmFsc2UnXSxcbiAgICAgICAgWydzb3J0QnknLCAnbmF0dXJhbCddLFxuICAgICAgICBbJ3ZhbHVlRm9ybWF0JywgJ3NpbXBsZSddLFxuICAgICAgICBbJ2xpbWl0JywgJzEwMDAnXVxuICAgICAgXSk7XG4gICAgICBjb25zdCB1cmwgPSBuZXcgVVJMKCdhcGlzL3YxL2RvY3MvbGxtc3R0NGVENS90YWJsZXMvZ3JpZC1vV2NSaTc4aG9xL3Jvd3MnLCAnaHR0cHM6Ly9jb2RhLmlvLycpXG4gICAgICB1cmwuc2VhcmNoID0gXCI/XCIgKyBzZWFyY2hQYXJhbXMudG9TdHJpbmcoKVxuICAgICAgY29uc3QgcmVzcG9uc2UgPSBhd2FpdCBmZXRjaCh1cmwsIHtcbiAgICAgICAgaGVhZGVyc1xuICAgICAgfSlcbiAgICAgIGNvbnN0IHsgaXRlbXMgfSA9IGF3YWl0IHJlc3BvbnNlLmpzb24oKTtcbiAgICAgIGNvbnN0IGF1dGhfdGFibGVfcmVuYW1lID0ge1xuICAgICAgICBcImMtUGg5ZHV2MUpGRlwiOiBcInVzZXJuYW1lXCIsXG4gICAgICAgIFwiYy1VUkZLQmwxQlE0XCI6IFwiaGFzaFwiLFxuICAgICAgICBcImMteUFILXp1cHQ1Y1wiOiBcImVtYWlsXCIsXG4gICAgICAgIFwiYy03Y1YwbndkSW1vXCI6IFwibm9tZVwiLFxuICAgICAgICBcImMtdWZraTZtcjE4NlwiOiBcInRhYmVsYXNcIlxuICAgICAgfVxuICAgICAgY29uc3QgYXV0aCA9IGl0ZW1zLm1hcCggKGl0ZW0pID0+IHtcbiAgICAgICAgY29uc3Qgcm93ID0gT2JqZWN0LmFzc2lnbihpdGVtLnZhbHVlcywge2lkOiBpdGVtLmlkfSlcbiAgICAgICAgcmV0dXJuIHJlbmFtZUtleXMocm93LCBhdXRoX3RhYmxlX3JlbmFtZSlcbiAgICAgIH0pXG4gICAgICAvL2NvbnNvbGUubG9nKGF1dGgpO1xuICAgICAgYy5zZXQoJ2F1dGgnLCBhdXRoWzBdKTtcbiAgICAgIGNvbnN0IHZlcmlmeVBhc3N3b3JkID0gYXdhaXQgY29tcGFyZShwYXNzd29yZCwgYXV0aFswXS5oYXNoKVxuICAgICAgcmV0dXJuIHZlcmlmeVBhc3N3b3JkXG4gICAgfSxcbiAgfSlcbilcblxuYXBwLmdldCgnL3RhYmxlLzp0YWJsZScsIGFzeW5jIChjKSA9PiB7XG4gIGNvbnN0IGF1dGggPSBjLmdldCgnYXV0aCcpXG4gIC8vY29uc29sZS5sb2coYXV0aClcbiAgY29uc3QgdGFibGUgPSBjLnJlcS5wYXJhbSgndGFibGUnKVxuICAvL2NvbnN0IGdldFRhYmVsYSA9IGF3YWl0IGt2LmdldChbXCJ0YWJlbGFcIiwgdGFibGVdKTtcbiAgY29uc3QgZ2V0VGFiZWxhID0gSlNPTi5wYXJzZShhdXRoLnRhYmVsYXMpW3RhYmxlXVxuICBjb25zb2xlLmxvZyhnZXRUYWJlbGEpXG4gIGNvbnN0IHBhdGhuYW1lID0gXCJhcGlzL3YxL2RvY3MvXCIgKyBnZXRUYWJlbGEuZG9jICsgXCIvdGFibGVzL1wiICsgZ2V0VGFiZWxhLnRhYmxlICsgXCIvcm93c1wiXG4gIGNvbnN0IHVybCA9IG5ldyBVUkwocGF0aG5hbWUsICdodHRwczovL2NvZGEuaW8vJylcblxuICBjb25zdCByZXF1ZXN0ID0gYy5yZXEucmF3XG4gIGNvbnN0IHsgc2VhcmNoIH0gPSBuZXcgVVJMKHJlcXVlc3QudXJsKVxuICBjb25zdCBzZWFyY2hQYXJhbXMgPSBuZXcgVVJMU2VhcmNoUGFyYW1zKHNlYXJjaCk7XG4gIGlmICghc2VhcmNoUGFyYW1zLmhhcyhcInVzZUNvbHVtbk5hbWVzXCIpKSB7IHNlYXJjaFBhcmFtcy5hcHBlbmQoXCJ1c2VDb2x1bW5OYW1lc1wiLCBnZXRUYWJlbGEudXNlQ29sdW1uTmFtZXMpIH1cbiAgaWYgKCFzZWFyY2hQYXJhbXMuaGFzKFwic29ydEJ5XCIpKSB7IHNlYXJjaFBhcmFtcy5hcHBlbmQoXCJzb3J0QnlcIiwgZ2V0VGFiZWxhLnNvcnRCeSkgfVxuICBpZiAoIXNlYXJjaFBhcmFtcy5oYXMoXCJ2YWx1ZUZvcm1hdFwiKSkgeyBzZWFyY2hQYXJhbXMuYXBwZW5kKFwidmFsdWVGb3JtYXRcIiwgZ2V0VGFiZWxhLnZhbHVlRm9ybWF0KSB9XG4gIGlmICghc2VhcmNoUGFyYW1zLmhhcyhcImxpbWl0XCIpKSB7IHNlYXJjaFBhcmFtcy5hcHBlbmQoXCJsaW1pdFwiLCBnZXRUYWJlbGEubGltaXQpIH1cbiAgaWYgKCFzZWFyY2hQYXJhbXMuaGFzKFwidmlzaWJsZU9ubHlcIikpIHsgc2VhcmNoUGFyYW1zLmFwcGVuZChcInZpc2libGVPbmx5XCIsIGdldFRhYmVsYS52aXNpYmxlT25seSkgfVxuXG4gIHNlYXJjaFBhcmFtcy5kZWxldGUoXCJ2aXNpYmxlT25seVwiLFwiZmFsc2VcIilcbiAgdXJsLnNlYXJjaCA9IFwiP1wiICsgc2VhcmNoUGFyYW1zLnRvU3RyaW5nKClcblxuICBjb25zdCBoZWFkZXJzID0gbmV3IEhlYWRlcnMocmVxdWVzdC5oZWFkZXJzKVxuICBoZWFkZXJzLnNldCgnSG9zdCcsIHVybC5ob3N0bmFtZSlcbiAgaGVhZGVycy5zZXQoJ0F1dGhvcml6YXRpb24nLCBcIkJlYXJlciBcIiArIGdldFRhYmVsYS50b2tlbilcblxuICAvL2NvbnNvbGUuZGVidWcoJ3Byb3h5ICVvJywgdXJsLnRvU3RyaW5nKCksIGhlYWRlcnMpXG4gIFxuICBsZXQgcmVzcG9uc2UgPSBhd2FpdCBmZXRjaCh1cmwsIHtcbiAgICBtZXRob2Q6IHJlcXVlc3QubWV0aG9kLFxuICAgIGhlYWRlcnMsXG4gICAgYm9keTogcmVxdWVzdC5ib2R5LFxuICAgIHJlZGlyZWN0OiAnbWFudWFsJyxcbiAgfSlcbiAgbGV0IGNvZGEgPSBhd2FpdCByZXNwb25zZS5qc29uKCk7XG4gICAgLy9jb25zb2xlLmRlYnVnKCdyZXNwb25zZSAlbycsIGNvZGEuaXRlbXNbMF0pO1xuICAgIHJldHVybiBjLmpzb24oY29kYS5pdGVtcy5tYXAoIChpdGVtKSA9PiB7XG4gICAgICBjb25zdCByb3cgPSBPYmplY3QuYXNzaWduKGl0ZW0udmFsdWVzLCB7aWQ6IGl0ZW0uaWR9KVxuICAgICAgcmV0dXJuIHJlbmFtZUtleXMocm93LCBnZXRUYWJlbGEucmVuYW1lKVxuICAgIH0pKVxuICB9KVxuXG5jb25zdCBwb3J0ID0gMzAwMDtcblxuRGVuby5zZXJ2ZSh7IHBvcnQ6IHBvcnQgfSxhcHAuZmV0Y2gpO1xuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFNBQVMsSUFBSSxRQUFRLE9BQU87QUFDNUIsU0FBUyxTQUFTLFFBQVEsa0JBQWtCO0FBQzVDLFNBQ0UsV0FBVyxjQUFjLEVBQ3pCLFdBQVcsUUFDTixTQUFTO0FBRWhCLE1BQU0sTUFBTSxJQUFJO0FBRWhCLE1BQU0sd0JBQXdCLEFBQUMsV0FBbUIsTUFBTSxLQUFLO0FBQzdELGdFQUFnRTtBQUVoRSx5QkFBeUI7QUFDekIsTUFBTSxLQUFLLHdCQUF3QixNQUFNLEtBQUssTUFBTSxLQUFLLE1BQU0sS0FBSyxNQUFNLENBQUM7QUFFM0UsTUFBTSxVQUFpQyx3QkFBd0IsQ0FBQyxXQUFtQixPQUFpQixJQUFJLFFBQVEsQ0FBQyxNQUFRLElBQUksWUFBWSxXQUFXLFVBQVU7QUFFOUosK0NBQStDO0FBQy9DLFNBQVMsV0FBVyxHQUFHLEVBQUUsT0FBTztFQUM5QixNQUFNLFlBQVksT0FBTyxJQUFJLENBQUMsS0FBSyxHQUFHLENBQUMsQ0FBQTtJQUNyQyxNQUFNLFNBQVMsT0FBTyxDQUFDLElBQUksSUFBSTtJQUMvQixPQUFPO01BQUUsQ0FBQyxPQUFPLEVBQUUsR0FBRyxDQUFDLElBQUk7SUFBQztFQUM5QjtFQUNBLE9BQU8sT0FBTyxNQUFNLENBQUMsQ0FBQyxNQUFNO0FBQzlCO0FBRUEsSUFBSSxHQUFHLENBQ0wsVUFBVTtFQUNSLFlBQVksT0FBTyxVQUFVLFVBQVU7SUFDckMsTUFBTSxVQUFVLElBQUksUUFBUTtNQUMxQixpQkFBaUIsWUFBWSxLQUFLLEdBQUcsQ0FBQyxHQUFHLENBQUM7TUFDMUMsZ0JBQWdCO0lBQ2xCO0lBQ0EsTUFBTSxlQUFhLElBQUksZ0JBQWdCO01BQ3JDO1FBQUM7UUFBUyxtQkFBa0IsV0FBVztPQUFJO01BQzNDO1FBQUM7UUFBa0I7T0FBUTtNQUMzQjtRQUFDO1FBQVU7T0FBVTtNQUNyQjtRQUFDO1FBQWU7T0FBUztNQUN6QjtRQUFDO1FBQVM7T0FBTztLQUNsQjtJQUNELE1BQU0sTUFBTSxJQUFJLElBQUksdURBQXVEO0lBQzNFLElBQUksTUFBTSxHQUFHLE1BQU0sYUFBYSxRQUFRO0lBQ3hDLE1BQU0sV0FBVyxNQUFNLE1BQU0sS0FBSztNQUNoQztJQUNGO0lBQ0EsTUFBTSxFQUFFLEtBQUssRUFBRSxHQUFHLE1BQU0sU0FBUyxJQUFJO0lBQ3JDLE1BQU0sb0JBQW9CO01BQ3hCLGdCQUFnQjtNQUNoQixnQkFBZ0I7TUFDaEIsZ0JBQWdCO01BQ2hCLGdCQUFnQjtNQUNoQixnQkFBZ0I7SUFDbEI7SUFDQSxNQUFNLE9BQU8sTUFBTSxHQUFHLENBQUUsQ0FBQztNQUN2QixNQUFNLE1BQU0sT0FBTyxNQUFNLENBQUMsS0FBSyxNQUFNLEVBQUU7UUFBQyxJQUFJLEtBQUssRUFBRTtNQUFBO01BQ25ELE9BQU8sV0FBVyxLQUFLO0lBQ3pCO0lBQ0Esb0JBQW9CO0lBQ3BCLEVBQUUsR0FBRyxDQUFDLFFBQVEsSUFBSSxDQUFDLEVBQUU7SUFDckIsTUFBTSxpQkFBaUIsTUFBTSxRQUFRLFVBQVUsSUFBSSxDQUFDLEVBQUUsQ0FBQyxJQUFJO0lBQzNELE9BQU87RUFDVDtBQUNGO0FBR0YsSUFBSSxHQUFHLENBQUMsaUJBQWlCLE9BQU87RUFDOUIsTUFBTSxPQUFPLEVBQUUsR0FBRyxDQUFDO0VBQ25CLG1CQUFtQjtFQUNuQixNQUFNLFFBQVEsRUFBRSxHQUFHLENBQUMsS0FBSyxDQUFDO0VBQzFCLG9EQUFvRDtFQUNwRCxNQUFNLFlBQVksS0FBSyxLQUFLLENBQUMsS0FBSyxPQUFPLENBQUMsQ0FBQyxNQUFNO0VBQ2pELFFBQVEsR0FBRyxDQUFDO0VBQ1osTUFBTSxXQUFXLGtCQUFrQixVQUFVLEdBQUcsR0FBRyxhQUFhLFVBQVUsS0FBSyxHQUFHO0VBQ2xGLE1BQU0sTUFBTSxJQUFJLElBQUksVUFBVTtFQUU5QixNQUFNLFVBQVUsRUFBRSxHQUFHLENBQUMsR0FBRztFQUN6QixNQUFNLEVBQUUsTUFBTSxFQUFFLEdBQUcsSUFBSSxJQUFJLFFBQVEsR0FBRztFQUN0QyxNQUFNLGVBQWUsSUFBSSxnQkFBZ0I7RUFDekMsSUFBSSxDQUFDLGFBQWEsR0FBRyxDQUFDLG1CQUFtQjtJQUFFLGFBQWEsTUFBTSxDQUFDLGtCQUFrQixVQUFVLGNBQWM7RUFBRTtFQUMzRyxJQUFJLENBQUMsYUFBYSxHQUFHLENBQUMsV0FBVztJQUFFLGFBQWEsTUFBTSxDQUFDLFVBQVUsVUFBVSxNQUFNO0VBQUU7RUFDbkYsSUFBSSxDQUFDLGFBQWEsR0FBRyxDQUFDLGdCQUFnQjtJQUFFLGFBQWEsTUFBTSxDQUFDLGVBQWUsVUFBVSxXQUFXO0VBQUU7RUFDbEcsSUFBSSxDQUFDLGFBQWEsR0FBRyxDQUFDLFVBQVU7SUFBRSxhQUFhLE1BQU0sQ0FBQyxTQUFTLFVBQVUsS0FBSztFQUFFO0VBQ2hGLElBQUksQ0FBQyxhQUFhLEdBQUcsQ0FBQyxnQkFBZ0I7SUFBRSxhQUFhLE1BQU0sQ0FBQyxlQUFlLFVBQVUsV0FBVztFQUFFO0VBRWxHLGFBQWEsTUFBTSxDQUFDLGVBQWM7RUFDbEMsSUFBSSxNQUFNLEdBQUcsTUFBTSxhQUFhLFFBQVE7RUFFeEMsTUFBTSxVQUFVLElBQUksUUFBUSxRQUFRLE9BQU87RUFDM0MsUUFBUSxHQUFHLENBQUMsUUFBUSxJQUFJLFFBQVE7RUFDaEMsUUFBUSxHQUFHLENBQUMsaUJBQWlCLFlBQVksVUFBVSxLQUFLO0VBRXhELG9EQUFvRDtFQUVwRCxJQUFJLFdBQVcsTUFBTSxNQUFNLEtBQUs7SUFDOUIsUUFBUSxRQUFRLE1BQU07SUFDdEI7SUFDQSxNQUFNLFFBQVEsSUFBSTtJQUNsQixVQUFVO0VBQ1o7RUFDQSxJQUFJLE9BQU8sTUFBTSxTQUFTLElBQUk7RUFDNUIsOENBQThDO0VBQzlDLE9BQU8sRUFBRSxJQUFJLENBQUMsS0FBSyxLQUFLLENBQUMsR0FBRyxDQUFFLENBQUM7SUFDN0IsTUFBTSxNQUFNLE9BQU8sTUFBTSxDQUFDLEtBQUssTUFBTSxFQUFFO01BQUMsSUFBSSxLQUFLLEVBQUU7SUFBQTtJQUNuRCxPQUFPLFdBQVcsS0FBSyxVQUFVLE1BQU07RUFDekM7QUFDRjtBQUVGLE1BQU0sT0FBTztBQUViLEtBQUssS0FBSyxDQUFDO0VBQUUsTUFBTTtBQUFLLEdBQUUsSUFBSSxLQUFLIn0=