export const splitPath = (path)=>{
  const paths = path.split('/');
  if (paths[0] === '') {
    paths.shift();
  }
  return paths;
};
export const splitRoutingPath = (routePath)=>{
  const { groups, path } = extractGroupsFromPath(routePath);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
};
const extractGroupsFromPath = (path)=>{
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match, index)=>{
    const mark = `@${index}`;
    groups.push([
      mark,
      match
    ]);
    return mark;
  });
  return {
    groups,
    path
  };
};
const replaceGroupMarks = (paths, groups)=>{
  for(let i = groups.length - 1; i >= 0; i--){
    const [mark] = groups[i];
    for(let j = paths.length - 1; j >= 0; j--){
      if (paths[j].includes(mark)) {
        paths[j] = paths[j].replace(mark, groups[i][1]);
        break;
      }
    }
  }
  return paths;
};
const patternCache = {};
export const getPattern = (label)=>{
  // *            => wildcard
  // :id{[0-9]+}  => ([0-9]+)
  // :id          => (.+)
  //const name = ''
  if (label === '*') {
    return '*';
  }
  const match = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match) {
    if (!patternCache[label]) {
      if (match[2]) {
        patternCache[label] = [
          label,
          match[1],
          new RegExp('^' + match[2] + '$')
        ];
      } else {
        patternCache[label] = [
          label,
          match[1],
          true
        ];
      }
    }
    return patternCache[label];
  }
  return null;
};
export const getPath = (request)=>{
  // Optimized: indexOf() + slice() is faster than RegExp
  const url = request.url;
  const queryIndex = url.indexOf('?', 8);
  return url.slice(url.indexOf('/', 8), queryIndex === -1 ? undefined : queryIndex);
};
export const getQueryStrings = (url)=>{
  const queryIndex = url.indexOf('?', 8);
  return queryIndex === -1 ? '' : '?' + url.slice(queryIndex + 1);
};
export const getPathNoStrict = (request)=>{
  const result = getPath(request);
  // if strict routing is false => `/hello/hey/` and `/hello/hey` are treated the same
  return result.length > 1 && result[result.length - 1] === '/' ? result.slice(0, -1) : result;
};
export const mergePath = (...paths)=>{
  let p = '';
  let endsWithSlash = false;
  for (let path of paths){
    /* ['/hey/','/say'] => ['/hey', '/say'] */ if (p[p.length - 1] === '/') {
      p = p.slice(0, -1);
      endsWithSlash = true;
    }
    /* ['/hey','say'] => ['/hey', '/say'] */ if (path[0] !== '/') {
      path = `/${path}`;
    }
    /* ['/hey/', '/'] => `/hey/` */ if (path === '/' && endsWithSlash) {
      p = `${p}/`;
    } else if (path !== '/') {
      p = `${p}${path}`;
    }
    /* ['/', '/'] => `/` */ if (path === '/' && p === '') {
      p = '/';
    }
  }
  return p;
};
export const checkOptionalParameter = (path)=>{
  /*
   If path is `/api/animals/:type?` it will return:
   [`/api/animals`, `/api/animals/:type`]
   in other cases it will return null
  */ if (!path.match(/\:.+\?$/)) {
    return null;
  }
  const segments = path.split('/');
  const results = [];
  let basePath = '';
  segments.forEach((segment)=>{
    if (segment !== '' && !/\:/.test(segment)) {
      basePath += '/' + segment;
    } else if (/\:/.test(segment)) {
      if (/\?/.test(segment)) {
        if (results.length === 0 && basePath === '') {
          results.push('/');
        } else {
          results.push(basePath);
        }
        const optionalSegment = segment.replace('?', '');
        basePath += '/' + optionalSegment;
        results.push(basePath);
      } else {
        basePath += '/' + segment;
      }
    }
  });
  return results.filter((v, i, a)=>a.indexOf(v) === i);
};
// Optimized
const _decodeURI = (value)=>{
  if (!/[%+]/.test(value)) {
    return value;
  }
  if (value.indexOf('+') !== -1) {
    value = value.replace(/\+/g, ' ');
  }
  return /%/.test(value) ? decodeURIComponent_(value) : value;
};
const _getQueryParam = (url, key, multiple)=>{
  let encoded;
  if (!multiple && key && !/[%+]/.test(key)) {
    // optimized for unencoded key
    let keyIndex = url.indexOf(`?${key}`, 8);
    if (keyIndex === -1) {
      keyIndex = url.indexOf(`&${key}`, 8);
    }
    while(keyIndex !== -1){
      const trailingKeyCode = url.charCodeAt(keyIndex + key.length + 1);
      if (trailingKeyCode === 61) {
        const valueIndex = keyIndex + key.length + 2;
        const endIndex = url.indexOf('&', valueIndex);
        return _decodeURI(url.slice(valueIndex, endIndex === -1 ? undefined : endIndex));
      } else if (trailingKeyCode == 38 || isNaN(trailingKeyCode)) {
        return '';
      }
      keyIndex = url.indexOf(`&${key}`, keyIndex + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) {
      return undefined;
    }
  // fallback to default routine
  }
  const results = {};
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf('?', 8);
  while(keyIndex !== -1){
    const nextKeyIndex = url.indexOf('&', keyIndex + 1);
    let valueIndex = url.indexOf('=', keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) {
      valueIndex = -1;
    }
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? undefined : nextKeyIndex : valueIndex);
    if (encoded) {
      name = _decodeURI(name);
    }
    keyIndex = nextKeyIndex;
    if (name === '') {
      continue;
    }
    let value;
    if (valueIndex === -1) {
      value = '';
    } else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? undefined : nextKeyIndex);
      if (encoded) {
        value = _decodeURI(value);
      }
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) {
        results[name] = [];
      }
      results[name].push(value);
    } else {
      results[name] ??= value;
    }
  }
  return key ? results[key] : results;
};
export const getQueryParam = _getQueryParam;
export const getQueryParams = (url, key)=>{
  return _getQueryParam(url, key, true);
};
// `decodeURIComponent` is a long name.
// By making it a function, we can use it commonly when minified, reducing the amount of code.
export const decodeURIComponent_ = decodeURIComponent;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL3V0aWxzL3VybC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJleHBvcnQgdHlwZSBQYXR0ZXJuID0gcmVhZG9ubHkgW3N0cmluZywgc3RyaW5nLCBSZWdFeHAgfCB0cnVlXSB8ICcqJ1xuXG5leHBvcnQgY29uc3Qgc3BsaXRQYXRoID0gKHBhdGg6IHN0cmluZyk6IHN0cmluZ1tdID0+IHtcbiAgY29uc3QgcGF0aHMgPSBwYXRoLnNwbGl0KCcvJylcbiAgaWYgKHBhdGhzWzBdID09PSAnJykge1xuICAgIHBhdGhzLnNoaWZ0KClcbiAgfVxuICByZXR1cm4gcGF0aHNcbn1cblxuZXhwb3J0IGNvbnN0IHNwbGl0Um91dGluZ1BhdGggPSAocm91dGVQYXRoOiBzdHJpbmcpOiBzdHJpbmdbXSA9PiB7XG4gIGNvbnN0IHsgZ3JvdXBzLCBwYXRoIH0gPSBleHRyYWN0R3JvdXBzRnJvbVBhdGgocm91dGVQYXRoKVxuXG4gIGNvbnN0IHBhdGhzID0gc3BsaXRQYXRoKHBhdGgpXG4gIHJldHVybiByZXBsYWNlR3JvdXBNYXJrcyhwYXRocywgZ3JvdXBzKVxufVxuXG5jb25zdCBleHRyYWN0R3JvdXBzRnJvbVBhdGggPSAocGF0aDogc3RyaW5nKTogeyBncm91cHM6IFtzdHJpbmcsIHN0cmluZ11bXTsgcGF0aDogc3RyaW5nIH0gPT4ge1xuICBjb25zdCBncm91cHM6IFtzdHJpbmcsIHN0cmluZ11bXSA9IFtdXG5cbiAgcGF0aCA9IHBhdGgucmVwbGFjZSgvXFx7W159XStcXH0vZywgKG1hdGNoLCBpbmRleCkgPT4ge1xuICAgIGNvbnN0IG1hcmsgPSBgQCR7aW5kZXh9YFxuICAgIGdyb3Vwcy5wdXNoKFttYXJrLCBtYXRjaF0pXG4gICAgcmV0dXJuIG1hcmtcbiAgfSlcblxuICByZXR1cm4geyBncm91cHMsIHBhdGggfVxufVxuXG5jb25zdCByZXBsYWNlR3JvdXBNYXJrcyA9IChwYXRoczogc3RyaW5nW10sIGdyb3VwczogW3N0cmluZywgc3RyaW5nXVtdKTogc3RyaW5nW10gPT4ge1xuICBmb3IgKGxldCBpID0gZ3JvdXBzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgY29uc3QgW21hcmtdID0gZ3JvdXBzW2ldXG5cbiAgICBmb3IgKGxldCBqID0gcGF0aHMubGVuZ3RoIC0gMTsgaiA+PSAwOyBqLS0pIHtcbiAgICAgIGlmIChwYXRoc1tqXS5pbmNsdWRlcyhtYXJrKSkge1xuICAgICAgICBwYXRoc1tqXSA9IHBhdGhzW2pdLnJlcGxhY2UobWFyaywgZ3JvdXBzW2ldWzFdKVxuICAgICAgICBicmVha1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiBwYXRoc1xufVxuXG5jb25zdCBwYXR0ZXJuQ2FjaGU6IHsgW2tleTogc3RyaW5nXTogUGF0dGVybiB9ID0ge31cbmV4cG9ydCBjb25zdCBnZXRQYXR0ZXJuID0gKGxhYmVsOiBzdHJpbmcpOiBQYXR0ZXJuIHwgbnVsbCA9PiB7XG4gIC8vICogICAgICAgICAgICA9PiB3aWxkY2FyZFxuICAvLyA6aWR7WzAtOV0rfSAgPT4gKFswLTldKylcbiAgLy8gOmlkICAgICAgICAgID0+ICguKylcbiAgLy9jb25zdCBuYW1lID0gJydcblxuICBpZiAobGFiZWwgPT09ICcqJykge1xuICAgIHJldHVybiAnKidcbiAgfVxuXG4gIGNvbnN0IG1hdGNoID0gbGFiZWwubWF0Y2goL15cXDooW15cXHtcXH1dKykoPzpcXHsoLispXFx9KT8kLylcbiAgaWYgKG1hdGNoKSB7XG4gICAgaWYgKCFwYXR0ZXJuQ2FjaGVbbGFiZWxdKSB7XG4gICAgICBpZiAobWF0Y2hbMl0pIHtcbiAgICAgICAgcGF0dGVybkNhY2hlW2xhYmVsXSA9IFtsYWJlbCwgbWF0Y2hbMV0sIG5ldyBSZWdFeHAoJ14nICsgbWF0Y2hbMl0gKyAnJCcpXVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcGF0dGVybkNhY2hlW2xhYmVsXSA9IFtsYWJlbCwgbWF0Y2hbMV0sIHRydWVdXG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHBhdHRlcm5DYWNoZVtsYWJlbF1cbiAgfVxuXG4gIHJldHVybiBudWxsXG59XG5cbmV4cG9ydCBjb25zdCBnZXRQYXRoID0gKHJlcXVlc3Q6IFJlcXVlc3QpOiBzdHJpbmcgPT4ge1xuICAvLyBPcHRpbWl6ZWQ6IGluZGV4T2YoKSArIHNsaWNlKCkgaXMgZmFzdGVyIHRoYW4gUmVnRXhwXG4gIGNvbnN0IHVybCA9IHJlcXVlc3QudXJsXG4gIGNvbnN0IHF1ZXJ5SW5kZXggPSB1cmwuaW5kZXhPZignPycsIDgpXG4gIHJldHVybiB1cmwuc2xpY2UodXJsLmluZGV4T2YoJy8nLCA4KSwgcXVlcnlJbmRleCA9PT0gLTEgPyB1bmRlZmluZWQgOiBxdWVyeUluZGV4KVxufVxuXG5leHBvcnQgY29uc3QgZ2V0UXVlcnlTdHJpbmdzID0gKHVybDogc3RyaW5nKTogc3RyaW5nID0+IHtcbiAgY29uc3QgcXVlcnlJbmRleCA9IHVybC5pbmRleE9mKCc/JywgOClcbiAgcmV0dXJuIHF1ZXJ5SW5kZXggPT09IC0xID8gJycgOiAnPycgKyB1cmwuc2xpY2UocXVlcnlJbmRleCArIDEpXG59XG5cbmV4cG9ydCBjb25zdCBnZXRQYXRoTm9TdHJpY3QgPSAocmVxdWVzdDogUmVxdWVzdCk6IHN0cmluZyA9PiB7XG4gIGNvbnN0IHJlc3VsdCA9IGdldFBhdGgocmVxdWVzdClcblxuICAvLyBpZiBzdHJpY3Qgcm91dGluZyBpcyBmYWxzZSA9PiBgL2hlbGxvL2hleS9gIGFuZCBgL2hlbGxvL2hleWAgYXJlIHRyZWF0ZWQgdGhlIHNhbWVcbiAgcmV0dXJuIHJlc3VsdC5sZW5ndGggPiAxICYmIHJlc3VsdFtyZXN1bHQubGVuZ3RoIC0gMV0gPT09ICcvJyA/IHJlc3VsdC5zbGljZSgwLCAtMSkgOiByZXN1bHRcbn1cblxuZXhwb3J0IGNvbnN0IG1lcmdlUGF0aCA9ICguLi5wYXRoczogc3RyaW5nW10pOiBzdHJpbmcgPT4ge1xuICBsZXQgcDogc3RyaW5nID0gJydcbiAgbGV0IGVuZHNXaXRoU2xhc2ggPSBmYWxzZVxuXG4gIGZvciAobGV0IHBhdGggb2YgcGF0aHMpIHtcbiAgICAvKiBbJy9oZXkvJywnL3NheSddID0+IFsnL2hleScsICcvc2F5J10gKi9cbiAgICBpZiAocFtwLmxlbmd0aCAtIDFdID09PSAnLycpIHtcbiAgICAgIHAgPSBwLnNsaWNlKDAsIC0xKVxuICAgICAgZW5kc1dpdGhTbGFzaCA9IHRydWVcbiAgICB9XG5cbiAgICAvKiBbJy9oZXknLCdzYXknXSA9PiBbJy9oZXknLCAnL3NheSddICovXG4gICAgaWYgKHBhdGhbMF0gIT09ICcvJykge1xuICAgICAgcGF0aCA9IGAvJHtwYXRofWBcbiAgICB9XG5cbiAgICAvKiBbJy9oZXkvJywgJy8nXSA9PiBgL2hleS9gICovXG4gICAgaWYgKHBhdGggPT09ICcvJyAmJiBlbmRzV2l0aFNsYXNoKSB7XG4gICAgICBwID0gYCR7cH0vYFxuICAgIH0gZWxzZSBpZiAocGF0aCAhPT0gJy8nKSB7XG4gICAgICBwID0gYCR7cH0ke3BhdGh9YFxuICAgIH1cblxuICAgIC8qIFsnLycsICcvJ10gPT4gYC9gICovXG4gICAgaWYgKHBhdGggPT09ICcvJyAmJiBwID09PSAnJykge1xuICAgICAgcCA9ICcvJ1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiBwXG59XG5cbmV4cG9ydCBjb25zdCBjaGVja09wdGlvbmFsUGFyYW1ldGVyID0gKHBhdGg6IHN0cmluZyk6IHN0cmluZ1tdIHwgbnVsbCA9PiB7XG4gIC8qXG4gICBJZiBwYXRoIGlzIGAvYXBpL2FuaW1hbHMvOnR5cGU/YCBpdCB3aWxsIHJldHVybjpcbiAgIFtgL2FwaS9hbmltYWxzYCwgYC9hcGkvYW5pbWFscy86dHlwZWBdXG4gICBpbiBvdGhlciBjYXNlcyBpdCB3aWxsIHJldHVybiBudWxsXG4gICovXG5cbiAgaWYgKCFwYXRoLm1hdGNoKC9cXDouK1xcPyQvKSkge1xuICAgIHJldHVybiBudWxsXG4gIH1cblxuICBjb25zdCBzZWdtZW50cyA9IHBhdGguc3BsaXQoJy8nKVxuICBjb25zdCByZXN1bHRzOiBzdHJpbmdbXSA9IFtdXG4gIGxldCBiYXNlUGF0aCA9ICcnXG5cbiAgc2VnbWVudHMuZm9yRWFjaCgoc2VnbWVudCkgPT4ge1xuICAgIGlmIChzZWdtZW50ICE9PSAnJyAmJiAhL1xcOi8udGVzdChzZWdtZW50KSkge1xuICAgICAgYmFzZVBhdGggKz0gJy8nICsgc2VnbWVudFxuICAgIH0gZWxzZSBpZiAoL1xcOi8udGVzdChzZWdtZW50KSkge1xuICAgICAgaWYgKC9cXD8vLnRlc3Qoc2VnbWVudCkpIHtcbiAgICAgICAgaWYgKHJlc3VsdHMubGVuZ3RoID09PSAwICYmIGJhc2VQYXRoID09PSAnJykge1xuICAgICAgICAgIHJlc3VsdHMucHVzaCgnLycpXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmVzdWx0cy5wdXNoKGJhc2VQYXRoKVxuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG9wdGlvbmFsU2VnbWVudCA9IHNlZ21lbnQucmVwbGFjZSgnPycsICcnKVxuICAgICAgICBiYXNlUGF0aCArPSAnLycgKyBvcHRpb25hbFNlZ21lbnRcbiAgICAgICAgcmVzdWx0cy5wdXNoKGJhc2VQYXRoKVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYmFzZVBhdGggKz0gJy8nICsgc2VnbWVudFxuICAgICAgfVxuICAgIH1cbiAgfSlcblxuICByZXR1cm4gcmVzdWx0cy5maWx0ZXIoKHYsIGksIGEpID0+IGEuaW5kZXhPZih2KSA9PT0gaSlcbn1cblxuLy8gT3B0aW1pemVkXG5jb25zdCBfZGVjb2RlVVJJID0gKHZhbHVlOiBzdHJpbmcpID0+IHtcbiAgaWYgKCEvWyUrXS8udGVzdCh2YWx1ZSkpIHtcbiAgICByZXR1cm4gdmFsdWVcbiAgfVxuICBpZiAodmFsdWUuaW5kZXhPZignKycpICE9PSAtMSkge1xuICAgIHZhbHVlID0gdmFsdWUucmVwbGFjZSgvXFwrL2csICcgJylcbiAgfVxuICByZXR1cm4gLyUvLnRlc3QodmFsdWUpID8gZGVjb2RlVVJJQ29tcG9uZW50Xyh2YWx1ZSkgOiB2YWx1ZVxufVxuXG5jb25zdCBfZ2V0UXVlcnlQYXJhbSA9IChcbiAgdXJsOiBzdHJpbmcsXG4gIGtleT86IHN0cmluZyxcbiAgbXVsdGlwbGU/OiBib29sZWFuXG4pOiBzdHJpbmcgfCB1bmRlZmluZWQgfCBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+IHwgc3RyaW5nW10gfCBSZWNvcmQ8c3RyaW5nLCBzdHJpbmdbXT4gPT4ge1xuICBsZXQgZW5jb2RlZFxuXG4gIGlmICghbXVsdGlwbGUgJiYga2V5ICYmICEvWyUrXS8udGVzdChrZXkpKSB7XG4gICAgLy8gb3B0aW1pemVkIGZvciB1bmVuY29kZWQga2V5XG5cbiAgICBsZXQga2V5SW5kZXggPSB1cmwuaW5kZXhPZihgPyR7a2V5fWAsIDgpXG4gICAgaWYgKGtleUluZGV4ID09PSAtMSkge1xuICAgICAga2V5SW5kZXggPSB1cmwuaW5kZXhPZihgJiR7a2V5fWAsIDgpXG4gICAgfVxuICAgIHdoaWxlIChrZXlJbmRleCAhPT0gLTEpIHtcbiAgICAgIGNvbnN0IHRyYWlsaW5nS2V5Q29kZSA9IHVybC5jaGFyQ29kZUF0KGtleUluZGV4ICsga2V5Lmxlbmd0aCArIDEpXG4gICAgICBpZiAodHJhaWxpbmdLZXlDb2RlID09PSA2MSkge1xuICAgICAgICBjb25zdCB2YWx1ZUluZGV4ID0ga2V5SW5kZXggKyBrZXkubGVuZ3RoICsgMlxuICAgICAgICBjb25zdCBlbmRJbmRleCA9IHVybC5pbmRleE9mKCcmJywgdmFsdWVJbmRleClcbiAgICAgICAgcmV0dXJuIF9kZWNvZGVVUkkodXJsLnNsaWNlKHZhbHVlSW5kZXgsIGVuZEluZGV4ID09PSAtMSA/IHVuZGVmaW5lZCA6IGVuZEluZGV4KSlcbiAgICAgIH0gZWxzZSBpZiAodHJhaWxpbmdLZXlDb2RlID09IDM4IHx8IGlzTmFOKHRyYWlsaW5nS2V5Q29kZSkpIHtcbiAgICAgICAgcmV0dXJuICcnXG4gICAgICB9XG4gICAgICBrZXlJbmRleCA9IHVybC5pbmRleE9mKGAmJHtrZXl9YCwga2V5SW5kZXggKyAxKVxuICAgIH1cblxuICAgIGVuY29kZWQgPSAvWyUrXS8udGVzdCh1cmwpXG4gICAgaWYgKCFlbmNvZGVkKSB7XG4gICAgICByZXR1cm4gdW5kZWZpbmVkXG4gICAgfVxuICAgIC8vIGZhbGxiYWNrIHRvIGRlZmF1bHQgcm91dGluZVxuICB9XG5cbiAgY29uc3QgcmVzdWx0czogUmVjb3JkPHN0cmluZywgc3RyaW5nPiB8IFJlY29yZDxzdHJpbmcsIHN0cmluZ1tdPiA9IHt9XG4gIGVuY29kZWQgPz89IC9bJStdLy50ZXN0KHVybClcblxuICBsZXQga2V5SW5kZXggPSB1cmwuaW5kZXhPZignPycsIDgpXG4gIHdoaWxlIChrZXlJbmRleCAhPT0gLTEpIHtcbiAgICBjb25zdCBuZXh0S2V5SW5kZXggPSB1cmwuaW5kZXhPZignJicsIGtleUluZGV4ICsgMSlcbiAgICBsZXQgdmFsdWVJbmRleCA9IHVybC5pbmRleE9mKCc9Jywga2V5SW5kZXgpXG4gICAgaWYgKHZhbHVlSW5kZXggPiBuZXh0S2V5SW5kZXggJiYgbmV4dEtleUluZGV4ICE9PSAtMSkge1xuICAgICAgdmFsdWVJbmRleCA9IC0xXG4gICAgfVxuICAgIGxldCBuYW1lID0gdXJsLnNsaWNlKFxuICAgICAga2V5SW5kZXggKyAxLFxuICAgICAgdmFsdWVJbmRleCA9PT0gLTEgPyAobmV4dEtleUluZGV4ID09PSAtMSA/IHVuZGVmaW5lZCA6IG5leHRLZXlJbmRleCkgOiB2YWx1ZUluZGV4XG4gICAgKVxuICAgIGlmIChlbmNvZGVkKSB7XG4gICAgICBuYW1lID0gX2RlY29kZVVSSShuYW1lKVxuICAgIH1cblxuICAgIGtleUluZGV4ID0gbmV4dEtleUluZGV4XG5cbiAgICBpZiAobmFtZSA9PT0gJycpIHtcbiAgICAgIGNvbnRpbnVlXG4gICAgfVxuXG4gICAgbGV0IHZhbHVlXG4gICAgaWYgKHZhbHVlSW5kZXggPT09IC0xKSB7XG4gICAgICB2YWx1ZSA9ICcnXG4gICAgfSBlbHNlIHtcbiAgICAgIHZhbHVlID0gdXJsLnNsaWNlKHZhbHVlSW5kZXggKyAxLCBuZXh0S2V5SW5kZXggPT09IC0xID8gdW5kZWZpbmVkIDogbmV4dEtleUluZGV4KVxuICAgICAgaWYgKGVuY29kZWQpIHtcbiAgICAgICAgdmFsdWUgPSBfZGVjb2RlVVJJKHZhbHVlKVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChtdWx0aXBsZSkge1xuICAgICAgaWYgKCEocmVzdWx0c1tuYW1lXSAmJiBBcnJheS5pc0FycmF5KHJlc3VsdHNbbmFtZV0pKSkge1xuICAgICAgICByZXN1bHRzW25hbWVdID0gW11cbiAgICAgIH1cbiAgICAgIDsocmVzdWx0c1tuYW1lXSBhcyBzdHJpbmdbXSkucHVzaCh2YWx1ZSlcbiAgICB9IGVsc2Uge1xuICAgICAgcmVzdWx0c1tuYW1lXSA/Pz0gdmFsdWVcbiAgICB9XG4gIH1cblxuICByZXR1cm4ga2V5ID8gcmVzdWx0c1trZXldIDogcmVzdWx0c1xufVxuXG5leHBvcnQgY29uc3QgZ2V0UXVlcnlQYXJhbTogKFxuICB1cmw6IHN0cmluZyxcbiAga2V5Pzogc3RyaW5nXG4pID0+IHN0cmluZyB8IHVuZGVmaW5lZCB8IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSBfZ2V0UXVlcnlQYXJhbSBhcyAoXG4gIHVybDogc3RyaW5nLFxuICBrZXk/OiBzdHJpbmdcbikgPT4gc3RyaW5nIHwgdW5kZWZpbmVkIHwgUmVjb3JkPHN0cmluZywgc3RyaW5nPlxuXG5leHBvcnQgY29uc3QgZ2V0UXVlcnlQYXJhbXMgPSAoXG4gIHVybDogc3RyaW5nLFxuICBrZXk/OiBzdHJpbmdcbik6IHN0cmluZ1tdIHwgdW5kZWZpbmVkIHwgUmVjb3JkPHN0cmluZywgc3RyaW5nW10+ID0+IHtcbiAgcmV0dXJuIF9nZXRRdWVyeVBhcmFtKHVybCwga2V5LCB0cnVlKSBhcyBzdHJpbmdbXSB8IHVuZGVmaW5lZCB8IFJlY29yZDxzdHJpbmcsIHN0cmluZ1tdPlxufVxuXG4vLyBgZGVjb2RlVVJJQ29tcG9uZW50YCBpcyBhIGxvbmcgbmFtZS5cbi8vIEJ5IG1ha2luZyBpdCBhIGZ1bmN0aW9uLCB3ZSBjYW4gdXNlIGl0IGNvbW1vbmx5IHdoZW4gbWluaWZpZWQsIHJlZHVjaW5nIHRoZSBhbW91bnQgb2YgY29kZS5cbmV4cG9ydCBjb25zdCBkZWNvZGVVUklDb21wb25lbnRfID0gZGVjb2RlVVJJQ29tcG9uZW50XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBRUEsT0FBTyxNQUFNLFlBQVksQ0FBQztFQUN4QixNQUFNLFFBQVEsS0FBSyxLQUFLLENBQUM7RUFDekIsSUFBSSxLQUFLLENBQUMsRUFBRSxLQUFLLElBQUk7SUFDbkIsTUFBTSxLQUFLO0VBQ2I7RUFDQSxPQUFPO0FBQ1QsRUFBQztBQUVELE9BQU8sTUFBTSxtQkFBbUIsQ0FBQztFQUMvQixNQUFNLEVBQUUsTUFBTSxFQUFFLElBQUksRUFBRSxHQUFHLHNCQUFzQjtFQUUvQyxNQUFNLFFBQVEsVUFBVTtFQUN4QixPQUFPLGtCQUFrQixPQUFPO0FBQ2xDLEVBQUM7QUFFRCxNQUFNLHdCQUF3QixDQUFDO0VBQzdCLE1BQU0sU0FBNkIsRUFBRTtFQUVyQyxPQUFPLEtBQUssT0FBTyxDQUFDLGNBQWMsQ0FBQyxPQUFPO0lBQ3hDLE1BQU0sT0FBTyxDQUFDLENBQUMsRUFBRSxNQUFNLENBQUM7SUFDeEIsT0FBTyxJQUFJLENBQUM7TUFBQztNQUFNO0tBQU07SUFDekIsT0FBTztFQUNUO0VBRUEsT0FBTztJQUFFO0lBQVE7RUFBSztBQUN4QjtBQUVBLE1BQU0sb0JBQW9CLENBQUMsT0FBaUI7RUFDMUMsSUFBSyxJQUFJLElBQUksT0FBTyxNQUFNLEdBQUcsR0FBRyxLQUFLLEdBQUcsSUFBSztJQUMzQyxNQUFNLENBQUMsS0FBSyxHQUFHLE1BQU0sQ0FBQyxFQUFFO0lBRXhCLElBQUssSUFBSSxJQUFJLE1BQU0sTUFBTSxHQUFHLEdBQUcsS0FBSyxHQUFHLElBQUs7TUFDMUMsSUFBSSxLQUFLLENBQUMsRUFBRSxDQUFDLFFBQVEsQ0FBQyxPQUFPO1FBQzNCLEtBQUssQ0FBQyxFQUFFLEdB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