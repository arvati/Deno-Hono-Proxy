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
    /**
     * If an arrayBuffer cache is exist,
     * use it for creating a text, json, and others.
     */ if (bodyCache.arrayBuffer) {
      return (async ()=>{
        return await new Response(bodyCache.arrayBuffer)[key]();
      })();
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvcmVxdWVzdC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKiBlc2xpbnQtZGlzYWJsZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55ICovXG5pbXBvcnQgdHlwZSB7IFJlc3VsdCB9IGZyb20gJy4vcm91dGVyLnRzJ1xuaW1wb3J0IHR5cGUge1xuICBJbnB1dCxcbiAgSW5wdXRUb0RhdGFCeVRhcmdldCxcbiAgUGFyYW1LZXlzLFxuICBQYXJhbUtleVRvUmVjb3JkLFxuICBSZW1vdmVRdWVzdGlvbixcbiAgVW5kZWZpbmVkSWZIYXZpbmdRdWVzdGlvbixcbiAgVmFsaWRhdGlvblRhcmdldHMsXG4gIFJvdXRlclJvdXRlLFxufSBmcm9tICcuL3R5cGVzLnRzJ1xuaW1wb3J0IHsgcGFyc2VCb2R5IH0gZnJvbSAnLi91dGlscy9ib2R5LnRzJ1xuaW1wb3J0IHR5cGUgeyBCb2R5RGF0YSwgUGFyc2VCb2R5T3B0aW9ucyB9IGZyb20gJy4vdXRpbHMvYm9keS50cydcbmltcG9ydCB0eXBlIHsgVW5pb25Ub0ludGVyc2VjdGlvbiB9IGZyb20gJy4vdXRpbHMvdHlwZXMudHMnXG5pbXBvcnQgeyBnZXRRdWVyeVBhcmFtLCBnZXRRdWVyeVBhcmFtcywgZGVjb2RlVVJJQ29tcG9uZW50XyB9IGZyb20gJy4vdXRpbHMvdXJsLnRzJ1xuXG50eXBlIEJvZHkgPSB7XG4gIGpzb246IGFueVxuICB0ZXh0OiBzdHJpbmdcbiAgYXJyYXlCdWZmZXI6IEFycmF5QnVmZmVyXG4gIGJsb2I6IEJsb2JcbiAgZm9ybURhdGE6IEZvcm1EYXRhXG59XG50eXBlIEJvZHlDYWNoZSA9IFBhcnRpYWw8Qm9keSAmIHsgcGFyc2VkQm9keTogQm9keURhdGEgfT5cblxuZXhwb3J0IGNsYXNzIEhvbm9SZXF1ZXN0PFAgZXh0ZW5kcyBzdHJpbmcgPSAnLycsIEkgZXh0ZW5kcyBJbnB1dFsnb3V0J10gPSB7fT4ge1xuICAvKipcbiAgICogYC5yYXdgIGNhbiBnZXQgdGhlIHJhdyBSZXF1ZXN0IG9iamVjdC5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogLy8gRm9yIENsb3VkZmxhcmUgV29ya2Vyc1xuICAgKiBhcHAucG9zdCgnLycsIGFzeW5jIChjKSA9PiB7XG4gICAqICAgY29uc3QgbWV0YWRhdGEgPSBjLnJlcS5yYXcuY2Y/Lmhvc3RNZXRhZGF0YT9cbiAgICogICAuLi5cbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNyYXdcbiAgICovXG4gIHJhdzogUmVxdWVzdFxuXG4gICN2YWxpZGF0ZWREYXRhOiB7IFtLIGluIGtleW9mIFZhbGlkYXRpb25UYXJnZXRzXT86IHt9IH0gLy8gU2hvcnQgbmFtZSBvZiB2YWxpZGF0ZWREYXRhXG4gICNtYXRjaFJlc3VsdDogUmVzdWx0PFt1bmtub3duLCBSb3V0ZXJSb3V0ZV0+XG4gIHJvdXRlSW5kZXg6IG51bWJlciA9IDBcbiAgLyoqXG4gICAqIGAucGF0aGAgY2FuIGdldCB0aGUgcGF0aG5hbWUgb2YgdGhlIHJlcXVlc3QuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9hYm91dC9tZScsIChjKSA9PiB7XG4gICAqICAgY29uc3QgcGF0aG5hbWUgPSBjLnJlcS5wYXRoIC8vIGAvYWJvdXQvbWVgXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjcGF0aFxuICAgKi9cbiAgcGF0aDogc3RyaW5nXG4gIGJvZHlDYWNoZTogQm9keUNhY2hlID0ge31cblxuICBjb25zdHJ1Y3RvcihcbiAgICByZXF1ZXN0OiBSZXF1ZXN0LFxuICAgIHBhdGg6IHN0cmluZyA9ICcvJyxcbiAgICBtYXRjaFJlc3VsdDogUmVzdWx0PFt1bmtub3duLCBSb3V0ZXJSb3V0ZV0+ID0gW1tdXVxuICApIHtcbiAgICB0aGlzLnJhdyA9IHJlcXVlc3RcbiAgICB0aGlzLnBhdGggPSBwYXRoXG4gICAgdGhpcy4jbWF0Y2hSZXN1bHQgPSBtYXRjaFJlc3VsdFxuICAgIHRoaXMuI3ZhbGlkYXRlZERhdGEgPSB7fVxuICB9XG5cbiAgLyoqXG4gICAqIGAucmVxLnBhcmFtKClgIGdldHMgdGhlIHBhdGggcGFyYW1ldGVycy5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogY29uc3QgbmFtZSA9IGMucmVxLnBhcmFtKCduYW1lJylcbiAgICogLy8gb3IgYWxsIHBhcmFtZXRlcnMgYXQgb25jZVxuICAgKiBjb25zdCB7IGlkLCBjb21tZW50X2lkIH0gPSBjLnJlcS5wYXJhbSgpXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JvdXRpbmcjcGF0aC1wYXJhbWV0ZXJcbiAgICovXG4gIHBhcmFtPFAyIGV4dGVuZHMgc3RyaW5nID0gUD4oXG4gICAga2V5OiBSZW1vdmVRdWVzdGlvbjxQYXJhbUtleXM8UDI+PlxuICApOiBVbmRlZmluZWRJZkhhdmluZ1F1ZXN0aW9uPFBhcmFtS2V5czxQMj4+XG4gIHBhcmFtPFAyIGV4dGVuZHMgc3RyaW5nID0gUD4oKTogVW5pb25Ub0ludGVyc2VjdGlvbjxQYXJhbUtleVRvUmVjb3JkPFBhcmFtS2V5czxQMj4+PlxuICBwYXJhbShrZXk/OiBzdHJpbmcpOiB1bmtub3duIHtcbiAgICByZXR1cm4ga2V5ID8gdGhpcy5nZXREZWNvZGVkUGFyYW0oa2V5KSA6IHRoaXMuZ2V0QWxsRGVjb2RlZFBhcmFtcygpXG4gIH1cblxuICBwcml2YXRlIGdldERlY29kZWRQYXJhbShrZXk6IHN0cmluZyk6IHN0cmluZyB8IHVuZGVmaW5lZCB7XG4gICAgY29uc3QgcGFyYW1LZXkgPSB0aGlzLiNtYXRjaFJlc3VsdFswXVt0aGlzLnJvdXRlSW5kZXhdWzFdW2tleV1cbiAgICBjb25zdCBwYXJhbSA9IHRoaXMuZ2V0UGFyYW1WYWx1ZShwYXJhbUtleSlcblxuICAgIHJldHVybiBwYXJhbSA/ICgvXFwlLy50ZXN0KHBhcmFtKSA/IGRlY29kZVVSSUNvbXBvbmVudF8ocGFyYW0pIDogcGFyYW0pIDogdW5kZWZpbmVkXG4gIH1cblxuICBwcml2YXRlIGdldEFsbERlY29kZWRQYXJhbXMoKTogUmVjb3JkPHN0cmluZywgc3RyaW5nPiB7XG4gICAgY29uc3QgZGVjb2RlZDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHt9XG5cbiAgICBjb25zdCBrZXlzID0gT2JqZWN0LmtleXModGhpcy4jbWF0Y2hSZXN1bHRbMF1bdGhpcy5yb3V0ZUluZGV4XVsxXSlcbiAgICBmb3IgKGNvbnN0IGtleSBvZiBrZXlzKSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IHRoaXMuZ2V0UGFyYW1WYWx1ZSh0aGlzLiNtYXRjaFJlc3VsdFswXVt0aGlzLnJvdXRlSW5kZXhdWzFdW2tleV0pXG4gICAgICBpZiAodmFsdWUgJiYgdHlwZW9mIHZhbHVlID09PSAnc3RyaW5nJykge1xuICAgICAgICBkZWNvZGVkW2tleV0gPSAvXFwlLy50ZXN0KHZhbHVlKSA/IGRlY29kZVVSSUNvbXBvbmVudF8odmFsdWUpIDogdmFsdWVcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gZGVjb2RlZFxuICB9XG5cbiAgcHJpdmF0ZSBnZXRQYXJhbVZhbHVlKHBhcmFtS2V5OiBhbnkpOiBzdHJpbmcgfCB1bmRlZmluZWQge1xuICAgIHJldHVybiB0aGlzLiNtYXRjaFJlc3VsdFsxXSA/IHRoaXMuI21hdGNoUmVzdWx0WzFdW3BhcmFtS2V5IGFzIGFueV0gOiBwYXJhbUtleVxuICB9XG5cbiAgLyoqXG4gICAqIGAucXVlcnkoKWAgY2FuIGdldCBxdWVyeXN0cmluZyBwYXJhbWV0ZXJzLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiAvLyBRdWVyeSBwYXJhbXNcbiAgICogYXBwLmdldCgnL3NlYXJjaCcsIChjKSA9PiB7XG4gICAqICAgY29uc3QgcXVlcnkgPSBjLnJlcS5xdWVyeSgncScpXG4gICAqIH0pXG4gICAqXG4gICAqIC8vIEdldCBhbGwgcGFyYW1zIGF0IG9uY2VcbiAgICogYXBwLmdldCgnL3NlYXJjaCcsIChjKSA9PiB7XG4gICAqICAgY29uc3QgeyBxLCBsaW1pdCwgb2Zmc2V0IH0gPSBjLnJlcS5xdWVyeSgpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjcXVlcnlcbiAgICovXG4gIHF1ZXJ5KGtleTogc3RyaW5nKTogc3RyaW5nIHwgdW5kZWZpbmVkXG4gIHF1ZXJ5KCk6IFJlY29yZDxzdHJpbmcsIHN0cmluZz5cbiAgcXVlcnkoa2V5Pzogc3RyaW5nKSB7XG4gICAgcmV0dXJuIGdldFF1ZXJ5UGFyYW0odGhpcy51cmwsIGtleSlcbiAgfVxuXG4gIC8qKlxuICAgKiBgLnF1ZXJpZXMoKWAgY2FuIGdldCBtdWx0aXBsZSBxdWVyeXN0cmluZyBwYXJhbWV0ZXIgdmFsdWVzLCBlLmcuIC9zZWFyY2g/dGFncz1BJnRhZ3M9QlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvc2VhcmNoJywgKGMpID0+IHtcbiAgICogICAvLyB0YWdzIHdpbGwgYmUgc3RyaW5nW11cbiAgICogICBjb25zdCB0YWdzID0gYy5yZXEucXVlcmllcygndGFncycpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjcXVlcmllc1xuICAgKi9cbiAgcXVlcmllcyhrZXk6IHN0cmluZyk6IHN0cmluZ1tdIHwgdW5kZWZpbmVkXG4gIHF1ZXJpZXMoKTogUmVjb3JkPHN0cmluZywgc3RyaW5nW10+XG4gIHF1ZXJpZXMoa2V5Pzogc3RyaW5nKSB7XG4gICAgcmV0dXJuIGdldFF1ZXJ5UGFyYW1zKHRoaXMudXJsLCBrZXkpXG4gIH1cblxuICAvKipcbiAgICogYC5oZWFkZXIoKWAgY2FuIGdldCB0aGUgcmVxdWVzdCBoZWFkZXIgdmFsdWUuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy8nLCAoYykgPT4ge1xuICAgKiAgIGNvbnN0IHVzZXJBZ2VudCA9IGMucmVxLmhlYWRlcignVXNlci1BZ2VudCcpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjaGVhZGVyXG4gICAqL1xuICBoZWFkZXIobmFtZTogc3RyaW5nKTogc3RyaW5nIHwgdW5kZWZpbmVkXG4gIGhlYWRlcigpOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+XG4gIGhlYWRlcihuYW1lPzogc3RyaW5nKSB7XG4gICAgaWYgKG5hbWUpIHtcbiAgICAgIHJldHVybiB0aGlzLnJhdy5oZWFkZXJzLmdldChuYW1lLnRvTG93ZXJDYXNlKCkpID8/IHVuZGVmaW5lZFxuICAgIH1cblxuICAgIGNvbnN0IGhlYWRlckRhdGE6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IHVuZGVmaW5lZD4gPSB7fVxuICAgIHRoaXMucmF3LmhlYWRlcnMuZm9yRWFjaCgodmFsdWUsIGtleSkgPT4ge1xuICAgICAgaGVhZGVyRGF0YVtrZXldID0gdmFsdWVcbiAgICB9KVxuICAgIHJldHVybiBoZWFkZXJEYXRhXG4gIH1cblxuICAvKipcbiAgICogYC5wYXJzZUJvZHkoKWAgY2FuIHBhcnNlIFJlcXVlc3QgYm9keSBvZiB0eXBlIGBtdWx0aXBhcnQvZm9ybS1kYXRhYCBvciBgYXBwbGljYXRpb24veC13d3ctZm9ybS11cmxlbmNvZGVkYFxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAucG9zdCgnL2VudHJ5JywgYXN5bmMgKGMpID0+IHtcbiAgICogICBjb25zdCBib2R5ID0gYXdhaXQgYy5yZXEucGFyc2VCb2R5KClcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNwYXJzZWJvZHlcbiAgICovXG4gIGFzeW5jIHBhcnNlQm9keTxUIGV4dGVuZHMgQm9keURhdGEgPSBCb2R5RGF0YT4ob3B0aW9ucz86IFBhcnNlQm9keU9wdGlvbnMpOiBQcm9taXNlPFQ+IHtcbiAgICBpZiAodGhpcy5ib2R5Q2FjaGUucGFyc2VkQm9keSkge1xuICAgICAgcmV0dXJuIHRoaXMuYm9keUNhY2hlLnBhcnNlZEJvZHkgYXMgVFxuICAgIH1cbiAgICBjb25zdCBwYXJzZWRCb2R5ID0gYXdhaXQgcGFyc2VCb2R5PFQ+KHRoaXMsIG9wdGlvbnMpXG4gICAgdGhpcy5ib2R5Q2FjaGUucGFyc2VkQm9keSA9IHBhcnNlZEJvZHlcbiAgICByZXR1cm4gcGFyc2VkQm9keVxuICB9XG5cbiAgcHJpdmF0ZSBjYWNoZWRCb2R5ID0gKGtleToga2V5b2YgQm9keSkgPT4ge1xuICAgIGNvbnN0IHsgYm9keUNhY2hlLCByYXcgfSA9IHRoaXNcbiAgICBjb25zdCBjYWNoZWRCb2R5ID0gYm9keUNhY2hlW2tleV1cbiAgICBpZiAoY2FjaGVkQm9keSkge1xuICAgICAgcmV0dXJuIGNhY2hlZEJvZHlcbiAgICB9XG4gICAgLyoqXG4gICAgICogSWYgYW4gYXJyYXlCdWZmZXIgY2FjaGUgaXMgZXhpc3QsXG4gICAgICogdXNlIGl0IGZvciBjcmVhdGluZyBhIHRleHQsIGpzb24sIGFuZCBvdGhlcnMuXG4gICAgICovXG4gICAgaWYgKGJvZHlDYWNoZS5hcnJheUJ1ZmZlcikge1xuICAgICAgcmV0dXJuIChhc3luYyAoKSA9PiB7XG4gICAgICAgIHJldHVybiBhd2FpdCBuZXcgUmVzcG9uc2UoYm9keUNhY2hlLmFycmF5QnVmZmVyKVtrZXldKClcbiAgICAgIH0pKClcbiAgICB9XG4gICAgcmV0dXJuIChib2R5Q2FjaGVba2V5XSA9IHJhd1trZXldKCkpXG4gIH1cblxuICAvKipcbiAgICogYC5qc29uKClgIGNhbiBwYXJzZSBSZXF1ZXN0IGJvZHkgb2YgdHlwZSBgYXBwbGljYXRpb24vanNvbmBcbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLnBvc3QoJy9lbnRyeScsIGFzeW5jIChjKSA9PiB7XG4gICAqICAgY29uc3QgYm9keSA9IGF3YWl0IGMucmVxLmpzb24oKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yZXF1ZXN0I2pzb25cbiAgICovXG4gIGpzb248VCA9IGFueT4oKTogUHJvbWlzZTxUPiB7XG4gICAgcmV0dXJuIHRoaXMuY2FjaGVkQm9keSgnanNvbicpXG4gIH1cblxuICAvKipcbiAgICogYC50ZXh0KClgIGNhbiBwYXJzZSBSZXF1ZXN0IGJvZHkgb2YgdHlwZSBgdGV4dC9wbGFpbmBcbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLnBvc3QoJy9lbnRyeScsIGFzeW5jIChjKSA9PiB7XG4gICAqICAgY29uc3QgYm9keSA9IGF3YWl0IGMucmVxLnRleHQoKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yZXF1ZXN0I3RleHRcbiAgICovXG4gIHRleHQoKTogUHJvbWlzZTxzdHJpbmc+IHtcbiAgICByZXR1cm4gdGhpcy5jYWNoZWRCb2R5KCd0ZXh0JylcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmFycmF5QnVmZmVyKClgIHBhcnNlIFJlcXVlc3QgYm9keSBhcyBhbiBgQXJyYXlCdWZmZXJgXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5wb3N0KCcvZW50cnknLCBhc3luYyAoYykgPT4ge1xuICAgKiAgIGNvbnN0IGJvZHkgPSBhd2FpdCBjLnJlcS5hcnJheUJ1ZmZlcigpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjYXJyYXlidWZmZXJcbiAgICovXG4gIGFycmF5QnVmZmVyKCk6IFByb21pc2U8QXJyYXlCdWZmZXI+IHtcbiAgICByZXR1cm4gdGhpcy5jYWNoZWRCb2R5KCdhcnJheUJ1ZmZlcicpXG4gIH1cblxuICBibG9iKCk6IFByb21pc2U8QmxvYj4ge1xuICAgIHJldHVybiB0aGlzLmNhY2hlZEJvZHkoJ2Jsb2InKVxuICB9XG5cbiAgZm9ybURhdGEoKTogUHJvbWlzZTxGb3JtRGF0YT4ge1xuICAgIHJldHVybiB0aGlzLmNhY2hlZEJvZHkoJ2Zvcm1EYXRhJylcbiAgfVxuXG4gIGFkZFZhbGlkYXRlZERhdGEodGFyZ2V0OiBrZXlvZiBWYWxpZGF0aW9uVGFyZ2V0cywgZGF0YToge30pIHtcbiAgICB0aGlzLiN2YWxpZGF0ZWREYXRhW3RhcmdldF0gPSBkYXRhXG4gIH1cblxuICB2YWxpZDxUIGV4dGVuZHMga2V5b2YgSSAmIGtleW9mIFZhbGlkYXRpb25UYXJnZXRzPih0YXJnZXQ6IFQpOiBJbnB1dFRvRGF0YUJ5VGFyZ2V0PEksIFQ+XG4gIHZhbGlkKHRhcmdldDoga2V5b2YgVmFsaWRhdGlvblRhcmdldHMpIHtcbiAgICByZXR1cm4gdGhpcy4jdmFsaWRhdGVkRGF0YVt0YXJnZXRdIGFzIHVua25vd25cbiAgfVxuXG4gIC8qKlxuICAgKiBgLnVybCgpYCBjYW4gZ2V0IHRoZSByZXF1ZXN0IHVybCBzdHJpbmdzLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvYWJvdXQvbWUnLCAoYykgPT4ge1xuICAgKiAgIGNvbnN0IHVybCA9IGMucmVxLnVybCAvLyBgaHR0cDovL2xvY2FsaG9zdDo4Nzg3L2Fib3V0L21lYFxuICAgKiAgIC4uLlxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yZXF1ZXN0I3VybFxuICAgKi9cbiAgZ2V0IHVybCgpIHtcbiAgICByZXR1cm4gdGhpcy5yYXcudXJsXG4gIH1cblxuICAvKipcbiAgICogYC5tZXRob2QoKWAgY2FuIGdldCB0aGUgbWV0aG9kIG5hbWUgb2YgdGhlIHJlcXVlc3QuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9hYm91dC9tZScsIChjKSA9PiB7XG4gICAqICAgY29uc3QgbWV0aG9kID0gYy5yZXEubWV0aG9kIC8vIGBHRVRgXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjbWV0aG9kXG4gICAqL1xuICBnZXQgbWV0aG9kKCkge1xuICAgIHJldHVybiB0aGlzLnJhdy5tZXRob2RcbiAgfVxuXG4gIC8qKlxuICAgKiBgLm1hdGNoZWRSb3V0ZXMoKWAgY2FuIHJldHVybiBhIG1hdGNoZWQgcm91dGUgaW4gdGhlIGhhbmRsZXJcbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLnVzZSgnKicsIGFzeW5jIGZ1bmN0aW9uIGxvZ2dlcihjLCBuZXh0KSB7XG4gICAqICAgYXdhaXQgbmV4dCgpXG4gICAqICAgYy5yZXEubWF0Y2hlZFJvdXRlcy5mb3JFYWNoKCh7IGhhbmRsZXIsIG1ldGhvZCwgcGF0aCB9LCBpKSA9PiB7XG4gICAqICAgICBjb25zdCBuYW1lID0gaGFuZGxlci5uYW1lIHx8IChoYW5kbGVyLmxlbmd0aCA8IDIgPyAnW2hhbmRsZXJdJyA6ICdbbWlkZGxld2FyZV0nKVxuICAgKiAgICAgY29uc29sZS5sb2coXG4gICAqICAgICAgIG1ldGhvZCxcbiAgICogICAgICAgJyAnLFxuICAgKiAgICAgICBwYXRoLFxuICAgKiAgICAgICAnICcucmVwZWF0KE1hdGgubWF4KDEwIC0gcGF0aC5sZW5ndGgsIDApKSxcbiAgICogICAgICAgbmFtZSxcbiAgICogICAgICAgaSA9PT0gYy5yZXEucm91dGVJbmRleCA/ICc8LSByZXNwb25kIGZyb20gaGVyZScgOiAnJ1xuICAgKiAgICAgKVxuICAgKiAgIH0pXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjbWF0Y2hlZHJvdXRlc1xuICAgKi9cbiAgZ2V0IG1hdGNoZWRSb3V0ZXMoKTogUm91dGVyUm91dGVbXSB7XG4gICAgcmV0dXJuIHRoaXMuI21hdGNoUmVzdWx0WzBdLm1hcCgoW1ssIHJvdXRlXV0pID0+IHJvdXRlKVxuICB9XG5cbiAgLyoqXG4gICAqIGByb3V0ZVBhdGgoKWAgY2FuIHJldHJpZXZlIHRoZSBwYXRoIHJlZ2lzdGVyZWQgd2l0aGluIHRoZSBoYW5kbGVyXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9wb3N0cy86aWQnLCAoYykgPT4ge1xuICAgKiAgIHJldHVybiBjLmpzb24oeyBwYXRoOiBjLnJlcS5yb3V0ZVBhdGggfSlcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNyb3V0ZXBhdGhcbiAgICovXG4gIGdldCByb3V0ZVBhdGgoKTogc3RyaW5nIHtcbiAgICByZXR1cm4gdGhpcy4jbWF0Y2hSZXN1bHRbMF0ubWFwKChbWywgcm91dGVdXSkgPT4gcm91dGUpW3RoaXMucm91dGVJbmRleF0ucGF0aFxuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEscURBQXFELEdBWXJELFNBQVMsU0FBUyxRQUFRLGtCQUFpQjtBQUczQyxTQUFTLGFBQWEsRUFBRSxjQUFjLEVBQUUsbUJBQW1CLFFBQVEsaUJBQWdCO0FBV25GLE9BQU8sTUFBTTtFQUNYOzs7Ozs7Ozs7OztHQVdDLEdBQ0QsSUFBWTtFQUVaLENBQUMsYUFBYSxDQUF5QztFQUN2RCxDQUFDLFdBQVcsQ0FBZ0M7RUFDNUMsYUFBcUIsRUFBQztFQUN0Qjs7Ozs7Ozs7O0dBU0MsR0FDRCxLQUFZO0VBQ1osWUFBdUIsQ0FBQyxFQUFDO0VBRXpCLFlBQ0UsT0FBZ0IsRUFDaEIsT0FBZSxHQUFHLEVBQ2xCLGNBQThDO0lBQUMsRUFBRTtHQUFDLENBQ2xEO0lBQ0EsSUFBSSxDQUFDLEdBQUcsR0FBRztJQUNYLElBQUksQ0FBQyxJQUFJLEdBQUc7SUFDWixJQUFJLENBQUMsQ0FBQyxXQUFXLEdBQUc7SUFDcEIsSUFBSSxDQUFDLENBQUMsYUFBYSxHQUFHLENBQUM7RUFDekI7RUFnQkEsTUFBTSxHQUFZLEVBQVc7SUFDM0IsT0FBTyxNQUFNLElBQUksQ0FBQyxlQUFlLENBQUMsT0FBTyxJQUFJLENBQUMsbUJBQW1CO0VBQ25FO0VBRVEsZ0JBQWdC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