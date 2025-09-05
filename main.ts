import { Hono } from 'hono';
import { basicAuth } from 'hono/middleware';
import {
  compare as comparePromise,
  compareSync,
} from "bcrypt";

const app = new Hono()

const isRunningInDenoDeploy = (globalThis as any).Worker === undefined;
//console.log("isRunningInDenoDeploy: ", isRunningInDenoDeploy);

// https://coda.deno.dev/
//const kv = isRunningInDenoDeploy ? await Deno.openKv() : await Deno.openKv("https://api.deno.com/databases/bbfca219-8f52-419c-8475-7e306f6053f9/connect");

const compare: typeof comparePromise = isRunningInDenoDeploy ? (plaintext: string, hash: string) => new Promise((res) => res(compareSync(plaintext, hash))) : comparePromise;

// https://stackoverflow.com/a/45287523/3501074
function renameKeys(obj, newKeys) {
  const keyValues = Object.keys(obj).map(key => {
    const newKey = newKeys[key] || key;
    return { [newKey]: obj[key] };
  });
  return Object.assign({}, ...keyValues);
}

app.use(
  basicAuth({
    verifyUser: async (username, password, c) => {
      const headers = new Headers({
        'Authorization': 'Bearer ' + Deno.env.get('TOKEN'),
        'Content-Type': 'application/json',
      });
      const searchParams=new URLSearchParams([
        ['query', 'c-Ph9duv1JFF:"'+ username + '"'], 
        ['useColumnNames', 'false'],
        ['sortBy', 'natural'],
        ['valueFormat', 'simple'],
        ['limit', '1000']
      ]);
      const url = new URL('apis/v1/docs/llmstt4eD5/tables/grid-oWcRi78hoq/rows', 'https://coda.io/')
      url.search = "?" + searchParams.toString()
      const response = await fetch(url, {
        headers
      })
      const { items } = await response.json();
      const auth_table_rename = {
        "c-Ph9duv1JFF": "username",
        "c-URFKBl1BQ4": "hash",
        "c-yAH-zupt5c": "email",
        "c-7cV0nwdImo": "nome",
        "c-ufki6mr186": "tabelas"
      }
      const auth = items.map( (item) => {
        const row = Object.assign(item.values, {id: item.id})
        return renameKeys(row, auth_table_rename)
      })
      //console.log(auth);
      c.set('auth', auth[0]);
      const verifyPassword = await compare(password, auth[0].hash)
      return verifyPassword
    },
  })
)

app.get('/table/:table', async (c) => {
  const auth = c.get('auth')
  //console.log(auth)
  const table = c.req.param('table')
  //const getTabela = await kv.get(["tabela", table]);
  const getTabela = JSON.parse(auth.tabelas)[table]
  console.log(getTabela)
  const pathname = "apis/v1/docs/" + getTabela.doc + "/tables/" + getTabela.table + "/rows"
  const url = new URL(pathname, 'https://coda.io/')

  const request = c.req.raw
  const { search } = new URL(request.url)
  const searchParams = new URLSearchParams(search);
  if (!searchParams.has("useColumnNames")) { searchParams.append("useColumnNames", getTabela.useColumnNames) }
  if (!searchParams.has("sortBy")) { searchParams.append("sortBy", getTabela.sortBy) }
  if (!searchParams.has("valueFormat")) { searchParams.append("valueFormat", getTabela.valueFormat) }
  if (!searchParams.has("limit")) { searchParams.append("limit", getTabela.limit) }
  if (!searchParams.has("visibleOnly")) { searchParams.append("visibleOnly", getTabela.visibleOnly) }

  searchParams.delete("visibleOnly","false")
  url.search = "?" + searchParams.toString()

  const headers = new Headers(request.headers)
  headers.set('Host', url.hostname)
  headers.set('Authorization', "Bearer " + getTabela.token)

  //console.debug('proxy %o', url.toString(), headers)
  
  let response = await fetch(url, {
    method: request.method,
    headers,
    body: request.body,
    redirect: 'manual',
  })
  let coda = await response.json();
    //console.debug('response %o', coda.items[0]);
    return c.json(coda.items.map( (item) => {
      const row = Object.assign(item.values, {id: item.id})
      return renameKeys(row, getTabela.rename)
    }))
  })

const port = 3000;

Deno.serve({ port: port },app.fetch);
