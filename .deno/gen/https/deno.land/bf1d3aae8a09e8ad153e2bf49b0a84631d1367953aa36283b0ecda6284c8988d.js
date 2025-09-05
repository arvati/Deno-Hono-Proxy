import { parse, parseSigned, serialize, serializeSigned } from '../../utils/cookie.ts';
export const getCookie = (c, key, prefix)=>{
  const cookie = c.req.raw.headers.get('Cookie');
  if (typeof key === 'string') {
    if (!cookie) {
      return undefined;
    }
    let finalKey = key;
    if (prefix === 'secure') {
      finalKey = '__Secure-' + key;
    } else if (prefix === 'host') {
      finalKey = '__Host-' + key;
    }
    const obj = parse(cookie, finalKey);
    return obj[finalKey];
  }
  if (!cookie) {
    return {};
  }
  const obj = parse(cookie);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return obj;
};
export const getSignedCookie = async (c, secret, key, prefix)=>{
  const cookie = c.req.raw.headers.get('Cookie');
  if (typeof key === 'string') {
    if (!cookie) {
      return undefined;
    }
    let finalKey = key;
    if (prefix === 'secure') {
      finalKey = '__Secure-' + key;
    } else if (prefix === 'host') {
      finalKey = '__Host-' + key;
    }
    const obj = await parseSigned(cookie, secret, finalKey);
    return obj[finalKey];
  }
  if (!cookie) {
    return {};
  }
  const obj = await parseSigned(cookie, secret);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return obj;
};
export const setCookie = (c, name, value, opt)=>{
  // Cookie names prefixed with __Secure- can be used only if they are set with the secure attribute.
  // Cookie names prefixed with __Host- can be used only if they are set with the secure attribute, must have a path of / (meaning any path at the host)
  // and must not have a Domain attribute.
  // Read more at https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie#cookie_prefixes'
  let cookie;
  if (opt?.prefix === 'secure') {
    cookie = serialize('__Secure-' + name, value, {
      path: '/',
      ...opt,
      secure: true
    });
  } else if (opt?.prefix === 'host') {
    cookie = serialize('__Host-' + name, value, {
      ...opt,
      path: '/',
      secure: true,
      domain: undefined
    });
  } else {
    cookie = serialize(name, value, {
      path: '/',
      ...opt
    });
  }
  c.header('set-cookie', cookie, {
    append: true
  });
};
export const setSignedCookie = async (c, name, value, secret, opt)=>{
  let cookie;
  if (opt?.prefix === 'secure') {
    cookie = await serializeSigned('__Secure-' + name, value, secret, {
      path: '/',
      ...opt,
      secure: true
    });
  } else if (opt?.prefix === 'host') {
    cookie = await serializeSigned('__Host-' + name, value, secret, {
      ...opt,
      path: '/',
      secure: true,
      domain: undefined
    });
  } else {
    cookie = await serializeSigned(name, value, secret, {
      path: '/',
      ...opt
    });
  }
  c.header('set-cookie', cookie, {
    append: true
  });
};
export const deleteCookie = (c, name, opt)=>{
  const deletedCookie = getCookie(c, name);
  setCookie(c, name, '', {
    ...opt,
    maxAge: 0
  });
  return deletedCookie;
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjYvaGVscGVyL2Nvb2tpZS9pbmRleC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IENvbnRleHQgfSBmcm9tICcuLi8uLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHsgcGFyc2UsIHBhcnNlU2lnbmVkLCBzZXJpYWxpemUsIHNlcmlhbGl6ZVNpZ25lZCB9IGZyb20gJy4uLy4uL3V0aWxzL2Nvb2tpZS50cydcbmltcG9ydCB0eXBlIHsgQ29va2llT3B0aW9ucywgQ29va2llLCBTaWduZWRDb29raWUsIENvb2tpZVByZWZpeE9wdGlvbnMgfSBmcm9tICcuLi8uLi91dGlscy9jb29raWUudHMnXG5cbmludGVyZmFjZSBHZXRDb29raWUge1xuICAoYzogQ29udGV4dCwga2V5OiBzdHJpbmcpOiBzdHJpbmcgfCB1bmRlZmluZWRcbiAgKGM6IENvbnRleHQpOiBDb29raWVcbiAgKGM6IENvbnRleHQsIGtleTogc3RyaW5nLCBwcmVmaXhPcHRpb25zOiBDb29raWVQcmVmaXhPcHRpb25zKTogc3RyaW5nIHwgdW5kZWZpbmVkXG59XG5cbmludGVyZmFjZSBHZXRTaWduZWRDb29raWUge1xuICAoYzogQ29udGV4dCwgc2VjcmV0OiBzdHJpbmcgfCBCdWZmZXJTb3VyY2UsIGtleTogc3RyaW5nKTogUHJvbWlzZTxzdHJpbmcgfCB1bmRlZmluZWQgfCBmYWxzZT5cbiAgKGM6IENvbnRleHQsIHNlY3JldDogc3RyaW5nKTogUHJvbWlzZTxTaWduZWRDb29raWU+XG4gIChcbiAgICBjOiBDb250ZXh0LFxuICAgIHNlY3JldDogc3RyaW5nIHwgQnVmZmVyU291cmNlLFxuICAgIGtleTogc3RyaW5nLFxuICAgIHByZWZpeE9wdGlvbnM6IENvb2tpZVByZWZpeE9wdGlvbnNcbiAgKTogUHJvbWlzZTxzdHJpbmcgfCB1bmRlZmluZWQgfCBmYWxzZT5cbn1cblxuZXhwb3J0IGNvbnN0IGdldENvb2tpZTogR2V0Q29va2llID0gKGMsIGtleT8sIHByZWZpeD86IENvb2tpZVByZWZpeE9wdGlvbnMpID0+IHtcbiAgY29uc3QgY29va2llID0gYy5yZXEucmF3LmhlYWRlcnMuZ2V0KCdDb29raWUnKVxuICBpZiAodHlwZW9mIGtleSA9PT0gJ3N0cmluZycpIHtcbiAgICBpZiAoIWNvb2tpZSkge1xuICAgICAgcmV0dXJuIHVuZGVmaW5lZFxuICAgIH1cbiAgICBsZXQgZmluYWxLZXkgPSBrZXlcbiAgICBpZiAocHJlZml4ID09PSAnc2VjdXJlJykge1xuICAgICAgZmluYWxLZXkgPSAnX19TZWN1cmUtJyArIGtleVxuICAgIH0gZWxzZSBpZiAocHJlZml4ID09PSAnaG9zdCcpIHtcbiAgICAgIGZpbmFsS2V5ID0gJ19fSG9zdC0nICsga2V5XG4gICAgfVxuICAgIGNvbnN0IG9iaiA9IHBhcnNlKGNvb2tpZSwgZmluYWxLZXkpXG4gICAgcmV0dXJuIG9ialtmaW5hbEtleV1cbiAgfVxuICBpZiAoIWNvb2tpZSkge1xuICAgIHJldHVybiB7fVxuICB9XG4gIGNvbnN0IG9iaiA9IHBhcnNlKGNvb2tpZSlcbiAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgcmV0dXJuIG9iaiBhcyBhbnlcbn1cblxuZXhwb3J0IGNvbnN0IGdldFNpZ25lZENvb2tpZTogR2V0U2lnbmVkQ29va2llID0gYXN5bmMgKFxuICBjLFxuICBzZWNyZXQsXG4gIGtleT8sXG4gIHByZWZpeD86IENvb2tpZVByZWZpeE9wdGlvbnNcbikgPT4ge1xuICBjb25zdCBjb29raWUgPSBjLnJlcS5yYXcuaGVhZGVycy5nZXQoJ0Nvb2tpZScpXG4gIGlmICh0eXBlb2Yga2V5ID09PSAnc3RyaW5nJykge1xuICAgIGlmICghY29va2llKSB7XG4gICAgICByZXR1cm4gdW5kZWZpbmVkXG4gICAgfVxuICAgIGxldCBmaW5hbEtleSA9IGtleVxuICAgIGlmIChwcmVmaXggPT09ICdzZWN1cmUnKSB7XG4gICAgICBmaW5hbEtleSA9ICdfX1NlY3VyZS0nICsga2V5XG4gICAgfSBlbHNlIGlmIChwcmVmaXggPT09ICdob3N0Jykge1xuICAgICAgZmluYWxLZXkgPSAnX19Ib3N0LScgKyBrZXlcbiAgICB9XG4gICAgY29uc3Qgb2JqID0gYXdhaXQgcGFyc2VTaWduZWQoY29va2llLCBzZWNyZXQsIGZpbmFsS2V5KVxuICAgIHJldHVybiBvYmpbZmluYWxLZXldXG4gIH1cbiAgaWYgKCFjb29raWUpIHtcbiAgICByZXR1cm4ge31cbiAgfVxuICBjb25zdCBvYmogPSBhd2FpdCBwYXJzZVNpZ25lZChjb29raWUsIHNlY3JldClcbiAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgcmV0dXJuIG9iaiBhcyBhbnlcbn1cblxuZXhwb3J0IGNvbnN0IHNldENvb2tpZSA9IChjOiBDb250ZXh0LCBuYW1lOiBzdHJpbmcsIHZhbHVlOiBzdHJpbmcsIG9wdD86IENvb2tpZU9wdGlvbnMpOiB2b2lkID0+IHtcbiAgLy8gQ29va2llIG5hbWVzIHByZWZpeGVkIHdpdGggX19TZWN1cmUtIGNhbiBiZSB1c2VkIG9ubHkgaWYgdGhleSBhcmUgc2V0IHdpdGggdGhlIHNlY3VyZSBhdHRyaWJ1dGUuXG4gIC8vIENvb2tpZSBuYW1lcyBwcmVmaXhlZCB3aXRoIF9fSG9zdC0gY2FuIGJlIHVzZWQgb25seSBpZiB0aGV5IGFyZSBzZXQgd2l0aCB0aGUgc2VjdXJlIGF0dHJpYnV0ZSwgbXVzdCBoYXZlIGEgcGF0aCBvZiAvIChtZWFuaW5nIGFueSBwYXRoIGF0IHRoZSBob3N0KVxuICAvLyBhbmQgbXVzdCBub3QgaGF2ZSBhIERvbWFpbiBhdHRyaWJ1dGUuXG4gIC8vIFJlYWQgbW9yZSBhdCBodHRwczovL2RldmVsb3Blci5tb3ppbGxhLm9yZy9lbi1VUy9kb2NzL1dlYi9IVFRQL0hlYWRlcnMvU2V0LUNvb2tpZSNjb29raWVfcHJlZml4ZXMnXG4gIGxldCBjb29raWVcbiAgaWYgKG9wdD8ucHJlZml4ID09PSAnc2VjdXJlJykge1xuICAgIGNvb2tpZSA9IHNlcmlhbGl6ZSgnX19TZWN1cmUtJyArIG5hbWUsIHZhbHVlLCB7IHBhdGg6ICcvJywgLi4ub3B0LCBzZWN1cmU6IHRydWUgfSlcbiAgfSBlbHNlIGlmIChvcHQ/LnByZWZpeCA9PT0gJ2hvc3QnKSB7XG4gICAgY29va2llID0gc2VyaWFsaXplKCdfX0hvc3QtJyArIG5hbWUsIHZhbHVlLCB7XG4gICAgICAuLi5vcHQsXG4gICAgICBwYXRoOiAnLycsXG4gICAgICBzZWN1cmU6IHRydWUsXG4gICAgICBkb21haW46IHVuZGVmaW5lZCxcbiAgICB9KVxuICB9IGVsc2Uge1xuICAgIGNvb2tpZSA9IHNlcmlhbGl6ZShuYW1lLCB2YWx1ZSwgeyBwYXRoOiAnLycsIC4uLm9wdCB9KVxuICB9XG4gIGMuaGVhZGVyKCdzZXQtY29va2llJywgY29va2llLCB7IGFwcGVuZDogdHJ1ZSB9KVxufVxuXG5leHBvcnQgY29uc3Qgc2V0U2lnbmVkQ29va2llID0gYXN5bmMgKFxuICBjOiBDb250ZXh0LFxuICBuYW1lOiBzdHJpbmcsXG4gIHZhbHVlOiBzdHJpbmcsXG4gIHNlY3JldDogc3RyaW5nIHwgQnVmZmVyU291cmNlLFxuICBvcHQ/OiBDb29raWVPcHRpb25zXG4pOiBQcm9taXNlPHZvaWQ+ID0+IHtcbiAgbGV0IGNvb2tpZVxuICBpZiAob3B0Py5wcmVmaXggPT09ICdzZWN1cmUnKSB7XG4gICAgY29va2llID0gYXdhaXQgc2VyaWFsaXplU2lnbmVkKCdfX1NlY3VyZS0nICsgbmFtZSwgdmFsdWUsIHNlY3JldCwge1xuICAgICAgcGF0aDogJy8nLFxuICAgICAgLi4ub3B0LFxuICAgICAgc2VjdXJlOiB0cnVlLFxuICAgIH0pXG4gIH0gZWxzZSBpZiAob3B0Py5wcmVmaXggPT09ICdob3N0Jykge1xuICAgIGNvb2tpZSA9IGF3YWl0IHNlcmlhbGl6ZVNpZ25lZCgnX19Ib3N0LScgKyBuYW1lLCB2YWx1ZSwgc2VjcmV0LCB7XG4gICAgICAuLi5vcHQsXG4gICAgICBwYXRoOiAnLycsXG4gICAgICBzZWN1cmU6IHRydWUsXG4gICAgICBkb21haW46IHVuZGVmaW5lZCxcbiAgICB9KVxuICB9IGVsc2Uge1xuICAgIGNvb2tpZSA9IGF3YWl0IHNlcmlhbGl6ZVNpZ25lZChuYW1lLCB2YWx1ZSwgc2VjcmV0LCB7IHBhdGg6ICcvJywgLi4ub3B0IH0pXG4gIH1cbiAgYy5oZWFkZXIoJ3NldC1jb29raWUnLCBjb29raWUsIHsgYXBwZW5kOiB0cnVlIH0pXG59XG5cbmV4cG9ydCBjb25zdCBkZWxldGVDb29raWUgPSAoYzogQ29udGV4dCwgbmFtZTogc3RyaW5nLCBvcHQ/OiBDb29raWVPcHRpb25zKTogc3RyaW5nIHwgdW5kZWZpbmVkID0+IHtcbiAgY29uc3QgZGVsZXRlZENvb2tpZSA9IGdldENvb2tpZShjLCBuYW1lKVxuICBzZXRDb29raWUoYywgbmFtZSwgJycsIHsgLi4ub3B0LCBtYXhBZ2U6IDAgfSlcbiAgcmV0dXJuIGRlbGV0ZWRDb29raWVcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFDQSxTQUFTLEtBQUssRUFBRSxXQUFXLEVBQUUsU0FBUyxFQUFFLGVBQWUsUUFBUSx3QkFBdUI7QUFvQnRGLE9BQU8sTUFBTSxZQUF1QixDQUFDLEdBQUcsS0FBTTtFQUM1QyxNQUFNLFNBQVMsRUFBRSxHQUFHLENBQUMsR0FBRyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUM7RUFDckMsSUFBSSxPQUFPLFFBQVEsVUFBVTtJQUMzQixJQUFJLENBQUMsUUFBUTtNQUNYLE9BQU87SUFDVDtJQUNBLElBQUksV0FBVztJQUNmLElBQUksV0FBVyxVQUFVO01BQ3ZCLFdBQVcsY0FBYztJQUMzQixPQUFPLElBQUksV0FBVyxRQUFRO01BQzVCLFdBQVcsWUFBWTtJQUN6QjtJQUNBLE1BQU0sTUFBTSxNQUFNLFFBQVE7SUFDMUIsT0FBTyxHQUFHLENBQUMsU0FBUztFQUN0QjtFQUNBLElBQUksQ0FBQyxRQUFRO0lBQ1gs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