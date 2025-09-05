import { resolveCallback, HtmlEscapedCallbackPhase } from './utils/html.ts';
export const TEXT_PLAIN = 'text/plain; charset=UTF-8';
const setHeaders = (headers, map = {})=>{
  Object.entries(map).forEach(([key, value])=>headers.set(key, value));
  return headers;
};
export class Context {
  /**
   * `.req` is the instance of {@link HonoRequest}.
   */ req;
  /**
   * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
   * @example
   * ```ts
   * // Environment object for Cloudflare Workers
   * app.get('*', async c => {
   *   const counter = c.env.COUNTER
   * })
   * ```
   * @see https://hono.dev/api/context#env
   */ env = {};
  _var = {};
  finalized = false;
  /**
   * `.error` can get the error object from the middleware if the Handler throws an error.
   * @example
   * ```ts
   * app.use('*', async (c, next) => {
   *   await next()
   *   if (c.error) {
   *     // do something...
   *   }
   * })
   * ```
   * @see https://hono.dev/api/context#error
   */ error = undefined;
  #status = 200;
  #executionCtx;
  #headers = undefined;
  #preparedHeaders = undefined;
  #res;
  #isFresh = true;
  layout = undefined;
  renderer = (content)=>this.html(content);
  notFoundHandler = ()=>new Response();
  constructor(req, options){
    this.req = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      if (options.notFoundHandler) {
        this.notFoundHandler = options.notFoundHandler;
      }
    }
  }
  /**
   * @see https://hono.dev/api/context#event
   */ get event() {
    if (this.#executionCtx && 'respondWith' in this.#executionCtx) {
      return this.#executionCtx;
    } else {
      throw Error('This context has no FetchEvent');
    }
  }
  /**
   * @see https://hono.dev/api/context#executionctx
   */ get executionCtx() {
    if (this.#executionCtx) {
      return this.#executionCtx;
    } else {
      throw Error('This context has no ExecutionContext');
    }
  }
  /**
   * @see https://hono.dev/api/context#res
   */ get res() {
    this.#isFresh = false;
    return this.#res ||= new Response('404 Not Found', {
      status: 404
    });
  }
  set res(_res) {
    this.#isFresh = false;
    if (this.#res && _res) {
      this.#res.headers.delete('content-type');
      for (const [k, v] of this.#res.headers.entries()){
        if (k === 'set-cookie') {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete('set-cookie');
          for (const cookie of cookies){
            _res.headers.append('set-cookie', cookie);
          }
        } else {
          _res.headers.set(k, v);
        }
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  /**
   * `.render()` can create a response within a layout.
   * @example
   * ```ts
   * app.get('/', (c) => {
   *   return c.render('Hello!')
   * })
   * ```
   * @see https://hono.dev/api/context#render-setrenderer
   */ render = (...args)=>this.renderer(...args);
  setLayout = (layout)=>this.layout = layout;
  getLayout = ()=>this.layout;
  /**
   * `.setRenderer()` can set the layout in the custom middleware.
   * @example
   * ```tsx
   * app.use('*', async (c, next) => {
   *   c.setRenderer((content) => {
   *     return c.html(
   *       <html>
   *         <body>
   *           <p>{content}</p>
   *         </body>
   *       </html>
   *     )
   *   })
   *   await next()
   * })
   * ```
   * @see https://hono.dev/api/context#render-setrenderer
   */ setRenderer = (renderer)=>{
    this.renderer = renderer;
  };
  /**
   * `.header()` can set headers.
   * @example
   * ```ts
   * app.get('/welcome', (c) => {
   *   // Set headers
   *   c.header('X-Message', 'Hello!')
   *   c.header('Content-Type', 'text/plain')
   *
   *   return c.body('Thank you for coming')
   * })
   * ```
   * @see https://hono.dev/api/context#body
   */ header = (name, value, options)=>{
    // Clear the header
    if (value === undefined) {
      if (this.#headers) {
        this.#headers.delete(name);
      } else if (this.#preparedHeaders) {
        delete this.#preparedHeaders[name.toLocaleLowerCase()];
      }
      if (this.finalized) {
        this.res.headers.delete(name);
      }
      return;
    }
    if (options?.append) {
      if (!this.#headers) {
        this.#isFresh = false;
        this.#headers = new Headers(this.#preparedHeaders);
        this.#preparedHeaders = {};
      }
      this.#headers.append(name, value);
    } else {
      if (this.#headers) {
        this.#headers.set(name, value);
      } else {
        this.#preparedHeaders ??= {};
        this.#preparedHeaders[name.toLowerCase()] = value;
      }
    }
    if (this.finalized) {
      if (options?.append) {
        this.res.headers.append(name, value);
      } else {
        this.res.headers.set(name, value);
      }
    }
  };
  status = (status)=>{
    this.#isFresh = false;
    this.#status = status;
  };
  /**
   * `.set()` can set the value specified by the key.
   * @example
   * ```ts
   * app.use('*', async (c, next) => {
   *   c.set('message', 'Hono is cool!!')
   *   await next()
   * })
   * ```
   * @see https://hono.dev/api/context#set-get
```
   */ set = (key, value)=>{
    this._var ??= {};
    this._var[key] = value;
  };
  /**
   * `.get()` can use the value specified by the key.
   * @example
   * ```ts
   * app.get('/', (c) => {
   *   const message = c.get('message')
   *   return c.text(`The message is "${message}"`)
   * })
   * ```
   * @see https://hono.dev/api/context#set-get
   */ get = (key)=>{
    return this._var ? this._var[key] : undefined;
  };
  /**
   * `.var` can access the value of a variable.
   * @example
   * ```ts
   * const result = c.var.client.oneMethod()
   * ```
   * @see https://hono.dev/api/context#var
   */ // c.var.propName is a read-only
  get var() {
    return {
      ...this._var
    };
  }
  newResponse = (data, arg, headers)=>{
    // Optimized
    if (this.#isFresh && !headers && !arg && this.#status === 200) {
      return new Response(data, {
        headers: this.#preparedHeaders
      });
    }
    if (arg && typeof arg !== 'number') {
      const header = new Headers(arg.headers);
      if (this.#headers) {
        // If the header is set by c.header() and arg.headers, c.header() will be prioritized.
        this.#headers.forEach((v, k)=>{
          header.set(k, v);
        });
      }
      const headers = setHeaders(header, this.#preparedHeaders);
      return new Response(data, {
        headers,
        status: arg.status ?? this.#status
      });
    }
    const status = typeof arg === 'number' ? arg : this.#status;
    this.#preparedHeaders ??= {};
    this.#headers ??= new Headers();
    setHeaders(this.#headers, this.#preparedHeaders);
    if (this.#res) {
      this.#res.headers.forEach((v, k)=>{
        this.#headers?.set(k, v);
      });
      setHeaders(this.#headers, this.#preparedHeaders);
    }
    headers ??= {};
    for (const [k, v] of Object.entries(headers)){
      if (typeof v === 'string') {
        this.#headers.set(k, v);
      } else {
        this.#headers.delete(k);
        for (const v2 of v){
          this.#headers.append(k, v2);
        }
      }
    }
    return new Response(data, {
      status,
      headers: this.#headers
    });
  };
  /**
   * `.body()` can return the HTTP response.
   * You can set headers with `.header()` and set HTTP status code with `.status`.
   * This can also be set in `.text()`, `.json()` and so on.
   * @example
   * ```ts
   * app.get('/welcome', (c) => {
   *   // Set headers
   *   c.header('X-Message', 'Hello!')
   *   c.header('Content-Type', 'text/plain')
   *   // Set HTTP status code
   *   c.status(201)
   *
   *   // Return the response body
   *   return c.body('Thank you for coming')
   * })
   * ```
   * @see https://hono.dev/api/context#body
   */ body = (data, arg, headers)=>{
    return typeof arg === 'number' ? this.newResponse(data, arg, headers) : this.newResponse(data, arg);
  };
  /**
   * `.text()` can render text as `Content-Type:text/plain`.
   * @example
   * ```ts
   * app.get('/say', (c) => {
   *   return c.text('Hello!')
   * })
   * ```
   * @see https://hono.dev/api/context#text
   */ text = (text, arg, headers)=>{
    // If the header is empty, return Response immediately.
    // Content-Type will be added automatically as `text/plain`.
    if (!this.#preparedHeaders) {
      if (this.#isFresh && !headers && !arg) {
        return new Response(text);
      }
      this.#preparedHeaders = {};
    }
    this.#preparedHeaders['content-type'] = TEXT_PLAIN;
    return typeof arg === 'number' ? this.newResponse(text, arg, headers) : this.newResponse(text, arg);
  };
  /**
   * `.json()` can render JSON as `Content-Type:application/json`.
   * @example
   * ```ts
   * app.get('/api', (c) => {
   *   return c.json({ message: 'Hello!' })
   * })
   * ```
   * @see https://hono.dev/api/context#json
   */ json = (object, arg, headers)=>{
    const body = JSON.stringify(object);
    this.#preparedHeaders ??= {};
    this.#preparedHeaders['content-type'] = 'application/json; charset=UTF-8';
    /* eslint-disable @typescript-eslint/no-explicit-any */ return typeof arg === 'number' ? this.newResponse(body, arg, headers) : this.newResponse(body, arg);
  };
  html = (html, arg, headers)=>{
    this.#preparedHeaders ??= {};
    this.#preparedHeaders['content-type'] = 'text/html; charset=UTF-8';
    if (typeof html === 'object') {
      if (!(html instanceof Promise)) {
        html = html.toString() // HtmlEscapedString object to string
        ;
      }
      if (html instanceof Promise) {
        return html.then((html)=>resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {})).then((html)=>{
          return typeof arg === 'number' ? this.newResponse(html, arg, headers) : this.newResponse(html, arg);
        });
      }
    }
    return typeof arg === 'number' ? this.newResponse(html, arg, headers) : this.newResponse(html, arg);
  };
  /**
   * `.redirect()` can Redirect, default status code is 302.
   * @example
   * ```ts
   * app.get('/redirect', (c) => {
   *   return c.redirect('/')
   * })
   * app.get('/redirect-permanently', (c) => {
   *   return c.redirect('/', 301)
   * })
   * ```
   * @see https://hono.dev/api/context#redirect
   */ redirect = (location, status = 302)=>{
    this.#headers ??= new Headers();
    this.#headers.set('Location', location);
    return this.newResponse(null, status);
  };
  /**
   * `.notFound()` can return the Not Found Response.
   * @example
   * ```ts
   * app.get('/notfound', (c) => {
   *   return c.notFound()
   * })
   * ```
   * @see https://hono.dev/api/context#notfound
   */ notFound = ()=>{
    return this.notFoundHandler(this);
  };
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvY29udGV4dC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IEhvbm9SZXF1ZXN0IH0gZnJvbSAnLi9yZXF1ZXN0LnRzJ1xuaW1wb3J0IHR5cGUgeyBFbnYsIEZldGNoRXZlbnRMaWtlLCBOb3RGb3VuZEhhbmRsZXIsIElucHV0LCBUeXBlZFJlc3BvbnNlIH0gZnJvbSAnLi90eXBlcy50cydcbmltcG9ydCB7IHJlc29sdmVDYWxsYmFjaywgSHRtbEVzY2FwZWRDYWxsYmFja1BoYXNlIH0gZnJvbSAnLi91dGlscy9odG1sLnRzJ1xuaW1wb3J0IHR5cGUgeyBSZWRpcmVjdFN0YXR1c0NvZGUsIFN0YXR1c0NvZGUgfSBmcm9tICcuL3V0aWxzL2h0dHAtc3RhdHVzLnRzJ1xuaW1wb3J0IHR5cGUgeyBKU09OVmFsdWUsIEludGVyZmFjZVRvVHlwZSwgSlNPTlBhcnNlZCwgSXNBbnkgfSBmcm9tICcuL3V0aWxzL3R5cGVzLnRzJ1xuXG50eXBlIEhlYWRlclJlY29yZCA9IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IHN0cmluZ1tdPlxudHlwZSBEYXRhID0gc3RyaW5nIHwgQXJyYXlCdWZmZXIgfCBSZWFkYWJsZVN0cmVhbVxuXG5leHBvcnQgaW50ZXJmYWNlIEV4ZWN1dGlvbkNvbnRleHQge1xuICB3YWl0VW50aWwocHJvbWlzZTogUHJvbWlzZTx1bmtub3duPik6IHZvaWRcbiAgcGFzc1Rocm91Z2hPbkV4Y2VwdGlvbigpOiB2b2lkXG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ29udGV4dFZhcmlhYmxlTWFwIHt9XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ29udGV4dFJlbmRlcmVyIHt9XG5pbnRlcmZhY2UgRGVmYXVsdFJlbmRlcmVyIHtcbiAgKGNvbnRlbnQ6IHN0cmluZyB8IFByb21pc2U8c3RyaW5nPik6IFJlc3BvbnNlIHwgUHJvbWlzZTxSZXNwb25zZT5cbn1cblxuZXhwb3J0IHR5cGUgUmVuZGVyZXIgPSBDb250ZXh0UmVuZGVyZXIgZXh0ZW5kcyBGdW5jdGlvbiA/IENvbnRleHRSZW5kZXJlciA6IERlZmF1bHRSZW5kZXJlclxuZXhwb3J0IHR5cGUgUHJvcHNGb3JSZW5kZXJlciA9IFsuLi5SZXF1aXJlZDxQYXJhbWV0ZXJzPFJlbmRlcmVyPj5dIGV4dGVuZHMgW3Vua25vd24sIGluZmVyIFByb3BzXVxuICA/IFByb3BzXG4gIDogdW5rbm93blxuXG4vLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuZXhwb3J0IHR5cGUgTGF5b3V0PFQgPSBSZWNvcmQ8c3RyaW5nLCBhbnk+PiA9IChwcm9wczogVCkgPT4gYW55XG5cbmludGVyZmFjZSBHZXQ8RSBleHRlbmRzIEVudj4ge1xuICA8S2V5IGV4dGVuZHMga2V5b2YgQ29udGV4dFZhcmlhYmxlTWFwPihrZXk6IEtleSk6IENvbnRleHRWYXJpYWJsZU1hcFtLZXldXG4gIDxLZXkgZXh0ZW5kcyBrZXlvZiBFWydWYXJpYWJsZXMnXT4oa2V5OiBLZXkpOiBFWydWYXJpYWJsZXMnXVtLZXldXG59XG5cbmludGVyZmFjZSBTZXQ8RSBleHRlbmRzIEVudj4ge1xuICA8S2V5IGV4dGVuZHMga2V5b2YgQ29udGV4dFZhcmlhYmxlTWFwPihrZXk6IEtleSwgdmFsdWU6IENvbnRleHRWYXJpYWJsZU1hcFtLZXldKTogdm9pZFxuICA8S2V5IGV4dGVuZHMga2V5b2YgRVsnVmFyaWFibGVzJ10+KGtleTogS2V5LCB2YWx1ZTogRVsnVmFyaWFibGVzJ11bS2V5XSk6IHZvaWRcbn1cblxuaW50ZXJmYWNlIE5ld1Jlc3BvbnNlIHtcbiAgKGRhdGE6IERhdGEgfCBudWxsLCBzdGF0dXM/OiBTdGF0dXNDb2RlLCBoZWFkZXJzPzogSGVhZGVyUmVjb3JkKTogUmVzcG9uc2VcbiAgKGRhdGE6IERhdGEgfCBudWxsLCBpbml0PzogUmVzcG9uc2VJbml0KTogUmVzcG9uc2Vcbn1cblxuaW50ZXJmYWNlIEJvZHlSZXNwb25kIGV4dGVuZHMgTmV3UmVzcG9uc2Uge31cblxuaW50ZXJmYWNlIFRleHRSZXNwb25kIHtcbiAgKHRleHQ6IHN0cmluZywgc3RhdHVzPzogU3RhdHVzQ29kZSwgaGVhZGVycz86IEhlYWRlclJlY29yZCk6IFJlc3BvbnNlXG4gICh0ZXh0OiBzdHJpbmcsIGluaXQ/OiBSZXNwb25zZUluaXQpOiBSZXNwb25zZVxufVxuXG5pbnRlcmZhY2UgSlNPTlJlc3BvbmQge1xuICA8VD4oXG4gICAgb2JqZWN0OiBJbnRlcmZhY2VUb1R5cGU8VD4gZXh0ZW5kcyBKU09OVmFsdWUgPyBUIDogSlNPTlZhbHVlLFxuICAgIHN0YXR1cz86IFN0YXR1c0NvZGUsXG4gICAgaGVhZGVycz86IEhlYWRlclJlY29yZFxuICApOiBSZXNwb25zZSAmXG4gICAgVHlwZWRSZXNwb25zZTxcbiAgICAgIEludGVyZmFjZVRvVHlwZTxUPiBleHRlbmRzIEpTT05WYWx1ZVxuICAgICAgICA/IEpTT05WYWx1ZSBleHRlbmRzIEludGVyZmFjZVRvVHlwZTxUPlxuICAgICAgICAgID8gbmV2ZXJcbiAgICAgICAgICA6IEpTT05QYXJzZWQ8VD5cbiAgICAgICAgOiBuZXZlclxuICAgID5cbiAgPFQ+KG9iamVjdDogSW50ZXJmYWNlVG9UeXBlPFQ+IGV4dGVuZHMgSlNPTlZhbHVlID8gVCA6IEpTT05WYWx1ZSwgaW5pdD86IFJlc3BvbnNlSW5pdCk6IFJlc3BvbnNlICZcbiAgICBUeXBlZFJlc3BvbnNlPFxuICAgICAgSW50ZXJmYWNlVG9UeXBlPFQ+IGV4dGVuZHMgSlNPTlZhbHVlXG4gICAgICAgID8gSlNPTlZhbHVlIGV4dGVuZHMgSW50ZXJmYWNlVG9UeXBlPFQ+XG4gICAgICAgICAgPyBuZXZlclxuICAgICAgICAgIDogSlNPTlBhcnNlZDxUPlxuICAgICAgICA6IG5ldmVyXG4gICAgPlxufVxuXG5pbnRlcmZhY2UgSFRNTFJlc3BvbmQge1xuICAoaHRtbDogc3RyaW5nIHwgUHJvbWlzZTxzdHJpbmc+LCBzdGF0dXM/OiBTdGF0dXNDb2RlLCBoZWFkZXJzPzogSGVhZGVyUmVjb3JkKTpcbiAgICB8IFJlc3BvbnNlXG4gICAgfCBQcm9taXNlPFJlc3BvbnNlPlxuICAoaHRtbDogc3RyaW5nIHwgUHJvbWlzZTxzdHJpbmc+LCBpbml0PzogUmVzcG9uc2VJbml0KTogUmVzcG9uc2UgfCBQcm9taXNlPFJlc3BvbnNlPlxufVxuXG50eXBlIENvbnRleHRPcHRpb25zPEUgZXh0ZW5kcyBFbnY+ID0ge1xuICBlbnY6IEVbJ0JpbmRpbmdzJ11cbiAgZXhlY3V0aW9uQ3R4PzogRmV0Y2hFdmVudExpa2UgfCBFeGVjdXRpb25Db250ZXh0IHwgdW5kZWZpbmVkXG4gIG5vdEZvdW5kSGFuZGxlcj86IE5vdEZvdW5kSGFuZGxlcjxFPlxufVxuXG5leHBvcnQgY29uc3QgVEVYVF9QTEFJTiA9ICd0ZXh0L3BsYWluOyBjaGFyc2V0PVVURi04J1xuXG5jb25zdCBzZXRIZWFkZXJzID0gKGhlYWRlcnM6IEhlYWRlcnMsIG1hcDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHt9KSA9PiB7XG4gIE9iamVjdC5lbnRyaWVzKG1hcCkuZm9yRWFjaCgoW2tleSwgdmFsdWVdKSA9PiBoZWFkZXJzLnNldChrZXksIHZhbHVlKSlcbiAgcmV0dXJuIGhlYWRlcnNcbn1cblxuZXhwb3J0IGNsYXNzIENvbnRleHQ8XG4gIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gIEUgZXh0ZW5kcyBFbnYgPSBhbnksXG4gIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gIFAgZXh0ZW5kcyBzdHJpbmcgPSBhbnksXG4gIEkgZXh0ZW5kcyBJbnB1dCA9IHt9XG4+IHtcbiAgLyoqXG4gICAqIGAucmVxYCBpcyB0aGUgaW5zdGFuY2Ugb2Yge0BsaW5rIEhvbm9SZXF1ZXN0fS5cbiAgICovXG4gIHJlcTogSG9ub1JlcXVlc3Q8UCwgSVsnb3V0J10+XG4gIC8qKlxuICAgKiBgLmVudmAgY2FuIGdldCBiaW5kaW5ncyAoZW52aXJvbm1lbnQgdmFyaWFibGVzLCBzZWNyZXRzLCBLViBuYW1lc3BhY2VzLCBEMSBkYXRhYmFzZSwgUjIgYnVja2V0IGV0Yy4pIGluIENsb3VkZmxhcmUgV29ya2Vycy5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogLy8gRW52aXJvbm1lbnQgb2JqZWN0IGZvciBDbG91ZGZsYXJlIFdvcmtlcnNcbiAgICogYXBwLmdldCgnKicsIGFzeW5jIGMgPT4ge1xuICAgKiAgIGNvbnN0IGNvdW50ZXIgPSBjLmVudi5DT1VOVEVSXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjZW52XG4gICAqL1xuICBlbnY6IEVbJ0JpbmRpbmdzJ10gPSB7fVxuICBwcml2YXRlIF92YXI6IEVbJ1ZhcmlhYmxlcyddID0ge31cbiAgZmluYWxpemVkOiBib29sZWFuID0gZmFsc2VcbiAgLyoqXG4gICAqIGAuZXJyb3JgIGNhbiBnZXQgdGhlIGVycm9yIG9iamVjdCBmcm9tIHRoZSBtaWRkbGV3YXJlIGlmIHRoZSBIYW5kbGVyIHRocm93cyBhbiBlcnJvci5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLnVzZSgnKicsIGFzeW5jIChjLCBuZXh0KSA9PiB7XG4gICAqICAgYXdhaXQgbmV4dCgpXG4gICAqICAgaWYgKGMuZXJyb3IpIHtcbiAgICogICAgIC8vIGRvIHNvbWV0aGluZy4uLlxuICAgKiAgIH1cbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNlcnJvclxuICAgKi9cbiAgZXJyb3I6IEVycm9yIHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkXG5cbiAgI3N0YXR1czogU3RhdHVzQ29kZSA9IDIwMFxuICAjZXhlY3V0aW9uQ3R4OiBGZXRjaEV2ZW50TGlrZSB8IEV4ZWN1dGlvbkNvbnRleHQgfCB1bmRlZmluZWRcbiAgI2hlYWRlcnM6IEhlYWRlcnMgfCB1bmRlZmluZWQgPSB1bmRlZmluZWRcbiAgI3ByZXBhcmVkSGVhZGVyczogUmVjb3JkPHN0cmluZywgc3RyaW5nPiB8IHVuZGVmaW5lZCA9IHVuZGVmaW5lZFxuICAjcmVzOiBSZXNwb25zZSB8IHVuZGVmaW5lZFxuICAjaXNGcmVzaCA9IHRydWVcbiAgcHJpdmF0ZSBsYXlvdXQ6IExheW91dDxQcm9wc0ZvclJlbmRlcmVyICYgeyBMYXlvdXQ6IExheW91dCB9PiB8IHVuZGVmaW5lZCA9IHVuZGVmaW5lZFxuICBwcml2YXRlIHJlbmRlcmVyOiBSZW5kZXJlciA9IChjb250ZW50OiBzdHJpbmcgfCBQcm9taXNlPHN0cmluZz4pID0+IHRoaXMuaHRtbChjb250ZW50KVxuICBwcml2YXRlIG5vdEZvdW5kSGFuZGxlcjogTm90Rm91bmRIYW5kbGVyPEU+ID0gKCkgPT4gbmV3IFJlc3BvbnNlKClcblxuICBjb25zdHJ1Y3RvcihyZXE6IEhvbm9SZXF1ZXN0PFAsIElbJ291dCddPiwgb3B0aW9ucz86IENvbnRleHRPcHRpb25zPEU+KSB7XG4gICAgdGhpcy5yZXEgPSByZXFcbiAgICBpZiAob3B0aW9ucykge1xuICAgICAgdGhpcy4jZXhlY3V0aW9uQ3R4ID0gb3B0aW9ucy5leGVjdXRpb25DdHhcbiAgICAgIHRoaXMuZW52ID0gb3B0aW9ucy5lbnZcbiAgICAgIGlmIChvcHRpb25zLm5vdEZvdW5kSGFuZGxlcikge1xuICAgICAgICB0aGlzLm5vdEZvdW5kSGFuZGxlciA9IG9wdGlvbnMubm90Rm91bmRIYW5kbGVyXG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNldmVudFxuICAgKi9cbiAgZ2V0IGV2ZW50KCk6IEZldGNoRXZlbnRMaWtlIHtcbiAgICBpZiAodGhpcy4jZXhlY3V0aW9uQ3R4ICYmICdyZXNwb25kV2l0aCcgaW4gdGhpcy4jZXhlY3V0aW9uQ3R4KSB7XG4gICAgICByZXR1cm4gdGhpcy4jZXhlY3V0aW9uQ3R4XG4gICAgfSBlbHNlIHtcbiAgICAgIHRocm93IEVycm9yKCdUaGlzIGNvbnRleHQgaGFzIG5vIEZldGNoRXZlbnQnKVxuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjZXhlY3V0aW9uY3R4XG4gICAqL1xuICBnZXQgZXhlY3V0aW9uQ3R4KCk6IEV4ZWN1dGlvbkNvbnRleHQge1xuICAgIGlmICh0aGlzLiNleGVjdXRpb25DdHgpIHtcbiAgICAgIHJldHVybiB0aGlzLiNleGVjdXRpb25DdHggYXMgRXhlY3V0aW9uQ29udGV4dFxuICAgIH0gZWxzZSB7XG4gICAgICB0aHJvdyBFcnJvcignVGhpcyBjb250ZXh0IGhhcyBubyBFeGVjdXRpb25Db250ZXh0JylcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I3Jlc1xuICAgKi9cbiAgZ2V0IHJlcygpOiBSZXNwb25zZSB7XG4gICAgdGhpcy4jaXNGcmVzaCA9IGZhbHNlXG4gICAgcmV0dXJuICh0aGlzLiNyZXMgfHw9IG5ldyBSZXNwb25zZSgnNDA0IE5vdCBGb3VuZCcsIHsgc3RhdHVzOiA0MDQgfSkpXG4gIH1cblxuICBzZXQgcmVzKF9yZXM6IFJlc3BvbnNlIHwgdW5kZWZpbmVkKSB7XG4gICAgdGhpcy4jaXNGcmVzaCA9IGZhbHNlXG4gICAgaWYgKHRoaXMuI3JlcyAmJiBfcmVzKSB7XG4gICAgICB0aGlzLiNyZXMuaGVhZGVycy5kZWxldGUoJ2NvbnRlbnQtdHlwZScpXG4gICAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiB0aGlzLiNyZXMuaGVhZGVycy5lbnRyaWVzKCkpIHtcbiAgICAgICAgaWYgKGsgPT09ICdzZXQtY29va2llJykge1xuICAgICAgICAgIGNvbnN0IGNvb2tpZXMgPSB0aGlzLiNyZXMuaGVhZGVycy5nZXRTZXRDb29raWUoKVxuICAgICAgICAgIF9yZXMuaGVhZGVycy5kZWxldGUoJ3NldC1jb29raWUnKVxuICAgICAgICAgIGZvciAoY29uc3QgY29va2llIG9mIGNvb2tpZXMpIHtcbiAgICAgICAgICAgIF9yZXMuaGVhZGVycy5hcHBlbmQoJ3NldC1jb29raWUnLCBjb29raWUpXG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIF9yZXMuaGVhZGVycy5zZXQoaywgdilcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLiNyZXMgPSBfcmVzXG4gICAgdGhpcy5maW5hbGl6ZWQgPSB0cnVlXG4gIH1cblxuICAvKipcbiAgICogYC5yZW5kZXIoKWAgY2FuIGNyZWF0ZSBhIHJlc3BvbnNlIHdpdGhpbiBhIGxheW91dC5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLmdldCgnLycsIChjKSA9PiB7XG4gICAqICAgcmV0dXJuIGMucmVuZGVyKCdIZWxsbyEnKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I3JlbmRlci1zZXRyZW5kZXJlclxuICAgKi9cbiAgcmVuZGVyOiBSZW5kZXJlciA9ICguLi5hcmdzKSA9PiB0aGlzLnJlbmRlcmVyKC4uLmFyZ3MpXG5cbiAgc2V0TGF5b3V0ID0gKGxheW91dDogTGF5b3V0PFByb3BzRm9yUmVuZGVyZXIgJiB7IExheW91dDogTGF5b3V0IH0+KSA9PiAodGhpcy5sYXlvdXQgPSBsYXlvdXQpXG4gIGdldExheW91dCA9ICgpID0+IHRoaXMubGF5b3V0XG5cbiAgLyoqXG4gICAqIGAuc2V0UmVuZGVyZXIoKWAgY2FuIHNldCB0aGUgbGF5b3V0IGluIHRoZSBjdXN0b20gbWlkZGxld2FyZS5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHN4XG4gICAqIGFwcC51c2UoJyonLCBhc3luYyAoYywgbmV4dCkgPT4ge1xuICAgKiAgIGMuc2V0UmVuZGVyZXIoKGNvbnRlbnQpID0+IHtcbiAgICogICAgIHJldHVybiBjLmh0bWwoXG4gICAqICAgICAgIDxodG1sPlxuICAgKiAgICAgICAgIDxib2R5PlxuICAgKiAgICAgICAgICAgPHA+e2NvbnRlbnR9PC9wPlxuICAgKiAgICAgICAgIDwvYm9keT5cbiAgICogICAgICAgPC9odG1sPlxuICAgKiAgICAgKVxuICAgKiAgIH0pXG4gICAqICAgYXdhaXQgbmV4dCgpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjcmVuZGVyLXNldHJlbmRlcmVyXG4gICAqL1xuICBzZXRSZW5kZXJlciA9IChyZW5kZXJlcjogUmVuZGVyZXIpID0+IHtcbiAgICB0aGlzLnJlbmRlcmVyID0gcmVuZGVyZXJcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmhlYWRlcigpYCBjYW4gc2V0IGhlYWRlcnMuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy93ZWxjb21lJywgKGMpID0+IHtcbiAgICogICAvLyBTZXQgaGVhZGVyc1xuICAgKiAgIGMuaGVhZGVyKCdYLU1lc3NhZ2UnLCAnSGVsbG8hJylcbiAgICogICBjLmhlYWRlcignQ29udGVudC1UeXBlJywgJ3RleHQvcGxhaW4nKVxuICAgKlxuICAgKiAgIHJldHVybiBjLmJvZHkoJ1RoYW5rIHlvdSBmb3IgY29taW5nJylcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNib2R5XG4gICAqL1xuICBoZWFkZXIgPSAobmFtZTogc3RyaW5nLCB2YWx1ZTogc3RyaW5nIHwgdW5kZWZpbmVkLCBvcHRpb25zPzogeyBhcHBlbmQ/OiBib29sZWFuIH0pOiB2b2lkID0+IHtcbiAgICAvLyBDbGVhciB0aGUgaGVhZGVyXG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGlmICh0aGlzLiNoZWFkZXJzKSB7XG4gICAgICAgIHRoaXMuI2hlYWRlcnMuZGVsZXRlKG5hbWUpXG4gICAgICB9IGVsc2UgaWYgKHRoaXMuI3ByZXBhcmVkSGVhZGVycykge1xuICAgICAgICBkZWxldGUgdGhpcy4jcHJlcGFyZWRIZWFkZXJzW25hbWUudG9Mb2NhbGVMb3dlckNhc2UoKV1cbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmZpbmFsaXplZCkge1xuICAgICAgICB0aGlzLnJlcy5oZWFkZXJzLmRlbGV0ZShuYW1lKVxuICAgICAgfVxuICAgICAgcmV0dXJuXG4gICAgfVxuXG4gICAgaWYgKG9wdGlvbnM/LmFwcGVuZCkge1xuICAgICAgaWYgKCF0aGlzLiNoZWFkZXJzKSB7XG4gICAgICAgIHRoaXMuI2lzRnJlc2ggPSBmYWxzZVxuICAgICAgICB0aGlzLiNoZWFkZXJzID0gbmV3IEhlYWRlcnModGhpcy4jcHJlcGFyZWRIZWFkZXJzKVxuICAgICAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnMgPSB7fVxuICAgICAgfVxuICAgICAgdGhpcy4jaGVhZGVycy5hcHBlbmQobmFtZSwgdmFsdWUpXG4gICAgfSBlbHNlIHtcbiAgICAgIGlmICh0aGlzLiNoZWFkZXJzKSB7XG4gICAgICAgIHRoaXMuI2hlYWRlcnMuc2V0KG5hbWUsIHZhbHVlKVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy4jcHJlcGFyZWRIZWFkZXJzID8/PSB7fVxuICAgICAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnNbbmFtZS50b0xvd2VyQ2FzZSgpXSA9IHZhbHVlXG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZmluYWxpemVkKSB7XG4gICAgICBpZiAob3B0aW9ucz8uYXBwZW5kKSB7XG4gICAgICAgIHRoaXMucmVzLmhlYWRlcnMuYXBwZW5kKG5hbWUsIHZhbHVlKVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5yZXMuaGVhZGVycy5zZXQobmFtZSwgdmFsdWUpXG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgc3RhdHVzID0gKHN0YXR1czogU3RhdHVzQ29kZSk6IHZvaWQgPT4ge1xuICAgIHRoaXMuI2lzRnJlc2ggPSBmYWxzZVxuICAgIHRoaXMuI3N0YXR1cyA9IHN0YXR1c1xuICB9XG5cbiAgLyoqXG4gICAqIGAuc2V0KClgIGNhbiBzZXQgdGhlIHZhbHVlIHNwZWNpZmllZCBieSB0aGUga2V5LlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAudXNlKCcqJywgYXN5bmMgKGMsIG5leHQpID0+IHtcbiAgICogICBjLnNldCgnbWVzc2FnZScsICdIb25vIGlzIGNvb2whIScpXG4gICAqICAgYXdhaXQgbmV4dCgpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjc2V0LWdldFxuYGBgXG4gICAqL1xuICBzZXQ6IFNldDxFPiA9IChrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pID0+IHtcbiAgICB0aGlzLl92YXIgPz89IHt9XG4gICAgdGhpcy5fdmFyW2tleSBhcyBzdHJpbmddID0gdmFsdWVcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmdldCgpYCBjYW4gdXNlIHRoZSB2YWx1ZSBzcGVjaWZpZWQgYnkgdGhlIGtleS5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLmdldCgnLycsIChjKSA9PiB7XG4gICAqICAgY29uc3QgbWVzc2FnZSA9IGMuZ2V0KCdtZXNzYWdlJylcbiAgICogICByZXR1cm4gYy50ZXh0KGBUaGUgbWVzc2FnZSBpcyBcIiR7bWVzc2FnZX1cImApXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjc2V0LWdldFxuICAgKi9cbiAgZ2V0OiBHZXQ8RT4gPSAoa2V5OiBzdHJpbmcpID0+IHtcbiAgICByZXR1cm4gdGhpcy5fdmFyID8gdGhpcy5fdmFyW2tleV0gOiB1bmRlZmluZWRcbiAgfVxuXG4gIC8qKlxuICAgKiBgLnZhcmAgY2FuIGFjY2VzcyB0aGUgdmFsdWUgb2YgYSB2YXJpYWJsZS5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogY29uc3QgcmVzdWx0ID0gYy52YXIuY2xpZW50Lm9uZU1ldGhvZCgpXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjdmFyXG4gICAqL1xuICAvLyBjLnZhci5wcm9wTmFtZSBpcyBhIHJlYWQtb25seVxuICBnZXQgdmFyKCk6IFJlYWRvbmx5PFxuICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgQ29udGV4dFZhcmlhYmxlTWFwICYgKElzQW55PEVbJ1ZhcmlhYmxlcyddPiBleHRlbmRzIHRydWUgPyBSZWNvcmQ8c3RyaW5nLCBhbnk+IDogRVsnVmFyaWFibGVzJ10pXG4gID4ge1xuICAgIHJldHVybiB7IC4uLnRoaXMuX3ZhciB9IGFzIG5ldmVyXG4gIH1cblxuICBuZXdSZXNwb25zZTogTmV3UmVzcG9uc2UgPSAoXG4gICAgZGF0YTogRGF0YSB8IG51bGwsXG4gICAgYXJnPzogU3RhdHVzQ29kZSB8IFJlc3BvbnNlSW5pdCxcbiAgICBoZWFkZXJzPzogSGVhZGVyUmVjb3JkXG4gICk6IFJlc3BvbnNlID0+IHtcbiAgICAvLyBPcHRpbWl6ZWRcbiAgICBpZiAodGhpcy4jaXNGcmVzaCAmJiAhaGVhZGVycyAmJiAhYXJnICYmIHRoaXMuI3N0YXR1cyA9PT0gMjAwKSB7XG4gICAgICByZXR1cm4gbmV3IFJlc3BvbnNlKGRhdGEsIHtcbiAgICAgICAgaGVhZGVyczogdGhpcy4jcHJlcGFyZWRIZWFkZXJzLFxuICAgICAgfSlcbiAgICB9XG5cbiAgICBpZiAoYXJnICYmIHR5cGVvZiBhcmcgIT09ICdudW1iZXInKSB7XG4gICAgICBjb25zdCBoZWFkZXIgPSBuZXcgSGVhZGVycyhhcmcuaGVhZGVycylcbiAgICAgIGlmICh0aGlzLiNoZWFkZXJzKSB7XG4gICAgICAgIC8vIElmIHRoZSBoZWFkZXIgaXMgc2V0IGJ5IGMuaGVhZGVyKCkgYW5kIGFyZy5oZWFkZXJzLCBjLmhlYWRlcigpIHdpbGwgYmUgcHJpb3JpdGl6ZWQuXG4gICAgICAgIHRoaXMuI2hlYWRlcnMuZm9yRWFjaCgodiwgaykgPT4ge1xuICAgICAgICAgIGhlYWRlci5zZXQoaywgdilcbiAgICAgICAgfSlcbiAgICAgIH1cbiAgICAgIGNvbnN0IGhlYWRlcnMgPSBzZXRIZWFkZXJzKGhlYWRlciwgdGhpcy4jcHJlcGFyZWRIZWFkZXJzKVxuICAgICAgcmV0dXJuIG5ldyBSZXNwb25zZShkYXRhLCB7XG4gICAgICAgIGhlYWRlcnMsXG4gICAgICAgIHN0YXR1czogYXJnLnN0YXR1cyA/PyB0aGlzLiNzdGF0dXMsXG4gICAgICB9KVxuICAgIH1cblxuICAgIGNvbnN0IHN0YXR1cyA9IHR5cGVvZiBhcmcgPT09ICdudW1iZXInID8gYXJnIDogdGhpcy4jc3RhdHVzXG4gICAgdGhpcy4jcHJlcGFyZWRIZWFkZXJzID8/PSB7fVxuXG4gICAgdGhpcy4jaGVhZGVycyA/Pz0gbmV3IEhlYWRlcnMoKVxuICAgIHNldEhlYWRlcnModGhpcy4jaGVhZGVycywgdGhpcy4jcHJlcGFyZWRIZWFkZXJzKVxuXG4gICAgaWYgKHRoaXMuI3Jlcykge1xuICAgICAgdGhpcy4jcmVzLmhlYWRlcnMuZm9yRWFjaCgodiwgaykgPT4ge1xuICAgICAgICB0aGlzLiNoZWFkZXJzPy5zZXQoaywgdilcbiAgICAgIH0pXG4gICAgICBzZXRIZWFkZXJzKHRoaXMuI2hlYWRlcnMsIHRoaXMuI3ByZXBhcmVkSGVhZGVycylcbiAgICB9XG5cbiAgICBoZWFkZXJzID8/PSB7fVxuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGhlYWRlcnMpKSB7XG4gICAgICBpZiAodHlwZW9mIHYgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgIHRoaXMuI2hlYWRlcnMuc2V0KGssIHYpXG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLiNoZWFkZXJzLmRlbGV0ZShrKVxuICAgICAgICBmb3IgKGNvbnN0IHYyIG9mIHYpIHtcbiAgICAgICAgICB0aGlzLiNoZWFkZXJzLmFwcGVuZChrLCB2MilcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBuZXcgUmVzcG9uc2UoZGF0YSwge1xuICAgICAgc3RhdHVzLFxuICAgICAgaGVhZGVyczogdGhpcy4jaGVhZGVycyxcbiAgICB9KVxuICB9XG5cbiAgLyoqXG4gICAqIGAuYm9keSgpYCBjYW4gcmV0dXJuIHRoZSBIVFRQIHJlc3BvbnNlLlxuICAgKiBZb3UgY2FuIHNldCBoZWFkZXJzIHdpdGggYC5oZWFkZXIoKWAgYW5kIHNldCBIVFRQIHN0YXR1cyBjb2RlIHdpdGggYC5zdGF0dXNgLlxuICAgKiBUaGlzIGNhbiBhbHNvIGJlIHNldCBpbiBgLnRleHQoKWAsIGAuanNvbigpYCBhbmQgc28gb24uXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy93ZWxjb21lJywgKGMpID0+IHtcbiAgICogICAvLyBTZXQgaGVhZGVyc1xuICAgKiAgIGMuaGVhZGVyKCdYLU1lc3NhZ2UnLCAnSGVsbG8hJylcbiAgICogICBjLmhlYWRlcignQ29udGVudC1UeXBlJywgJ3RleHQvcGxhaW4nKVxuICAgKiAgIC8vIFNldCBIVFRQIHN0YXR1cyBjb2RlXG4gICAqICAgYy5zdGF0dXMoMjAxKVxuICAgKlxuICAgKiAgIC8vIFJldHVybiB0aGUgcmVzcG9uc2UgYm9keVxuICAgKiAgIHJldHVybiBjLmJvZHkoJ1RoYW5rIHlvdSBmb3IgY29taW5nJylcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNib2R5XG4gICAqL1xuICBib2R5OiBCb2R5UmVzcG9uZCA9IChcbiAgICBkYXRhOiBEYXRhIHwgbnVsbCxcbiAgICBhcmc/OiBTdGF0dXNDb2RlIHwgUmVzcG9uc2VJbml0LFxuICAgIGhlYWRlcnM/OiBIZWFkZXJSZWNvcmRcbiAgKTogUmVzcG9uc2UgPT4ge1xuICAgIHJldHVybiB0eXBlb2YgYXJnID09PSAnbnVtYmVyJ1xuICAgICAgPyB0aGlzLm5ld1Jlc3BvbnNlKGRhdGEsIGFyZywgaGVhZGVycylcbiAgICAgIDogdGhpcy5uZXdSZXNwb25zZShkYXRhLCBhcmcpXG4gIH1cblxuICAvKipcbiAgICogYC50ZXh0KClgIGNhbiByZW5kZXIgdGV4dCBhcyBgQ29udGVudC1UeXBlOnRleHQvcGxhaW5gLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvc2F5JywgKGMpID0+IHtcbiAgICogICByZXR1cm4gYy50ZXh0KCdIZWxsbyEnKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I3RleHRcbiAgICovXG4gIHRleHQ6IFRleHRSZXNwb25kID0gKFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICBhcmc/OiBTdGF0dXNDb2RlIHwgUmVzcG9uc2VJbml0LFxuICAgIGhlYWRlcnM/OiBIZWFkZXJSZWNvcmRcbiAgKTogUmVzcG9uc2UgPT4ge1xuICAgIC8vIElmIHRoZSBoZWFkZXIgaXMgZW1wdHksIHJldHVybiBSZXNwb25zZSBpbW1lZGlhdGVseS5cbiAgICAvLyBDb250ZW50LVR5cGUgd2lsbCBiZSBhZGRlZCBhdXRvbWF0aWNhbGx5IGFzIGB0ZXh0L3BsYWluYC5cbiAgICBpZiAoIXRoaXMuI3ByZXBhcmVkSGVhZGVycykge1xuICAgICAgaWYgKHRoaXMuI2lzRnJlc2ggJiYgIWhlYWRlcnMgJiYgIWFyZykge1xuICAgICAgICByZXR1cm4gbmV3IFJlc3BvbnNlKHRleHQpXG4gICAgICB9XG4gICAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnMgPSB7fVxuICAgIH1cbiAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnNbJ2NvbnRlbnQtdHlwZSddID0gVEVYVF9QTEFJTlxuICAgIHJldHVybiB0eXBlb2YgYXJnID09PSAnbnVtYmVyJ1xuICAgICAgPyB0aGlzLm5ld1Jlc3BvbnNlKHRleHQsIGFyZywgaGVhZGVycylcbiAgICAgIDogdGhpcy5uZXdSZXNwb25zZSh0ZXh0LCBhcmcpXG4gIH1cblxuICAvKipcbiAgICogYC5qc29uKClgIGNhbiByZW5kZXIgSlNPTiBhcyBgQ29udGVudC1UeXBlOmFwcGxpY2F0aW9uL2pzb25gLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvYXBpJywgKGMpID0+IHtcbiAgICogICByZXR1cm4gYy5qc29uKHsgbWVzc2FnZTogJ0hlbGxvIScgfSlcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNqc29uXG4gICAqL1xuICBqc29uOiBKU09OUmVzcG9uZCA9IDxUPihcbiAgICBvYmplY3Q6IEludGVyZmFjZVRvVHlwZTxUPiBleHRlbmRzIEpTT05WYWx1ZSA/IFQgOiBKU09OVmFsdWUsXG4gICAgYXJnPzogU3RhdHVzQ29kZSB8IFJlc3BvbnNlSW5pdCxcbiAgICBoZWFkZXJzPzogSGVhZGVyUmVjb3JkXG4gICk6IFJlc3BvbnNlICZcbiAgICBUeXBlZFJlc3BvbnNlPFxuICAgICAgSW50ZXJmYWNlVG9UeXBlPFQ+IGV4dGVuZHMgSlNPTlZhbHVlXG4gICAgICAgID8gSlNPTlZhbHVlIGV4dGVuZHMgSW50ZXJmYWNlVG9UeXBlPFQ+XG4gICAgICAgICAgPyBuZXZlclxuICAgICAgICAgIDogSlNPTlBhcnNlZDxUPlxuICAgICAgICA6IG5ldmVyXG4gICAgPiA9PiB7XG4gICAgY29uc3QgYm9keSA9IEpTT04uc3RyaW5naWZ5KG9iamVjdClcbiAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnMgPz89IHt9XG4gICAgdGhpcy4jcHJlcGFyZWRIZWFkZXJzWydjb250ZW50LXR5cGUnXSA9ICdhcHBsaWNhdGlvbi9qc29uOyBjaGFyc2V0PVVURi04J1xuICAgIC8qIGVzbGludC1kaXNhYmxlIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnkgKi9cbiAgICByZXR1cm4gKFxuICAgICAgdHlwZW9mIGFyZyA9PT0gJ251bWJlcicgPyB0aGlzLm5ld1Jlc3BvbnNlKGJvZHksIGFyZywgaGVhZGVycykgOiB0aGlzLm5ld1Jlc3BvbnNlKGJvZHksIGFyZylcbiAgICApIGFzIGFueVxuICB9XG5cbiAgaHRtbDogSFRNTFJlc3BvbmQgPSAoXG4gICAgaHRtbDogc3RyaW5nIHwgUHJvbWlzZTxzdHJpbmc+LFxuICAgIGFyZz86IFN0YXR1c0NvZGUgfCBSZXNwb25zZUluaXQsXG4gICAgaGVhZGVycz86IEhlYWRlclJlY29yZFxuICApOiBSZXNwb25zZSB8IFByb21pc2U8UmVzcG9uc2U+ID0+IHtcbiAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnMgPz89IHt9XG4gICAgdGhpcy4jcHJlcGFyZWRIZWFkZXJzWydjb250ZW50LXR5cGUnXSA9ICd0ZXh0L2h0bWw7IGNoYXJzZXQ9VVRGLTgnXG5cbiAgICBpZiAodHlwZW9mIGh0bWwgPT09ICdvYmplY3QnKSB7XG4gICAgICBpZiAoIShodG1sIGluc3RhbmNlb2YgUHJvbWlzZSkpIHtcbiAgICAgICAgaHRtbCA9IChodG1sIGFzIHN0cmluZykudG9TdHJpbmcoKSAvLyBIdG1sRXNjYXBlZFN0cmluZyBvYmplY3QgdG8gc3RyaW5nXG4gICAgICB9XG4gICAgICBpZiAoKGh0bWwgYXMgc3RyaW5nIHwgUHJvbWlzZTxzdHJpbmc+KSBpbnN0YW5jZW9mIFByb21pc2UpIHtcbiAgICAgICAgcmV0dXJuIChodG1sIGFzIHVua25vd24gYXMgUHJvbWlzZTxzdHJpbmc+KVxuICAgICAgICAgIC50aGVuKChodG1sKSA9PiByZXNvbHZlQ2FsbGJhY2soaHRtbCwgSHRtbEVzY2FwZWRDYWxsYmFja1BoYXNlLlN0cmluZ2lmeSwgZmFsc2UsIHt9KSlcbiAgICAgICAgICAudGhlbigoaHRtbCkgPT4ge1xuICAgICAgICAgICAgcmV0dXJuIHR5cGVvZiBhcmcgPT09ICdudW1iZXInXG4gICAgICAgICAgICAgID8gdGhpcy5uZXdSZXNwb25zZShodG1sLCBhcmcsIGhlYWRlcnMpXG4gICAgICAgICAgICAgIDogdGhpcy5uZXdSZXNwb25zZShodG1sLCBhcmcpXG4gICAgICAgICAgfSlcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gdHlwZW9mIGFyZyA9PT0gJ251bWJlcidcbiAgICAgID8gdGhpcy5uZXdSZXNwb25zZShodG1sIGFzIHN0cmluZywgYXJnLCBoZWFkZXJzKVxuICAgICAgOiB0aGlzLm5ld1Jlc3BvbnNlKGh0bWwgYXMgc3RyaW5nLCBhcmcpXG4gIH1cblxuICAvKipcbiAgICogYC5yZWRpcmVjdCgpYCBjYW4gUmVkaXJlY3QsIGRlZmF1bHQgc3RhdHVzIGNvZGUgaXMgMzAyLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvcmVkaXJlY3QnLCAoYykgPT4ge1xuICAgKiAgIHJldHVybiBjLnJlZGlyZWN0KCcvJylcbiAgICogfSlcbiAgICogYXBwLmdldCgnL3JlZGlyZWN0LXBlcm1hbmVudGx5JywgKGMpID0+IHtcbiAgICogICByZXR1cm4gYy5yZWRpcmVjdCgnLycsIDMwMSlcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNyZWRpcmVjdFxuICAgKi9cbiAgcmVkaXJlY3QgPSAobG9jYXRpb246IHN0cmluZywgc3RhdHVzOiBSZWRpcmVjdFN0YXR1c0NvZGUgPSAzMDIpOiBSZXNwb25zZSA9PiB7XG4gICAgdGhpcy4jaGVhZGVycyA/Pz0gbmV3IEhlYWRlcnMoKVxuICAgIHRoaXMuI2hlYWRlcnMuc2V0KCdMb2NhdGlvbicsIGxvY2F0aW9uKVxuICAgIHJldHVybiB0aGlzLm5ld1Jlc3BvbnNlKG51bGwsIHN0YXR1cylcbiAgfVxuXG4gIC8qKlxuICAgKiBgLm5vdEZvdW5kKClgIGNhbiByZXR1cm4gdGhlIE5vdCBGb3VuZCBSZXNwb25zZS5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLmdldCgnL25vdGZvdW5kJywgKGMpID0+IHtcbiAgICogICByZXR1cm4gYy5ub3RGb3VuZCgpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjbm90Zm91bmRcbiAgICovXG4gIG5vdEZvdW5kID0gKCk6IFJlc3BvbnNlIHwgUHJvbWlzZTxSZXNwb25zZT4gPT4ge1xuICAgIHJldHVybiB0aGlzLm5vdEZvdW5kSGFuZGxlcih0aGlzKVxuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBRUEsU0FBUyxlQUFlLEVBQUUsd0JBQXdCLFFBQVEsa0JBQWlCO0FBcUYzRSxPQUFPLE1BQU0sYUFBYSw0QkFBMkI7QUFFckQsTUFBTSxhQUFhLENBQUMsU0FBa0IsTUFBOEIsQ0FBQyxDQUFDO0VBQ3BFLE9BQU8sT0FBTyxDQUFDLEtBQUssT0FBTyxDQUFDLENBQUMsQ0FBQyxLQUFLLE1BQU0sR0FBSyxRQUFRLEdBQUcsQ0FBQyxLQUFLO0VBQy9ELE9BQU87QUFDVDtBQUVBLE9BQU8sTUFBTTtFQU9YOztHQUVDLEdBQ0QsSUFBNkI7RUFDN0I7Ozs7Ozs7Ozs7R0FVQyxHQUNELE1BQXFCLENBQUMsRUFBQztFQUNmLE9BQXVCLENBQUMsRUFBQztFQUNqQyxZQUFxQixNQUFLO0VBQzFCOzs7Ozs7Ozs7Ozs7R0FZQyxHQUNELFFBQTJCLFVBQVM7RUFFcEMsQ0FBQyxNQUFNLEdBQWUsSUFBRztFQUN6QixDQUFDLFlBQVksQ0FBK0M7RUFDNUQsQ0FBQyxPQUFPLEdBQXdCLFVBQVM7RUFDekMsQ0FBQyxlQUFlLEdBQXVDLFVBQVM7RUFDaEUsQ0FBQyxHQUFHLENBQXNCO0VBQzFCLENBQUMsT0FBTyxHQUFHLEtBQUk7RUFDUCxTQUFvRSxVQUFTO0VBQzdFLFdBQXFCLENBQUMsVUFBc0MsSUFBSSxDQUFDLElBQUksQ0FBQyxTQUFRO0VBQzlFLGtCQUFzQyxJQUFNLElBQUksV0FBVTtFQUVsRSxZQUFZLEdBQTZCLEVBQUUsT0FBMkIsQ0FBRTtJQUN0RSxJQUFJLENBQUMsR0FBRyxHQUFHO0lBQ1gsSUFBSSxTQUFTO01BQ1gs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