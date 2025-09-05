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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjYvcmVxdWVzdC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKiBlc2xpbnQtZGlzYWJsZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55ICovXG5pbXBvcnQgdHlwZSB7IFJlc3VsdCB9IGZyb20gJy4vcm91dGVyLnRzJ1xuaW1wb3J0IHR5cGUge1xuICBJbnB1dCxcbiAgSW5wdXRUb0RhdGFCeVRhcmdldCxcbiAgUGFyYW1LZXlzLFxuICBQYXJhbUtleVRvUmVjb3JkLFxuICBSZW1vdmVRdWVzdGlvbixcbiAgVmFsaWRhdGlvblRhcmdldHMsXG4gIFJvdXRlclJvdXRlLFxufSBmcm9tICcuL3R5cGVzLnRzJ1xuaW1wb3J0IHsgcGFyc2VCb2R5IH0gZnJvbSAnLi91dGlscy9ib2R5LnRzJ1xuaW1wb3J0IHR5cGUgeyBCb2R5RGF0YSwgUGFyc2VCb2R5T3B0aW9ucyB9IGZyb20gJy4vdXRpbHMvYm9keS50cydcbmltcG9ydCB0eXBlIHsgVW5pb25Ub0ludGVyc2VjdGlvbiB9IGZyb20gJy4vdXRpbHMvdHlwZXMudHMnXG5pbXBvcnQgeyBnZXRRdWVyeVBhcmFtLCBnZXRRdWVyeVBhcmFtcywgZGVjb2RlVVJJQ29tcG9uZW50XyB9IGZyb20gJy4vdXRpbHMvdXJsLnRzJ1xuXG50eXBlIEJvZHkgPSB7XG4gIGpzb246IGFueVxuICB0ZXh0OiBzdHJpbmdcbiAgYXJyYXlCdWZmZXI6IEFycmF5QnVmZmVyXG4gIGJsb2I6IEJsb2JcbiAgZm9ybURhdGE6IEZvcm1EYXRhXG59XG50eXBlIEJvZHlDYWNoZSA9IFBhcnRpYWw8Qm9keSAmIHsgcGFyc2VkQm9keTogQm9keURhdGEgfT5cblxuZXhwb3J0IGNsYXNzIEhvbm9SZXF1ZXN0PFAgZXh0ZW5kcyBzdHJpbmcgPSAnLycsIEkgZXh0ZW5kcyBJbnB1dFsnb3V0J10gPSB7fT4ge1xuICAvKipcbiAgICogYC5yYXdgIGNhbiBnZXQgdGhlIHJhdyBSZXF1ZXN0IG9iamVjdC5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogLy8gRm9yIENsb3VkZmxhcmUgV29ya2Vyc1xuICAgKiBhcHAucG9zdCgnLycsIGFzeW5jIChjKSA9PiB7XG4gICAqICAgY29uc3QgbWV0YWRhdGEgPSBjLnJlcS5yYXcuY2Y/Lmhvc3RNZXRhZGF0YT9cbiAgICogICAuLi5cbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNyYXdcbiAgICovXG4gIHJhdzogUmVxdWVzdFxuXG4gICN2YWxpZGF0ZWREYXRhOiB7IFtLIGluIGtleW9mIFZhbGlkYXRpb25UYXJnZXRzXT86IHt9IH0gLy8gU2hvcnQgbmFtZSBvZiB2YWxpZGF0ZWREYXRhXG4gICNtYXRjaFJlc3VsdDogUmVzdWx0PFt1bmtub3duLCBSb3V0ZXJSb3V0ZV0+XG4gIHJvdXRlSW5kZXg6IG51bWJlciA9IDBcbiAgLyoqXG4gICAqIGAucGF0aGAgY2FuIGdldCB0aGUgcGF0aG5hbWUgb2YgdGhlIHJlcXVlc3QuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9hYm91dC9tZScsIChjKSA9PiB7XG4gICAqICAgY29uc3QgcGF0aG5hbWUgPSBjLnJlcS5wYXRoIC8vIGAvYWJvdXQvbWVgXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjcGF0aFxuICAgKi9cbiAgcGF0aDogc3RyaW5nXG4gIGJvZHlDYWNoZTogQm9keUNhY2hlID0ge31cblxuICBjb25zdHJ1Y3RvcihcbiAgICByZXF1ZXN0OiBSZXF1ZXN0LFxuICAgIHBhdGg6IHN0cmluZyA9ICcvJyxcbiAgICBtYXRjaFJlc3VsdDogUmVzdWx0PFt1bmtub3duLCBSb3V0ZXJSb3V0ZV0+ID0gW1tdXVxuICApIHtcbiAgICB0aGlzLnJhdyA9IHJlcXVlc3RcbiAgICB0aGlzLnBhdGggPSBwYXRoXG4gICAgdGhpcy4jbWF0Y2hSZXN1bHQgPSBtYXRjaFJlc3VsdFxuICAgIHRoaXMuI3ZhbGlkYXRlZERhdGEgPSB7fVxuICB9XG5cbiAgLyoqXG4gICAqIGAucmVxLnBhcmFtKClgIGdldHMgdGhlIHBhdGggcGFyYW1ldGVycy5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogY29uc3QgbmFtZSA9IGMucmVxLnBhcmFtKCduYW1lJylcbiAgICogLy8gb3IgYWxsIHBhcmFtZXRlcnMgYXQgb25jZVxuICAgKiBjb25zdCB7IGlkLCBjb21tZW50X2lkIH0gPSBjLnJlcS5wYXJhbSgpXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JvdXRpbmcjcGF0aC1wYXJhbWV0ZXJcbiAgICovXG4gIHBhcmFtPFAyIGV4dGVuZHMgUGFyYW1LZXlzPFA+ID0gUGFyYW1LZXlzPFA+PihrZXk6IFAyIGV4dGVuZHMgYCR7aW5mZXIgX30/YCA/IG5ldmVyIDogUDIpOiBzdHJpbmdcbiAgcGFyYW08UDIgZXh0ZW5kcyBSZW1vdmVRdWVzdGlvbjxQYXJhbUtleXM8UD4+ID0gUmVtb3ZlUXVlc3Rpb248UGFyYW1LZXlzPFA+Pj4oXG4gICAga2V5OiBQMlxuICApOiBzdHJpbmcgfCB1bmRlZmluZWRcbiAgcGFyYW0oa2V5OiBzdHJpbmcpOiBzdHJpbmcgfCB1bmRlZmluZWRcbiAgcGFyYW08UDIgZXh0ZW5kcyBzdHJpbmcgPSBQPigpOiBVbmlvblRvSW50ZXJzZWN0aW9uPFBhcmFtS2V5VG9SZWNvcmQ8UGFyYW1LZXlzPFAyPj4+XG4gIHBhcmFtKGtleT86IHN0cmluZyk6IHVua25vd24ge1xuICAgIHJldHVybiBrZXkgPyB0aGlzLmdldERlY29kZWRQYXJhbShrZXkpIDogdGhpcy5nZXRBbGxEZWNvZGVkUGFyYW1zKClcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RGVjb2RlZFBhcmFtKGtleTogc3RyaW5nKTogc3RyaW5nIHwgdW5kZWZpbmVkIHtcbiAgICBjb25zdCBwYXJhbUtleSA9IHRoaXMuI21hdGNoUmVzdWx0WzBdW3RoaXMucm91dGVJbmRleF1bMV1ba2V5XVxuICAgIGNvbnN0IHBhcmFtID0gdGhpcy5nZXRQYXJhbVZhbHVlKHBhcmFtS2V5KVxuXG4gICAgcmV0dXJuIHBhcmFtID8gKC9cXCUvLnRlc3QocGFyYW0pID8gZGVjb2RlVVJJQ29tcG9uZW50XyhwYXJhbSkgOiBwYXJhbSkgOiB1bmRlZmluZWRcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QWxsRGVjb2RlZFBhcmFtcygpOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+IHtcbiAgICBjb25zdCBkZWNvZGVkOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge31cblxuICAgIGNvbnN0IGtleXMgPSBPYmplY3Qua2V5cyh0aGlzLiNtYXRjaFJlc3VsdFswXVt0aGlzLnJvdXRlSW5kZXhdWzFdKVxuICAgIGZvciAoY29uc3Qga2V5IG9mIGtleXMpIHtcbiAgICAgIGNvbnN0IHZhbHVlID0gdGhpcy5nZXRQYXJhbVZhbHVlKHRoaXMuI21hdGNoUmVzdWx0WzBdW3RoaXMucm91dGVJbmRleF1bMV1ba2V5XSlcbiAgICAgIGlmICh2YWx1ZSAmJiB0eXBlb2YgdmFsdWUgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgIGRlY29kZWRba2V5XSA9IC9cXCUvLnRlc3QodmFsdWUpID8gZGVjb2RlVVJJQ29tcG9uZW50Xyh2YWx1ZSkgOiB2YWx1ZVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBkZWNvZGVkXG4gIH1cblxuICBwcml2YXRlIGdldFBhcmFtVmFsdWUocGFyYW1LZXk6IGFueSk6IHN0cmluZyB8IHVuZGVmaW5lZCB7XG4gICAgcmV0dXJuIHRoaXMuI21hdGNoUmVzdWx0WzFdID8gdGhpcy4jbWF0Y2hSZXN1bHRbMV1bcGFyYW1LZXkgYXMgYW55XSA6IHBhcmFtS2V5XG4gIH1cblxuICAvKipcbiAgICogYC5xdWVyeSgpYCBjYW4gZ2V0IHF1ZXJ5c3RyaW5nIHBhcmFtZXRlcnMuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIC8vIFF1ZXJ5IHBhcmFtc1xuICAgKiBhcHAuZ2V0KCcvc2VhcmNoJywgKGMpID0+IHtcbiAgICogICBjb25zdCBxdWVyeSA9IGMucmVxLnF1ZXJ5KCdxJylcbiAgICogfSlcbiAgICpcbiAgICogLy8gR2V0IGFsbCBwYXJhbXMgYXQgb25jZVxuICAgKiBhcHAuZ2V0KCcvc2VhcmNoJywgKGMpID0+IHtcbiAgICogICBjb25zdCB7IHEsIGxpbWl0LCBvZmZzZXQgfSA9IGMucmVxLnF1ZXJ5KClcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNxdWVyeVxuICAgKi9cbiAgcXVlcnkoa2V5OiBzdHJpbmcpOiBzdHJpbmcgfCB1bmRlZmluZWRcbiAgcXVlcnkoKTogUmVjb3JkPHN0cmluZywgc3RyaW5nPlxuICBxdWVyeShrZXk/OiBzdHJpbmcpIHtcbiAgICByZXR1cm4gZ2V0UXVlcnlQYXJhbSh0aGlzLnVybCwga2V5KVxuICB9XG5cbiAgLyoqXG4gICAqIGAucXVlcmllcygpYCBjYW4gZ2V0IG11bHRpcGxlIHF1ZXJ5c3RyaW5nIHBhcmFtZXRlciB2YWx1ZXMsIGUuZy4gL3NlYXJjaD90YWdzPUEmdGFncz1CXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9zZWFyY2gnLCAoYykgPT4ge1xuICAgKiAgIC8vIHRhZ3Mgd2lsbCBiZSBzdHJpbmdbXVxuICAgKiAgIGNvbnN0IHRhZ3MgPSBjLnJlcS5xdWVyaWVzKCd0YWdzJylcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNxdWVyaWVzXG4gICAqL1xuICBxdWVyaWVzKGtleTogc3RyaW5nKTogc3RyaW5nW10gfCB1bmRlZmluZWRcbiAgcXVlcmllcygpOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmdbXT5cbiAgcXVlcmllcyhrZXk/OiBzdHJpbmcpIHtcbiAgICByZXR1cm4gZ2V0UXVlcnlQYXJhbXModGhpcy51cmwsIGtleSlcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmhlYWRlcigpYCBjYW4gZ2V0IHRoZSByZXF1ZXN0IGhlYWRlciB2YWx1ZS5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLmdldCgnLycsIChjKSA9PiB7XG4gICAqICAgY29uc3QgdXNlckFnZW50ID0gYy5yZXEuaGVhZGVyKCdVc2VyLUFnZW50JylcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNoZWFkZXJcbiAgICovXG4gIGhlYWRlcihuYW1lOiBzdHJpbmcpOiBzdHJpbmcgfCB1bmRlZmluZWRcbiAgaGVhZGVyKCk6IFJlY29yZDxzdHJpbmcsIHN0cmluZz5cbiAgaGVhZGVyKG5hbWU/OiBzdHJpbmcpIHtcbiAgICBpZiAobmFtZSkge1xuICAgICAgcmV0dXJuIHRoaXMucmF3LmhlYWRlcnMuZ2V0KG5hbWUudG9Mb3dlckNhc2UoKSkgPz8gdW5kZWZpbmVkXG4gICAgfVxuXG4gICAgY29uc3QgaGVhZGVyRGF0YTogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgdW5kZWZpbmVkPiA9IHt9XG4gICAgdGhpcy5yYXcuaGVhZGVycy5mb3JFYWNoKCh2YWx1ZSwga2V5KSA9PiB7XG4gICAgICBoZWFkZXJEYXRhW2tleV0gPSB2YWx1ZVxuICAgIH0pXG4gICAgcmV0dXJuIGhlYWRlckRhdGFcbiAgfVxuXG4gIC8qKlxuICAgKiBgLnBhcnNlQm9keSgpYCBjYW4gcGFyc2UgUmVxdWVzdCBib2R5IG9mIHR5cGUgYG11bHRpcGFydC9mb3JtLWRhdGFgIG9yIGBhcHBsaWNhdGlvbi94LXd3dy1mb3JtLXVybGVuY29kZWRgXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5wb3N0KCcvZW50cnknLCBhc3luYyAoYykgPT4ge1xuICAgKiAgIGNvbnN0IGJvZHkgPSBhd2FpdCBjLnJlcS5wYXJzZUJvZHkoKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yZXF1ZXN0I3BhcnNlYm9keVxuICAgKi9cbiAgYXN5bmMgcGFyc2VCb2R5PFQgZXh0ZW5kcyBCb2R5RGF0YSA9IEJvZHlEYXRhPihvcHRpb25zPzogUGFyc2VCb2R5T3B0aW9ucyk6IFByb21pc2U8VD4ge1xuICAgIGlmICh0aGlzLmJvZHlDYWNoZS5wYXJzZWRCb2R5KSB7XG4gICAgICByZXR1cm4gdGhpcy5ib2R5Q2FjaGUucGFyc2VkQm9keSBhcyBUXG4gICAgfVxuICAgIGNvbnN0IHBhcnNlZEJvZHkgPSBhd2FpdCBwYXJzZUJvZHk8VD4odGhpcywgb3B0aW9ucylcbiAgICB0aGlzLmJvZHlDYWNoZS5wYXJzZWRCb2R5ID0gcGFyc2VkQm9keVxuICAgIHJldHVybiBwYXJzZWRCb2R5XG4gIH1cblxuICBwcml2YXRlIGNhY2hlZEJvZHkgPSAoa2V5OiBrZXlvZiBCb2R5KSA9PiB7XG4gICAgY29uc3QgeyBib2R5Q2FjaGUsIHJhdyB9ID0gdGhpc1xuICAgIGNvbnN0IGNhY2hlZEJvZHkgPSBib2R5Q2FjaGVba2V5XVxuXG4gICAgaWYgKGNhY2hlZEJvZHkpIHtcbiAgICAgIHJldHVybiBjYWNoZWRCb2R5XG4gICAgfVxuXG4gICAgaWYgKCFib2R5Q2FjaGVba2V5XSkge1xuICAgICAgZm9yIChjb25zdCBrZXlPZkJvZHlDYWNoZSBvZiBPYmplY3Qua2V5cyhib2R5Q2FjaGUpKSB7XG4gICAgICAgIGlmIChrZXlPZkJvZHlDYWNoZSA9PT0gJ3BhcnNlZEJvZHknKSB7XG4gICAgICAgICAgY29udGludWVcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAvLyBAdHMtZXhwZWN0LWVycm9yIGJvZHlDYWNoZVtrZXlPZkJvZHlDYWNoZV0gY2FuIGJlIHBhc3NlZCBhcyBhIGJvZHlcbiAgICAgICAgICBsZXQgYm9keSA9IGF3YWl0IGJvZHlDYWNoZVtrZXlPZkJvZHlDYWNoZV1cbiAgICAgICAgICBpZiAoa2V5T2ZCb2R5Q2FjaGUgPT09ICdqc29uJykge1xuICAgICAgICAgICAgYm9keSA9IEpTT04uc3RyaW5naWZ5KGJvZHkpXG4gICAgICAgICAgfVxuICAgICAgICAgIHJldHVybiBhd2FpdCBuZXcgUmVzcG9uc2UoYm9keSlba2V5XSgpXG4gICAgICAgIH0pKClcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gKGJvZHlDYWNoZVtrZXldID0gcmF3W2tleV0oKSlcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmpzb24oKWAgY2FuIHBhcnNlIFJlcXVlc3QgYm9keSBvZiB0eXBlIGBhcHBsaWNhdGlvbi9qc29uYFxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAucG9zdCgnL2VudHJ5JywgYXN5bmMgKGMpID0+IHtcbiAgICogICBjb25zdCBib2R5ID0gYXdhaXQgYy5yZXEuanNvbigpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjanNvblxuICAgKi9cbiAganNvbjxUID0gYW55PigpOiBQcm9taXNlPFQ+IHtcbiAgICByZXR1cm4gdGhpcy5jYWNoZWRCb2R5KCdqc29uJylcbiAgfVxuXG4gIC8qKlxuICAgKiBgLnRleHQoKWAgY2FuIHBhcnNlIFJlcXVlc3QgYm9keSBvZiB0eXBlIGB0ZXh0L3BsYWluYFxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAucG9zdCgnL2VudHJ5JywgYXN5bmMgKGMpID0+IHtcbiAgICogICBjb25zdCBib2R5ID0gYXdhaXQgYy5yZXEudGV4dCgpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjdGV4dFxuICAgKi9cbiAgdGV4dCgpOiBQcm9taXNlPHN0cmluZz4ge1xuICAgIHJldHVybiB0aGlzLmNhY2hlZEJvZHkoJ3RleHQnKVxuICB9XG5cbiAgLyoqXG4gICAqIGAuYXJyYXlCdWZmZXIoKWAgcGFyc2UgUmVxdWVzdCBib2R5IGFzIGFuIGBBcnJheUJ1ZmZlcmBcbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLnBvc3QoJy9lbnRyeScsIGFzeW5jIChjKSA9PiB7XG4gICAqICAgY29uc3QgYm9keSA9IGF3YWl0IGMucmVxLmFycmF5QnVmZmVyKClcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNhcnJheWJ1ZmZlclxuICAgKi9cbiAgYXJyYXlCdWZmZXIoKTogUHJvbWlzZTxBcnJheUJ1ZmZlcj4ge1xuICAgIHJldHVybiB0aGlzLmNhY2hlZEJvZHkoJ2FycmF5QnVmZmVyJylcbiAgfVxuXG4gIGJsb2IoKTogUHJvbWlzZTxCbG9iPiB7XG4gICAgcmV0dXJuIHRoaXMuY2FjaGVkQm9keSgnYmxvYicpXG4gIH1cblxuICBmb3JtRGF0YSgpOiBQcm9taXNlPEZvcm1EYXRhPiB7XG4gICAgcmV0dXJuIHRoaXMuY2FjaGVkQm9keSgnZm9ybURhdGEnKVxuICB9XG5cbiAgYWRkVmFsaWRhdGVkRGF0YSh0YXJnZXQ6IGtleW9mIFZhbGlkYXRpb25UYXJnZXRzLCBkYXRhOiB7fSkge1xuICAgIHRoaXMuI3ZhbGlkYXRlZERhdGFbdGFyZ2V0XSA9IGRhdGFcbiAgfVxuXG4gIHZhbGlkPFQgZXh0ZW5kcyBrZXlvZiBJICYga2V5b2YgVmFsaWRhdGlvblRhcmdldHM+KHRhcmdldDogVCk6IElucHV0VG9EYXRhQnlUYXJnZXQ8SSwgVD5cbiAgdmFsaWQodGFyZ2V0OiBrZXlvZiBWYWxpZGF0aW9uVGFyZ2V0cykge1xuICAgIHJldHVybiB0aGlzLiN2YWxpZGF0ZWREYXRhW3RhcmdldF0gYXMgdW5rbm93blxuICB9XG5cbiAgLyoqXG4gICAqIGAudXJsKClgIGNhbiBnZXQgdGhlIHJlcXVlc3QgdXJsIHN0cmluZ3MuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9hYm91dC9tZScsIChjKSA9PiB7XG4gICAqICAgY29uc3QgdXJsID0gYy5yZXEudXJsIC8vIGBodHRwOi8vbG9jYWxob3N0Ojg3ODcvYWJvdXQvbWVgXG4gICAqICAgLi4uXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjdXJsXG4gICAqL1xuICBnZXQgdXJsKCk6IHN0cmluZyB7XG4gICAgcmV0dXJuIHRoaXMucmF3LnVybFxuICB9XG5cbiAgLyoqXG4gICAqIGAubWV0aG9kKClgIGNhbiBnZXQgdGhlIG1ldGhvZCBuYW1lIG9mIHRoZSByZXF1ZXN0LlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvYWJvdXQvbWUnLCAoYykgPT4ge1xuICAgKiAgIGNvbnN0IG1ldGhvZCA9IGMucmVxLm1ldGhvZCAvLyBgR0VUYFxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yZXF1ZXN0I21ldGhvZFxuICAgKi9cbiAgZ2V0IG1ldGhvZCgpOiBzdHJpbmcge1xuICAgIHJldHVybiB0aGlzLnJhdy5tZXRob2RcbiAgfVxuXG4gIC8qKlxuICAgKiBgLm1hdGNoZWRSb3V0ZXMoKWAgY2FuIHJldHVybiBhIG1hdGNoZWQgcm91dGUgaW4gdGhlIGhhbmRsZXJcbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLnVzZSgnKicsIGFzeW5jIGZ1bmN0aW9uIGxvZ2dlcihjLCBuZXh0KSB7XG4gICAqICAgYXdhaXQgbmV4dCgpXG4gICAqICAgYy5yZXEubWF0Y2hlZFJvdXRlcy5mb3JFYWNoKCh7IGhhbmRsZXIsIG1ldGhvZCwgcGF0aCB9LCBpKSA9PiB7XG4gICAqICAgICBjb25zdCBuYW1lID0gaGFuZGxlci5uYW1lIHx8IChoYW5kbGVyLmxlbmd0aCA8IDIgPyAnW2hhbmRsZXJdJyA6ICdbbWlkZGxld2FyZV0nKVxuICAgKiAgICAgY29uc29sZS5sb2coXG4gICAqICAgICAgIG1ldGhvZCxcbiAgICogICAgICAgJyAnLFxuICAgKiAgICAgICBwYXRoLFxuICAgKiAgICAgICAnICcucmVwZWF0KE1hdGgubWF4KDEwIC0gcGF0aC5sZW5ndGgsIDApKSxcbiAgICogICAgICAgbmFtZSxcbiAgICogICAgICAgaSA9PT0gYy5yZXEucm91dGVJbmRleCA/ICc8LSByZXNwb25kIGZyb20gaGVyZScgOiAnJ1xuICAgKiAgICAgKVxuICAgKiAgIH0pXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL3JlcXVlc3QjbWF0Y2hlZHJvdXRlc1xuICAgKi9cbiAgZ2V0IG1hdGNoZWRSb3V0ZXMoKTogUm91dGVyUm91dGVbXSB7XG4gICAgcmV0dXJuIHRoaXMuI21hdGNoUmVzdWx0WzBdLm1hcCgoW1ssIHJvdXRlXV0pID0+IHJvdXRlKVxuICB9XG5cbiAgLyoqXG4gICAqIGByb3V0ZVBhdGgoKWAgY2FuIHJldHJpZXZlIHRoZSBwYXRoIHJlZ2lzdGVyZWQgd2l0aGluIHRoZSBoYW5kbGVyXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9wb3N0cy86aWQnLCAoYykgPT4ge1xuICAgKiAgIHJldHVybiBjLmpzb24oeyBwYXRoOiBjLnJlcS5yb3V0ZVBhdGggfSlcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcmVxdWVzdCNyb3V0ZXBhdGhcbiAgICovXG4gIGdldCByb3V0ZVBhdGgoKTogc3RyaW5nIHtcbiAgICByZXR1cm4gdGhpcy4jbWF0Y2hSZXN1bHRbMF0ubWFwKChbWywgcm91dGVdXSkgPT4gcm91dGUpW3RoaXMucm91dGVJbmRleF0ucGF0aFxuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEscURBQXFELEdBV3JELFNBQVMsU0FBUyxRQUFRLGtCQUFpQjtBQUczQyxTQUFTLGFBQWEsRUFBRSxjQUFjLEVBQUUsbUJBQW1CLFFBQVEsaUJBQWdCO0FBV25GLE9BQU8sTUFBTTtFQUNYOzs7Ozs7Ozs7OztHQVdDLEdBQ0QsSUFBWTtFQUVaLENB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