/**
 * Trim the trailing slash from the URL if it does have one. For example, `/path/to/page/` will be redirected to `/path/to/page`.
 * @access public
 * @example app.use(trimTrailingSlash())
 */ export const trimTrailingSlash = ()=>{
  return async function trimTrailingSlash(c, next) {
    await next();
    if (c.res.status === 404 && c.req.method === 'GET' && c.req.path !== '/' && c.req.path[c.req.path.length - 1] === '/') {
      const url = new URL(c.req.url);
      url.pathname = url.pathname.substring(0, url.pathname.length - 1);
      c.res = c.redirect(url.toString(), 301);
    }
  };
};
/**
 * Append a trailing slash to the URL if it doesn't have one. For example, `/path/to/page` will be redirected to `/path/to/page/`.
 * @access public
 * @example app.use(appendTrailingSlash())
 */ export const appendTrailingSlash = ()=>{
  return async function appendTrailingSlash(c, next) {
    await next();
    if (c.res.status === 404 && c.req.method === 'GET' && c.req.path[c.req.path.length - 1] !== '/') {
      const url = new URL(c.req.url);
      url.pathname += '/';
      c.res = c.redirect(url.toString(), 301);
    }
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvdHJhaWxpbmctc2xhc2gvaW5kZXgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBNaWRkbGV3YXJlSGFuZGxlciB9IGZyb20gJy4uLy4uL3R5cGVzLnRzJ1xuXG4vKipcbiAqIFRyaW0gdGhlIHRyYWlsaW5nIHNsYXNoIGZyb20gdGhlIFVSTCBpZiBpdCBkb2VzIGhhdmUgb25lLiBGb3IgZXhhbXBsZSwgYC9wYXRoL3RvL3BhZ2UvYCB3aWxsIGJlIHJlZGlyZWN0ZWQgdG8gYC9wYXRoL3RvL3BhZ2VgLlxuICogQGFjY2VzcyBwdWJsaWNcbiAqIEBleGFtcGxlIGFwcC51c2UodHJpbVRyYWlsaW5nU2xhc2goKSlcbiAqL1xuZXhwb3J0IGNvbnN0IHRyaW1UcmFpbGluZ1NsYXNoID0gKCk6IE1pZGRsZXdhcmVIYW5kbGVyID0+IHtcbiAgcmV0dXJuIGFzeW5jIGZ1bmN0aW9uIHRyaW1UcmFpbGluZ1NsYXNoKGMsIG5leHQpIHtcbiAgICBhd2FpdCBuZXh0KClcblxuICAgIGlmIChcbiAgICAgIGMucmVzLnN0YXR1cyA9PT0gNDA0ICYmXG4gICAgICBjLnJlcS5tZXRob2QgPT09ICdHRVQnICYmXG4gICAgICBjLnJlcS5wYXRoICE9PSAnLycgJiZcbiAgICAgIGMucmVxLnBhdGhbYy5yZXEucGF0aC5sZW5ndGggLSAxXSA9PT0gJy8nXG4gICAgKSB7XG4gICAgICBjb25zdCB1cmwgPSBuZXcgVVJMKGMucmVxLnVybClcbiAgICAgIHVybC5wYXRobmFtZSA9IHVybC5wYXRobmFtZS5zdWJzdHJpbmcoMCwgdXJsLnBhdGhuYW1lLmxlbmd0aCAtIDEpXG5cbiAgICAgIGMucmVzID0gYy5yZWRpcmVjdCh1cmwudG9TdHJpbmcoKSwgMzAxKVxuICAgIH1cbiAgfVxufVxuXG4vKipcbiAqIEFwcGVuZCBhIHRyYWlsaW5nIHNsYXNoIHRvIHRoZSBVUkwgaWYgaXQgZG9lc24ndCBoYXZlIG9uZS4gRm9yIGV4YW1wbGUsIGAvcGF0aC90by9wYWdlYCB3aWxsIGJlIHJlZGlyZWN0ZWQgdG8gYC9wYXRoL3RvL3BhZ2UvYC5cbiAqIEBhY2Nlc3MgcHVibGljXG4gKiBAZXhhbXBsZSBhcHAudXNlKGFwcGVuZFRyYWlsaW5nU2xhc2goKSlcbiAqL1xuZXhwb3J0IGNvbnN0IGFwcGVuZFRyYWlsaW5nU2xhc2ggPSAoKTogTWlkZGxld2FyZUhhbmRsZXIgPT4ge1xuICByZXR1cm4gYXN5bmMgZnVuY3Rpb24gYXBwZW5kVHJhaWxpbmdTbGFzaChjLCBuZXh0KSB7XG4gICAgYXdhaXQgbmV4dCgpXG5cbiAgICBpZiAoXG4gICAgICBjLnJlcy5zdGF0dXMgPT09IDQwNCAmJlxuICAgICAgYy5yZXEubWV0aG9kID09PSAnR0VUJyAmJlxuICAgICAgYy5yZXEucGF0aFtjLnJlcS5wYXRoLmxlbmd0aCAtIDFdICE9PSAnLydcbiAgICApIHtcbiAgICAgIGNvbnN0IHVybCA9IG5ldyBVUkwoYy5yZXEudXJsKVxuICAgICAgdXJsLnBhdGhuYW1lICs9ICcvJ1xuXG4gICAgICBjLnJlcyA9IGMucmVkaXJlY3QodXJsLnRvU3RyaW5nKCksIDMwMSlcbiAgICB9XG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFFQTs7OztDQUlDLEdBQ0QsT0FBTyxNQUFNLG9CQUFvQjtFQUMvQixPQUFPLGVBQWUsa0JBQWtCLENBQUMsRUFBRSxJQUFJO0lBQzdDLE1BQU07SUFFTixJQUNFLEVBQUUsR0FBRyxDQUFDLE1BQU0sS0FBSyxPQUNqQixFQUFFLEdBQUcsQ0FBQyxNQUFNLEtBQUssU0FDakIsRUFBRSxHQUFHLENBQUMsSUFBSSxLQUFLLE9BQ2YsRUFBRSxHQUFHLENBQUMsSUFBSSxDQUFDLEVBQUUsR0FBRyxDQUFDLElBQUksQ0FBQyxNQUFNLEdBQUcsRUFBRSxLQUFLLEtBQ3RDO01BQ0EsTUFBTSxNQUFNLElBQUksSUFBSSxFQUFFLEdBQUcsQ0FBQyxHQUFHO01BQzdCLElBQUksUUFBUSxHQUFHLElBQUksUUFBUSxDQUFDLFNBQVMsQ0FBQyxHQUFHLElBQUksUUFBUSxDQUFDLE1BQU0sR0FBRztNQUUvRCxFQUFFLEdBQUcsR0FBRyxFQUFFLFFBQVEsQ0FBQyxJQUFJLFFBQVEsSUFBSTtJQUNyQztFQUNGO0FBQ0YsRUFBQztBQUVEOzs7O0NBSUMsR0FDRCxPQUFPLE1BQU0sc0JBQXNCO0VBQ2pDLE9BQU8sZUFBZSxvQkFBb0IsQ0FBQyxFQUFFLElBQUk7SUFDL0MsTUFBTTtJQUVOLElBQ0UsRUFBRSxHQUFHLENBQUMsTUFBTSxLQUFLLE9BQ2pCLEVBQUUsR0FBRyxDQUFDLE1BQU0sS0FBSyxTQUNqQixFQUFFLEdBQUcsQ0FBQyxJQUFJLENBQUMsRUFBRSxHQUFHLENBQUMsSUFBSSxDQUFDLE1BQU0sR0FBRyxFQUFFLEtBQUssS0FDdEM7TUFDQSxNQUFNLE1BQU0sSUFBSSxJQUFJLEVBQUUsR0FBRyxDQUFDLEdBQUc7TUFDN0IsSUFBSSxRQUFRLElBQUk7TUFFaEIsRUFBRSxHQUFHLEdBQUcsRUFBRSxRQUFRLENBQUMsSUFBSSxRQUFRLElBQUk7SUFDckM7RUFDRjtBQUNGLEVBQUMifQ==