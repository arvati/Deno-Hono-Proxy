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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2hlbHBlci9jb29raWUvaW5kZXgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBDb250ZXh0IH0gZnJvbSAnLi4vLi4vY29udGV4dC50cydcbmltcG9ydCB7IHBhcnNlLCBwYXJzZVNpZ25lZCwgc2VyaWFsaXplLCBzZXJpYWxpemVTaWduZWQgfSBmcm9tICcuLi8uLi91dGlscy9jb29raWUudHMnXG5pbXBvcnQgdHlwZSB7IENvb2tpZU9wdGlvbnMsIENvb2tpZSwgU2lnbmVkQ29va2llLCBDb29raWVQcmVmaXhPcHRpb25zIH0gZnJvbSAnLi4vLi4vdXRpbHMvY29va2llLnRzJ1xuXG5pbnRlcmZhY2UgR2V0Q29va2llIHtcbiAgKGM6IENvbnRleHQsIGtleTogc3RyaW5nKTogc3RyaW5nIHwgdW5kZWZpbmVkXG4gIChjOiBDb250ZXh0KTogQ29va2llXG4gIChjOiBDb250ZXh0LCBrZXk6IHN0cmluZywgcHJlZml4T3B0aW9uczogQ29va2llUHJlZml4T3B0aW9ucyk6IHN0cmluZyB8IHVuZGVmaW5lZFxufVxuXG5pbnRlcmZhY2UgR2V0U2lnbmVkQ29va2llIHtcbiAgKGM6IENvbnRleHQsIHNlY3JldDogc3RyaW5nIHwgQnVmZmVyU291cmNlLCBrZXk6IHN0cmluZyk6IFByb21pc2U8c3RyaW5nIHwgdW5kZWZpbmVkIHwgZmFsc2U+XG4gIChjOiBDb250ZXh0LCBzZWNyZXQ6IHN0cmluZyk6IFByb21pc2U8U2lnbmVkQ29va2llPlxuICAoXG4gICAgYzogQ29udGV4dCxcbiAgICBzZWNyZXQ6IHN0cmluZyB8IEJ1ZmZlclNvdXJjZSxcbiAgICBrZXk6IHN0cmluZyxcbiAgICBwcmVmaXhPcHRpb25zOiBDb29raWVQcmVmaXhPcHRpb25zXG4gICk6IFByb21pc2U8c3RyaW5nIHwgdW5kZWZpbmVkIHwgZmFsc2U+XG59XG5cbmV4cG9ydCBjb25zdCBnZXRDb29raWU6IEdldENvb2tpZSA9IChjLCBrZXk/LCBwcmVmaXg/OiBDb29raWVQcmVmaXhPcHRpb25zKSA9PiB7XG4gIGNvbnN0IGNvb2tpZSA9IGMucmVxLnJhdy5oZWFkZXJzLmdldCgnQ29va2llJylcbiAgaWYgKHR5cGVvZiBrZXkgPT09ICdzdHJpbmcnKSB7XG4gICAgaWYgKCFjb29raWUpIHtcbiAgICAgIHJldHVybiB1bmRlZmluZWRcbiAgICB9XG4gICAgbGV0IGZpbmFsS2V5ID0ga2V5XG4gICAgaWYgKHByZWZpeCA9PT0gJ3NlY3VyZScpIHtcbiAgICAgIGZpbmFsS2V5ID0gJ19fU2VjdXJlLScgKyBrZXlcbiAgICB9IGVsc2UgaWYgKHByZWZpeCA9PT0gJ2hvc3QnKSB7XG4gICAgICBmaW5hbEtleSA9ICdfX0hvc3QtJyArIGtleVxuICAgIH1cbiAgICBjb25zdCBvYmogPSBwYXJzZShjb29raWUsIGZpbmFsS2V5KVxuICAgIHJldHVybiBvYmpbZmluYWxLZXldXG4gIH1cbiAgaWYgKCFjb29raWUpIHtcbiAgICByZXR1cm4ge31cbiAgfVxuICBjb25zdCBvYmogPSBwYXJzZShjb29raWUpXG4gIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gIHJldHVybiBvYmogYXMgYW55XG59XG5cbmV4cG9ydCBjb25zdCBnZXRTaWduZWRDb29raWU6IEdldFNpZ25lZENvb2tpZSA9IGFzeW5jIChcbiAgYyxcbiAgc2VjcmV0LFxuICBrZXk/LFxuICBwcmVmaXg/OiBDb29raWVQcmVmaXhPcHRpb25zXG4pID0+IHtcbiAgY29uc3QgY29va2llID0gYy5yZXEucmF3LmhlYWRlcnMuZ2V0KCdDb29raWUnKVxuICBpZiAodHlwZW9mIGtleSA9PT0gJ3N0cmluZycpIHtcbiAgICBpZiAoIWNvb2tpZSkge1xuICAgICAgcmV0dXJuIHVuZGVmaW5lZFxuICAgIH1cbiAgICBsZXQgZmluYWxLZXkgPSBrZXlcbiAgICBpZiAocHJlZml4ID09PSAnc2VjdXJlJykge1xuICAgICAgZmluYWxLZXkgPSAnX19TZWN1cmUtJyArIGtleVxuICAgIH0gZWxzZSBpZiAocHJlZml4ID09PSAnaG9zdCcpIHtcbiAgICAgIGZpbmFsS2V5ID0gJ19fSG9zdC0nICsga2V5XG4gICAgfVxuICAgIGNvbnN0IG9iaiA9IGF3YWl0IHBhcnNlU2lnbmVkKGNvb2tpZSwgc2VjcmV0LCBmaW5hbEtleSlcbiAgICByZXR1cm4gb2JqW2ZpbmFsS2V5XVxuICB9XG4gIGlmICghY29va2llKSB7XG4gICAgcmV0dXJuIHt9XG4gIH1cbiAgY29uc3Qgb2JqID0gYXdhaXQgcGFyc2VTaWduZWQoY29va2llLCBzZWNyZXQpXG4gIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gIHJldHVybiBvYmogYXMgYW55XG59XG5cbmV4cG9ydCBjb25zdCBzZXRDb29raWUgPSAoYzogQ29udGV4dCwgbmFtZTogc3RyaW5nLCB2YWx1ZTogc3RyaW5nLCBvcHQ/OiBDb29raWVPcHRpb25zKTogdm9pZCA9PiB7XG4gIC8vIENvb2tpZSBuYW1lcyBwcmVmaXhlZCB3aXRoIF9fU2VjdXJlLSBjYW4gYmUgdXNlZCBvbmx5IGlmIHRoZXkgYXJlIHNldCB3aXRoIHRoZSBzZWN1cmUgYXR0cmlidXRlLlxuICAvLyBDb29raWUgbmFtZXMgcHJlZml4ZWQgd2l0aCBfX0hvc3QtIGNhbiBiZSB1c2VkIG9ubHkgaWYgdGhleSBhcmUgc2V0IHdpdGggdGhlIHNlY3VyZSBhdHRyaWJ1dGUsIG11c3QgaGF2ZSBhIHBhdGggb2YgLyAobWVhbmluZyBhbnkgcGF0aCBhdCB0aGUgaG9zdClcbiAgLy8gYW5kIG11c3Qgbm90IGhhdmUgYSBEb21haW4gYXR0cmlidXRlLlxuICAvLyBSZWFkIG1vcmUgYXQgaHR0cHM6Ly9kZXZlbG9wZXIubW96aWxsYS5vcmcvZW4tVVMvZG9jcy9XZWIvSFRUUC9IZWFkZXJzL1NldC1Db29raWUjY29va2llX3ByZWZpeGVzJ1xuICBsZXQgY29va2llXG4gIGlmIChvcHQ/LnByZWZpeCA9PT0gJ3NlY3VyZScpIHtcbiAgICBjb29raWUgPSBzZXJpYWxpemUoJ19fU2VjdXJlLScgKyBuYW1lLCB2YWx1ZSwgeyBwYXRoOiAnLycsIC4uLm9wdCwgc2VjdXJlOiB0cnVlIH0pXG4gIH0gZWxzZSBpZiAob3B0Py5wcmVmaXggPT09ICdob3N0Jykge1xuICAgIGNvb2tpZSA9IHNlcmlhbGl6ZSgnX19Ib3N0LScgKyBuYW1lLCB2YWx1ZSwge1xuICAgICAgLi4ub3B0LFxuICAgICAgcGF0aDogJy8nLFxuICAgICAgc2VjdXJlOiB0cnVlLFxuICAgICAgZG9tYWluOiB1bmRlZmluZWQsXG4gICAgfSlcbiAgfSBlbHNlIHtcbiAgICBjb29raWUgPSBzZXJpYWxpemUobmFtZSwgdmFsdWUsIHsgcGF0aDogJy8nLCAuLi5vcHQgfSlcbiAgfVxuICBjLmhlYWRlcignc2V0LWNvb2tpZScsIGNvb2tpZSwgeyBhcHBlbmQ6IHRydWUgfSlcbn1cblxuZXhwb3J0IGNvbnN0IHNldFNpZ25lZENvb2tpZSA9IGFzeW5jIChcbiAgYzogQ29udGV4dCxcbiAgbmFtZTogc3RyaW5nLFxuICB2YWx1ZTogc3RyaW5nLFxuICBzZWNyZXQ6IHN0cmluZyB8IEJ1ZmZlclNvdXJjZSxcbiAgb3B0PzogQ29va2llT3B0aW9uc1xuKTogUHJvbWlzZTx2b2lkPiA9PiB7XG4gIGxldCBjb29raWVcbiAgaWYgKG9wdD8ucHJlZml4ID09PSAnc2VjdXJlJykge1xuICAgIGNvb2tpZSA9IGF3YWl0IHNlcmlhbGl6ZVNpZ25lZCgnX19TZWN1cmUtJyArIG5hbWUsIHZhbHVlLCBzZWNyZXQsIHtcbiAgICAgIHBhdGg6ICcvJyxcbiAgICAgIC4uLm9wdCxcbiAgICAgIHNlY3VyZTogdHJ1ZSxcbiAgICB9KVxuICB9IGVsc2UgaWYgKG9wdD8ucHJlZml4ID09PSAnaG9zdCcpIHtcbiAgICBjb29raWUgPSBhd2FpdCBzZXJpYWxpemVTaWduZWQoJ19fSG9zdC0nICsgbmFtZSwgdmFsdWUsIHNlY3JldCwge1xuICAgICAgLi4ub3B0LFxuICAgICAgcGF0aDogJy8nLFxuICAgICAgc2VjdXJlOiB0cnVlLFxuICAgICAgZG9tYWluOiB1bmRlZmluZWQsXG4gICAgfSlcbiAgfSBlbHNlIHtcbiAgICBjb29raWUgPSBhd2FpdCBzZXJpYWxpemVTaWduZWQobmFtZSwgdmFsdWUsIHNlY3JldCwgeyBwYXRoOiAnLycsIC4uLm9wdCB9KVxuICB9XG4gIGMuaGVhZGVyKCdzZXQtY29va2llJywgY29va2llLCB7IGFwcGVuZDogdHJ1ZSB9KVxufVxuXG5leHBvcnQgY29uc3QgZGVsZXRlQ29va2llID0gKGM6IENvbnRleHQsIG5hbWU6IHN0cmluZywgb3B0PzogQ29va2llT3B0aW9ucyk6IHN0cmluZyB8IHVuZGVmaW5lZCA9PiB7XG4gIGNvbnN0IGRlbGV0ZWRDb29raWUgPSBnZXRDb29raWUoYywgbmFtZSlcbiAgc2V0Q29va2llKGMsIG5hbWUsICcnLCB7IC4uLm9wdCwgbWF4QWdlOiAwIH0pXG4gIHJldHVybiBkZWxldGVkQ29va2llXG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQ0EsU0FBUyxLQUFLLEVBQUUsV0FBVyxFQUFFLFNBQVMsRUFBRSxlQUFlLFFBQVEsd0JBQXVCO0FBb0J0RixPQUFPLE1BQU0sWUFBdUIsQ0FBQyxHQUFHLEtBQU07RUFDNUMsTUFBTSxTQUFTLEVBQUUsR0FBRyxDQUFDLEdBQUcsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDO0VBQ3JDLElBQUksT0FBTyxRQUFRLFVBQVU7SUFDM0IsSUFBSSxDQUFDLFFBQVE7TUFDWCxPQUFPO0lBQ1Q7SUFDQSxJQUFJLFdBQVc7SUFDZixJQUFJLFdBQVcsVUFBVTtNQUN2QixXQUFXLGNBQWM7SUFDM0IsT0FBTyxJQUFJLFdBQVcsUUFBUTtNQUM1QixXQUFXLFlBQVk7SUFDekI7SUFDQSxNQUFNLE1BQU0sTUFBTSxRQUFRO0lBQzFCLE9BQU8sR0FBRyxDQUFDLFNBQVM7RUFDdEI7RUFDQSxJQUFJLENBQUMsUUFBUTtJQUNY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