import { HtmlEscapedCallbackPhase, resolveCallback } from './utils/html.ts';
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
        if (k === 'set-cookie') {
          this.#headers?.append(k, v);
        } else {
          this.#headers?.set(k, v);
        }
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
        // @ts-expect-error `Response` due to missing some types-only keys
        return new Response(text);
      }
      this.#preparedHeaders = {};
    }
    this.#preparedHeaders['content-type'] = TEXT_PLAIN;
    // @ts-expect-error `Response` due to missing some types-only keys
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjYvY29udGV4dC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IEhvbm9SZXF1ZXN0IH0gZnJvbSAnLi9yZXF1ZXN0LnRzJ1xuaW1wb3J0IHR5cGUgeyBFbnYsIEZldGNoRXZlbnRMaWtlLCBJbnB1dCwgTm90Rm91bmRIYW5kbGVyLCBUeXBlZFJlc3BvbnNlIH0gZnJvbSAnLi90eXBlcy50cydcbmltcG9ydCB7IEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZSwgcmVzb2x2ZUNhbGxiYWNrIH0gZnJvbSAnLi91dGlscy9odG1sLnRzJ1xuaW1wb3J0IHR5cGUgeyBSZWRpcmVjdFN0YXR1c0NvZGUsIFN0YXR1c0NvZGUgfSBmcm9tICcuL3V0aWxzL2h0dHAtc3RhdHVzLnRzJ1xuaW1wb3J0IHR5cGUgeyBKU09OVmFsdWUsIEpTT05QYXJzZWQsIElzQW55LCBTaW1wbGlmeSB9IGZyb20gJy4vdXRpbHMvdHlwZXMudHMnXG5cbnR5cGUgSGVhZGVyUmVjb3JkID0gUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgc3RyaW5nW10+XG5leHBvcnQgdHlwZSBEYXRhID0gc3RyaW5nIHwgQXJyYXlCdWZmZXIgfCBSZWFkYWJsZVN0cmVhbVxuXG5leHBvcnQgaW50ZXJmYWNlIEV4ZWN1dGlvbkNvbnRleHQge1xuICB3YWl0VW50aWwocHJvbWlzZTogUHJvbWlzZTx1bmtub3duPik6IHZvaWRcbiAgcGFzc1Rocm91Z2hPbkV4Y2VwdGlvbigpOiB2b2lkXG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ29udGV4dFZhcmlhYmxlTWFwIHt9XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ29udGV4dFJlbmRlcmVyIHt9XG5pbnRlcmZhY2UgRGVmYXVsdFJlbmRlcmVyIHtcbiAgKGNvbnRlbnQ6IHN0cmluZyB8IFByb21pc2U8c3RyaW5nPik6IFJlc3BvbnNlIHwgUHJvbWlzZTxSZXNwb25zZT5cbn1cblxuZXhwb3J0IHR5cGUgUmVuZGVyZXIgPSBDb250ZXh0UmVuZGVyZXIgZXh0ZW5kcyBGdW5jdGlvbiA/IENvbnRleHRSZW5kZXJlciA6IERlZmF1bHRSZW5kZXJlclxuZXhwb3J0IHR5cGUgUHJvcHNGb3JSZW5kZXJlciA9IFsuLi5SZXF1aXJlZDxQYXJhbWV0ZXJzPFJlbmRlcmVyPj5dIGV4dGVuZHMgW3Vua25vd24sIGluZmVyIFByb3BzXVxuICA/IFByb3BzXG4gIDogdW5rbm93blxuXG4vLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuZXhwb3J0IHR5cGUgTGF5b3V0PFQgPSBSZWNvcmQ8c3RyaW5nLCBhbnk+PiA9IChwcm9wczogVCkgPT4gYW55XG5cbmludGVyZmFjZSBHZXQ8RSBleHRlbmRzIEVudj4ge1xuICA8S2V5IGV4dGVuZHMga2V5b2YgQ29udGV4dFZhcmlhYmxlTWFwPihrZXk6IEtleSk6IENvbnRleHRWYXJpYWJsZU1hcFtLZXldXG4gIDxLZXkgZXh0ZW5kcyBrZXlvZiBFWydWYXJpYWJsZXMnXT4oa2V5OiBLZXkpOiBFWydWYXJpYWJsZXMnXVtLZXldXG59XG5cbmludGVyZmFjZSBTZXQ8RSBleHRlbmRzIEVudj4ge1xuICA8S2V5IGV4dGVuZHMga2V5b2YgQ29udGV4dFZhcmlhYmxlTWFwPihrZXk6IEtleSwgdmFsdWU6IENvbnRleHRWYXJpYWJsZU1hcFtLZXldKTogdm9pZFxuICA8S2V5IGV4dGVuZHMga2V5b2YgRVsnVmFyaWFibGVzJ10+KGtleTogS2V5LCB2YWx1ZTogRVsnVmFyaWFibGVzJ11bS2V5XSk6IHZvaWRcbn1cblxuaW50ZXJmYWNlIE5ld1Jlc3BvbnNlIHtcbiAgKGRhdGE6IERhdGEgfCBudWxsLCBzdGF0dXM/OiBTdGF0dXNDb2RlLCBoZWFkZXJzPzogSGVhZGVyUmVjb3JkKTogUmVzcG9uc2VcbiAgKGRhdGE6IERhdGEgfCBudWxsLCBpbml0PzogUmVzcG9uc2VJbml0KTogUmVzcG9uc2Vcbn1cblxuaW50ZXJmYWNlIEJvZHlSZXNwb25kIGV4dGVuZHMgTmV3UmVzcG9uc2Uge31cblxuaW50ZXJmYWNlIFRleHRSZXNwb25kIHtcbiAgPFQgZXh0ZW5kcyBzdHJpbmcsIFUgZXh0ZW5kcyBTdGF0dXNDb2RlPih0ZXh0OiBULCBzdGF0dXM/OiBVLCBoZWFkZXJzPzogSGVhZGVyUmVjb3JkKTogUmVzcG9uc2UgJlxuICAgIFR5cGVkUmVzcG9uc2U8VCwgVSwgJ3RleHQnPlxuICA8VCBleHRlbmRzIHN0cmluZywgVSBleHRlbmRzIFN0YXR1c0NvZGU+KHRleHQ6IFQsIGluaXQ/OiBSZXNwb25zZUluaXQpOiBSZXNwb25zZSAmXG4gICAgVHlwZWRSZXNwb25zZTxULCBVLCAndGV4dCc+XG59XG5cbmludGVyZmFjZSBKU09OUmVzcG9uZCB7XG4gIDxUIGV4dGVuZHMgSlNPTlZhbHVlIHwgU2ltcGxpZnk8dW5rbm93bj4sIFUgZXh0ZW5kcyBTdGF0dXNDb2RlPihcbiAgICBvYmplY3Q6IFQsXG4gICAgc3RhdHVzPzogVSxcbiAgICBoZWFkZXJzPzogSGVhZGVyUmVjb3JkXG4gICk6IFJlc3BvbnNlICZcbiAgICBUeXBlZFJlc3BvbnNlPFxuICAgICAgU2ltcGxpZnk8VD4gZXh0ZW5kcyBKU09OVmFsdWVcbiAgICAgICAgPyBKU09OVmFsdWUgZXh0ZW5kcyBTaW1wbGlmeTxUPlxuICAgICAgICAgID8gbmV2ZXJcbiAgICAgICAgICA6IEpTT05QYXJzZWQ8VD5cbiAgICAgICAgOiBuZXZlcixcbiAgICAgIFUsXG4gICAgICAnanNvbidcbiAgICA+XG4gIDxUIGV4dGVuZHMgSlNPTlZhbHVlIHwgU2ltcGxpZnk8dW5rbm93bj4sIFUgZXh0ZW5kcyBTdGF0dXNDb2RlPihcbiAgICBvYmplY3Q6IFNpbXBsaWZ5PFQ+IGV4dGVuZHMgSlNPTlZhbHVlID8gVCA6IFNpbXBsaWZ5PFQ+LFxuICAgIGluaXQ/OiBSZXNwb25zZUluaXRcbiAgKTogUmVzcG9uc2UgJlxuICAgIFR5cGVkUmVzcG9uc2U8XG4gICAgICBTaW1wbGlmeTxUPiBleHRlbmRzIEpTT05WYWx1ZVxuICAgICAgICA/IEpTT05WYWx1ZSBleHRlbmRzIFNpbXBsaWZ5PFQ+XG4gICAgICAgICAgPyBuZXZlclxuICAgICAgICAgIDogSlNPTlBhcnNlZDxUPlxuICAgICAgICA6IG5ldmVyLFxuICAgICAgVSxcbiAgICAgICdqc29uJ1xuICAgID5cbn1cblxuaW50ZXJmYWNlIEhUTUxSZXNwb25kIHtcbiAgKGh0bWw6IHN0cmluZyB8IFByb21pc2U8c3RyaW5nPiwgc3RhdHVzPzogU3RhdHVzQ29kZSwgaGVhZGVycz86IEhlYWRlclJlY29yZCk6XG4gICAgfCBSZXNwb25zZVxuICAgIHwgUHJvbWlzZTxSZXNwb25zZT5cbiAgKGh0bWw6IHN0cmluZyB8IFByb21pc2U8c3RyaW5nPiwgaW5pdD86IFJlc3BvbnNlSW5pdCk6IFJlc3BvbnNlIHwgUHJvbWlzZTxSZXNwb25zZT5cbn1cblxudHlwZSBDb250ZXh0T3B0aW9uczxFIGV4dGVuZHMgRW52PiA9IHtcbiAgZW52OiBFWydCaW5kaW5ncyddXG4gIGV4ZWN1dGlvbkN0eD86IEZldGNoRXZlbnRMaWtlIHwgRXhlY3V0aW9uQ29udGV4dCB8IHVuZGVmaW5lZFxuICBub3RGb3VuZEhhbmRsZXI/OiBOb3RGb3VuZEhhbmRsZXI8RT5cbn1cblxuZXhwb3J0IGNvbnN0IFRFWFRfUExBSU4gPSAndGV4dC9wbGFpbjsgY2hhcnNldD1VVEYtOCdcblxuY29uc3Qgc2V0SGVhZGVycyA9IChoZWFkZXJzOiBIZWFkZXJzLCBtYXA6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7fSkgPT4ge1xuICBPYmplY3QuZW50cmllcyhtYXApLmZvckVhY2goKFtrZXksIHZhbHVlXSkgPT4gaGVhZGVycy5zZXQoa2V5LCB2YWx1ZSkpXG4gIHJldHVybiBoZWFkZXJzXG59XG5cbmV4cG9ydCBjbGFzcyBDb250ZXh0PFxuICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICBFIGV4dGVuZHMgRW52ID0gYW55LFxuICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICBQIGV4dGVuZHMgc3RyaW5nID0gYW55LFxuICBJIGV4dGVuZHMgSW5wdXQgPSB7fVxuPiB7XG4gIC8qKlxuICAgKiBgLnJlcWAgaXMgdGhlIGluc3RhbmNlIG9mIHtAbGluayBIb25vUmVxdWVzdH0uXG4gICAqL1xuICByZXE6IEhvbm9SZXF1ZXN0PFAsIElbJ291dCddPlxuICAvKipcbiAgICogYC5lbnZgIGNhbiBnZXQgYmluZGluZ3MgKGVudmlyb25tZW50IHZhcmlhYmxlcywgc2VjcmV0cywgS1YgbmFtZXNwYWNlcywgRDEgZGF0YWJhc2UsIFIyIGJ1Y2tldCBldGMuKSBpbiBDbG91ZGZsYXJlIFdvcmtlcnMuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIC8vIEVudmlyb25tZW50IG9iamVjdCBmb3IgQ2xvdWRmbGFyZSBXb3JrZXJzXG4gICAqIGFwcC5nZXQoJyonLCBhc3luYyBjID0+IHtcbiAgICogICBjb25zdCBjb3VudGVyID0gYy5lbnYuQ09VTlRFUlxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I2VudlxuICAgKi9cbiAgZW52OiBFWydCaW5kaW5ncyddID0ge31cbiAgcHJpdmF0ZSBfdmFyOiBFWydWYXJpYWJsZXMnXSA9IHt9XG4gIGZpbmFsaXplZDogYm9vbGVhbiA9IGZhbHNlXG4gIC8qKlxuICAgKiBgLmVycm9yYCBjYW4gZ2V0IHRoZSBlcnJvciBvYmplY3QgZnJvbSB0aGUgbWlkZGxld2FyZSBpZiB0aGUgSGFuZGxlciB0aHJvd3MgYW4gZXJyb3IuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC51c2UoJyonLCBhc3luYyAoYywgbmV4dCkgPT4ge1xuICAgKiAgIGF3YWl0IG5leHQoKVxuICAgKiAgIGlmIChjLmVycm9yKSB7XG4gICAqICAgICAvLyBkbyBzb21ldGhpbmcuLi5cbiAgICogICB9XG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjZXJyb3JcbiAgICovXG4gIGVycm9yOiBFcnJvciB8IHVuZGVmaW5lZCA9IHVuZGVmaW5lZFxuXG4gICNzdGF0dXM6IFN0YXR1c0NvZGUgPSAyMDBcbiAgI2V4ZWN1dGlvbkN0eDogRmV0Y2hFdmVudExpa2UgfCBFeGVjdXRpb25Db250ZXh0IHwgdW5kZWZpbmVkXG4gICNoZWFkZXJzOiBIZWFkZXJzIHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkXG4gICNwcmVwYXJlZEhlYWRlcnM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gfCB1bmRlZmluZWQgPSB1bmRlZmluZWRcbiAgI3JlczogUmVzcG9uc2UgfCB1bmRlZmluZWRcbiAgI2lzRnJlc2ggPSB0cnVlXG4gIHByaXZhdGUgbGF5b3V0OiBMYXlvdXQ8UHJvcHNGb3JSZW5kZXJlciAmIHsgTGF5b3V0OiBMYXlvdXQgfT4gfCB1bmRlZmluZWQgPSB1bmRlZmluZWRcbiAgcHJpdmF0ZSByZW5kZXJlcjogUmVuZGVyZXIgPSAoY29udGVudDogc3RyaW5nIHwgUHJvbWlzZTxzdHJpbmc+KSA9PiB0aGlzLmh0bWwoY29udGVudClcbiAgcHJpdmF0ZSBub3RGb3VuZEhhbmRsZXI6IE5vdEZvdW5kSGFuZGxlcjxFPiA9ICgpID0+IG5ldyBSZXNwb25zZSgpXG5cbiAgY29uc3RydWN0b3IocmVxOiBIb25vUmVxdWVzdDxQLCBJWydvdXQnXT4sIG9wdGlvbnM/OiBDb250ZXh0T3B0aW9uczxFPikge1xuICAgIHRoaXMucmVxID0gcmVxXG4gICAgaWYgKG9wdGlvbnMpIHtcbiAgICAgIHRoaXMuI2V4ZWN1dGlvbkN0eCA9IG9wdGlvbnMuZXhlY3V0aW9uQ3R4XG4gICAgICB0aGlzLmVudiA9IG9wdGlvbnMuZW52XG4gICAgICBpZiAob3B0aW9ucy5ub3RGb3VuZEhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5ub3RGb3VuZEhhbmRsZXIgPSBvcHRpb25zLm5vdEZvdW5kSGFuZGxlclxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjZXZlbnRcbiAgICovXG4gIGdldCBldmVudCgpOiBGZXRjaEV2ZW50TGlrZSB7XG4gICAgaWYgKHRoaXMuI2V4ZWN1dGlvbkN0eCAmJiAncmVzcG9uZFdpdGgnIGluIHRoaXMuI2V4ZWN1dGlvbkN0eCkge1xuICAgICAgcmV0dXJuIHRoaXMuI2V4ZWN1dGlvbkN0eFxuICAgIH0gZWxzZSB7XG4gICAgICB0aHJvdyBFcnJvcignVGhpcyBjb250ZXh0IGhhcyBubyBGZXRjaEV2ZW50JylcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I2V4ZWN1dGlvbmN0eFxuICAgKi9cbiAgZ2V0IGV4ZWN1dGlvbkN0eCgpOiBFeGVjdXRpb25Db250ZXh0IHtcbiAgICBpZiAodGhpcy4jZXhlY3V0aW9uQ3R4KSB7XG4gICAgICByZXR1cm4gdGhpcy4jZXhlY3V0aW9uQ3R4IGFzIEV4ZWN1dGlvbkNvbnRleHRcbiAgICB9IGVsc2Uge1xuICAgICAgdGhyb3cgRXJyb3IoJ1RoaXMgY29udGV4dCBoYXMgbm8gRXhlY3V0aW9uQ29udGV4dCcpXG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNyZXNcbiAgICovXG4gIGdldCByZXMoKTogUmVzcG9uc2Uge1xuICAgIHRoaXMuI2lzRnJlc2ggPSBmYWxzZVxuICAgIHJldHVybiAodGhpcy4jcmVzIHx8PSBuZXcgUmVzcG9uc2UoJzQwNCBOb3QgRm91bmQnLCB7IHN0YXR1czogNDA0IH0pKVxuICB9XG5cbiAgc2V0IHJlcyhfcmVzOiBSZXNwb25zZSB8IHVuZGVmaW5lZCkge1xuICAgIHRoaXMuI2lzRnJlc2ggPSBmYWxzZVxuICAgIGlmICh0aGlzLiNyZXMgJiYgX3Jlcykge1xuICAgICAgdGhpcy4jcmVzLmhlYWRlcnMuZGVsZXRlKCdjb250ZW50LXR5cGUnKVxuICAgICAgZm9yIChjb25zdCBbaywgdl0gb2YgdGhpcy4jcmVzLmhlYWRlcnMuZW50cmllcygpKSB7XG4gICAgICAgIGlmIChrID09PSAnc2V0LWNvb2tpZScpIHtcbiAgICAgICAgICBjb25zdCBjb29raWVzID0gdGhpcy4jcmVzLmhlYWRlcnMuZ2V0U2V0Q29va2llKClcbiAgICAgICAgICBfcmVzLmhlYWRlcnMuZGVsZXRlKCdzZXQtY29va2llJylcbiAgICAgICAgICBmb3IgKGNvbnN0IGNvb2tpZSBvZiBjb29raWVzKSB7XG4gICAgICAgICAgICBfcmVzLmhlYWRlcnMuYXBwZW5kKCdzZXQtY29va2llJywgY29va2llKVxuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBfcmVzLmhlYWRlcnMuc2V0KGssIHYpXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy4jcmVzID0gX3Jlc1xuICAgIHRoaXMuZmluYWxpemVkID0gdHJ1ZVxuICB9XG5cbiAgLyoqXG4gICAqIGAucmVuZGVyKClgIGNhbiBjcmVhdGUgYSByZXNwb25zZSB3aXRoaW4gYSBsYXlvdXQuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy8nLCAoYykgPT4ge1xuICAgKiAgIHJldHVybiBjLnJlbmRlcignSGVsbG8hJylcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNyZW5kZXItc2V0cmVuZGVyZXJcbiAgICovXG4gIHJlbmRlcjogUmVuZGVyZXIgPSAoLi4uYXJncykgPT4gdGhpcy5yZW5kZXJlciguLi5hcmdzKVxuXG4gIHNldExheW91dCA9IChcbiAgICBsYXlvdXQ6IExheW91dDxQcm9wc0ZvclJlbmRlcmVyICYgeyBMYXlvdXQ6IExheW91dCB9PlxuICApOiBMYXlvdXQ8XG4gICAgUHJvcHNGb3JSZW5kZXJlciAmIHtcbiAgICAgIExheW91dDogTGF5b3V0XG4gICAgfVxuICA+ID0+ICh0aGlzLmxheW91dCA9IGxheW91dClcblxuICBnZXRMYXlvdXQgPSAoKSA9PiB0aGlzLmxheW91dFxuXG4gIC8qKlxuICAgKiBgLnNldFJlbmRlcmVyKClgIGNhbiBzZXQgdGhlIGxheW91dCBpbiB0aGUgY3VzdG9tIG1pZGRsZXdhcmUuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzeFxuICAgKiBhcHAudXNlKCcqJywgYXN5bmMgKGMsIG5leHQpID0+IHtcbiAgICogICBjLnNldFJlbmRlcmVyKChjb250ZW50KSA9PiB7XG4gICAqICAgICByZXR1cm4gYy5odG1sKFxuICAgKiAgICAgICA8aHRtbD5cbiAgICogICAgICAgICA8Ym9keT5cbiAgICogICAgICAgICAgIDxwPntjb250ZW50fTwvcD5cbiAgICogICAgICAgICA8L2JvZHk+XG4gICAqICAgICAgIDwvaHRtbD5cbiAgICogICAgIClcbiAgICogICB9KVxuICAgKiAgIGF3YWl0IG5leHQoKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I3JlbmRlci1zZXRyZW5kZXJlclxuICAgKi9cbiAgc2V0UmVuZGVyZXIgPSAocmVuZGVyZXI6IFJlbmRlcmVyKSA9PiB7XG4gICAgdGhpcy5yZW5kZXJlciA9IHJlbmRlcmVyXG4gIH1cblxuICAvKipcbiAgICogYC5oZWFkZXIoKWAgY2FuIHNldCBoZWFkZXJzLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvd2VsY29tZScsIChjKSA9PiB7XG4gICAqICAgLy8gU2V0IGhlYWRlcnNcbiAgICogICBjLmhlYWRlcignWC1NZXNzYWdlJywgJ0hlbGxvIScpXG4gICAqICAgYy5oZWFkZXIoJ0NvbnRlbnQtVHlwZScsICd0ZXh0L3BsYWluJylcbiAgICpcbiAgICogICByZXR1cm4gYy5ib2R5KCdUaGFuayB5b3UgZm9yIGNvbWluZycpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjYm9keVxuICAgKi9cbiAgaGVhZGVyID0gKG5hbWU6IHN0cmluZywgdmFsdWU6IHN0cmluZyB8IHVuZGVmaW5lZCwgb3B0aW9ucz86IHsgYXBwZW5kPzogYm9vbGVhbiB9KTogdm9pZCA9PiB7XG4gICAgLy8gQ2xlYXIgdGhlIGhlYWRlclxuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBpZiAodGhpcy4jaGVhZGVycykge1xuICAgICAgICB0aGlzLiNoZWFkZXJzLmRlbGV0ZShuYW1lKVxuICAgICAgfSBlbHNlIGlmICh0aGlzLiNwcmVwYXJlZEhlYWRlcnMpIHtcbiAgICAgICAgZGVsZXRlIHRoaXMuI3ByZXBhcmVkSGVhZGVyc1tuYW1lLnRvTG9jYWxlTG93ZXJDYXNlKCldXG4gICAgICB9XG4gICAgICBpZiAodGhpcy5maW5hbGl6ZWQpIHtcbiAgICAgICAgdGhpcy5yZXMuaGVhZGVycy5kZWxldGUobmFtZSlcbiAgICAgIH1cbiAgICAgIHJldHVyblxuICAgIH1cblxuICAgIGlmIChvcHRpb25zPy5hcHBlbmQpIHtcbiAgICAgIGlmICghdGhpcy4jaGVhZGVycykge1xuICAgICAgICB0aGlzLiNpc0ZyZXNoID0gZmFsc2VcbiAgICAgICAgdGhpcy4jaGVhZGVycyA9IG5ldyBIZWFkZXJzKHRoaXMuI3ByZXBhcmVkSGVhZGVycylcbiAgICAgICAgdGhpcy4jcHJlcGFyZWRIZWFkZXJzID0ge31cbiAgICAgIH1cbiAgICAgIHRoaXMuI2hlYWRlcnMuYXBwZW5kKG5hbWUsIHZhbHVlKVxuICAgIH0gZWxzZSB7XG4gICAgICBpZiAodGhpcy4jaGVhZGVycykge1xuICAgICAgICB0aGlzLiNoZWFkZXJzLnNldChuYW1lLCB2YWx1ZSlcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuI3ByZXBhcmVkSGVhZGVycyA/Pz0ge31cbiAgICAgICAgdGhpcy4jcHJlcGFyZWRIZWFkZXJzW25hbWUudG9Mb3dlckNhc2UoKV0gPSB2YWx1ZVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLmZpbmFsaXplZCkge1xuICAgICAgaWYgKG9wdGlvbnM/LmFwcGVuZCkge1xuICAgICAgICB0aGlzLnJlcy5oZWFkZXJzLmFwcGVuZChuYW1lLCB2YWx1ZSlcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucmVzLmhlYWRlcnMuc2V0KG5hbWUsIHZhbHVlKVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHN0YXR1cyA9IChzdGF0dXM6IFN0YXR1c0NvZGUpOiB2b2lkID0+IHtcbiAgICB0aGlzLiNpc0ZyZXNoID0gZmFsc2VcbiAgICB0aGlzLiNzdGF0dXMgPSBzdGF0dXNcbiAgfVxuXG4gIC8qKlxuICAgKiBgLnNldCgpYCBjYW4gc2V0IHRoZSB2YWx1ZSBzcGVjaWZpZWQgYnkgdGhlIGtleS5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLnVzZSgnKicsIGFzeW5jIChjLCBuZXh0KSA9PiB7XG4gICAqICAgYy5zZXQoJ21lc3NhZ2UnLCAnSG9ubyBpcyBjb29sISEnKVxuICAgKiAgIGF3YWl0IG5leHQoKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I3NldC1nZXRcbmBgYFxuICAgKi9cbiAgc2V0OiBTZXQ8RT4gPSAoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKSA9PiB7XG4gICAgdGhpcy5fdmFyID8/PSB7fVxuICAgIHRoaXMuX3ZhcltrZXkgYXMgc3RyaW5nXSA9IHZhbHVlXG4gIH1cblxuICAvKipcbiAgICogYC5nZXQoKWAgY2FuIHVzZSB0aGUgdmFsdWUgc3BlY2lmaWVkIGJ5IHRoZSBrZXkuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy8nLCAoYykgPT4ge1xuICAgKiAgIGNvbnN0IG1lc3NhZ2UgPSBjLmdldCgnbWVzc2FnZScpXG4gICAqICAgcmV0dXJuIGMudGV4dChgVGhlIG1lc3NhZ2UgaXMgXCIke21lc3NhZ2V9XCJgKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I3NldC1nZXRcbiAgICovXG4gIGdldDogR2V0PEU+ID0gKGtleTogc3RyaW5nKSA9PiB7XG4gICAgcmV0dXJuIHRoaXMuX3ZhciA/IHRoaXMuX3ZhcltrZXldIDogdW5kZWZpbmVkXG4gIH1cblxuICAvKipcbiAgICogYC52YXJgIGNhbiBhY2Nlc3MgdGhlIHZhbHVlIG9mIGEgdmFyaWFibGUuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGNvbnN0IHJlc3VsdCA9IGMudmFyLmNsaWVudC5vbmVNZXRob2QoKVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I3ZhclxuICAgKi9cbiAgLy8gYy52YXIucHJvcE5hbWUgaXMgYSByZWFkLW9ubHlcbiAgZ2V0IHZhcigpOiBSZWFkb25seTxcbiAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgIENvbnRleHRWYXJpYWJsZU1hcCAmIChJc0FueTxFWydWYXJpYWJsZXMnXT4gZXh0ZW5kcyB0cnVlID8gUmVjb3JkPHN0cmluZywgYW55PiA6IEVbJ1ZhcmlhYmxlcyddKVxuICA+IHtcbiAgICByZXR1cm4geyAuLi50aGlzLl92YXIgfSBhcyBuZXZlclxuICB9XG5cbiAgbmV3UmVzcG9uc2U6IE5ld1Jlc3BvbnNlID0gKFxuICAgIGRhdGE6IERhdGEgfCBudWxsLFxuICAgIGFyZz86IFN0YXR1c0NvZGUgfCBSZXNwb25zZUluaXQsXG4gICAgaGVhZGVycz86IEhlYWRlclJlY29yZFxuICApOiBSZXNwb25zZSA9PiB7XG4gICAgLy8gT3B0aW1pemVkXG4gICAgaWYgKHRoaXMuI2lzRnJlc2ggJiYgIWhlYWRlcnMgJiYgIWFyZyAmJiB0aGlzLiNzdGF0dXMgPT09IDIwMCkge1xuICAgICAgcmV0dXJuIG5ldyBSZXNwb25zZShkYXRhLCB7XG4gICAgICAgIGhlYWRlcnM6IHRoaXMuI3ByZXBhcmVkSGVhZGVycyxcbiAgICAgIH0pXG4gICAgfVxuXG4gICAgaWYgKGFyZyAmJiB0eXBlb2YgYXJnICE9PSAnbnVtYmVyJykge1xuICAgICAgY29uc3QgaGVhZGVyID0gbmV3IEhlYWRlcnMoYXJnLmhlYWRlcnMpXG4gICAgICBpZiAodGhpcy4jaGVhZGVycykge1xuICAgICAgICAvLyBJZiB0aGUgaGVhZGVyIGlzIHNldCBieSBjLmhlYWRlcigpIGFuZCBhcmcuaGVhZGVycywgYy5oZWFkZXIoKSB3aWxsIGJlIHByaW9yaXRpemVkLlxuICAgICAgICB0aGlzLiNoZWFkZXJzLmZvckVhY2goKHYsIGspID0+IHtcbiAgICAgICAgICBoZWFkZXIuc2V0KGssIHYpXG4gICAgICAgIH0pXG4gICAgICB9XG4gICAgICBjb25zdCBoZWFkZXJzID0gc2V0SGVhZGVycyhoZWFkZXIsIHRoaXMuI3ByZXBhcmVkSGVhZGVycylcbiAgICAgIHJldHVybiBuZXcgUmVzcG9uc2UoZGF0YSwge1xuICAgICAgICBoZWFkZXJzLFxuICAgICAgICBzdGF0dXM6IGFyZy5zdGF0dXMgPz8gdGhpcy4jc3RhdHVzLFxuICAgICAgfSlcbiAgICB9XG5cbiAgICBjb25zdCBzdGF0dXMgPSB0eXBlb2YgYXJnID09PSAnbnVtYmVyJyA/IGFyZyA6IHRoaXMuI3N0YXR1c1xuICAgIHRoaXMuI3ByZXBhcmVkSGVhZGVycyA/Pz0ge31cblxuICAgIHRoaXMuI2hlYWRlcnMgPz89IG5ldyBIZWFkZXJzKClcbiAgICBzZXRIZWFkZXJzKHRoaXMuI2hlYWRlcnMsIHRoaXMuI3ByZXBhcmVkSGVhZGVycylcblxuICAgIGlmICh0aGlzLiNyZXMpIHtcbiAgICAgIHRoaXMuI3Jlcy5oZWFkZXJzLmZvckVhY2goKHYsIGspID0+IHtcbiAgICAgICAgaWYgKGsgPT09ICdzZXQtY29va2llJykge1xuICAgICAgICAgIHRoaXMuI2hlYWRlcnM/LmFwcGVuZChrLCB2KVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuI2hlYWRlcnM/LnNldChrLCB2KVxuICAgICAgICB9XG4gICAgICB9KVxuICAgICAgc2V0SGVhZGVycyh0aGlzLiNoZWFkZXJzLCB0aGlzLiNwcmVwYXJlZEhlYWRlcnMpXG4gICAgfVxuXG4gICAgaGVhZGVycyA/Pz0ge31cbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhoZWFkZXJzKSkge1xuICAgICAgaWYgKHR5cGVvZiB2ID09PSAnc3RyaW5nJykge1xuICAgICAgICB0aGlzLiNoZWFkZXJzLnNldChrLCB2KVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy4jaGVhZGVycy5kZWxldGUoaylcbiAgICAgICAgZm9yIChjb25zdCB2MiBvZiB2KSB7XG4gICAgICAgICAgdGhpcy4jaGVhZGVycy5hcHBlbmQoaywgdjIpXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gbmV3IFJlc3BvbnNlKGRhdGEsIHtcbiAgICAgIHN0YXR1cyxcbiAgICAgIGhlYWRlcnM6IHRoaXMuI2hlYWRlcnMsXG4gICAgfSlcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmJvZHkoKWAgY2FuIHJldHVybiB0aGUgSFRUUCByZXNwb25zZS5cbiAgICogWW91IGNhbiBzZXQgaGVhZGVycyB3aXRoIGAuaGVhZGVyKClgIGFuZCBzZXQgSFRUUCBzdGF0dXMgY29kZSB3aXRoIGAuc3RhdHVzYC5cbiAgICogVGhpcyBjYW4gYWxzbyBiZSBzZXQgaW4gYC50ZXh0KClgLCBgLmpzb24oKWAgYW5kIHNvIG9uLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvd2VsY29tZScsIChjKSA9PiB7XG4gICAqICAgLy8gU2V0IGhlYWRlcnNcbiAgICogICBjLmhlYWRlcignWC1NZXNzYWdlJywgJ0hlbGxvIScpXG4gICAqICAgYy5oZWFkZXIoJ0NvbnRlbnQtVHlwZScsICd0ZXh0L3BsYWluJylcbiAgICogICAvLyBTZXQgSFRUUCBzdGF0dXMgY29kZVxuICAgKiAgIGMuc3RhdHVzKDIwMSlcbiAgICpcbiAgICogICAvLyBSZXR1cm4gdGhlIHJlc3BvbnNlIGJvZHlcbiAgICogICByZXR1cm4gYy5ib2R5KCdUaGFuayB5b3UgZm9yIGNvbWluZycpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjYm9keVxuICAgKi9cbiAgYm9keTogQm9keVJlc3BvbmQgPSAoXG4gICAgZGF0YTogRGF0YSB8IG51bGwsXG4gICAgYXJnPzogU3RhdHVzQ29kZSB8IFJlc3BvbnNlSW5pdCxcbiAgICBoZWFkZXJzPzogSGVhZGVyUmVjb3JkXG4gICk6IFJlc3BvbnNlID0+IHtcbiAgICByZXR1cm4gdHlwZW9mIGFyZyA9PT0gJ251bWJlcidcbiAgICAgID8gdGhpcy5uZXdSZXNwb25zZShkYXRhLCBhcmcsIGhlYWRlcnMpXG4gICAgICA6IHRoaXMubmV3UmVzcG9uc2UoZGF0YSwgYXJnKVxuICB9XG5cbiAgLyoqXG4gICAqIGAudGV4dCgpYCBjYW4gcmVuZGVyIHRleHQgYXMgYENvbnRlbnQtVHlwZTp0ZXh0L3BsYWluYC5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLmdldCgnL3NheScsIChjKSA9PiB7XG4gICAqICAgcmV0dXJuIGMudGV4dCgnSGVsbG8hJylcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCN0ZXh0XG4gICAqL1xuICB0ZXh0OiBUZXh0UmVzcG9uZCA9IChcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAgYXJnPzogU3RhdHVzQ29kZSB8IFJlc3BvbnNlSW5pdCxcbiAgICBoZWFkZXJzPzogSGVhZGVyUmVjb3JkXG4gICk6IFJldHVyblR5cGU8VGV4dFJlc3BvbmQ+ID0+IHtcbiAgICAvLyBJZiB0aGUgaGVhZGVyIGlzIGVtcHR5LCByZXR1cm4gUmVzcG9uc2UgaW1tZWRpYXRlbHkuXG4gICAgLy8gQ29udGVudC1UeXBlIHdpbGwgYmUgYWRkZWQgYXV0b21hdGljYWxseSBhcyBgdGV4dC9wbGFpbmAuXG4gICAgaWYgKCF0aGlzLiNwcmVwYXJlZEhlYWRlcnMpIHtcbiAgICAgIGlmICh0aGlzLiNpc0ZyZXNoICYmICFoZWFkZXJzICYmICFhcmcpIHtcbiAgICAgICAgLy8gQHRzLWV4cGVjdC1lcnJvciBgUmVzcG9uc2VgIGR1ZSB0byBtaXNzaW5nIHNvbWUgdHlwZXMtb25seSBrZXlzXG4gICAgICAgIHJldHVybiBuZXcgUmVzcG9uc2UodGV4dClcbiAgICAgIH1cbiAgICAgIHRoaXMuI3ByZXBhcmVkSGVhZGVycyA9IHt9XG4gICAgfVxuICAgIHRoaXMuI3ByZXBhcmVkSGVhZGVyc1snY29udGVudC10eXBlJ10gPSBURVhUX1BMQUlOXG4gICAgLy8gQHRzLWV4cGVjdC1lcnJvciBgUmVzcG9uc2VgIGR1ZSB0byBtaXNzaW5nIHNvbWUgdHlwZXMtb25seSBrZXlzXG4gICAgcmV0dXJuIHR5cGVvZiBhcmcgPT09ICdudW1iZXInXG4gICAgICA/IHRoaXMubmV3UmVzcG9uc2UodGV4dCwgYXJnLCBoZWFkZXJzKVxuICAgICAgOiB0aGlzLm5ld1Jlc3BvbnNlKHRleHQsIGFyZylcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmpzb24oKWAgY2FuIHJlbmRlciBKU09OIGFzIGBDb250ZW50LVR5cGU6YXBwbGljYXRpb24vanNvbmAuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9hcGknLCAoYykgPT4ge1xuICAgKiAgIHJldHVybiBjLmpzb24oeyBtZXNzYWdlOiAnSGVsbG8hJyB9KVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I2pzb25cbiAgICovXG4gIGpzb246IEpTT05SZXNwb25kID0gPFQgZXh0ZW5kcyBKU09OVmFsdWUgfCBTaW1wbGlmeTx1bmtub3duPiwgVSBleHRlbmRzIFN0YXR1c0NvZGU+KFxuICAgIG9iamVjdDogVCxcbiAgICBhcmc/OiBVIHwgUmVzcG9uc2VJbml0LFxuICAgIGhlYWRlcnM/OiBIZWFkZXJSZWNvcmRcbiAgKTogUmV0dXJuVHlwZTxKU09OUmVzcG9uZD4gPT4ge1xuICAgIGNvbnN0IGJvZHkgPSBKU09OLnN0cmluZ2lmeShvYmplY3QpXG4gICAgdGhpcy4jcHJlcGFyZWRIZWFkZXJzID8/PSB7fVxuICAgIHRoaXMuI3ByZXBhcmVkSGVhZGVyc1snY29udGVudC10eXBlJ10gPSAnYXBwbGljYXRpb24vanNvbjsgY2hhcnNldD1VVEYtOCdcbiAgICAvKiBlc2xpbnQtZGlzYWJsZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55ICovXG4gICAgcmV0dXJuIChcbiAgICAgIHR5cGVvZiBhcmcgPT09ICdudW1iZXInID8gdGhpcy5uZXdSZXNwb25zZShib2R5LCBhcmcsIGhlYWRlcnMpIDogdGhpcy5uZXdSZXNwb25zZShib2R5LCBhcmcpXG4gICAgKSBhcyBhbnlcbiAgfVxuXG4gIGh0bWw6IEhUTUxSZXNwb25kID0gKFxuICAgIGh0bWw6IHN0cmluZyB8IFByb21pc2U8c3RyaW5nPixcbiAgICBhcmc/OiBTdGF0dXNDb2RlIHwgUmVzcG9uc2VJbml0LFxuICAgIGhlYWRlcnM/OiBIZWFkZXJSZWNvcmRcbiAgKTogUmVzcG9uc2UgfCBQcm9taXNlPFJlc3BvbnNlPiA9PiB7XG4gICAgdGhpcy4jcHJlcGFyZWRIZWFkZXJzID8/PSB7fVxuICAgIHRoaXMuI3ByZXBhcmVkSGVhZGVyc1snY29udGVudC10eXBlJ10gPSAndGV4dC9odG1sOyBjaGFyc2V0PVVURi04J1xuXG4gICAgaWYgKHR5cGVvZiBodG1sID09PSAnb2JqZWN0Jykge1xuICAgICAgaWYgKCEoaHRtbCBpbnN0YW5jZW9mIFByb21pc2UpKSB7XG4gICAgICAgIGh0bWwgPSAoaHRtbCBhcyBzdHJpbmcpLnRvU3RyaW5nKCkgLy8gSHRtbEVzY2FwZWRTdHJpbmcgb2JqZWN0IHRvIHN0cmluZ1xuICAgICAgfVxuICAgICAgaWYgKChodG1sIGFzIHN0cmluZyB8IFByb21pc2U8c3RyaW5nPikgaW5zdGFuY2VvZiBQcm9taXNlKSB7XG4gICAgICAgIHJldHVybiAoaHRtbCBhcyB1bmtub3duIGFzIFByb21pc2U8c3RyaW5nPilcbiAgICAgICAgICAudGhlbigoaHRtbCkgPT4gcmVzb2x2ZUNhbGxiYWNrKGh0bWwsIEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZS5TdHJpbmdpZnksIGZhbHNlLCB7fSkpXG4gICAgICAgICAgLnRoZW4oKGh0bWwpID0+IHtcbiAgICAgICAgICAgIHJldHVybiB0eXBlb2YgYXJnID09PSAnbnVtYmVyJ1xuICAgICAgICAgICAgICA/IHRoaXMubmV3UmVzcG9uc2UoaHRtbCwgYXJnLCBoZWFkZXJzKVxuICAgICAgICAgICAgICA6IHRoaXMubmV3UmVzcG9uc2UoaHRtbCwgYXJnKVxuICAgICAgICAgIH0pXG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHR5cGVvZiBhcmcgPT09ICdudW1iZXInXG4gICAgICA/IHRoaXMubmV3UmVzcG9uc2UoaHRtbCBhcyBzdHJpbmcsIGFyZywgaGVhZGVycylcbiAgICAgIDogdGhpcy5uZXdSZXNwb25zZShodG1sIGFzIHN0cmluZywgYXJnKVxuICB9XG5cbiAgLyoqXG4gICAqIGAucmVkaXJlY3QoKWAgY2FuIFJlZGlyZWN0LCBkZWZhdWx0IHN0YXR1cyBjb2RlIGlzIDMwMi5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLmdldCgnL3JlZGlyZWN0JywgKGMpID0+IHtcbiAgICogICByZXR1cm4gYy5yZWRpcmVjdCgnLycpXG4gICAqIH0pXG4gICAqIGFwcC5nZXQoJy9yZWRpcmVjdC1wZXJtYW5lbnRseScsIChjKSA9PiB7XG4gICAqICAgcmV0dXJuIGMucmVkaXJlY3QoJy8nLCAzMDEpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjcmVkaXJlY3RcbiAgICovXG4gIHJlZGlyZWN0ID0gKGxvY2F0aW9uOiBzdHJpbmcsIHN0YXR1czogUmVkaXJlY3RTdGF0dXNDb2RlID0gMzAyKTogUmVzcG9uc2UgPT4ge1xuICAgIHRoaXMuI2hlYWRlcnMgPz89IG5ldyBIZWFkZXJzKClcbiAgICB0aGlzLiNoZWFkZXJzLnNldCgnTG9jYXRpb24nLCBsb2NhdGlvbilcbiAgICByZXR1cm4gdGhpcy5uZXdSZXNwb25zZShudWxsLCBzdGF0dXMpXG4gIH1cblxuICAvKipcbiAgICogYC5ub3RGb3VuZCgpYCBjYW4gcmV0dXJuIHRoZSBOb3QgRm91bmQgUmVzcG9uc2UuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9ub3Rmb3VuZCcsIChjKSA9PiB7XG4gICAqICAgcmV0dXJuIGMubm90Rm91bmQoKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I25vdGZvdW5kXG4gICAqL1xuICBub3RGb3VuZCA9ICgpOiBSZXNwb25zZSB8IFByb21pc2U8UmVzcG9uc2U+ID0+IHtcbiAgICByZXR1cm4gdGhpcy5ub3RGb3VuZEhhbmRsZXIodGhpcylcbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUVBLFNBQVMsd0JBQXdCLEVBQUUsZUFBZSxRQUFRLGtCQUFpQjtBQThGM0UsT0FBTyxNQUFNLGFBQWEsNEJBQTJCO0FBRXJELE1BQU0sYUFBYSxDQUFDLFNBQWtCLE1BQThCLENBQUMsQ0FBQztFQUNwRSxPQUFPLE9BQU8sQ0FBQyxLQUFLLE9BQU8sQ0FBQyxDQUFDLENBQUMsS0FBSyxNQUFNLEdBQUssUUFBUSxHQUFHLENBQUMsS0FBSztFQUMvRCxPQUFPO0FBQ1Q7QUFFQSxPQUFPLE1BQU07RUFPWDs7R0FFQyxHQUNELElBQTZCO0VBQzdCOzs7Ozs7Ozs7O0dBVUMsR0FDRCxNQUFxQixDQUFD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