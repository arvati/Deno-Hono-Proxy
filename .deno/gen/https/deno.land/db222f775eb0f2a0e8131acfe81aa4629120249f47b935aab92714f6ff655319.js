export const mergePath = (base, path)=>{
  base = base.replace(/\/+$/, '');
  base = base + '/';
  path = path.replace(/^\/+/, '');
  return base + path;
};
export const replaceUrlParam = (urlString, params)=>{
  for (const [k, v] of Object.entries(params)){
    const reg = new RegExp('/:' + k + '(?:{[^/]+})?');
    urlString = urlString.replace(reg, `/${v}`);
  }
  return urlString;
};
export const removeIndexString = (urlSting)=>{
  return urlSting.replace(/\/index$/, '');
};
function isObject(item) {
  return typeof item === 'object' && item !== null && !Array.isArray(item);
}
export function deepMerge(target, source) {
  if (!isObject(target) && !isObject(source)) {
    return source;
  }
  const merged = {
    ...target
  };
  for(const key in source){
    const value = source[key];
    if (isObject(merged[key]) && isObject(value)) {
      merged[key] = deepMerge(merged[key], value);
    } else {
      merged[key] = value;
    }
  }
  return merged;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvY2xpZW50L3V0aWxzLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgT2JqZWN0VHlwZSB9IGZyb20gJy4vdHlwZXMudHMnXG5cbmV4cG9ydCBjb25zdCBtZXJnZVBhdGggPSAoYmFzZTogc3RyaW5nLCBwYXRoOiBzdHJpbmcpID0+IHtcbiAgYmFzZSA9IGJhc2UucmVwbGFjZSgvXFwvKyQvLCAnJylcbiAgYmFzZSA9IGJhc2UgKyAnLydcbiAgcGF0aCA9IHBhdGgucmVwbGFjZSgvXlxcLysvLCAnJylcbiAgcmV0dXJuIGJhc2UgKyBwYXRoXG59XG5cbmV4cG9ydCBjb25zdCByZXBsYWNlVXJsUGFyYW0gPSAodXJsU3RyaW5nOiBzdHJpbmcsIHBhcmFtczogUmVjb3JkPHN0cmluZywgc3RyaW5nPikgPT4ge1xuICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhwYXJhbXMpKSB7XG4gICAgY29uc3QgcmVnID0gbmV3IFJlZ0V4cCgnLzonICsgayArICcoPzp7W14vXSt9KT8nKVxuICAgIHVybFN0cmluZyA9IHVybFN0cmluZy5yZXBsYWNlKHJlZywgYC8ke3Z9YClcbiAgfVxuICByZXR1cm4gdXJsU3RyaW5nXG59XG5cbmV4cG9ydCBjb25zdCByZW1vdmVJbmRleFN0cmluZyA9ICh1cmxTdGluZzogc3RyaW5nKSA9PiB7XG4gIHJldHVybiB1cmxTdGluZy5yZXBsYWNlKC9cXC9pbmRleCQvLCAnJylcbn1cblxuZnVuY3Rpb24gaXNPYmplY3QoaXRlbTogdW5rbm93bik6IGl0ZW0gaXMgT2JqZWN0VHlwZSB7XG4gIHJldHVybiB0eXBlb2YgaXRlbSA9PT0gJ29iamVjdCcgJiYgaXRlbSAhPT0gbnVsbCAmJiAhQXJyYXkuaXNBcnJheShpdGVtKVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZGVlcE1lcmdlPFQ+KHRhcmdldDogVCwgc291cmNlOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPik6IFQge1xuICBpZiAoIWlzT2JqZWN0KHRhcmdldCkgJiYgIWlzT2JqZWN0KHNvdXJjZSkpIHtcbiAgICByZXR1cm4gc291cmNlIGFzIFRcbiAgfVxuICBjb25zdCBtZXJnZWQgPSB7IC4uLnRhcmdldCB9IGFzIE9iamVjdFR5cGU8VD5cblxuICBmb3IgKGNvbnN0IGtleSBpbiBzb3VyY2UpIHtcbiAgICBjb25zdCB2YWx1ZSA9IHNvdXJjZVtrZXldXG4gICAgaWYgKGlzT2JqZWN0KG1lcmdlZFtrZXldKSAmJiBpc09iamVjdCh2YWx1ZSkpIHtcbiAgICAgIG1lcmdlZFtrZXldID0gZGVlcE1lcmdlKG1lcmdlZFtrZXldLCB2YWx1ZSlcbiAgICB9IGVsc2Uge1xuICAgICAgbWVyZ2VkW2tleV0gPSB2YWx1ZSBhcyBUW2tleW9mIFRdICYgVFxuICAgIH1cbiAgfVxuXG4gIHJldHVybiBtZXJnZWQgYXMgVFxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUVBLE9BQU8sTUFBTSxZQUFZLENBQUMsTUFBYztFQUN0QyxPQUFPLEtBQUssT0FBTyxDQUFDLFFBQVE7RUFDNUIsT0FBTyxPQUFPO0VBQ2QsT0FBTyxLQUFLLE9BQU8sQ0FBQyxRQUFRO0VBQzVCLE9BQU8sT0FBTztBQUNoQixFQUFDO0FBRUQsT0FBTyxNQUFNLGtCQUFrQixDQUFDLFdBQW1CO0VBQ2pELEtBQUssTUFBTSxDQUFDLEdBQUcsRUFBRSxJQUFJLE9BQU8sT0FBTyxDQUFDLFFBQVM7SUFDM0MsTUFBTSxNQUFNLElBQUksT0FBTyxPQUFPLElBQUk7SUFDbEMsWUFBWSxVQUFVLE9BQU8sQ0FBQyxLQUFLLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQztFQUM1QztFQUNBLE9BQU87QUFDVCxFQUFDO0FBRUQsT0FBTyxNQUFNLG9CQUFvQixDQUFDO0VBQ2hDLE9BQU8sU0FBUyxPQUFPLENBQUMsWUFBWTtBQUN0QyxFQUFDO0FBRUQsU0FBUyxTQUFTLElBQWE7RUFDN0IsT0FBTyxPQUFPLFNBQVMsWUFBWSxTQUFTLFFBQVEsQ0FBQyxNQUFNLE9BQU8sQ0FBQztBQUNyRTtBQUVBLE9BQU8sU0FBUyxVQUFhLE1BQVMsRUFBRSxNQUErQjtFQUNyRSxJQUFJLENBQUMsU0FBUyxXQUFXLENBQUMsU0FBUyxTQUFTO0lBQzFDLE9BQU87RUFDVDtFQUNBLE1BQU0sU0FBUztJQUFFLEdBQUcsTUFBTTtFQUFDO0VBRTNCLElBQUssTUFBTSxPQUFPLE9BQVE7SUFDeEIsTUFBTSxRQUFRLE1BQU0sQ0FBQyxJQUFJO0lBQ3pCLElBQUksU0FBUyxNQUFNLENBQUMsSUFBSSxLQUFLLFNBQVMsUUFBUTtNQUM1QyxNQUFNLENBQUMsSUFBSSxHQUFHLFVBQVUsTUFBTSxDQUFDLElBQUksRUFBRTtJQUN2QyxPQUFPO01BQ0wsTUFBTSxDQUFDLElBQUksR0FBRztJQUNoQjtFQUNGO0VBRUEsT0FBTztBQUNUIn0=