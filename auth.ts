// deno run --unstable-kv --allow-read --allow-env --allow-net auth.ts

//const auth = JSON.parse(await Deno.readTextFile('./auth.json'));

const isRunningInDenoDeploy = (globalThis as any).Worker === undefined;

// https://coda.deno.dev/
const kv = isRunningInDenoDeploy ? await Deno.openKv() : await Deno.openKv("https://api.deno.com/databases/bbfca219-8f52-419c-8475-7e306f6053f9/connect");

// https://stackoverflow.com/a/45287523/3501074
function renameKeys(obj, newKeys) {
  const keyValues = Object.keys(obj).map(key => {
    const newKey = newKeys[key] || key;
    return { [newKey]: obj[key] };
  });
  return Object.assign({}, ...keyValues);
}

const username = "admin"
const getUsuario = await kv.get(["usuario", username]);

const headers = new Headers()
headers.set('Authorization', 'Bearer ' + Deno.env.get('TOKEN_DENO_CODA'))
headers.set('Content-Type','application/json')

let url = new URL('/apis/v1/docs/llmstt4eD5/formulas/f-a3Q1yWrgU-', 'https://coda.io/')
/*
let response = await fetch(url, {
  headers
})
const { value } = await response.json()
const auth = JSON.parse(value)

console.log(auth.admin);
console.log(auth.admin.tabelas.item);
console.log(auth.admin.tabelas.item.rename);
*/

const searchParams=new URLSearchParams();
searchParams.append('query', 'c-Ph9duv1JFF:"'+ username + '"');
searchParams.append('useColumnNames', 'false');
searchParams.append('sortBy', 'natural');
searchParams.append('valueFormat', 'simple');
searchParams.append('limit', '1000');

url = new URL('apis/v1/docs/llmstt4eD5/tables/grid-oWcRi78hoq/rows', 'https://coda.io/')
url.search = "?" + searchParams.toString()
//console.log(url.toString())
let response = await fetch(url, {
  headers
})
//console.log(await response.json())
const { items } = await response.json();
//console.log(items);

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
console.log(auth);

url = new URL('apis/v1/docs/llmstt4eD5/tables/grid-oWcRi78hoq/rows/' + auth.id, 'https://coda.io/')
//console.log(url.toString())
const body = {
  'row': {
    'cells': [
        {'column': 'c-URFKBl1BQ4', 'value': getUsuario.value.hash},
        {'column': 'c-oxnhEDDxXt', 'value': items[0].id }
      ]
  }
};



//console.log(JSON.stringify(body))

response = await fetch(url, {
  method: "PUT",
  headers,
  body: JSON.stringify(body)
})
console.log(await response.json());