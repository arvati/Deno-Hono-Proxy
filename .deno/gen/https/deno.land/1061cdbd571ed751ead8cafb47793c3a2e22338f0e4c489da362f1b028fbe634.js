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
export const replaceUrlProtocol = (urlString, protocol)=>{
  switch(protocol){
    case 'ws':
      return urlString.replace(/^http/, 'ws');
    case 'http':
      return urlString.replace(/^ws/, 'http');
  }
};
export const removeIndexString = (urlSting)=>{
  if (/^https?:\/\/[^\/]+?\/index$/.test(urlSting)) {
    return urlSting.replace(/\/index$/, '/');
  }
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2NsaWVudC91dGlscy50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IE9iamVjdFR5cGUgfSBmcm9tICcuL3R5cGVzLnRzJ1xuXG5leHBvcnQgY29uc3QgbWVyZ2VQYXRoID0gKGJhc2U6IHN0cmluZywgcGF0aDogc3RyaW5nKSA9PiB7XG4gIGJhc2UgPSBiYXNlLnJlcGxhY2UoL1xcLyskLywgJycpXG4gIGJhc2UgPSBiYXNlICsgJy8nXG4gIHBhdGggPSBwYXRoLnJlcGxhY2UoL15cXC8rLywgJycpXG4gIHJldHVybiBiYXNlICsgcGF0aFxufVxuXG5leHBvcnQgY29uc3QgcmVwbGFjZVVybFBhcmFtID0gKHVybFN0cmluZzogc3RyaW5nLCBwYXJhbXM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4pID0+IHtcbiAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMocGFyYW1zKSkge1xuICAgIGNvbnN0IHJlZyA9IG5ldyBSZWdFeHAoJy86JyArIGsgKyAnKD86e1teL10rfSk/JylcbiAgICB1cmxTdHJpbmcgPSB1cmxTdHJpbmcucmVwbGFjZShyZWcsIGAvJHt2fWApXG4gIH1cbiAgcmV0dXJuIHVybFN0cmluZ1xufVxuXG5leHBvcnQgY29uc3QgcmVwbGFjZVVybFByb3RvY29sID0gKHVybFN0cmluZzogc3RyaW5nLCBwcm90b2NvbDogJ3dzJyB8ICdodHRwJykgPT4ge1xuICBzd2l0Y2ggKHByb3RvY29sKSB7XG4gICAgY2FzZSAnd3MnOlxuICAgICAgcmV0dXJuIHVybFN0cmluZy5yZXBsYWNlKC9eaHR0cC8sICd3cycpXG4gICAgY2FzZSAnaHR0cCc6XG4gICAgICByZXR1cm4gdXJsU3RyaW5nLnJlcGxhY2UoL153cy8sICdodHRwJylcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgcmVtb3ZlSW5kZXhTdHJpbmcgPSAodXJsU3Rpbmc6IHN0cmluZykgPT4ge1xuICBpZiAoL15odHRwcz86XFwvXFwvW15cXC9dKz9cXC9pbmRleCQvLnRlc3QodXJsU3RpbmcpKSB7XG4gICAgcmV0dXJuIHVybFN0aW5nLnJlcGxhY2UoL1xcL2luZGV4JC8sICcvJylcbiAgfVxuICByZXR1cm4gdXJsU3RpbmcucmVwbGFjZSgvXFwvaW5kZXgkLywgJycpXG59XG5cbmZ1bmN0aW9uIGlzT2JqZWN0KGl0ZW06IHVua25vd24pOiBpdGVtIGlzIE9iamVjdFR5cGUge1xuICByZXR1cm4gdHlwZW9mIGl0ZW0gPT09ICdvYmplY3QnICYmIGl0ZW0gIT09IG51bGwgJiYgIUFycmF5LmlzQXJyYXkoaXRlbSlcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGRlZXBNZXJnZTxUPih0YXJnZXQ6IFQsIHNvdXJjZTogUmVjb3JkPHN0cmluZywgdW5rbm93bj4pOiBUIHtcbiAgaWYgKCFpc09iamVjdCh0YXJnZXQpICYmICFpc09iamVjdChzb3VyY2UpKSB7XG4gICAgcmV0dXJuIHNvdXJjZSBhcyBUXG4gIH1cbiAgY29uc3QgbWVyZ2VkID0geyAuLi50YXJnZXQgfSBhcyBPYmplY3RUeXBlPFQ+XG5cbiAgZm9yIChjb25zdCBrZXkgaW4gc291cmNlKSB7XG4gICAgY29uc3QgdmFsdWUgPSBzb3VyY2Vba2V5XVxuICAgIGlmIChpc09iamVjdChtZXJnZWRba2V5XSkgJiYgaXNPYmplY3QodmFsdWUpKSB7XG4gICAgICBtZXJnZWRba2V5XSA9IGRlZXBNZXJnZShtZXJnZWRba2V5XSwgdmFsdWUpXG4gICAgfSBlbHNlIHtcbiAgICAgIG1lcmdlZFtrZXldID0gdmFsdWUgYXMgVFtrZXlvZiBUXSAmIFRcbiAgICB9XG4gIH1cblxuICByZXR1cm4gbWVyZ2VkIGFzIFRcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFFQSxPQUFPLE1BQU0sWUFBWSxDQUFDLE1BQWM7RUFDdEMsT0FBTyxLQUFLLE9BQU8sQ0FBQyxRQUFRO0VBQzVCLE9BQU8sT0FBTztFQUNkLE9BQU8sS0FBSyxPQUFPLENBQUMsUUFBUTtFQUM1QixPQUFPLE9BQU87QUFDaEIsRUFBQztBQUVELE9BQU8sTUFBTSxrQkFBa0IsQ0FBQyxXQUFtQjtFQUNqRCxLQUFLLE1BQU0sQ0FBQyxHQUFHLEVBQUUsSUFBSSxPQUFPLE9BQU8sQ0FBQyxRQUFTO0lBQzNDLE1BQU0sTUFBTSxJQUFJLE9BQU8sT0FBTyxJQUFJO0lBQ2xDLFlBQVksVUFBVSxPQUFPLENBQUMsS0FBSyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUM7RUFDNUM7RUFDQSxPQUFPO0FBQ1QsRUFBQztBQUVELE9BQU8sTUFBTSxxQkFBcUIsQ0FBQyxXQUFtQjtFQUNwRCxPQUFRO0lBQ04sS0FBSztNQUNILE9BQU8sVUFBVSxPQUFPLENBQUMsU0FBUztJQUNwQyxLQUFLO01BQ0gsT0FBTyxVQUFVLE9BQU8sQ0FBQyxPQUFPO0VBQ3BDO0FBQ0YsRUFBQztBQUVELE9BQU8sTUFBTSxvQkFBb0IsQ0FBQztFQUNoQyxJQUFJLDhCQUE4QixJQUFJLENBQUMsV0FBVztJQUNoRCxPQUFPLFNBQVMsT0FBTyxDQUFDLFlBQVk7RUFDdEM7RUFDQSxPQUFPLFNBQVMsT0FBTyxDQUFDLFlBQVk7QUFDdEMsRUFBQztBQUVELFNBQVMsU0FBUyxJQUFhO0VBQzdCLE9BQU8sT0FBTyxTQUFTLFlBQVksU0FBUyxRQUFRLENBQUMsTUFBTSxPQUFPLENBQUM7QUFDckU7QUFFQSxPQUFPLFNBQVMsVUFBYSxNQUFTLEVBQUUsTUFBK0I7RUFDckUsSUFBSSxDQUFDLFNBQVMsV0FBVyxDQUFDLFNBQVMsU0FBUztJQUMxQyxPQUFPO0VBQ1Q7RUFDQSxNQUFNLFNBQVM7SUFBRSxHQUFHLE1BQU07RUFBQztFQUUzQixJQUFLLE1BQU0sT0FBTyxPQUFRO0lBQ3hCLE1BQU0sUUFBUSxNQUFNLENBQUMsSUFBSTtJQUN6QixJQUFJLFNBQVMsTUFBTSxDQUFDLElBQUksS0FBSyxTQUFTLFFBQVE7TUFDNUMsTUFBTSxDQUFDLElBQUksR0FBRyxVQUFVLE1BQU0sQ0FBQyxJQUFJLEVBQUU7SUFDdkMsT0FBTztNQUNMLE1BQU0sQ0FBQyxJQUFJLEdBQUc7SUFDaEI7RUFDRjtFQUVBLE9BQU87QUFDVCJ9