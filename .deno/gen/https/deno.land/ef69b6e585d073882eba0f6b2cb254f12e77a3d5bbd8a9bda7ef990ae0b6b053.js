/* eslint-disable @typescript-eslint/no-explicit-any */ import { parseBody } from './utils/body.ts';
import { getQueryParam, getQueryParams, decodeURIComponent_ } from './utils/url.ts';
export class HonoRequest {
  /**
   * `.raw` can get the raw Request object.
   * @example
   * ```ts
   * // For Cloudflare Workers
   * app.post('/', async (c) => {
   *   const metadata = c.req.raw.cf?.hostMetadata?
   *   ...
   * })
   * ```
   * @see https://hono.dev/api/request#raw
   */ raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  /**
   * `.path` can get the pathname of the request.
   * @example
   * ```ts
   * app.get('/about/me', (c) => {
   *   const pathname = c.req.path // `/about/me`
   * })
   * ```
   * @see https://hono.dev/api/request#path
   */ path;
  bodyCache = {};
  constructor(request, path = '/', matchResult = [
    []
  ]){
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
    this.#validatedData = {};
  }
  param(key) {
    return key ? this.getDecodedParam(key) : this.getAllDecodedParams();
  }
  getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex][1][key];
    const param = this.getParamValue(paramKey);
    return param ? /\%/.test(param) ? decodeURIComponent_(param) : param : undefined;
  }
  getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex][1]);
    for (const key of keys){
      const value = this.getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value && typeof value === 'string') {
        decoded[key] = /\%/.test(value) ? decodeURIComponent_(value) : value;
      }
    }
    return decoded;
  }
  getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) {
      return this.raw.headers.get(name.toLowerCase()) ?? undefined;
    }
    const headerData = {};
    this.raw.headers.forEach((value, key)=>{
      headerData[key] = value;
    });
    return headerData;
  }
  /**
   * `.parseBody()` can parse Request body of type `multipart/form-data` or `application/x-www-form-urlencoded`
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.parseBody()
   * })
   * ```
   * @see https://hono.dev/api/request#parsebody
   */ async parseBody(options) {
    if (this.bodyCache.parsedBody) {
      return this.bodyCache.parsedBody;
    }
    const parsedBody = await parseBody(this, options);
    this.bodyCache.parsedBody = parsedBody;
    return parsedBody;
  }
  cachedBody = (key)=>{
    const { bodyCache, raw } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) {
      return cachedBody;
    }
    if (!bodyCache[key]) {
      for (const keyOfBodyCache of Object.keys(bodyCache)){
        if (keyOfBodyCache === 'parsedBody') {
          continue;
        }
        return (async ()=>{
          // @ts-expect-error bodyCache[keyOfBodyCache] can be passed as a body
          let body = await bodyCache[keyOfBodyCache];
          if (keyOfBodyCache === 'json') {
            body = JSON.stringify(body);
          }
          return await new Response(body)[key]();
        })();
      }
    }
    return bodyCache[key] = raw[key]();
  };
  /**
   * `.json()` can parse Request body of type `application/json`
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.json()
   * })
   * ```
   * @see https://hono.dev/api/request#json
   */ json() {
    return this.cachedBody('json');
  }
  /**
   * `.text()` can parse Request body of type `text/plain`
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.text()
   * })
   * ```
   * @see https://hono.dev/api/request#text
   */ text() {
    return this.cachedBody('text');
  }
  /**
   * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.arrayBuffer()
   * })
   * ```
   * @see https://hono.dev/api/request#arraybuffer
   */ arrayBuffer() {
    return this.cachedBody('arrayBuffer');
  }
  blob() {
    return this.cachedBody('blob');
  }
  formData() {
    return this.cachedBody('formData');
  }
  addValidatedData(target, data) {
    this.#validatedData[target] = data;
  }
  valid(target) {
    return this.#validatedData[target];
  }
  /**
   * `.url()` can get the request url strings.
   * @example
   * ```ts
   * app.get('/about/me', (c) => {
   *   const url = c.req.url // `http://localhost:8787/about/me`
   *   ...
   * })
   * ```
   * @see https://hono.dev/api/request#url
   */ get url() {
    return this.raw.url;
  }
  /**
   * `.method()` can get the method name of the request.
   * @example
   * ```ts
   * app.get('/about/me', (c) => {
   *   const method = c.req.method // `GET`
   * })
   * ```
   * @see https://hono.dev/api/request#method
   */ get method() {
    return this.raw.method;
  }
  /**
   * `.matchedRoutes()` can return a matched route in the handler
   * @example
   * ```ts
   * app.use('*', async function logger(c, next) {
   *   await next()
   *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
   *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
   *     console.log(
   *       method,
   *       ' ',
   *       path,
   *       ' '.repeat(Math.max(10 - path.length, 0)),
   *       name,
   *       i === c.req.routeIndex ? '<- respond from here' : ''
   *     )
   *   })
   * })
   * ```
   * @see https://hono.dev/api/request#matchedroutes
   */ get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]])=>route);
  }
  /**
   * `routePath()` can retrieve the path registered within the handler
   * @example
   * ```ts
   * app.get('/posts/:id', (c) => {
   *   return c.json({ path: c.req.routePath })
   * })
   * ```
   * @see https://hono.dev/api/request#routepath
   */ get routePath() {
    return this.#matchResult[0].map(([[, route]])=>route)[this.routeIndex].path;
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL3JlcXVlc3QudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLyogZXNsaW50LWRpc2FibGUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueSAqL1xuaW1wb3J0IHR5cGUgeyBSZXN1bHQgfSBmcm9tICcuL3JvdXRlci50cydcbmltcG9ydCB0eXBlIHtcbiAgSW5wdXQsXG4gIElucHV0VG9EYXRhQnlUYXJnZXQsXG4gIFBhcmFtS2V5cyxcbiAgUGFyYW1LZXlUb1JlY29yZCxcbiAgUmVtb3ZlUXVlc3Rpb24sXG4gIFZhbGlkYXRpb25UYXJnZXRzLFxuICBSb3V0ZXJSb3V0ZSxcbn0gZnJvbSAnLi90eXBlcy50cydcbmltcG9ydCB7IHBhcnNlQm9keSB9IGZyb20gJy4vdXRpbHMvYm9keS50cydcbmltcG9ydCB0eXBlIHsgQm9keURhdGEsIFBhcnNlQm9keU9wdGlvbnMgfSBmcm9tICcuL3V0aWxzL2JvZHkudHMnXG5pbXBvcnQgdHlwZSB7IFVuaW9uVG9JbnRlcnNlY3Rpb24gfSBmcm9tICcuL3V0aWxzL3R5cGVzLnRzJ1xuaW1wb3J0IHsgZ2V0UXVlcnlQYXJhbSwgZ2V0UXVlcnlQYXJhbXMsIGRlY29kZVVSSUNvbXBvbmVudF8gfSBmcm9tICcuL3V0aWxzL3VybC50cydcblxudHlwZSBCb2R5ID0ge1xuICBqc29uOiBhbnlcbiAgdGV4dDogc3RyaW5nXG4gIGFycmF5QnVmZmVyOiBBcnJheUJ1ZmZlclxuICBibG9iOiBCbG9iXG4gIGZvcm1EYXRhOiBGb3JtRGF0YVxufVxudHlwZSBCb2R5Q2FjaGUgPSBQYXJ0aWFsPEJvZHkgJiB7IHBhcnNlZEJvZHk6IEJvZHlEYXRhIH0+XG5cbmV4cG9ydCBjbGFzcyBIb25vUmVxdWVzdDxQIGV4dGVuZHMgc3RyaW5nID0gJy8nLCBJIGV4dGVuZHMgSW5wdXRbJ291dCddID0ge30+IHtcbiAgLyoqXG4gICAqIGAucmF3YCBjYW4gZ2V0IHRoZSByYXcgUmVxdWVzdCBvYmplY3QuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIC8vIEZvciBDbG91ZGZsYXJlIFdvcmtlcnNcbiAgICogYXBwLnBvc3QoJy8nLCBhc3luYyAoYykgPT4ge1xuICAgKiAgIGNvbnN0IG1ldGFkYXRhID0gYy5yZXEucmF3LmNmPy5ob3N0TWV0YWRhdGE/XG4gICAqICAgLi4uXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjcmF3XG4gICAqL1xuICByYXc6IFJlcXVlc3RcblxuICAjdmFsaWRhdGVkRGF0YTogeyBbSyBpbiBrZXlvZiBWYWxpZGF0aW9uVGFyZ2V0c10/OiB7fSB9IC8vIFNob3J0IG5hbWUgb2YgdmFsaWRhdGVkRGF0YVxuICAjbWF0Y2hSZXN1bHQ6IFJlc3VsdDxbdW5rbm93biwgUm91dGVyUm91dGVdPlxuICByb3V0ZUluZGV4OiBudW1iZXIgPSAwXG4gIC8qKlxuICAgKiBgLnBhdGhgIGNhbiBnZXQgdGhlIHBhdGhuYW1lIG9mIHRoZSByZXF1ZXN0LlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvYWJvdXQvbWUnLCAoYykgPT4ge1xuICAgKiAgIGNvbnN0IHBhdGhuYW1lID0gYy5yZXEucGF0aCAvLyBgL2Fib3V0L21lYFxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yZXF1ZXN0I3BhdGhcbiAgICovXG4gIHBhdGg6IHN0cmluZ1xuICBib2R5Q2FjaGU6IEJvZHlDYWNoZSA9IHt9XG5cbiAgY29uc3RydWN0b3IoXG4gICAgcmVxdWVzdDogUmVxdWVzdCxcbiAgICBwYXRoOiBzdHJpbmcgPSAnLycsXG4gICAgbWF0Y2hSZXN1bHQ6IFJlc3VsdDxbdW5rbm93biwgUm91dGVyUm91dGVdPiA9IFtbXV1cbiAgKSB7XG4gICAgdGhpcy5yYXcgPSByZXF1ZXN0XG4gICAgdGhpcy5wYXRoID0gcGF0aFxuICAgIHRoaXMuI21hdGNoUmVzdWx0ID0gbWF0Y2hSZXN1bHRcbiAgICB0aGlzLiN2YWxpZGF0ZWREYXRhID0ge31cbiAgfVxuXG4gIC8qKlxuICAgKiBgLnJlcS5wYXJhbSgpYCBnZXRzIHRoZSBwYXRoIHBhcmFtZXRlcnMuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGNvbnN0IG5hbWUgPSBjLnJlcS5wYXJhbSgnbmFtZScpXG4gICAqIC8vIG9yIGFsbCBwYXJhbWV0ZXJzIGF0IG9uY2VcbiAgICogY29uc3QgeyBpZCwgY29tbWVudF9pZCB9ID0gYy5yZXEucGFyYW0oKVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yb3V0aW5nI3BhdGgtcGFyYW1ldGVyXG4gICAqL1xuICBwYXJhbTxQMiBleHRlbmRzIFBhcmFtS2V5czxQPiA9IFBhcmFtS2V5czxQPj4oa2V5OiBQMiBleHRlbmRzIGAke2luZmVyIF99P2AgPyBuZXZlciA6IFAyKTogc3RyaW5nXG4gIHBhcmFtPFAyIGV4dGVuZHMgUmVtb3ZlUXVlc3Rpb248UGFyYW1LZXlzPFA+PiA9IFJlbW92ZVF1ZXN0aW9uPFBhcmFtS2V5czxQPj4+KFxuICAgIGtleTogUDJcbiAgKTogc3RyaW5nIHwgdW5kZWZpbmVkXG4gIHBhcmFtKGtleTogc3RyaW5nKTogc3RyaW5nIHwgdW5kZWZpbmVkXG4gIHBhcmFtPFAyIGV4dGVuZHMgc3RyaW5nID0gUD4oKTogVW5pb25Ub0ludGVyc2VjdGlvbjxQYXJhbUtleVRvUmVjb3JkPFBhcmFtS2V5czxQMj4+PlxuICBwYXJhbShrZXk/OiBzdHJpbmcpOiB1bmtub3duIHtcbiAgICByZXR1cm4ga2V5ID8gdGhpcy5nZXREZWNvZGVkUGFyYW0oa2V5KSA6IHRoaXMuZ2V0QWxsRGVjb2RlZFBhcmFtcygpXG4gIH1cblxuICBwcml2YXRlIGdldERlY29kZWRQYXJhbShrZXk6IHN0cmluZyk6IHN0cmluZyB8IHVuZGVmaW5lZCB7XG4gICAgY29uc3QgcGFyYW1LZXkgPSB0aGlzLiNtYXRjaFJlc3VsdFswXVt0aGlzLnJvdXRlSW5kZXhdWzFdW2tleV1cbiAgICBjb25zdCBwYXJhbSA9IHRoaXMuZ2V0UGFyYW1WYWx1ZShwYXJhbUtleSlcblxuICAgIHJldHVybiBwYXJhbSA/ICgvXFwlLy50ZXN0KHBhcmFtKSA/IGRlY29kZVVSSUNvbXBvbmVudF8ocGFyYW0pIDogcGFyYW0pIDogdW5kZWZpbmVkXG4gIH1cblxuICBwcml2YXRlIGdldEFsbERlY29kZWRQYXJhbXMoKTogUmVjb3JkPHN0cmluZywgc3RyaW5nPiB7XG4gICAgY29uc3QgZGVjb2RlZDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHt9XG5cbiAgICBjb25zdCBrZXlzID0gT2JqZWN0LmtleXModGhpcy4jbWF0Y2hSZXN1bHRbMF1bdGhpcy5yb3V0ZUluZGV4XVsxXSlcbiAgICBmb3IgKGNvbnN0IGtleSBvZiBrZXlzKSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IHRoaXMuZ2V0UGFyYW1WYWx1ZSh0aGlzLiNtYXRjaFJlc3VsdFswXVt0aGlzLnJvdXRlSW5kZXhdWzFdW2tleV0pXG4gICAgICBpZiAodmFsdWUgJiYgdHlwZW9mIHZhbHVlID09PSAnc3RyaW5nJykge1xuICAgICAgICBkZWNvZGVkW2tleV0gPSAvXFwlLy50ZXN0KHZhbHVlKSA/IGRlY29kZVVSSUNvbXBvbmVudF8odmFsdWUpIDogdmFsdWVcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gZGVjb2RlZFxuICB9XG5cbiAgcHJpdmF0ZSBnZXRQYXJhbVZhbHVlKHBhcmFtS2V5OiBhbnkpOiBzdHJpbmcgfCB1bmRlZmluZWQge1xuICAgIHJldHVybiB0aGlzLiNtYXRjaFJlc3VsdFsxXSA/IHRoaXMuI21hdGNoUmVzdWx0WzFdW3BhcmFtS2V5IGFzIGFueV0gOiBwYXJhbUtleVxuICB9XG5cbiAgLyoqXG4gICAqIGAucXVlcnkoKWAgY2FuIGdldCBxdWVyeXN0cmluZyBwYXJhbWV0ZXJzLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiAvLyBRdWVyeSBwYXJhbXNcbiAgICogYXBwLmdldCgnL3NlYXJjaCcsIChjKSA9PiB7XG4gICAqICAgY29uc3QgcXVlcnkgPSBjLnJlcS5xdWVyeSgncScpXG4gICAqIH0pXG4gICAqXG4gICAqIC8vIEdldCBhbGwgcGFyYW1zIGF0IG9uY2VcbiAgICogYXBwLmdldCgnL3NlYXJjaCcsIChjKSA9PiB7XG4gICAqICAgY29uc3QgeyBxLCBsaW1pdCwgb2Zmc2V0IH0gPSBjLnJlcS5xdWVyeSgpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjcXVlcnlcbiAgICovXG4gIHF1ZXJ5KGtleTogc3RyaW5nKTogc3RyaW5nIHwgdW5kZWZpbmVkXG4gIHF1ZXJ5KCk6IFJlY29yZDxzdHJpbmcsIHN0cmluZz5cbiAgcXVlcnkoa2V5Pzogc3RyaW5nKSB7XG4gICAgcmV0dXJuIGdldFF1ZXJ5UGFyYW0odGhpcy51cmwsIGtleSlcbiAgfVxuXG4gIC8qKlxuICAgKiBgLnF1ZXJpZXMoKWAgY2FuIGdldCBtdWx0aXBsZSBxdWVyeXN0cmluZyBwYXJhbWV0ZXIgdmFsdWVzLCBlLmcuIC9zZWFyY2g/dGFncz1BJnRhZ3M9QlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvc2VhcmNoJywgKGMpID0+IHtcbiAgICogICAvLyB0YWdzIHdpbGwgYmUgc3RyaW5nW11cbiAgICogICBjb25zdCB0YWdzID0gYy5yZXEucXVlcmllcygndGFncycpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjcXVlcmllc1xuICAgKi9cbiAgcXVlcmllcyhrZXk6IHN0cmluZyk6IHN0cmluZ1tdIHwgdW5kZWZpbmVkXG4gIHF1ZXJpZXMoKTogUmVjb3JkPHN0cmluZywgc3RyaW5nW10+XG4gIHF1ZXJpZXMoa2V5Pzogc3RyaW5nKSB7XG4gICAgcmV0dXJuIGdldFF1ZXJ5UGFyYW1zKHRoaXMudXJsLCBrZXkpXG4gIH1cblxuICAvKipcbiAgICogYC5oZWFkZXIoKWAgY2FuIGdldCB0aGUgcmVxdWVzdCBoZWFkZXIgdmFsdWUuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy8nLCAoYykgPT4ge1xuICAgKiAgIGNvbnN0IHVzZXJBZ2VudCA9IGMucmVxLmhlYWRlcignVXNlci1BZ2VudCcpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjaGVhZGVyXG4gICAqL1xuICBoZWFkZXIobmFtZTogc3RyaW5nKTogc3RyaW5nIHwgdW5kZWZpbmVkXG4gIGhlYWRlcigpOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+XG4gIGhlYWRlcihuYW1lPzogc3RyaW5nKSB7XG4gICAgaWYgKG5hbWUpIHtcbiAgICAgIHJldHVybiB0aGlzLnJhdy5oZWFkZXJzLmdldChuYW1lLnRvTG93ZXJDYXNlKCkpID8/IHVuZGVmaW5lZFxuICAgIH1cblxuICAgIGNvbnN0IGhlYWRlckRhdGE6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IHVuZGVmaW5lZD4gPSB7fVxuICAgIHRoaXMucmF3LmhlYWRlcnMuZm9yRWFjaCgodmFsdWUsIGtleSkgPT4ge1xuICAgICAgaGVhZGVyRGF0YVtrZXldID0gdmFsdWVcbiAgICB9KVxuICAgIHJldHVybiBoZWFkZXJEYXRhXG4gIH1cblxuICAvKipcbiAgICogYC5wYXJzZUJvZHkoKWAgY2FuIHBhcnNlIFJlcXVlc3QgYm9keSBvZiB0eXBlIGBtdWx0aXBhcnQvZm9ybS1kYXRhYCBvciBgYXBwbGljYXRpb24veC13d3ctZm9ybS11cmxlbmNvZGVkYFxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAucG9zdCgnL2VudHJ5JywgYXN5bmMgKGMpID0+IHtcbiAgICogICBjb25zdCBib2R5ID0gYXdhaXQgYy5yZXEucGFyc2VCb2R5KClcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNwYXJzZWJvZHlcbiAgICovXG4gIGFzeW5jIHBhcnNlQm9keTxUIGV4dGVuZHMgQm9keURhdGEgPSBCb2R5RGF0YT4ob3B0aW9ucz86IFBhcnNlQm9keU9wdGlvbnMpOiBQcm9taXNlPFQ+IHtcbiAgICBpZiAodGhpcy5ib2R5Q2FjaGUucGFyc2VkQm9keSkge1xuICAgICAgcmV0dXJuIHRoaXMuYm9keUNhY2hlLnBhcnNlZEJvZHkgYXMgVFxuICAgIH1cbiAgICBjb25zdCBwYXJzZWRCb2R5ID0gYXdhaXQgcGFyc2VCb2R5PFQ+KHRoaXMsIG9wdGlvbnMpXG4gICAgdGhpcy5ib2R5Q2FjaGUucGFyc2VkQm9keSA9IHBhcnNlZEJvZHlcbiAgICByZXR1cm4gcGFyc2VkQm9keVxuICB9XG5cbiAgcHJpdmF0ZSBjYWNoZWRCb2R5ID0gKGtleToga2V5b2YgQm9keSkgPT4ge1xuICAgIGNvbnN0IHsgYm9keUNhY2hlLCByYXcgfSA9IHRoaXNcbiAgICBjb25zdCBjYWNoZWRCb2R5ID0gYm9keUNhY2hlW2tleV1cblxuICAgIGlmIChjYWNoZWRCb2R5KSB7XG4gICAgICByZXR1cm4gY2FjaGVkQm9keVxuICAgIH1cblxuICAgIGlmICghYm9keUNhY2hlW2tleV0pIHtcbiAgICAgIGZvciAoY29uc3Qga2V5T2ZCb2R5Q2FjaGUgb2YgT2JqZWN0LmtleXMoYm9keUNhY2hlKSkge1xuICAgICAgICBpZiAoa2V5T2ZCb2R5Q2FjaGUgPT09ICdwYXJzZWRCb2R5Jykge1xuICAgICAgICAgIGNvbnRpbnVlXG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgLy8gQHRzLWV4cGVjdC1lcnJvciBib2R5Q2FjaGVba2V5T2ZCb2R5Q2FjaGVdIGNhbiBiZSBwYXNzZWQgYXMgYSBib2R5XG4gICAgICAgICAgbGV0IGJvZHkgPSBhd2FpdCBib2R5Q2FjaGVba2V5T2ZCb2R5Q2FjaGVdXG4gICAgICAgICAgaWYgKGtleU9mQm9keUNhY2hlID09PSAnanNvbicpIHtcbiAgICAgICAgICAgIGJvZHkgPSBKU09OLnN0cmluZ2lmeShib2R5KVxuICAgICAgICAgIH1cbiAgICAgICAgICByZXR1cm4gYXdhaXQgbmV3IFJlc3BvbnNlKGJvZHkpW2tleV0oKVxuICAgICAgICB9KSgpXG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIChib2R5Q2FjaGVba2V5XSA9IHJhd1trZXldKCkpXG4gIH1cblxuICAvKipcbiAgICogYC5qc29uKClgIGNhbiBwYXJzZSBSZXF1ZXN0IGJvZHkgb2YgdHlwZSBgYXBwbGljYXRpb24vanNvbmBcbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLnBvc3QoJy9lbnRyeScsIGFzeW5jIChjKSA9PiB7XG4gICAqICAgY29uc3QgYm9keSA9IGF3YWl0IGMucmVxLmpzb24oKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yZXF1ZXN0I2pzb25cbiAgICovXG4gIGpzb248VCA9IGFueT4oKTogUHJvbWlzZTxUPiB7XG4gICAgcmV0dXJuIHRoaXMuY2FjaGVkQm9keSgnanNvbicpXG4gIH1cblxuICAvKipcbiAgICogYC50ZXh0KClgIGNhbiBwYXJzZSBSZXF1ZXN0IGJvZHkgb2YgdHlwZSBgdGV4dC9wbGFpbmBcbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLnBvc3QoJy9lbnRyeScsIGFzeW5jIChjKSA9PiB7XG4gICAqICAgY29uc3QgYm9keSA9IGF3YWl0IGMucmVxLnRleHQoKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yZXF1ZXN0I3RleHRcbiAgICovXG4gIHRleHQoKTogUHJvbWlzZTxzdHJpbmc+IHtcbiAgICByZXR1cm4gdGhpcy5jYWNoZWRCb2R5KCd0ZXh0JylcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmFycmF5QnVmZmVyKClgIHBhcnNlIFJlcXVlc3QgYm9keSBhcyBhbiBgQXJyYXlCdWZmZXJgXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5wb3N0KCcvZW50cnknLCBhc3luYyAoYykgPT4ge1xuICAgKiAgIGNvbnN0IGJvZHkgPSBhd2FpdCBjLnJlcS5hcnJheUJ1ZmZlcigpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjYXJyYXlidWZmZXJcbiAgICovXG4gIGFycmF5QnVmZmVyKCk6IFByb21pc2U8QXJyYXlCdWZmZXI+IHtcbiAgICByZXR1cm4gdGhpcy5jYWNoZWRCb2R5KCdhcnJheUJ1ZmZlcicpXG4gIH1cblxuICBibG9iKCk6IFByb21pc2U8QmxvYj4ge1xuICAgIHJldHVybiB0aGlzLmNhY2hlZEJvZHkoJ2Jsb2InKVxuICB9XG5cbiAgZm9ybURhdGEoKTogUHJvbWlzZTxGb3JtRGF0YT4ge1xuICAgIHJldHVybiB0aGlzLmNhY2hlZEJvZHkoJ2Zvcm1EYXRhJylcbiAgfVxuXG4gIGFkZFZhbGlkYXRlZERhdGEodGFyZ2V0OiBrZXlvZiBWYWxpZGF0aW9uVGFyZ2V0cywgZGF0YToge30pIHtcbiAgICB0aGlzLiN2YWxpZGF0ZWREYXRhW3RhcmdldF0gPSBkYXRhXG4gIH1cblxuICB2YWxpZDxUIGV4dGVuZHMga2V5b2YgSSAmIGtleW9mIFZhbGlkYXRpb25UYXJnZXRzPih0YXJnZXQ6IFQpOiBJbnB1dFRvRGF0YUJ5VGFyZ2V0PEksIFQ+XG4gIHZhbGlkKHRhcmdldDoga2V5b2YgVmFsaWRhdGlvblRhcmdldHMpIHtcbiAgICByZXR1cm4gdGhpcy4jdmFsaWRhdGVkRGF0YVt0YXJnZXRdIGFzIHVua25vd25cbiAgfVxuXG4gIC8qKlxuICAgKiBgLnVybCgpYCBjYW4gZ2V0IHRoZSByZXF1ZXN0IHVybCBzdHJpbmdzLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvYWJvdXQvbWUnLCAoYykgPT4ge1xuICAgKiAgIGNvbnN0IHVybCA9IGMucmVxLnVybCAvLyBgaHR0cDovL2xvY2FsaG9zdDo4Nzg3L2Fib3V0L21lYFxuICAgKiAgIC4uLlxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yZXF1ZXN0I3VybFxuICAgKi9cbiAgZ2V0IHVybCgpOiBzdHJpbmcge1xuICAgIHJldHVybiB0aGlzLnJhdy51cmxcbiAgfVxuXG4gIC8qKlxuICAgKiBgLm1ldGhvZCgpYCBjYW4gZ2V0IHRoZSBtZXRob2QgbmFtZSBvZiB0aGUgcmVxdWVzdC5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLmdldCgnL2Fib3V0L21lJywgKGMpID0+IHtcbiAgICogICBjb25zdCBtZXRob2QgPSBjLnJlcS5tZXRob2QgLy8gYEdFVGBcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNtZXRob2RcbiAgICovXG4gIGdldCBtZXRob2QoKTogc3RyaW5nIHtcbiAgICByZXR1cm4gdGhpcy5yYXcubWV0aG9kXG4gIH1cblxuICAvKipcbiAgICogYC5tYXRjaGVkUm91dGVzKClgIGNhbiByZXR1cm4gYSBtYXRjaGVkIHJvdXRlIGluIHRoZSBoYW5kbGVyXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC51c2UoJyonLCBhc3luYyBmdW5jdGlvbiBsb2dnZXIoYywgbmV4dCkge1xuICAgKiAgIGF3YWl0IG5leHQoKVxuICAgKiAgIGMucmVxLm1hdGNoZWRSb3V0ZXMuZm9yRWFjaCgoeyBoYW5kbGVyLCBtZXRob2QsIHBhdGggfSwgaSkgPT4ge1xuICAgKiAgICAgY29uc3QgbmFtZSA9IGhhbmRsZXIubmFtZSB8fCAoaGFuZGxlci5sZW5ndGggPCAyID8gJ1toYW5kbGVyXScgOiAnW21pZGRsZXdhcmVdJylcbiAgICogICAgIGNvbnNvbGUubG9nKFxuICAgKiAgICAgICBtZXRob2QsXG4gICAqICAgICAgICcgJyxcbiAgICogICAgICAgcGF0aCxcbiAgICogICAgICAgJyAnLnJlcGVhdChNYXRoLm1heCgxMCAtIHBhdGgubGVuZ3RoLCAwKSksXG4gICAqICAgICAgIG5hbWUsXG4gICAqICAgICAgIGkgPT09IGMucmVxLnJvdXRlSW5kZXggPyAnPC0gcmVzcG9uZCBmcm9tIGhlcmUnIDogJydcbiAgICogICAgIClcbiAgICogICB9KVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yZXF1ZXN0I21hdGNoZWRyb3V0ZXNcbiAgICovXG4gIGdldCBtYXRjaGVkUm91dGVzKCk6IFJvdXRlclJvdXRlW10ge1xuICAgIHJldHVybiB0aGlzLiNtYXRjaFJlc3VsdFswXS5tYXAoKFtbLCByb3V0ZV1dKSA9PiByb3V0ZSlcbiAgfVxuXG4gIC8qKlxuICAgKiBgcm91dGVQYXRoKClgIGNhbiByZXRyaWV2ZSB0aGUgcGF0aCByZWdpc3RlcmVkIHdpdGhpbiB0aGUgaGFuZGxlclxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvcG9zdHMvOmlkJywgKGMpID0+IHtcbiAgICogICByZXR1cm4gYy5qc29uKHsgcGF0aDogYy5yZXEucm91dGVQYXRoIH0pXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3Qjcm91dGVwYXRoXG4gICAqL1xuICBnZXQgcm91dGVQYXRoKCk6IHN0cmluZyB7XG4gICAgcmV0dXJuIHRoaXMuI21hdGNoUmVzdWx0WzBdLm1hcCgoW1ssIHJvdXRlXV0pID0+IHJvdXRlKVt0aGlzLnJvdXRlSW5kZXhdLnBhdGhcbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLHFEQUFxRCxHQVdyRCxTQUFTLFNBQVMsUUFBUSxrQkFBaUI7QUFHM0MsU0FBUyxhQUFhLEVBQUUsY0FBYyxFQUFFLG1CQUFtQixRQUFRLGlCQUFnQjtBQVduRixPQUFPLE1BQU07RUFDWDs7Ozs7Ozs7Ozs7R0FXQyxHQUNELElBQVk7RUFFWixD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