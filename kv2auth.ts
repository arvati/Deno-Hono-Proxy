// deno run --unstable-kv --allow-read --allow-env --allow-net kv2auth.ts admin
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

if (Deno.args[0]) {
  const getUsuario = await kv.get(["usuario", Deno.args[0]]);
  
  const headers = new Headers()
  headers.set('Authorization', "Bearer " + Deno.env.get('TOKEN_DENO_CODA'))
  headers.set('Content-Type',"application/json")
  
  const url = new URL('apis/v1/docs/llmstt4eD5/tables/grid-oWcRi78hoq/rows', 'https://coda.io/')
  const body = {
    'rows': [{
      'cells': [
          {'column': 'c-URFKBl1BQ4', 'value': getUsuario.value.hash},
          {'column': 'c-Ph9duv1JFF', 'value': getUsuario.value.username },
          {'column': 'c-yAH-zupt5c', 'value': getUsuario.value.email },
          {'column': 'c-7cV0nwdImo', 'value': getUsuario.value.nome },
        ]
    }]
  };
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body)
  })
  console.log(await response.json());
}
