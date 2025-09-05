// deno run --unstable-kv --allow-read --allow-env --allow-net kv2auth.ts admin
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
if (Deno.args[0]) {
  const getUsuario = await kv.get([
    "usuario",
    Deno.args[0]
  ]);
  const headers = new Headers();
  headers.set('Authorization', "Bearer " + Deno.env.get('TOKEN_DENO_CODA'));
  headers.set('Content-Type', "application/json");
  const url = new URL('apis/v1/docs/llmstt4eD5/tables/grid-oWcRi78hoq/rows', 'https://coda.io/');
  const body = {
    'rows': [
      {
        'cells': [
          {
            'column': 'c-URFKBl1BQ4',
            'value': getUsuario.value.hash
          },
          {
            'column': 'c-Ph9duv1JFF',
            'value': getUsuario.value.username
          },
          {
            'column': 'c-yAH-zupt5c',
            'value': getUsuario.value.email
          },
          {
            'column': 'c-7cV0nwdImo',
            'value': getUsuario.value.nome
          }
        ]
      }
    ]
  };
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body)
  });
  console.log(await response.json());
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImZpbGU6Ly8vaG9tZS9ydW5uZXIvRGVuby1Ib25vLVByb3h5L2t2MmF1dGgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gZGVubyBydW4gLS11bnN0YWJsZS1rdiAtLWFsbG93LXJlYWQgLS1hbGxvdy1lbnYgLS1hbGxvdy1uZXQga3YyYXV0aC50cyBhZG1pblxuY29uc3QgaXNSdW5uaW5nSW5EZW5vRGVwbG95ID0gKGdsb2JhbFRoaXMgYXMgYW55KS5Xb3JrZXIgPT09IHVuZGVmaW5lZDtcblxuLy8gaHR0cHM6Ly9jb2RhLmRlbm8uZGV2L1xuY29uc3Qga3YgPSBpc1J1bm5pbmdJbkRlbm9EZXBsb3kgPyBhd2FpdCBEZW5vLm9wZW5LdigpIDogYXdhaXQgRGVuby5vcGVuS3YoXCJodHRwczovL2FwaS5kZW5vLmNvbS9kYXRhYmFzZXMvYmJmY2EyMTktOGY1Mi00MTljLTg0NzUtN2UzMDZmNjA1M2Y5L2Nvbm5lY3RcIik7XG5cbi8vIGh0dHBzOi8vc3RhY2tvdmVyZmxvdy5jb20vYS80NTI4NzUyMy8zNTAxMDc0XG5mdW5jdGlvbiByZW5hbWVLZXlzKG9iaiwgbmV3S2V5cykge1xuICBjb25zdCBrZXlWYWx1ZXMgPSBPYmplY3Qua2V5cyhvYmopLm1hcChrZXkgPT4ge1xuICAgIGNvbnN0IG5ld0tleSA9IG5ld0tleXNba2V5XSB8fCBrZXk7XG4gICAgcmV0dXJuIHsgW25ld0tleV06IG9ialtrZXldIH07XG4gIH0pO1xuICByZXR1cm4gT2JqZWN0LmFzc2lnbih7fSwgLi4ua2V5VmFsdWVzKTtcbn1cblxuaWYgKERlbm8uYXJnc1swXSkge1xuICBjb25zdCBnZXRVc3VhcmlvID0gYXdhaXQga3YuZ2V0KFtcInVzdWFyaW9cIiwgRGVuby5hcmdzWzBdXSk7XG4gIFxuICBjb25zdCBoZWFkZXJzID0gbmV3IEhlYWRlcnMoKVxuICBoZWFkZXJzLnNldCgnQXV0aG9yaXphdGlvbicsIFwiQmVhcmVyIFwiICsgRGVuby5lbnYuZ2V0KCdUT0tFTl9ERU5PX0NPREEnKSlcbiAgaGVhZGVycy5zZXQoJ0NvbnRlbnQtVHlwZScsXCJhcHBsaWNhdGlvbi9qc29uXCIpXG4gIFxuICBjb25zdCB1cmwgPSBuZXcgVVJMKCdhcGlzL3YxL2RvY3MvbGxtc3R0NGVENS90YWJsZXMvZ3JpZC1vV2NSaTc4aG9xL3Jvd3MnLCAnaHR0cHM6Ly9jb2RhLmlvLycpXG4gIGNvbnN0IGJvZHkgPSB7XG4gICAgJ3Jvd3MnOiBbe1xuICAgICAgJ2NlbGxzJzogW1xuICAgICAgICAgIHsnY29sdW1uJzogJ2MtVVJGS0JsMUJRNCcsICd2YWx1ZSc6IGdldFVzdWFyaW8udmFsdWUuaGFzaH0sXG4gICAgICAgICAgeydjb2x1bW4nOiAnYy1QaDlkdXYxSkZGJywgJ3ZhbHVlJzogZ2V0VXN1YXJpby52YWx1ZS51c2VybmFtZSB9LFxuICAgICAgICAgIHsnY29sdW1uJzogJ2MteUFILXp1cHQ1YycsICd2YWx1ZSc6IGdldFVzdWFyaW8udmFsdWUuZW1haWwgfSxcbiAgICAgICAgICB7J2NvbHVtbic6ICdjLTdjVjBud2RJbW8nLCAndmFsdWUnOiBnZXRVc3VhcmlvLnZhbHVlLm5vbWUgfSxcbiAgICAgICAgXVxuICAgIH1dXG4gIH07XG4gIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godXJsLCB7XG4gICAgbWV0aG9kOiBcIlBPU1RcIixcbiAgICBoZWFkZXJzLFxuICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KGJvZHkpXG4gIH0pXG4gIGNvbnNvbGUubG9nKGF3YWl0IHJlc3BvbnNlLmpzb24oKSk7XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsK0VBQStFO0FBQy9FLE1BQU0sd0JBQXdCLEFBQUMsV0FBbUIsTUFBTSxLQUFLO0FBRTdELHlCQUF5QjtBQUN6QixNQUFNLEtBQUssd0JBQXdCLE1BQU0sS0FBSyxNQUFNLEtBQUssTUFBTSxLQUFLLE1BQU0sQ0FBQztBQUUzRSwrQ0FBK0M7QUFDL0MsU0FBUyxXQUFXLEdBQUcsRUFBRSxPQUFPO0VBQzlCLE1BQU0sWUFBWSxPQUFPLElBQUksQ0FBQyxLQUFLLEdBQUcsQ0FBQyxDQUFBO0lBQ3JDLE1BQU0sU0FBUyxPQUFPLENBQUMsSUFBSSxJQUFJO0lBQy9CLE9BQU87TUFBRSxDQUFDLE9BQU8sRUFBRSxHQUFHLENBQUMsSUFBSTtJQUFDO0VBQzlCO0VBQ0EsT0FBTyxPQUFPLE1BQU0sQ0FBQyxDQUFDLE1BQU07QUFDOUI7QUFFQSxJQUFJLEtBQUssSUFBSSxDQUFDLEVBQUUsRUFBRTtFQUNoQixNQUFNLGFBQWEsTUFBTSxHQUFHLEdBQUcsQ0FBQztJQUFDO0lBQVcsS0FBSyxJQUFJLENBQUMsRUFBRTtHQUFDO0VBRXpELE1BQU0sVUFBVSxJQUFJO0VBQ3BCLFFBQVEsR0FBRyxDQUFDLGlCQUFpQixZQUFZLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQztFQUN0RCxRQUFRLEdBQUcsQ0FBQyxnQkFBZTtFQUUzQixNQUFNLE1BQU0sSUFBSSxJQUFJLHVEQUF1RDtFQUMzRSxNQUFNLE9BQU87SUFDWCxRQUFRO01BQUM7UUFDUCxTQUFTO1VBQ0w7WUFBQyxVQUFVO1lBQWdCLFNBQVMsV0FBVyxLQUFLLENBQUMsSUFBSTtVQUFBO1VBQ3pEO1lBQUMsVUFBVTtZQUFnQixTQUFTLFdBQVcsS0FBSyxDQUFDLFFBQVE7VUFBQztVQUM5RDtZQUFDLFVBQVU7WUFBZ0IsU0FBUyxXQUFXLEtBQUssQ0FBQyxLQUFLO1VBQUM7VUFDM0Q7WUFBQyxVQUFVO1lBQWdCLFNBQVMsV0FBVyxLQUFLLENBQUMsSUFBSTtVQUFDO1NBQzNEO01BQ0w7S0FBRTtFQUNKO0VBQ0EsTUFBTSxXQUFXLE1BQU0sTUFBTSxLQUFLO0lBQ2hDLFFBQVE7SUFDUjtJQUNBLE1BQU0sS0FBSyxTQUFTLENBQUM7RUFDdkI7RUFDQSxRQUFRLEdBQUcsQ0FBQyxNQUFNLFNBQVMsSUFBSTtBQUNqQyJ9