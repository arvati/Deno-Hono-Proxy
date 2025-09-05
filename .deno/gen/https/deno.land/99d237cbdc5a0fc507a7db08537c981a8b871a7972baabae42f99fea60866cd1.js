export const cache = (options)=>{
  if (!globalThis.caches) {
    console.log('Cache Middleware is not enabled because caches is not defined.');
    return async (_c, next)=>await next();
  }
  if (options.wait === undefined) {
    options.wait = false;
  }
  const cacheControlDirectives = options.cacheControl?.split(',').map((directive)=>directive.toLowerCase());
  const varyDirectives = Array.isArray(options.vary) ? options.vary : options.vary?.split(',').map((directive)=>directive.trim());
  // RFC 7231 Section 7.1.4 specifies that "*" is not allowed in Vary header.
  // See: https://datatracker.ietf.org/doc/html/rfc7231#section-7.1.4
  if (options.vary?.includes('*')) {
    throw new Error('Middleware vary configuration cannot include "*", as it disallows effective caching.');
  }
  const addHeader = (c)=>{
    if (cacheControlDirectives) {
      const existingDirectives = c.res.headers.get('Cache-Control')?.split(',').map((d)=>d.trim().split('=', 1)[0]) ?? [];
      for (const directive of cacheControlDirectives){
        let [name, value] = directive.trim().split('=', 2);
        name = name.toLowerCase();
        if (!existingDirectives.includes(name)) {
          c.header('Cache-Control', `${name}${value ? `=${value}` : ''}`, {
            append: true
          });
        }
      }
    }
    if (varyDirectives) {
      const existingDirectives = c.res.headers.get('Vary')?.split(',').map((d)=>d.trim()) ?? [];
      const vary = Array.from(new Set([
        ...existingDirectives,
        ...varyDirectives
      ].map((directive)=>directive.toLowerCase()))).sort();
      if (vary.includes('*')) {
        c.header('Vary', '*');
      } else {
        c.header('Vary', vary.join(', '));
      }
    }
  };
  return async function cache(c, next) {
    let key = c.req.url;
    if (options.keyGenerator) {
      key = await options.keyGenerator(c);
    }
    const cacheName = typeof options.cacheName === 'function' ? await options.cacheName(c) : options.cacheName;
    const cache = await caches.open(cacheName);
    const response = await cache.match(key);
    if (response) {
      return new Response(response.body, response);
    }
    await next();
    if (!c.res.ok) {
      return;
    }
    addHeader(c);
    const res = c.res.clone();
    if (options.wait) {
      await cache.put(key, res);
    } else {
      c.executionCtx.waitUntil(cache.put(key, res));
    }
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvY2FjaGUvaW5kZXgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBDb250ZXh0IH0gZnJvbSAnLi4vLi4vY29udGV4dC50cydcbmltcG9ydCB0eXBlIHsgTWlkZGxld2FyZUhhbmRsZXIgfSBmcm9tICcuLi8uLi90eXBlcy50cydcblxuZXhwb3J0IGNvbnN0IGNhY2hlID0gKG9wdGlvbnM6IHtcbiAgY2FjaGVOYW1lOiBzdHJpbmcgfCAoKGM6IENvbnRleHQpID0+IFByb21pc2U8c3RyaW5nPiB8IHN0cmluZylcbiAgd2FpdD86IGJvb2xlYW5cbiAgY2FjaGVDb250cm9sPzogc3RyaW5nXG4gIHZhcnk/OiBzdHJpbmcgfCBzdHJpbmdbXVxuICBrZXlHZW5lcmF0b3I/OiAoYzogQ29udGV4dCkgPT4gUHJvbWlzZTxzdHJpbmc+IHwgc3RyaW5nXG59KTogTWlkZGxld2FyZUhhbmRsZXIgPT4ge1xuICBpZiAoIWdsb2JhbFRoaXMuY2FjaGVzKSB7XG4gICAgY29uc29sZS5sb2coJ0NhY2hlIE1pZGRsZXdhcmUgaXMgbm90IGVuYWJsZWQgYmVjYXVzZSBjYWNoZXMgaXMgbm90IGRlZmluZWQuJylcbiAgICByZXR1cm4gYXN5bmMgKF9jLCBuZXh0KSA9PiBhd2FpdCBuZXh0KClcbiAgfVxuXG4gIGlmIChvcHRpb25zLndhaXQgPT09IHVuZGVmaW5lZCkge1xuICAgIG9wdGlvbnMud2FpdCA9IGZhbHNlXG4gIH1cblxuICBjb25zdCBjYWNoZUNvbnRyb2xEaXJlY3RpdmVzID0gb3B0aW9ucy5jYWNoZUNvbnRyb2xcbiAgICA/LnNwbGl0KCcsJylcbiAgICAubWFwKChkaXJlY3RpdmUpID0+IGRpcmVjdGl2ZS50b0xvd2VyQ2FzZSgpKVxuICBjb25zdCB2YXJ5RGlyZWN0aXZlcyA9IEFycmF5LmlzQXJyYXkob3B0aW9ucy52YXJ5KVxuICAgID8gb3B0aW9ucy52YXJ5XG4gICAgOiBvcHRpb25zLnZhcnk/LnNwbGl0KCcsJykubWFwKChkaXJlY3RpdmUpID0+IGRpcmVjdGl2ZS50cmltKCkpXG4gIC8vIFJGQyA3MjMxIFNlY3Rpb24gNy4xLjQgc3BlY2lmaWVzIHRoYXQgXCIqXCIgaXMgbm90IGFsbG93ZWQgaW4gVmFyeSBoZWFkZXIuXG4gIC8vIFNlZTogaHR0cHM6Ly9kYXRhdHJhY2tlci5pZXRmLm9yZy9kb2MvaHRtbC9yZmM3MjMxI3NlY3Rpb24tNy4xLjRcbiAgaWYgKG9wdGlvbnMudmFyeT8uaW5jbHVkZXMoJyonKSkge1xuICAgIHRocm93IG5ldyBFcnJvcihcbiAgICAgICdNaWRkbGV3YXJlIHZhcnkgY29uZmlndXJhdGlvbiBjYW5ub3QgaW5jbHVkZSBcIipcIiwgYXMgaXQgZGlzYWxsb3dzIGVmZmVjdGl2ZSBjYWNoaW5nLidcbiAgICApXG4gIH1cblxuICBjb25zdCBhZGRIZWFkZXIgPSAoYzogQ29udGV4dCkgPT4ge1xuICAgIGlmIChjYWNoZUNvbnRyb2xEaXJlY3RpdmVzKSB7XG4gICAgICBjb25zdCBleGlzdGluZ0RpcmVjdGl2ZXMgPVxuICAgICAgICBjLnJlcy5oZWFkZXJzXG4gICAgICAgICAgLmdldCgnQ2FjaGUtQ29udHJvbCcpXG4gICAgICAgICAgPy5zcGxpdCgnLCcpXG4gICAgICAgICAgLm1hcCgoZCkgPT4gZC50cmltKCkuc3BsaXQoJz0nLCAxKVswXSkgPz8gW11cbiAgICAgIGZvciAoY29uc3QgZGlyZWN0aXZlIG9mIGNhY2hlQ29udHJvbERpcmVjdGl2ZXMpIHtcbiAgICAgICAgbGV0IFtuYW1lLCB2YWx1ZV0gPSBkaXJlY3RpdmUudHJpbSgpLnNwbGl0KCc9JywgMilcbiAgICAgICAgbmFtZSA9IG5hbWUudG9Mb3dlckNhc2UoKVxuICAgICAgICBpZiAoIWV4aXN0aW5nRGlyZWN0aXZlcy5pbmNsdWRlcyhuYW1lKSkge1xuICAgICAgICAgIGMuaGVhZGVyKCdDYWNoZS1Db250cm9sJywgYCR7bmFtZX0ke3ZhbHVlID8gYD0ke3ZhbHVlfWAgOiAnJ31gLCB7IGFwcGVuZDogdHJ1ZSB9KVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHZhcnlEaXJlY3RpdmVzKSB7XG4gICAgICBjb25zdCBleGlzdGluZ0RpcmVjdGl2ZXMgPVxuICAgICAgICBjLnJlcy5oZWFkZXJzXG4gICAgICAgICAgLmdldCgnVmFyeScpXG4gICAgICAgICAgPy5zcGxpdCgnLCcpXG4gICAgICAgICAgLm1hcCgoZCkgPT4gZC50cmltKCkpID8/IFtdXG5cbiAgICAgIGNvbnN0IHZhcnkgPSBBcnJheS5mcm9tKFxuICAgICAgICBuZXcgU2V0KFxuICAgICAgICAgIFsuLi5leGlzdGluZ0RpcmVjdGl2ZXMsIC4uLnZhcnlEaXJlY3RpdmVzXS5tYXAoKGRpcmVjdGl2ZSkgPT4gZGlyZWN0aXZlLnRvTG93ZXJDYXNlKCkpXG4gICAgICAgIClcbiAgICAgICkuc29ydCgpXG5cbiAgICAgIGlmICh2YXJ5LmluY2x1ZGVzKCcqJykpIHtcbiAgICAgICAgYy5oZWFkZXIoJ1ZhcnknLCAnKicpXG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjLmhlYWRlcignVmFyeScsIHZhcnkuam9pbignLCAnKSlcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gYXN5bmMgZnVuY3Rpb24gY2FjaGUoYywgbmV4dCkge1xuICAgIGxldCBrZXkgPSBjLnJlcS51cmxcbiAgICBpZiAob3B0aW9ucy5rZXlHZW5lcmF0b3IpIHtcbiAgICAgIGtleSA9IGF3YWl0IG9wdGlvbnMua2V5R2VuZXJhdG9yKGMpXG4gICAgfVxuXG4gICAgY29uc3QgY2FjaGVOYW1lID1cbiAgICAgIHR5cGVvZiBvcHRpb25zLmNhY2hlTmFtZSA9PT0gJ2Z1bmN0aW9uJyA/IGF3YWl0IG9wdGlvbnMuY2FjaGVOYW1lKGMpIDogb3B0aW9ucy5jYWNoZU5hbWVcbiAgICBjb25zdCBjYWNoZSA9IGF3YWl0IGNhY2hlcy5vcGVuKGNhY2hlTmFtZSlcbiAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGNhY2hlLm1hdGNoKGtleSlcbiAgICBpZiAocmVzcG9uc2UpIHtcbiAgICAgIHJldHVybiBuZXcgUmVzcG9uc2UocmVzcG9uc2UuYm9keSwgcmVzcG9uc2UpXG4gICAgfVxuXG4gICAgYXdhaXQgbmV4dCgpXG4gICAgaWYgKCFjLnJlcy5vaykge1xuICAgICAgcmV0dXJuXG4gICAgfVxuICAgIGFkZEhlYWRlcihjKVxuICAgIGNvbnN0IHJlcyA9IGMucmVzLmNsb25lKClcbiAgICBpZiAob3B0aW9ucy53YWl0KSB7XG4gICAgICBhd2FpdCBjYWNoZS5wdXQoa2V5LCByZXMpXG4gICAgfSBlbHNlIHtcbiAgICAgIGMuZXhlY3V0aW9uQ3R4LndhaXRVbnRpbChjYWNoZS5wdXQoa2V5LCByZXMpKVxuICAgIH1cbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUdBLE9BQU8sTUFBTSxRQUFRLENBQUM7RUFPcEIsSUFBSSxDQUFDLFdBQVcsTUFBTSxFQUFFO0lBQ3RCLFFBQVEsR0FBRyxDQUFDO0lBQ1osT0FBTyxPQUFPLElBQUksT0FBUyxNQUFNO0VBQ25DO0VBRUEsSUFBSSxRQUFRLElBQUksS0FBSyxXQUFXO0lBQzlCLFFBQVEsSUFBSSxHQUFHO0VBQ2pCO0VBRUEsTUFBTSx5QkFBeUIsUUFBUSxZQUFZLEVBQy9DLE1BQU0sS0FDUCxJQUFJLENBQUMsWUFBYyxVQUFVLFdBQVc7RUFDM0MsTUFBTSxpQkFBaUIsTUFBTSxPQUFPLENBQUMsUUFBUSxJQUFJLElBQzdDLFFBQVEsSUFBSSxHQUNaLFFBQVEsSUFBSSxFQUFFLE1BQU0sS0FBSyxJQUFJLENBQUMsWUFBYyxVQUFVLElBQUk7RUFDOUQsMkVBQTJFO0VBQzNFLG1FQUFtRTtFQUNuRSxJQUFJLFFBQVEsSUFBSSxFQUFFLFNBQVMsTUFBTTtJQUMvQixNQUFNLElBQUksTUFDUjtFQUVKO0VBRUEsTUFBTSxZQUFZLENBQUM7SUFDakIsSUFBSSx3QkFBd0I7TUFDMUIsTUFBTSxxQkFDSixFQUFFLEdBQUcsQ0FBQyxPQUFPLENBQ1YsR0FBRyxDQUFDLGtCQUNILE1BQU0sS0FDUCxJQUFJLENBQUMsSUFBTSxFQUFFLElBQUksR0FBRyxLQUFLLENBQUMsS0FBSyxFQUFFLENBQUMsRUFBRSxLQUFLLEVBQUU7TUFDaEQsS0FBSyxNQUFNLGFBQWEsdUJBQXdCO1FBQzlDLElBQUksQ0FBQyxNQUFNLE1BQU0sR0FBRyxVQUFVLElBQUksR0FBRyxLQUFLLENBQUMsS0FBSztRQUNoRCxPQUFPLEtBQUssV0FBVztRQUN2QixJQUFJLENBQUMsbUJBQW1CLFFBQVEsQ0FBQyxPQUFPO1VBQ3RDLEVBQUUsTUFBTSxDQUFDLGlCQUFpQixDQUFDLEVBQUUsS0FBSyxFQUFFLFFBQVEsQ0FBQyxDQUFDLEVBQUUsTUFBTSxDQUFDLEdBQUcsR0FBRyxDQUFDLEVBQUU7WUFBRSxRQUFRO1VBQUs7UUFDakY7TUFDRjtJQUNGO0lBRUEsSUFBSSxnQkFBZ0I7TUFDbEIsTUFBTSxxQkFDSixFQUFFLEdBQUcsQ0FBQyxPQUFPLENBQ1YsR0FBRyxDQUFDLFNBQ0gsTUFBTSxLQUNQLElBQUksQ0FBQyxJQUFNLEVBQUUsSUFBSSxPQUFPLEVBQUU7TUFFL0IsTUFBTSxPQUFPLE1BQU0sSUFBSSxDQUNyQixJQUFJLElBQ0Y7V0FBSTtXQUF1QjtPQUFlLENBQUMsR0FBRyxDQUFDLENBQUMsWUFBYyxVQUFVLFdBQVcsTUFFckYsSUFBSTtNQUVOLElBQUksS0FBSyxRQUFRLENBQUMsTUFBTTtRQUN0QixFQUFFLE1BQU0sQ0FBQyxRQUFRO01BQ25CLE9BQU87UUFDTCxFQUFFLE1BQU0sQ0FBQyxRQUFRLEtBQUssSUFBSSxDQUFDO01BQzdCO0lBQ0Y7RUFDRjtFQUVBLE9BQU8sZUFBZSxNQUFNLENBQUMsRUFBRSxJQUFJO0lBQ2pDLElBQUksTUFBTSxFQUFFLEdBQUcsQ0FBQyxHQUFHO0lBQ25CLElBQUksUUFBUSxZQUFZLEVBQUU7TUFDeEIsTUFBTSxNQUFNLFFBQVEsWUFBWSxDQUFDO0lBQ25DO0lBRUEsTUFBTSxZQUNKLE9BQU8sUUFBUSxTQUFTLEtBQUssYUFBYSxNQUFNLFFBQVEsU0FBUyxDQUFDLEtBQUssUUFBUSxTQUFTO0lBQzFGLE1BQU0sUUFBUSxNQUFNLE9BQU8sSUFBSSxDQUFDO0lBQ2hDLE1BQU0sV0FBVyxNQUFNLE1BQU0sS0FBSyxDQUFDO0lBQ25DLElBQUksVUFBVTtNQUNaLE9BQU8sSUFBSSxTQUFTLFNBQVMsSUFBSSxFQUFFO0lBQ3JDO0lBRUEsTUFBTTtJQUNOLElBQUksQ0FBQyxFQUFFLEdBQUcsQ0FBQyxFQUFFLEVBQUU7TUFDYjtJQUNGO0lBQ0EsVUFBVTtJQUNWLE1BQU0sTUFBTSxFQUFFLEdBQUcsQ0FBQyxLQUFLO0lBQ3ZCLElBQUksUUFBUSxJQUFJLEVBQUU7TUFDaEIsTUFBTSxNQUFNLEdBQUcsQ0FBQyxLQUFLO0lBQ3ZCLE9BQU87TUFDTCxFQUFFLFlBQVksQ0FBQyxTQUFTLENBQUMsTUFBTSxHQUFHLENBQUMsS0FBSztJQUMxQztFQUNGO0FBQ0YsRUFBQyJ9