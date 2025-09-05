// deno run --unstable-kv --allow-read --allow-env --allow-net auth.ts
//const auth = JSON.parse(await Deno.readTextFile('./auth.json'));
const isRunningInDenoDeploy = globalThis.Worker === undefined;
// https://coda.deno.dev/
const kv = isRunningInDenoDeploy ? await Deno.openKv() : await Deno.openKv("https://api.deno.com/databases/bbfca219-8f52-419c-8475-7e306f6053f9/connect");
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
const username = "admin";
const getUsuario = await kv.get([
  "usuario",
  username
]);
const headers = new Headers();
headers.set('Authorization', "Bearer " + Deno.env.get('TOKEN_DENO_CODA'));
headers.set('Content-Type', "application/json");
let url = new URL('/apis/v1/docs/llmstt4eD5/formulas/f-a3Q1yWrgU-', 'https://coda.io/');
/*
let response = await fetch(url, {
  headers
})
const { value } = await response.json()
const auth = JSON.parse(value)

console.log(auth.admin);
console.log(auth.admin.tabelas.item);
console.log(auth.admin.tabelas.item.rename);
*/ const searchParams = new URLSearchParams();
searchParams.append('query', 'c-Ph9duv1JFF:"' + username + '"');
searchParams.append('useColumnNames', 'false');
searchParams.append('sortBy', 'natural');
searchParams.append('valueFormat', 'simple');
searchParams.append('limit', '1000');
url = new URL('apis/v1/docs/llmstt4eD5/tables/grid-oWcRi78hoq/rows', 'https://coda.io/');
url.search = "?" + searchParams.toString();
//console.log(url.toString())
let response = await fetch(url, {
  headers
});
//console.log(await response.json())
const { items } = await response.json();
//console.log(items);
const auth_table_rename = {
  "c-Ph9duv1JFF": "username",
  "c-URFKBl1BQ4": "hash",
  "c-yAH-zupt5c": "email",
  "c-7cV0nwdImo": "nome",
  "c-ufki6mr186": "tabelas",
  "c-oxnhEDDxXt": "id"
};
const auth = items.map((item)=>{
  const row = Object.assign(item.values, {
    coda: item.id
  });
  return renameKeys(row, auth_table_rename);
});
console.log(auth);
url = new URL('apis/v1/docs/llmstt4eD5/tables/grid-oWcRi78hoq/rows/' + items[0].id, 'https://coda.io/');
//console.log(url.toString())
const body = {
  'row': {
    'cells': [
      {
        'column': 'c-URFKBl1BQ4',
        'value': getUsuario.value.hash
      },
      {
        'column': 'c-oxnhEDDxXt',
        'value': items[0].id
      }
    ]
  }
};
//console.log(JSON.stringify(body))
response = await fetch(url, {
  method: "PUT",
  headers,
  body: JSON.stringify(body)
});
console.log(await response.json());
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImZpbGU6Ly8vaG9tZS9ydW5uZXIvRGVuby1Ib25vLVByb3h5L2F1dGgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gZGVubyBydW4gLS11bnN0YWJsZS1rdiAtLWFsbG93LXJlYWQgLS1hbGxvdy1lbnYgLS1hbGxvdy1uZXQgYXV0aC50c1xuXG4vL2NvbnN0IGF1dGggPSBKU09OLnBhcnNlKGF3YWl0IERlbm8ucmVhZFRleHRGaWxlKCcuL2F1dGguanNvbicpKTtcblxuY29uc3QgaXNSdW5uaW5nSW5EZW5vRGVwbG95ID0gKGdsb2JhbFRoaXMgYXMgYW55KS5Xb3JrZXIgPT09IHVuZGVmaW5lZDtcblxuLy8gaHR0cHM6Ly9jb2RhLmRlbm8uZGV2L1xuY29uc3Qga3YgPSBpc1J1bm5pbmdJbkRlbm9EZXBsb3kgPyBhd2FpdCBEZW5vLm9wZW5LdigpIDogYXdhaXQgRGVuby5vcGVuS3YoXCJodHRwczovL2FwaS5kZW5vLmNvbS9kYXRhYmFzZXMvYmJmY2EyMTktOGY1Mi00MTljLTg0NzUtN2UzMDZmNjA1M2Y5L2Nvbm5lY3RcIik7XG5cbi8vIGh0dHBzOi8vc3RhY2tvdmVyZmxvdy5jb20vYS80NTI4NzUyMy8zNTAxMDc0XG5mdW5jdGlvbiByZW5hbWVLZXlzKG9iaiwgbmV3S2V5cykge1xuICBjb25zdCBrZXlWYWx1ZXMgPSBPYmplY3Qua2V5cyhvYmopLm1hcChrZXkgPT4ge1xuICAgIGNvbnN0IG5ld0tleSA9IG5ld0tleXNba2V5XSB8fCBrZXk7XG4gICAgcmV0dXJuIHsgW25ld0tleV06IG9ialtrZXldIH07XG4gIH0pO1xuICByZXR1cm4gT2JqZWN0LmFzc2lnbih7fSwgLi4ua2V5VmFsdWVzKTtcbn1cblxuY29uc3QgdXNlcm5hbWUgPSBcImFkbWluXCJcbmNvbnN0IGdldFVzdWFyaW8gPSBhd2FpdCBrdi5nZXQoW1widXN1YXJpb1wiLCB1c2VybmFtZV0pO1xuXG5jb25zdCBoZWFkZXJzID0gbmV3IEhlYWRlcnMoKVxuaGVhZGVycy5zZXQoJ0F1dGhvcml6YXRpb24nLCBcIkJlYXJlciBcIiArIERlbm8uZW52LmdldCgnVE9LRU5fREVOT19DT0RBJykpXG5oZWFkZXJzLnNldCgnQ29udGVudC1UeXBlJyxcImFwcGxpY2F0aW9uL2pzb25cIilcblxubGV0IHVybCA9IG5ldyBVUkwoJy9hcGlzL3YxL2RvY3MvbGxtc3R0NGVENS9mb3JtdWxhcy9mLWEzUTF5V3JnVS0nLCAnaHR0cHM6Ly9jb2RhLmlvLycpXG4vKlxubGV0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godXJsLCB7XG4gIGhlYWRlcnNcbn0pXG5jb25zdCB7IHZhbHVlIH0gPSBhd2FpdCByZXNwb25zZS5qc29uKClcbmNvbnN0IGF1dGggPSBKU09OLnBhcnNlKHZhbHVlKVxuXG5jb25zb2xlLmxvZyhhdXRoLmFkbWluKTtcbmNvbnNvbGUubG9nKGF1dGguYWRtaW4udGFiZWxhcy5pdGVtKTtcbmNvbnNvbGUubG9nKGF1dGguYWRtaW4udGFiZWxhcy5pdGVtLnJlbmFtZSk7XG4qL1xuXG5jb25zdCBzZWFyY2hQYXJhbXM9bmV3IFVSTFNlYXJjaFBhcmFtcygpO1xuc2VhcmNoUGFyYW1zLmFwcGVuZCgncXVlcnknLCAnYy1QaDlkdXYxSkZGOlwiJysgdXNlcm5hbWUgKyAnXCInKTtcbnNlYXJjaFBhcmFtcy5hcHBlbmQoJ3VzZUNvbHVtbk5hbWVzJywgJ2ZhbHNlJyk7XG5zZWFyY2hQYXJhbXMuYXBwZW5kKCdzb3J0QnknLCAnbmF0dXJhbCcpO1xuc2VhcmNoUGFyYW1zLmFwcGVuZCgndmFsdWVGb3JtYXQnLCAnc2ltcGxlJyk7XG5zZWFyY2hQYXJhbXMuYXBwZW5kKCdsaW1pdCcsICcxMDAwJyk7XG5cbnVybCA9IG5ldyBVUkwoJ2FwaXMvdjEvZG9jcy9sbG1zdHQ0ZUQ1L3RhYmxlcy9ncmlkLW9XY1JpNzhob3Evcm93cycsICdodHRwczovL2NvZGEuaW8vJylcbnVybC5zZWFyY2ggPSBcIj9cIiArIHNlYXJjaFBhcmFtcy50b1N0cmluZygpXG4vL2NvbnNvbGUubG9nKHVybC50b1N0cmluZygpKVxubGV0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godXJsLCB7XG4gIGhlYWRlcnNcbn0pXG4vL2NvbnNvbGUubG9nKGF3YWl0IHJlc3BvbnNlLmpzb24oKSlcbmNvbnN0IHsgaXRlbXMgfSA9IGF3YWl0IHJlc3BvbnNlLmpzb24oKTtcbi8vY29uc29sZS5sb2coaXRlbXMpO1xuXG5jb25zdCBhdXRoX3RhYmxlX3JlbmFtZSA9IHtcbiAgXCJjLVBoOWR1djFKRkZcIjogXCJ1c2VybmFtZVwiLFxuICBcImMtVVJGS0JsMUJRNFwiOiBcImhhc2hcIixcbiAgXCJjLXlBSC16dXB0NWNcIjogXCJlbWFpbFwiLFxuICBcImMtN2NWMG53ZEltb1wiOiBcIm5vbWVcIixcbiAgXCJjLXVma2k2bXIxODZcIjogXCJ0YWJlbGFzXCIsXG4gIFwiYy1veG5oRUREeFh0XCI6IFwiaWRcIixcbn1cbmNvbnN0IGF1dGggPSBpdGVtcy5tYXAoIChpdGVtKSA9PiB7XG4gIGNvbnN0IHJvdyA9IE9iamVjdC5hc3NpZ24oaXRlbS52YWx1ZXMsIHtjb2RhOiBpdGVtLmlkfSlcbiAgcmV0dXJuIHJlbmFtZUtleXMocm93LCBhdXRoX3RhYmxlX3JlbmFtZSlcbn0pXG5jb25zb2xlLmxvZyhhdXRoKTtcblxudXJsID0gbmV3IFVSTCgnYXBpcy92MS9kb2NzL2xsbXN0dDRlRDUvdGFibGVzL2dyaWQtb1djUmk3OGhvcS9yb3dzLycgKyBpdGVtc1swXS5pZCwgJ2h0dHBzOi8vY29kYS5pby8nKVxuLy9jb25zb2xlLmxvZyh1cmwudG9TdHJpbmcoKSlcbmNvbnN0IGJvZHkgPSB7XG4gICdyb3cnOiB7XG4gICAgJ2NlbGxzJzogW1xuICAgICAgICB7J2NvbHVtbic6ICdjLVVSRktCbDFCUTQnLCAndmFsdWUnOiBnZXRVc3VhcmlvLnZhbHVlLmhhc2h9LFxuICAgICAgICB7J2NvbHVtbic6ICdjLW94bmhFRER4WHQnLCAndmFsdWUnOiBpdGVtc1swXS5pZCB9XG4gICAgICBdXG4gIH1cbn07XG5cblxuXG4vL2NvbnNvbGUubG9nKEpTT04uc3RyaW5naWZ5KGJvZHkpKVxuXG5yZXNwb25zZSA9IGF3YWl0IGZldGNoKHVybCwge1xuICBtZXRob2Q6IFwiUFVUXCIsXG4gIGhlYWRlcnMsXG4gIGJvZHk6IEpTT04uc3RyaW5naWZ5KGJvZHkpXG59KVxuY29uc29sZS5sb2coYXdhaXQgcmVzcG9uc2UuanNvbigpKTsiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsc0VBQXNFO0FBRXRFLGtFQUFrRTtBQUVsRSxNQUFNLHdCQUF3QixBQUFDLFdBQW1CLE1BQU0sS0FBSztBQUU3RCx5QkFBeUI7QUFDekIsTUFBTSxLQUFLLHdCQUF3QixNQUFNLEtBQUssTUFBTSxLQUFLLE1BQU0sS0FBSyxNQUFNLENBQUM7QUFFM0UsK0NBQStDO0FBQy9DLFNBQVMsV0FBVyxHQUFHLEVBQUUsT0FBTztFQUM5QixNQUFNLFlBQVksT0FBTyxJQUFJLENBQUMsS0FBSyxHQUFHLENBQUMsQ0FBQTtJQUNyQyxNQUFNLFNBQVMsT0FBTyxDQUFDLElBQUksSUFBSTtJQUMvQixPQUFPO01BQUUsQ0FBQyxPQUFPLEVBQUUsR0FBRyxDQUFDLElBQUk7SUFBQztFQUM5QjtFQUNBLE9BQU8sT0FBTyxNQUFNLENBQUMsQ0FBQyxNQUFNO0FBQzlCO0FBRUEsTUFBTSxXQUFXO0FBQ2pCLE1BQU0sYUFBYSxNQUFNLEdBQUcsR0FBRyxDQUFDO0VBQUM7RUFBVztDQUFTO0FBRXJELE1BQU0sVUFBVSxJQUFJO0FBQ3BCLFFBQVEsR0FBRyxDQUFDLGlCQUFpQixZQUFZLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQztBQUN0RCxRQUFRLEdBQUcsQ0FBQyxnQkFBZTtBQUUzQixJQUFJLE1BQU0sSUFBSSxJQUFJLGtEQUFrRDtBQUNwRTs7Ozs7Ozs7OztBQVVBLEdBRUEsTUFBTSxlQUFhLElBQUk7QUFDdkIsYUFBYSxNQUFNLENBQUMsU0FBUyxtQkFBa0IsV0FBVztBQUMxRCxhQUFhLE1BQU0sQ0FBQyxrQkFBa0I7QUFDdEMsYUFBYSxNQUFNLENBQUMsVUFBVTtBQUM5QixhQUFhLE1BQU0sQ0FBQyxlQUFlO0FBQ25DLGFBQWEsTUFBTSxDQUFDLFNBQVM7QUFFN0IsTUFBTSxJQUFJLElBQUksdURBQXVEO0FBQ3JFLElBQUksTUFBTSxHQUFHLE1BQU0sYUFBYSxRQUFRO0FBQ3hDLDZCQUE2QjtBQUM3QixJQUFJLFdBQVcsTUFBTSxNQUFNLEtBQUs7RUFDOUI7QUFDRjtBQUNBLG9DQUFvQztBQUNwQyxNQUFNLEVBQUUsS0FBSyxFQUFFLEdBQUcsTUFBTSxTQUFTLElBQUk7QUFDckMscUJBQXFCO0FBRXJCLE1BQU0sb0JBQW9CO0VBQ3hCLGdCQUFnQjtFQUNoQixnQkFBZ0I7RUFDaEIsZ0JBQWdCO0VBQ2hCLGdCQUFnQjtFQUNoQixnQkFBZ0I7RUFDaEIsZ0JBQWdCO0FBQ2xCO0FBQ0EsTUFBTSxPQUFPLE1BQU0sR0FBRyxDQUFFLENBQUM7RUFDdkIsTUFBTSxNQUFNLE9BQU8sTUFBTSxDQUFDLEtBQUssTUFBTSxFQUFFO0lBQUMsTUFBTSxLQUFLLEVBQUU7RUFBQTtFQUNyRCxPQUFPLFdBQVcsS0FBSztBQUN6QjtBQUNBLFFBQVEsR0FBRyxDQUFDO0FBRVosTUFBTSxJQUFJLElBQUkseURBQXlELEtBQUssQ0FBQyxFQUFFLENBQUMsRUFBRSxFQUFFO0FBQ3BGLDZCQUE2QjtBQUM3QixNQUFNLE9BQU87RUFDWCxPQUFPO0lBQ0wsU0FBUztNQUNMO1FBQUMsVUFBVTtRQUFnQixTQUFTLFdBQVcsS0FBSyxDQUFDLElBQUk7TUFBQTtNQUN6RDtRQUFDLFVBQVU7UUFBZ0IsU0FBUyxLQUFLLENBQUMsRUFBRSxDQUFDLEVBQUU7TUFBQztLQUNqRDtFQUNMO0FBQ0Y7QUFJQSxtQ0FBbUM7QUFFbkMsV0FBVyxNQUFNLE1BQU0sS0FBSztFQUMxQixRQUFRO0VBQ1I7RUFDQSxNQUFNLEtBQUssU0FBUyxDQUFDO0FBQ3ZCO0FBQ0EsUUFBUSxHQUFHLENBQUMsTUFBTSxTQUFTLElBQUkifQ==