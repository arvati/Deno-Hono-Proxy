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
          if (k === 'set-cookie') {
            header.append(k, v);
          } else {
            header.set(k, v);
          }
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2NvbnRleHQudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBIb25vUmVxdWVzdCB9IGZyb20gJy4vcmVxdWVzdC50cydcbmltcG9ydCB0eXBlIHsgRW52LCBGZXRjaEV2ZW50TGlrZSwgSW5wdXQsIE5vdEZvdW5kSGFuZGxlciwgVHlwZWRSZXNwb25zZSB9IGZyb20gJy4vdHlwZXMudHMnXG5pbXBvcnQgeyBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UsIHJlc29sdmVDYWxsYmFjayB9IGZyb20gJy4vdXRpbHMvaHRtbC50cydcbmltcG9ydCB0eXBlIHsgUmVkaXJlY3RTdGF0dXNDb2RlLCBTdGF0dXNDb2RlIH0gZnJvbSAnLi91dGlscy9odHRwLXN0YXR1cy50cydcbmltcG9ydCB0eXBlIHsgSXNBbnksIEpTT05QYXJzZWQsIEpTT05WYWx1ZSwgU2ltcGxpZnkgfSBmcm9tICcuL3V0aWxzL3R5cGVzLnRzJ1xuXG50eXBlIEhlYWRlclJlY29yZCA9IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IHN0cmluZ1tdPlxuZXhwb3J0IHR5cGUgRGF0YSA9IHN0cmluZyB8IEFycmF5QnVmZmVyIHwgUmVhZGFibGVTdHJlYW1cblxuZXhwb3J0IGludGVyZmFjZSBFeGVjdXRpb25Db250ZXh0IHtcbiAgd2FpdFVudGlsKHByb21pc2U6IFByb21pc2U8dW5rbm93bj4pOiB2b2lkXG4gIHBhc3NUaHJvdWdoT25FeGNlcHRpb24oKTogdm9pZFxufVxuXG5leHBvcnQgaW50ZXJmYWNlIENvbnRleHRWYXJpYWJsZU1hcCB7fVxuXG5leHBvcnQgaW50ZXJmYWNlIENvbnRleHRSZW5kZXJlciB7fVxuaW50ZXJmYWNlIERlZmF1bHRSZW5kZXJlciB7XG4gIChjb250ZW50OiBzdHJpbmcgfCBQcm9taXNlPHN0cmluZz4pOiBSZXNwb25zZSB8IFByb21pc2U8UmVzcG9uc2U+XG59XG5cbmV4cG9ydCB0eXBlIFJlbmRlcmVyID0gQ29udGV4dFJlbmRlcmVyIGV4dGVuZHMgRnVuY3Rpb24gPyBDb250ZXh0UmVuZGVyZXIgOiBEZWZhdWx0UmVuZGVyZXJcbmV4cG9ydCB0eXBlIFByb3BzRm9yUmVuZGVyZXIgPSBbLi4uUmVxdWlyZWQ8UGFyYW1ldGVyczxSZW5kZXJlcj4+XSBleHRlbmRzIFt1bmtub3duLCBpbmZlciBQcm9wc11cbiAgPyBQcm9wc1xuICA6IHVua25vd25cblxuLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbmV4cG9ydCB0eXBlIExheW91dDxUID0gUmVjb3JkPHN0cmluZywgYW55Pj4gPSAocHJvcHM6IFQpID0+IGFueVxuXG5pbnRlcmZhY2UgR2V0PEUgZXh0ZW5kcyBFbnY+IHtcbiAgPEtleSBleHRlbmRzIGtleW9mIENvbnRleHRWYXJpYWJsZU1hcD4oa2V5OiBLZXkpOiBDb250ZXh0VmFyaWFibGVNYXBbS2V5XVxuICA8S2V5IGV4dGVuZHMga2V5b2YgRVsnVmFyaWFibGVzJ10+KGtleTogS2V5KTogRVsnVmFyaWFibGVzJ11bS2V5XVxufVxuXG5pbnRlcmZhY2UgU2V0PEUgZXh0ZW5kcyBFbnY+IHtcbiAgPEtleSBleHRlbmRzIGtleW9mIENvbnRleHRWYXJpYWJsZU1hcD4oa2V5OiBLZXksIHZhbHVlOiBDb250ZXh0VmFyaWFibGVNYXBbS2V5XSk6IHZvaWRcbiAgPEtleSBleHRlbmRzIGtleW9mIEVbJ1ZhcmlhYmxlcyddPihrZXk6IEtleSwgdmFsdWU6IEVbJ1ZhcmlhYmxlcyddW0tleV0pOiB2b2lkXG59XG5cbmludGVyZmFjZSBOZXdSZXNwb25zZSB7XG4gIChkYXRhOiBEYXRhIHwgbnVsbCwgc3RhdHVzPzogU3RhdHVzQ29kZSwgaGVhZGVycz86IEhlYWRlclJlY29yZCk6IFJlc3BvbnNlXG4gIChkYXRhOiBEYXRhIHwgbnVsbCwgaW5pdD86IFJlc3BvbnNlSW5pdCk6IFJlc3BvbnNlXG59XG5cbmludGVyZmFjZSBCb2R5UmVzcG9uZCBleHRlbmRzIE5ld1Jlc3BvbnNlIHt9XG5cbmludGVyZmFjZSBUZXh0UmVzcG9uZCB7XG4gIDxUIGV4dGVuZHMgc3RyaW5nLCBVIGV4dGVuZHMgU3RhdHVzQ29kZT4odGV4dDogVCwgc3RhdHVzPzogVSwgaGVhZGVycz86IEhlYWRlclJlY29yZCk6IFJlc3BvbnNlICZcbiAgICBUeXBlZFJlc3BvbnNlPFQsIFUsICd0ZXh0Jz5cbiAgPFQgZXh0ZW5kcyBzdHJpbmcsIFUgZXh0ZW5kcyBTdGF0dXNDb2RlPih0ZXh0OiBULCBpbml0PzogUmVzcG9uc2VJbml0KTogUmVzcG9uc2UgJlxuICAgIFR5cGVkUmVzcG9uc2U8VCwgVSwgJ3RleHQnPlxufVxuXG5pbnRlcmZhY2UgSlNPTlJlc3BvbmQge1xuICA8VCBleHRlbmRzIEpTT05WYWx1ZSB8IFNpbXBsaWZ5PHVua25vd24+LCBVIGV4dGVuZHMgU3RhdHVzQ29kZT4oXG4gICAgb2JqZWN0OiBULFxuICAgIHN0YXR1cz86IFUsXG4gICAgaGVhZGVycz86IEhlYWRlclJlY29yZFxuICApOiBSZXNwb25zZSAmXG4gICAgVHlwZWRSZXNwb25zZTxcbiAgICAgIFNpbXBsaWZ5PFQ+IGV4dGVuZHMgSlNPTlZhbHVlXG4gICAgICAgID8gSlNPTlZhbHVlIGV4dGVuZHMgU2ltcGxpZnk8VD5cbiAgICAgICAgICA/IG5ldmVyXG4gICAgICAgICAgOiBKU09OUGFyc2VkPFQ+XG4gICAgICAgIDogbmV2ZXIsXG4gICAgICBVLFxuICAgICAgJ2pzb24nXG4gICAgPlxuICA8VCBleHRlbmRzIEpTT05WYWx1ZSB8IFNpbXBsaWZ5PHVua25vd24+LCBVIGV4dGVuZHMgU3RhdHVzQ29kZT4oXG4gICAgb2JqZWN0OiBTaW1wbGlmeTxUPiBleHRlbmRzIEpTT05WYWx1ZSA/IFQgOiBTaW1wbGlmeTxUPixcbiAgICBpbml0PzogUmVzcG9uc2VJbml0XG4gICk6IFJlc3BvbnNlICZcbiAgICBUeXBlZFJlc3BvbnNlPFxuICAgICAgU2ltcGxpZnk8VD4gZXh0ZW5kcyBKU09OVmFsdWVcbiAgICAgICAgPyBKU09OVmFsdWUgZXh0ZW5kcyBTaW1wbGlmeTxUPlxuICAgICAgICAgID8gbmV2ZXJcbiAgICAgICAgICA6IEpTT05QYXJzZWQ8VD5cbiAgICAgICAgOiBuZXZlcixcbiAgICAgIFUsXG4gICAgICAnanNvbidcbiAgICA+XG59XG5cbmludGVyZmFjZSBIVE1MUmVzcG9uZCB7XG4gIChodG1sOiBzdHJpbmcgfCBQcm9taXNlPHN0cmluZz4sIHN0YXR1cz86IFN0YXR1c0NvZGUsIGhlYWRlcnM/OiBIZWFkZXJSZWNvcmQpOlxuICAgIHwgUmVzcG9uc2VcbiAgICB8IFByb21pc2U8UmVzcG9uc2U+XG4gIChodG1sOiBzdHJpbmcgfCBQcm9taXNlPHN0cmluZz4sIGluaXQ/OiBSZXNwb25zZUluaXQpOiBSZXNwb25zZSB8IFByb21pc2U8UmVzcG9uc2U+XG59XG5cbnR5cGUgQ29udGV4dE9wdGlvbnM8RSBleHRlbmRzIEVudj4gPSB7XG4gIGVudjogRVsnQmluZGluZ3MnXVxuICBleGVjdXRpb25DdHg/OiBGZXRjaEV2ZW50TGlrZSB8IEV4ZWN1dGlvbkNvbnRleHQgfCB1bmRlZmluZWRcbiAgbm90Rm91bmRIYW5kbGVyPzogTm90Rm91bmRIYW5kbGVyPEU+XG59XG5cbmV4cG9ydCBjb25zdCBURVhUX1BMQUlOID0gJ3RleHQvcGxhaW47IGNoYXJzZXQ9VVRGLTgnXG5cbmNvbnN0IHNldEhlYWRlcnMgPSAoaGVhZGVyczogSGVhZGVycywgbWFwOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge30pID0+IHtcbiAgT2JqZWN0LmVudHJpZXMobWFwKS5mb3JFYWNoKChba2V5LCB2YWx1ZV0pID0+IGhlYWRlcnMuc2V0KGtleSwgdmFsdWUpKVxuICByZXR1cm4gaGVhZGVyc1xufVxuXG5leHBvcnQgY2xhc3MgQ29udGV4dDxcbiAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgRSBleHRlbmRzIEVudiA9IGFueSxcbiAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgUCBleHRlbmRzIHN0cmluZyA9IGFueSxcbiAgSSBleHRlbmRzIElucHV0ID0ge31cbj4ge1xuICAvKipcbiAgICogYC5yZXFgIGlzIHRoZSBpbnN0YW5jZSBvZiB7QGxpbmsgSG9ub1JlcXVlc3R9LlxuICAgKi9cbiAgcmVxOiBIb25vUmVxdWVzdDxQLCBJWydvdXQnXT5cbiAgLyoqXG4gICAqIGAuZW52YCBjYW4gZ2V0IGJpbmRpbmdzIChlbnZpcm9ubWVudCB2YXJpYWJsZXMsIHNlY3JldHMsIEtWIG5hbWVzcGFjZXMsIEQxIGRhdGFiYXNlLCBSMiBidWNrZXQgZXRjLikgaW4gQ2xvdWRmbGFyZSBXb3JrZXJzLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiAvLyBFbnZpcm9ubWVudCBvYmplY3QgZm9yIENsb3VkZmxhcmUgV29ya2Vyc1xuICAgKiBhcHAuZ2V0KCcqJywgYXN5bmMgYyA9PiB7XG4gICAqICAgY29uc3QgY291bnRlciA9IGMuZW52LkNPVU5URVJcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNlbnZcbiAgICovXG4gIGVudjogRVsnQmluZGluZ3MnXSA9IHt9XG4gIHByaXZhdGUgX3ZhcjogRVsnVmFyaWFibGVzJ10gPSB7fVxuICBmaW5hbGl6ZWQ6IGJvb2xlYW4gPSBmYWxzZVxuICAvKipcbiAgICogYC5lcnJvcmAgY2FuIGdldCB0aGUgZXJyb3Igb2JqZWN0IGZyb20gdGhlIG1pZGRsZXdhcmUgaWYgdGhlIEhhbmRsZXIgdGhyb3dzIGFuIGVycm9yLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAudXNlKCcqJywgYXN5bmMgKGMsIG5leHQpID0+IHtcbiAgICogICBhd2FpdCBuZXh0KClcbiAgICogICBpZiAoYy5lcnJvcikge1xuICAgKiAgICAgLy8gZG8gc29tZXRoaW5nLi4uXG4gICAqICAgfVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I2Vycm9yXG4gICAqL1xuICBlcnJvcjogRXJyb3IgfCB1bmRlZmluZWQgPSB1bmRlZmluZWRcblxuICAjc3RhdHVzOiBTdGF0dXNDb2RlID0gMjAwXG4gICNleGVjdXRpb25DdHg6IEZldGNoRXZlbnRMaWtlIHwgRXhlY3V0aW9uQ29udGV4dCB8IHVuZGVmaW5lZFxuICAjaGVhZGVyczogSGVhZGVycyB8IHVuZGVmaW5lZCA9IHVuZGVmaW5lZFxuICAjcHJlcGFyZWRIZWFkZXJzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+IHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkXG4gICNyZXM6IFJlc3BvbnNlIHwgdW5kZWZpbmVkXG4gICNpc0ZyZXNoID0gdHJ1ZVxuICBwcml2YXRlIGxheW91dDogTGF5b3V0PFByb3BzRm9yUmVuZGVyZXIgJiB7IExheW91dDogTGF5b3V0IH0+IHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkXG4gIHByaXZhdGUgcmVuZGVyZXI6IFJlbmRlcmVyID0gKGNvbnRlbnQ6IHN0cmluZyB8IFByb21pc2U8c3RyaW5nPikgPT4gdGhpcy5odG1sKGNvbnRlbnQpXG4gIHByaXZhdGUgbm90Rm91bmRIYW5kbGVyOiBOb3RGb3VuZEhhbmRsZXI8RT4gPSAoKSA9PiBuZXcgUmVzcG9uc2UoKVxuXG4gIGNvbnN0cnVjdG9yKHJlcTogSG9ub1JlcXVlc3Q8UCwgSVsnb3V0J10+LCBvcHRpb25zPzogQ29udGV4dE9wdGlvbnM8RT4pIHtcbiAgICB0aGlzLnJlcSA9IHJlcVxuICAgIGlmIChvcHRpb25zKSB7XG4gICAgICB0aGlzLiNleGVjdXRpb25DdHggPSBvcHRpb25zLmV4ZWN1dGlvbkN0eFxuICAgICAgdGhpcy5lbnYgPSBvcHRpb25zLmVudlxuICAgICAgaWYgKG9wdGlvbnMubm90Rm91bmRIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMubm90Rm91bmRIYW5kbGVyID0gb3B0aW9ucy5ub3RGb3VuZEhhbmRsZXJcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I2V2ZW50XG4gICAqL1xuICBnZXQgZXZlbnQoKTogRmV0Y2hFdmVudExpa2Uge1xuICAgIGlmICh0aGlzLiNleGVjdXRpb25DdHggJiYgJ3Jlc3BvbmRXaXRoJyBpbiB0aGlzLiNleGVjdXRpb25DdHgpIHtcbiAgICAgIHJldHVybiB0aGlzLiNleGVjdXRpb25DdHhcbiAgICB9IGVsc2Uge1xuICAgICAgdGhyb3cgRXJyb3IoJ1RoaXMgY29udGV4dCBoYXMgbm8gRmV0Y2hFdmVudCcpXG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNleGVjdXRpb25jdHhcbiAgICovXG4gIGdldCBleGVjdXRpb25DdHgoKTogRXhlY3V0aW9uQ29udGV4dCB7XG4gICAgaWYgKHRoaXMuI2V4ZWN1dGlvbkN0eCkge1xuICAgICAgcmV0dXJuIHRoaXMuI2V4ZWN1dGlvbkN0eCBhcyBFeGVjdXRpb25Db250ZXh0XG4gICAgfSBlbHNlIHtcbiAgICAgIHRocm93IEVycm9yKCdUaGlzIGNvbnRleHQgaGFzIG5vIEV4ZWN1dGlvbkNvbnRleHQnKVxuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjcmVzXG4gICAqL1xuICBnZXQgcmVzKCk6IFJlc3BvbnNlIHtcbiAgICB0aGlzLiNpc0ZyZXNoID0gZmFsc2VcbiAgICByZXR1cm4gKHRoaXMuI3JlcyB8fD0gbmV3IFJlc3BvbnNlKCc0MDQgTm90IEZvdW5kJywgeyBzdGF0dXM6IDQwNCB9KSlcbiAgfVxuXG4gIHNldCByZXMoX3JlczogUmVzcG9uc2UgfCB1bmRlZmluZWQpIHtcbiAgICB0aGlzLiNpc0ZyZXNoID0gZmFsc2VcbiAgICBpZiAodGhpcy4jcmVzICYmIF9yZXMpIHtcbiAgICAgIHRoaXMuI3Jlcy5oZWFkZXJzLmRlbGV0ZSgnY29udGVudC10eXBlJylcbiAgICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIHRoaXMuI3Jlcy5oZWFkZXJzLmVudHJpZXMoKSkge1xuICAgICAgICBpZiAoayA9PT0gJ3NldC1jb29raWUnKSB7XG4gICAgICAgICAgY29uc3QgY29va2llcyA9IHRoaXMuI3Jlcy5oZWFkZXJzLmdldFNldENvb2tpZSgpXG4gICAgICAgICAgX3Jlcy5oZWFkZXJzLmRlbGV0ZSgnc2V0LWNvb2tpZScpXG4gICAgICAgICAgZm9yIChjb25zdCBjb29raWUgb2YgY29va2llcykge1xuICAgICAgICAgICAgX3Jlcy5oZWFkZXJzLmFwcGVuZCgnc2V0LWNvb2tpZScsIGNvb2tpZSlcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgX3Jlcy5oZWFkZXJzLnNldChrLCB2KVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuI3JlcyA9IF9yZXNcbiAgICB0aGlzLmZpbmFsaXplZCA9IHRydWVcbiAgfVxuXG4gIC8qKlxuICAgKiBgLnJlbmRlcigpYCBjYW4gY3JlYXRlIGEgcmVzcG9uc2Ugd2l0aGluIGEgbGF5b3V0LlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvJywgKGMpID0+IHtcbiAgICogICByZXR1cm4gYy5yZW5kZXIoJ0hlbGxvIScpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjcmVuZGVyLXNldHJlbmRlcmVyXG4gICAqL1xuICByZW5kZXI6IFJlbmRlcmVyID0gKC4uLmFyZ3MpID0+IHRoaXMucmVuZGVyZXIoLi4uYXJncylcblxuICBzZXRMYXlvdXQgPSAoXG4gICAgbGF5b3V0OiBMYXlvdXQ8UHJvcHNGb3JSZW5kZXJlciAmIHsgTGF5b3V0OiBMYXlvdXQgfT5cbiAgKTogTGF5b3V0PFxuICAgIFByb3BzRm9yUmVuZGVyZXIgJiB7XG4gICAgICBMYXlvdXQ6IExheW91dFxuICAgIH1cbiAgPiA9PiAodGhpcy5sYXlvdXQgPSBsYXlvdXQpXG5cbiAgZ2V0TGF5b3V0ID0gKCkgPT4gdGhpcy5sYXlvdXRcblxuICAvKipcbiAgICogYC5zZXRSZW5kZXJlcigpYCBjYW4gc2V0IHRoZSBsYXlvdXQgaW4gdGhlIGN1c3RvbSBtaWRkbGV3YXJlLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c3hcbiAgICogYXBwLnVzZSgnKicsIGFzeW5jIChjLCBuZXh0KSA9PiB7XG4gICAqICAgYy5zZXRSZW5kZXJlcigoY29udGVudCkgPT4ge1xuICAgKiAgICAgcmV0dXJuIGMuaHRtbChcbiAgICogICAgICAgPGh0bWw+XG4gICAqICAgICAgICAgPGJvZHk+XG4gICAqICAgICAgICAgICA8cD57Y29udGVudH08L3A+XG4gICAqICAgICAgICAgPC9ib2R5PlxuICAgKiAgICAgICA8L2h0bWw+XG4gICAqICAgICApXG4gICAqICAgfSlcbiAgICogICBhd2FpdCBuZXh0KClcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNyZW5kZXItc2V0cmVuZGVyZXJcbiAgICovXG4gIHNldFJlbmRlcmVyID0gKHJlbmRlcmVyOiBSZW5kZXJlcikgPT4ge1xuICAgIHRoaXMucmVuZGVyZXIgPSByZW5kZXJlclxuICB9XG5cbiAgLyoqXG4gICAqIGAuaGVhZGVyKClgIGNhbiBzZXQgaGVhZGVycy5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLmdldCgnL3dlbGNvbWUnLCAoYykgPT4ge1xuICAgKiAgIC8vIFNldCBoZWFkZXJzXG4gICAqICAgYy5oZWFkZXIoJ1gtTWVzc2FnZScsICdIZWxsbyEnKVxuICAgKiAgIGMuaGVhZGVyKCdDb250ZW50LVR5cGUnLCAndGV4dC9wbGFpbicpXG4gICAqXG4gICAqICAgcmV0dXJuIGMuYm9keSgnVGhhbmsgeW91IGZvciBjb21pbmcnKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I2JvZHlcbiAgICovXG4gIGhlYWRlciA9IChuYW1lOiBzdHJpbmcsIHZhbHVlOiBzdHJpbmcgfCB1bmRlZmluZWQsIG9wdGlvbnM/OiB7IGFwcGVuZD86IGJvb2xlYW4gfSk6IHZvaWQgPT4ge1xuICAgIC8vIENsZWFyIHRoZSBoZWFkZXJcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgaWYgKHRoaXMuI2hlYWRlcnMpIHtcbiAgICAgICAgdGhpcy4jaGVhZGVycy5kZWxldGUobmFtZSlcbiAgICAgIH0gZWxzZSBpZiAodGhpcy4jcHJlcGFyZWRIZWFkZXJzKSB7XG4gICAgICAgIGRlbGV0ZSB0aGlzLiNwcmVwYXJlZEhlYWRlcnNbbmFtZS50b0xvY2FsZUxvd2VyQ2FzZSgpXVxuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZmluYWxpemVkKSB7XG4gICAgICAgIHRoaXMucmVzLmhlYWRlcnMuZGVsZXRlKG5hbWUpXG4gICAgICB9XG4gICAgICByZXR1cm5cbiAgICB9XG5cbiAgICBpZiAob3B0aW9ucz8uYXBwZW5kKSB7XG4gICAgICBpZiAoIXRoaXMuI2hlYWRlcnMpIHtcbiAgICAgICAgdGhpcy4jaXNGcmVzaCA9IGZhbHNlXG4gICAgICAgIHRoaXMuI2hlYWRlcnMgPSBuZXcgSGVhZGVycyh0aGlzLiNwcmVwYXJlZEhlYWRlcnMpXG4gICAgICAgIHRoaXMuI3ByZXBhcmVkSGVhZGVycyA9IHt9XG4gICAgICB9XG4gICAgICB0aGlzLiNoZWFkZXJzLmFwcGVuZChuYW1lLCB2YWx1ZSlcbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKHRoaXMuI2hlYWRlcnMpIHtcbiAgICAgICAgdGhpcy4jaGVhZGVycy5zZXQobmFtZSwgdmFsdWUpXG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnMgPz89IHt9XG4gICAgICAgIHRoaXMuI3ByZXBhcmVkSGVhZGVyc1tuYW1lLnRvTG93ZXJDYXNlKCldID0gdmFsdWVcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5maW5hbGl6ZWQpIHtcbiAgICAgIGlmIChvcHRpb25zPy5hcHBlbmQpIHtcbiAgICAgICAgdGhpcy5yZXMuaGVhZGVycy5hcHBlbmQobmFtZSwgdmFsdWUpXG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnJlcy5oZWFkZXJzLnNldChuYW1lLCB2YWx1ZSlcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBzdGF0dXMgPSAoc3RhdHVzOiBTdGF0dXNDb2RlKTogdm9pZCA9PiB7XG4gICAgdGhpcy4jaXNGcmVzaCA9IGZhbHNlXG4gICAgdGhpcy4jc3RhdHVzID0gc3RhdHVzXG4gIH1cblxuICAvKipcbiAgICogYC5zZXQoKWAgY2FuIHNldCB0aGUgdmFsdWUgc3BlY2lmaWVkIGJ5IHRoZSBrZXkuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC51c2UoJyonLCBhc3luYyAoYywgbmV4dCkgPT4ge1xuICAgKiAgIGMuc2V0KCdtZXNzYWdlJywgJ0hvbm8gaXMgY29vbCEhJylcbiAgICogICBhd2FpdCBuZXh0KClcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNzZXQtZ2V0XG5gYGBcbiAgICovXG4gIHNldDogU2V0PEU+ID0gKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bikgPT4ge1xuICAgIHRoaXMuX3ZhciA/Pz0ge31cbiAgICB0aGlzLl92YXJba2V5IGFzIHN0cmluZ10gPSB2YWx1ZVxuICB9XG5cbiAgLyoqXG4gICAqIGAuZ2V0KClgIGNhbiB1c2UgdGhlIHZhbHVlIHNwZWNpZmllZCBieSB0aGUga2V5LlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvJywgKGMpID0+IHtcbiAgICogICBjb25zdCBtZXNzYWdlID0gYy5nZXQoJ21lc3NhZ2UnKVxuICAgKiAgIHJldHVybiBjLnRleHQoYFRoZSBtZXNzYWdlIGlzIFwiJHttZXNzYWdlfVwiYClcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNzZXQtZ2V0XG4gICAqL1xuICBnZXQ6IEdldDxFPiA9IChrZXk6IHN0cmluZykgPT4ge1xuICAgIHJldHVybiB0aGlzLl92YXIgPyB0aGlzLl92YXJba2V5XSA6IHVuZGVmaW5lZFxuICB9XG5cbiAgLyoqXG4gICAqIGAudmFyYCBjYW4gYWNjZXNzIHRoZSB2YWx1ZSBvZiBhIHZhcmlhYmxlLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBjb25zdCByZXN1bHQgPSBjLnZhci5jbGllbnQub25lTWV0aG9kKClcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCN2YXJcbiAgICovXG4gIC8vIGMudmFyLnByb3BOYW1lIGlzIGEgcmVhZC1vbmx5XG4gIGdldCB2YXIoKTogUmVhZG9ubHk8XG4gICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICBDb250ZXh0VmFyaWFibGVNYXAgJiAoSXNBbnk8RVsnVmFyaWFibGVzJ10+IGV4dGVuZHMgdHJ1ZSA/IFJlY29yZDxzdHJpbmcsIGFueT4gOiBFWydWYXJpYWJsZXMnXSlcbiAgPiB7XG4gICAgcmV0dXJuIHsgLi4udGhpcy5fdmFyIH0gYXMgbmV2ZXJcbiAgfVxuXG4gIG5ld1Jlc3BvbnNlOiBOZXdSZXNwb25zZSA9IChcbiAgICBkYXRhOiBEYXRhIHwgbnVsbCxcbiAgICBhcmc/OiBTdGF0dXNDb2RlIHwgUmVzcG9uc2VJbml0LFxuICAgIGhlYWRlcnM/OiBIZWFkZXJSZWNvcmRcbiAgKTogUmVzcG9uc2UgPT4ge1xuICAgIC8vIE9wdGltaXplZFxuICAgIGlmICh0aGlzLiNpc0ZyZXNoICYmICFoZWFkZXJzICYmICFhcmcgJiYgdGhpcy4jc3RhdHVzID09PSAyMDApIHtcbiAgICAgIHJldHVybiBuZXcgUmVzcG9uc2UoZGF0YSwge1xuICAgICAgICBoZWFkZXJzOiB0aGlzLiNwcmVwYXJlZEhlYWRlcnMsXG4gICAgICB9KVxuICAgIH1cblxuICAgIGlmIChhcmcgJiYgdHlwZW9mIGFyZyAhPT0gJ251bWJlcicpIHtcbiAgICAgIGNvbnN0IGhlYWRlciA9IG5ldyBIZWFkZXJzKGFyZy5oZWFkZXJzKVxuICAgICAgaWYgKHRoaXMuI2hlYWRlcnMpIHtcbiAgICAgICAgLy8gSWYgdGhlIGhlYWRlciBpcyBzZXQgYnkgYy5oZWFkZXIoKSBhbmQgYXJnLmhlYWRlcnMsIGMuaGVhZGVyKCkgd2lsbCBiZSBwcmlvcml0aXplZC5cbiAgICAgICAgdGhpcy4jaGVhZGVycy5mb3JFYWNoKCh2LCBrKSA9PiB7XG4gICAgICAgICAgaWYgKGsgPT09ICdzZXQtY29va2llJykge1xuICAgICAgICAgICAgaGVhZGVyLmFwcGVuZChrLCB2KVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBoZWFkZXIuc2V0KGssIHYpXG4gICAgICAgICAgfVxuICAgICAgICB9KVxuICAgICAgfVxuICAgICAgY29uc3QgaGVhZGVycyA9IHNldEhlYWRlcnMoaGVhZGVyLCB0aGlzLiNwcmVwYXJlZEhlYWRlcnMpXG4gICAgICByZXR1cm4gbmV3IFJlc3BvbnNlKGRhdGEsIHtcbiAgICAgICAgaGVhZGVycyxcbiAgICAgICAgc3RhdHVzOiBhcmcuc3RhdHVzID8/IHRoaXMuI3N0YXR1cyxcbiAgICAgIH0pXG4gICAgfVxuXG4gICAgY29uc3Qgc3RhdHVzID0gdHlwZW9mIGFyZyA9PT0gJ251bWJlcicgPyBhcmcgOiB0aGlzLiNzdGF0dXNcbiAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnMgPz89IHt9XG5cbiAgICB0aGlzLiNoZWFkZXJzID8/PSBuZXcgSGVhZGVycygpXG4gICAgc2V0SGVhZGVycyh0aGlzLiNoZWFkZXJzLCB0aGlzLiNwcmVwYXJlZEhlYWRlcnMpXG5cbiAgICBpZiAodGhpcy4jcmVzKSB7XG4gICAgICB0aGlzLiNyZXMuaGVhZGVycy5mb3JFYWNoKCh2LCBrKSA9PiB7XG4gICAgICAgIGlmIChrID09PSAnc2V0LWNvb2tpZScpIHtcbiAgICAgICAgICB0aGlzLiNoZWFkZXJzPy5hcHBlbmQoaywgdilcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLiNoZWFkZXJzPy5zZXQoaywgdilcbiAgICAgICAgfVxuICAgICAgfSlcbiAgICAgIHNldEhlYWRlcnModGhpcy4jaGVhZGVycywgdGhpcy4jcHJlcGFyZWRIZWFkZXJzKVxuICAgIH1cblxuICAgIGhlYWRlcnMgPz89IHt9XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoaGVhZGVycykpIHtcbiAgICAgIGlmICh0eXBlb2YgdiA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgdGhpcy4jaGVhZGVycy5zZXQoaywgdilcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuI2hlYWRlcnMuZGVsZXRlKGspXG4gICAgICAgIGZvciAoY29uc3QgdjIgb2Ygdikge1xuICAgICAgICAgIHRoaXMuI2hlYWRlcnMuYXBwZW5kKGssIHYyKVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIG5ldyBSZXNwb25zZShkYXRhLCB7XG4gICAgICBzdGF0dXMsXG4gICAgICBoZWFkZXJzOiB0aGlzLiNoZWFkZXJzLFxuICAgIH0pXG4gIH1cblxuICAvKipcbiAgICogYC5ib2R5KClgIGNhbiByZXR1cm4gdGhlIEhUVFAgcmVzcG9uc2UuXG4gICAqIFlvdSBjYW4gc2V0IGhlYWRlcnMgd2l0aCBgLmhlYWRlcigpYCBhbmQgc2V0IEhUVFAgc3RhdHVzIGNvZGUgd2l0aCBgLnN0YXR1c2AuXG4gICAqIFRoaXMgY2FuIGFsc28gYmUgc2V0IGluIGAudGV4dCgpYCwgYC5qc29uKClgIGFuZCBzbyBvbi5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogYXBwLmdldCgnL3dlbGNvbWUnLCAoYykgPT4ge1xuICAgKiAgIC8vIFNldCBoZWFkZXJzXG4gICAqICAgYy5oZWFkZXIoJ1gtTWVzc2FnZScsICdIZWxsbyEnKVxuICAgKiAgIGMuaGVhZGVyKCdDb250ZW50LVR5cGUnLCAndGV4dC9wbGFpbicpXG4gICAqICAgLy8gU2V0IEhUVFAgc3RhdHVzIGNvZGVcbiAgICogICBjLnN0YXR1cygyMDEpXG4gICAqXG4gICAqICAgLy8gUmV0dXJuIHRoZSByZXNwb25zZSBib2R5XG4gICAqICAgcmV0dXJuIGMuYm9keSgnVGhhbmsgeW91IGZvciBjb21pbmcnKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I2JvZHlcbiAgICovXG4gIGJvZHk6IEJvZHlSZXNwb25kID0gKFxuICAgIGRhdGE6IERhdGEgfCBudWxsLFxuICAgIGFyZz86IFN0YXR1c0NvZGUgfCBSZXNwb25zZUluaXQsXG4gICAgaGVhZGVycz86IEhlYWRlclJlY29yZFxuICApOiBSZXNwb25zZSA9PiB7XG4gICAgcmV0dXJuIHR5cGVvZiBhcmcgPT09ICdudW1iZXInXG4gICAgICA/IHRoaXMubmV3UmVzcG9uc2UoZGF0YSwgYXJnLCBoZWFkZXJzKVxuICAgICAgOiB0aGlzLm5ld1Jlc3BvbnNlKGRhdGEsIGFyZylcbiAgfVxuXG4gIC8qKlxuICAgKiBgLnRleHQoKWAgY2FuIHJlbmRlciB0ZXh0IGFzIGBDb250ZW50LVR5cGU6dGV4dC9wbGFpbmAuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9zYXknLCAoYykgPT4ge1xuICAgKiAgIHJldHVybiBjLnRleHQoJ0hlbGxvIScpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2NvbnRleHQjdGV4dFxuICAgKi9cbiAgdGV4dDogVGV4dFJlc3BvbmQgPSAoXG4gICAgdGV4dDogc3RyaW5nLFxuICAgIGFyZz86IFN0YXR1c0NvZGUgfCBSZXNwb25zZUluaXQsXG4gICAgaGVhZGVycz86IEhlYWRlclJlY29yZFxuICApOiBSZXR1cm5UeXBlPFRleHRSZXNwb25kPiA9PiB7XG4gICAgLy8gSWYgdGhlIGhlYWRlciBpcyBlbXB0eSwgcmV0dXJuIFJlc3BvbnNlIGltbWVkaWF0ZWx5LlxuICAgIC8vIENvbnRlbnQtVHlwZSB3aWxsIGJlIGFkZGVkIGF1dG9tYXRpY2FsbHkgYXMgYHRleHQvcGxhaW5gLlxuICAgIGlmICghdGhpcy4jcHJlcGFyZWRIZWFkZXJzKSB7XG4gICAgICBpZiAodGhpcy4jaXNGcmVzaCAmJiAhaGVhZGVycyAmJiAhYXJnKSB7XG4gICAgICAgIC8vIEB0cy1leHBlY3QtZXJyb3IgYFJlc3BvbnNlYCBkdWUgdG8gbWlzc2luZyBzb21lIHR5cGVzLW9ubHkga2V5c1xuICAgICAgICByZXR1cm4gbmV3IFJlc3BvbnNlKHRleHQpXG4gICAgICB9XG4gICAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnMgPSB7fVxuICAgIH1cbiAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnNbJ2NvbnRlbnQtdHlwZSddID0gVEVYVF9QTEFJTlxuICAgIC8vIEB0cy1leHBlY3QtZXJyb3IgYFJlc3BvbnNlYCBkdWUgdG8gbWlzc2luZyBzb21lIHR5cGVzLW9ubHkga2V5c1xuICAgIHJldHVybiB0eXBlb2YgYXJnID09PSAnbnVtYmVyJ1xuICAgICAgPyB0aGlzLm5ld1Jlc3BvbnNlKHRleHQsIGFyZywgaGVhZGVycylcbiAgICAgIDogdGhpcy5uZXdSZXNwb25zZSh0ZXh0LCBhcmcpXG4gIH1cblxuICAvKipcbiAgICogYC5qc29uKClgIGNhbiByZW5kZXIgSlNPTiBhcyBgQ29udGVudC1UeXBlOmFwcGxpY2F0aW9uL2pzb25gLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvYXBpJywgKGMpID0+IHtcbiAgICogICByZXR1cm4gYy5qc29uKHsgbWVzc2FnZTogJ0hlbGxvIScgfSlcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNqc29uXG4gICAqL1xuICBqc29uOiBKU09OUmVzcG9uZCA9IDxUIGV4dGVuZHMgSlNPTlZhbHVlIHwgU2ltcGxpZnk8dW5rbm93bj4sIFUgZXh0ZW5kcyBTdGF0dXNDb2RlPihcbiAgICBvYmplY3Q6IFQsXG4gICAgYXJnPzogVSB8IFJlc3BvbnNlSW5pdCxcbiAgICBoZWFkZXJzPzogSGVhZGVyUmVjb3JkXG4gICk6IFJldHVyblR5cGU8SlNPTlJlc3BvbmQ+ID0+IHtcbiAgICBjb25zdCBib2R5ID0gSlNPTi5zdHJpbmdpZnkob2JqZWN0KVxuICAgIHRoaXMuI3ByZXBhcmVkSGVhZGVycyA/Pz0ge31cbiAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnNbJ2NvbnRlbnQtdHlwZSddID0gJ2FwcGxpY2F0aW9uL2pzb247IGNoYXJzZXQ9VVRGLTgnXG4gICAgLyogZXNsaW50LWRpc2FibGUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueSAqL1xuICAgIHJldHVybiAoXG4gICAgICB0eXBlb2YgYXJnID09PSAnbnVtYmVyJyA/IHRoaXMubmV3UmVzcG9uc2UoYm9keSwgYXJnLCBoZWFkZXJzKSA6IHRoaXMubmV3UmVzcG9uc2UoYm9keSwgYXJnKVxuICAgICkgYXMgYW55XG4gIH1cblxuICBodG1sOiBIVE1MUmVzcG9uZCA9IChcbiAgICBodG1sOiBzdHJpbmcgfCBQcm9taXNlPHN0cmluZz4sXG4gICAgYXJnPzogU3RhdHVzQ29kZSB8IFJlc3BvbnNlSW5pdCxcbiAgICBoZWFkZXJzPzogSGVhZGVyUmVjb3JkXG4gICk6IFJlc3BvbnNlIHwgUHJvbWlzZTxSZXNwb25zZT4gPT4ge1xuICAgIHRoaXMuI3ByZXBhcmVkSGVhZGVycyA/Pz0ge31cbiAgICB0aGlzLiNwcmVwYXJlZEhlYWRlcnNbJ2NvbnRlbnQtdHlwZSddID0gJ3RleHQvaHRtbDsgY2hhcnNldD1VVEYtOCdcblxuICAgIGlmICh0eXBlb2YgaHRtbCA9PT0gJ29iamVjdCcpIHtcbiAgICAgIGlmICghKGh0bWwgaW5zdGFuY2VvZiBQcm9taXNlKSkge1xuICAgICAgICBodG1sID0gKGh0bWwgYXMgc3RyaW5nKS50b1N0cmluZygpIC8vIEh0bWxFc2NhcGVkU3RyaW5nIG9iamVjdCB0byBzdHJpbmdcbiAgICAgIH1cbiAgICAgIGlmICgoaHRtbCBhcyBzdHJpbmcgfCBQcm9taXNlPHN0cmluZz4pIGluc3RhbmNlb2YgUHJvbWlzZSkge1xuICAgICAgICByZXR1cm4gKGh0bWwgYXMgdW5rbm93biBhcyBQcm9taXNlPHN0cmluZz4pXG4gICAgICAgICAgLnRoZW4oKGh0bWwpID0+IHJlc29sdmVDYWxsYmFjayhodG1sLCBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UuU3RyaW5naWZ5LCBmYWxzZSwge30pKVxuICAgICAgICAgIC50aGVuKChodG1sKSA9PiB7XG4gICAgICAgICAgICByZXR1cm4gdHlwZW9mIGFyZyA9PT0gJ251bWJlcidcbiAgICAgICAgICAgICAgPyB0aGlzLm5ld1Jlc3BvbnNlKGh0bWwsIGFyZywgaGVhZGVycylcbiAgICAgICAgICAgICAgOiB0aGlzLm5ld1Jlc3BvbnNlKGh0bWwsIGFyZylcbiAgICAgICAgICB9KVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiB0eXBlb2YgYXJnID09PSAnbnVtYmVyJ1xuICAgICAgPyB0aGlzLm5ld1Jlc3BvbnNlKGh0bWwgYXMgc3RyaW5nLCBhcmcsIGhlYWRlcnMpXG4gICAgICA6IHRoaXMubmV3UmVzcG9uc2UoaHRtbCBhcyBzdHJpbmcsIGFyZylcbiAgfVxuXG4gIC8qKlxuICAgKiBgLnJlZGlyZWN0KClgIGNhbiBSZWRpcmVjdCwgZGVmYXVsdCBzdGF0dXMgY29kZSBpcyAzMDIuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGFwcC5nZXQoJy9yZWRpcmVjdCcsIChjKSA9PiB7XG4gICAqICAgcmV0dXJuIGMucmVkaXJlY3QoJy8nKVxuICAgKiB9KVxuICAgKiBhcHAuZ2V0KCcvcmVkaXJlY3QtcGVybWFuZW50bHknLCAoYykgPT4ge1xuICAgKiAgIHJldHVybiBjLnJlZGlyZWN0KCcvJywgMzAxKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9jb250ZXh0I3JlZGlyZWN0XG4gICAqL1xuICByZWRpcmVjdCA9IChsb2NhdGlvbjogc3RyaW5nLCBzdGF0dXM6IFJlZGlyZWN0U3RhdHVzQ29kZSA9IDMwMik6IFJlc3BvbnNlID0+IHtcbiAgICB0aGlzLiNoZWFkZXJzID8/PSBuZXcgSGVhZGVycygpXG4gICAgdGhpcy4jaGVhZGVycy5zZXQoJ0xvY2F0aW9uJywgbG9jYXRpb24pXG4gICAgcmV0dXJuIHRoaXMubmV3UmVzcG9uc2UobnVsbCwgc3RhdHVzKVxuICB9XG5cbiAgLyoqXG4gICAqIGAubm90Rm91bmQoKWAgY2FuIHJldHVybiB0aGUgTm90IEZvdW5kIFJlc3BvbnNlLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBhcHAuZ2V0KCcvbm90Zm91bmQnLCAoYykgPT4ge1xuICAgKiAgIHJldHVybiBjLm5vdEZvdW5kKClcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvY29udGV4dCNub3Rmb3VuZFxuICAgKi9cbiAgbm90Rm91bmQgPSAoKTogUmVzcG9uc2UgfCBQcm9taXNlPFJlc3BvbnNlPiA9PiB7XG4gICAgcmV0dXJuIHRoaXMubm90Rm91bmRIYW5kbGVyKHRoaXMpXG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFFQSxTQUFTLHdCQUF3QixFQUFFLGVBQWUsUUFBUSxrQkFBaUI7QUE4RjNFLE9BQU8sTUFBTSxhQUFhLDRCQUEyQjtBQUVyRCxNQUFNLGFBQWEsQ0FBQyxTQUFrQixNQUE4QixDQUFDLENBQUM7RUFDcEUsT0FBTyxPQUFPLENBQUMsS0FBSyxPQUFPLENBQUMsQ0FBQyxDQUFDLEtBQUssTUFBTSxHQUFLLFFBQVEsR0FBRyxDQUFDLEtBQUs7RUFDL0QsT0FBTztBQUNUO0FBRUEsT0FBTyxNQUFNO0VBT1g7O0dBRUMsR0FDRCxJQUE2QjtFQUM3Qjs7Ozs7Ozs7OztHQVVDLEdBQ0QsTUFBcUIsQ0FBQyxFQUFDO0VBQ2YsT0FBdUIsQ0FBQyxFQUFDO0VBQ2pDLFlBQXFCLE1BQUs7RUFDMUI7Ozs7Ozs7Ozs7OztHQVlDLEdBQ0QsUUFBMkIsVUFBUztFQUVwQyxDQUFDLE1BQU0sR0FBZSxJQUFHO0VBQ3pCLENBQUMsWUFBWSxDQUErQztFQUM1RCxDQUFDLE9BQU8sR0FBd0IsVUFBUztFQUN6QyxDQUFDLGVBQWUsR0FBdUMsVUFBUztFQUNoRSxDQUFDLEdBQUcsQ0FBc0I7RUFDMUIsQ0FBQyxPQUFPLEdBQUcsS0FBSTtFQUNQLFNBQW9FLFVBQVM7RUFDN0UsV0FBcUIsQ0FBQyxVQUFzQyxJQUFJLENBQUMsSUFBSSxDQUFDLFNBQVE7RUFDOUUsa0JBQXNDLElBQU0sSUFBSSxXQUFVO0VBRWxFLFlBQVksR0FBNkIsRUFBRSxPQUEyQixDQUFFO0lBQ3RFLElBQUksQ0FBQyxHQUFHLEdBQUc7SUFDWCxJQUFJLFNBQVM7TUFDWCxJQUFJLENBQUMsQ0FBQyxZQUFZLEdBQUcsUUFBUSxZQUFZO01BQ3pDLElBQUksQ0FBQyxHQUFHLEdBQUcsUUFBUSxHQUFHO01BQ3RCLElBQUksUUFBUSxlQUFlLEVBQUU7UUFDM0IsSUFBSSxDQUFDLGVBQWUsR0FBRyxRQUFRLGVBQWU7TUFDaEQ7SUFDRjtFQUNGO0VBRUE7O0dBRUMsR0FDRCxJQUFJLFFBQXdCO0lBQzFCLElBQUksSUFBSSxDQUFDLENBQUMsWUFBWSxJQUFJLGlCQUFpQixJQUFJLENBQUMsQ0FBQyxZQUFZLEVBQUU7TUFDN0QsT0FBTyxJQUFJLENBQUMsQ0FBQyxZQUFZO0lBQzNCLE9BQU87TUFDTCxNQUFNLE1BQU07SUFDZDtFQUNGO0VBRUE7O0dBRUMsR0FDRCxJQUFJLGVBQWlDO0lBQ25DLElBQUksSUFBSSxDQUFDLENBQUMsWUFBWSxFQUFFO01BQ3RCLE9BQU8sSUFBSSxDQUFDLENBQUMsWUFBWTtJQUMzQixPQUFPO01BQ0wsTUFBTSxNQUFNO0lBQ2Q7RUFDRjtFQUVBOztHQUVDLEdBQ0QsSUFBSSxNQUFnQjtJQUNsQixJQUFJLENBQUMsQ0FBQyxPQUFPLEdBQUc7SUFDaEIsT0FBUSxJQUFJLENBQUMsQ0FBQyxHQUFHLEtBQUssSUFBSSxTQUFTLGlCQUFpQjtNQUFFLFFBQVE7SUFBSTtFQUNwRTtFQUVBLElBQUksSUFBSSxJQUEwQixFQUFFO0lBQ2xDLElBQUksQ0FBQyxDQUFDLE9BQU8sR0FBRztJQUNoQixJQUFJLElBQUksQ0FBQyxDQUFDLEdBQUcsSUFBSSxNQUFNO01BQ3JCLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxPQUFPLENBQUMsTUFBTSxDQUFDO01BQ3pCLEtBQUssTUFBTSxDQUFDLEdBQUcsRUFBRSxJQUFJLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxPQUFPLENBQUMsT0FBTyxHQUFJO1FBQ2hELElBQUksTUFBTSxjQUFjO1VBQ3RCLE1BQU0sVUFBVSxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsT0FBTyxDQUFDLFlBQVk7VUFDOUMsS0FBSyxPQUFPLENBQUMsTUFBTSxDQUFDO1VBQ3BCLEtBQUssTUFBTSxVQUFVLFFBQVM7WUFDNUIsS0FBSyxPQUFPLENBQUMsTUFBTSxDQUFDLGNBQWM7VUFDcEM7UUFDRixPQUFPO1VBQ0wsS0FBSyxPQUFPLENBQUMsR0FBRyxDQUFDLEdBQUc7UUFDdEI7TUFDRjtJQUNGO0lBQ0EsSUFBSSxDQUFDLENBQUMsR0FBRyxHQUFHO0lBQ1osSUFBSSxDQUFDLFNBQVMsR0FBRztFQUNuQjtFQUVBOzs7Ozs7Ozs7R0FTQyxHQUNELFNBQW1CLENBQUMsR0FBRyxPQUFTLElBQUksQ0FBQyxRQUFRLElBQUksTUFBSztFQUV0RCxZQUFZLENBQ1YsU0FLSSxJQUFJLENBQUMsTUFBTSxHQUFHLE9BQU87RUFFM0IsWUFBWSxJQUFNLElBQUksQ0FBQyxNQUFNLENBQUE7RUFFN0I7Ozs7Ozs7Ozs7Ozs7Ozs7OztHQWtCQyxHQUNELGNBQWMsQ0FBQztJQUNiLElBQUksQ0FBQyxRQUFRLEdBQUc7RUFDbEIsRUFBQztFQUVEOzs7Ozs7Ozs7Ozs7O0dBYUMsR0FDRCxTQUFTLENBQUMsTUFBYyxPQUEyQjtJQUNqRCxtQkFBbUI7SUFDbkIsSUFBSSxVQUFVLFdBQVc7TUFDdkIsSUFBSSxJQUFJLENBQUMsQ0FBQyxPQUFPLEVBQUU7UUFDakIsSUFBSSxDQUFDLENBQUMsT0FBTyxDQUFDLE1BQU0sQ0FBQztNQUN2QixPQUFPLElBQUksSUFBSSxDQUFDLENBQUMsZUFBZSxFQUFFO1FBQ2hDLE9BQU8sSUFBSSxDQUFDLENBQUMsZUFBZSxDQUFDLEtBQUssaUJBQWlCLEdBQUc7TUFDeEQ7TUFDQSxJQUFJLElBQUksQ0FBQyxTQUFTLEVBQUU7UUFDbEIsSUFBSSxDQUFDLEdBQUcsQ0FBQyxPQUFPLENBQUMsTUFBTSxDQUFDO01BQzFCO01BQ0E7SUFDRjtJQUVBLElBQUksU0FBUyxRQUFRO01BQ25CLElBQUksQ0FBQyxJQUFJLENBQUMsQ0FBQyxPQUFPLEVBQUU7UUFDbEIsSUFBSSxDQUFDLENBQUMsT0FBTyxHQUFHO1FBQ2hCLElBQUksQ0FBQyxDQUFDLE9BQU8sR0FBRyxJQUFJLFFBQVEsSUFBSSxDQUFDLENBQUMsZUFBZTtRQUNqRCxJQUFJLENBQUMsQ0FBQyxlQUFlLEdBQUcsQ0FBQztNQUMzQjtNQUNBLElBQUksQ0FBQyxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsTUFBTTtJQUM3QixPQUFPO01BQ0wsSUFBSSxJQUFJLENBQUMsQ0FBQyxPQUFPLEVBQUU7UUFDakIsSUFBSSxDQUFDLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxNQUFNO01BQzFCLE9BQU87UUFDTCxJQUFJLENBQUMsQ0FBQyxlQUFlLEtBQUssQ0FBQztRQUMzQixJQUFJLENBQUMsQ0FBQyxlQUFlLENBQUMsS0FBSyxXQUFXLEdBQUcsR0FBRztNQUM5QztJQUNGO0lBRUEsSUFBSSxJQUFJLENBQUMsU0FBUyxFQUFFO01BQ2xCLElBQUksU0FBUyxRQUFRO1FBQ25CLElBQUksQ0FBQyxHQUFHLENBQUMsT0FBTyxDQUFDLE1BQU0sQ0FBQyxNQUFNO01BQ2hDLE9BQU87UUFDTCxJQUFJLENBQUMsR0FBRyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsTUFBTTtNQUM3QjtJQUNGO0VBQ0YsRUFBQztFQUVELFNBQVMsQ0FBQztJQUNSLElBQUksQ0FBQyxDQUFDLE9BQU8sR0FBRztJQUNoQixJQUFJLENBQUMsQ0FBQyxNQUFNLEdBQUc7RUFDakIsRUFBQztFQUVEOzs7Ozs7Ozs7OztHQVdDLEdBQ0QsTUFBYyxDQUFDLEtBQWE7SUFDMUIsSUFBSSxDQUFDLElBQUksS0FBSyxDQUFDO0lBQ2YsSUFBSSxDQUFDLElBQUksQ0FBQyxJQUFjLEdBQUc7RUFDN0IsRUFBQztFQUVEOzs7Ozs7Ozs7O0dBVUMsR0FDRCxNQUFjLENBQUM7SUFDYixPQUFPLElBQUksQ0FBQyxJQUFJLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxJQUFJLEdBQUc7RUFDdEMsRUFBQztFQUVEOzs7Ozs7O0dBT0MsR0FDRCxnQ0FBZ0M7RUFDaEMsSUFBSSxNQUdGO0lBQ0EsT0FBTztNQUFFLEdBQUcsSUFBSSxDQUFDLElBQUk7SUFBQztFQUN4QjtFQUVBLGNBQTJCLENBQ3pCLE1BQ0EsS0FDQTtJQUVBLFlBQVk7SUFDWixJQUFJLElBQUksQ0FBQyxDQUFDLE9BQU8sSUFBSSxDQUFDLFdBQVcsQ0FBQyxPQUFPLElBQUksQ0FBQyxDQUFDLE1BQU0sS0FBSyxLQUFLO01BQzdELE9BQU8sSUFBSSxTQUFTLE1BQU07UUFDeEIsU0FBUyxJQUFJLENBQUMsQ0FBQyxlQUFlO01BQ2hDO0lBQ0Y7SUFFQSxJQUFJLE9BQU8sT0FBTyxRQUFRLFVBQVU7TUFDbEMsTUFBTSxTQUFTLElBQUksUUFBUSxJQUFJLE9BQU87TUFDdEMsSUFBSSxJQUFJLENBQUMsQ0FBQyxPQUFPLEVBQUU7UUFDakIsc0ZBQXNGO1FBQ3RGLElBQUksQ0FBQyxDQUFDLE9BQU8sQ0FBQyxPQUFPLENBQUMsQ0FBQyxHQUFHO1VBQ3hCLElBQUksTUFBTSxjQUFjO1lBQ3RCLE9BQU8sTUFBTSxDQUFDLEdBQUc7VUFDbkIsT0FBTztZQUNMLE9BQU8sR0FBRyxDQUFDLEdBQUc7VUFDaEI7UUFDRjtNQUNGO01BQ0EsTUFBTSxVQUFVLFdBQVcsUUFBUSxJQUFJLENBQUMsQ0FBQyxlQUFlO01BQ3hELE9BQU8sSUFBSSxTQUFTLE1BQU07UUFDeEI7UUFDQSxRQUFRLElBQUksTUFBTSxJQUFJLElBQUksQ0FBQyxDQUFDLE1BQU07TUFDcEM7SUFDRjtJQUVBLE1BQU0sU0FBUyxPQUFPLFFBQVEsV0FBVyxNQUFNLElBQUksQ0FBQyxDQUFDLE1BQU07SUFDM0QsSUFBSSxDQUFDLENBQUMsZUFBZSxLQUFLLENBQUM7SUFFM0IsSUFBSSxDQUFDLENBQUMsT0FBTyxLQUFLLElBQUk7SUFDdEIsV0FBVyxJQUFJLENBQUMsQ0FBQyxPQUFPLEVBQUUsSUFBSSxDQUFDLENBQUMsZUFBZTtJQUUvQyxJQUFJLElBQUksQ0FBQyxDQUFDLEdBQUcsRUFBRTtNQUNiLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxPQUFPLENBQUMsT0FBTyxDQUFDLENBQUMsR0FBRztRQUM1QixJQUFJLE1BQU0sY0FBYztVQUN0QixJQUFJLENBQUMsQ0FBQyxPQUFPLEVBQUUsT0FBTyxHQUFHO1FBQzNCLE9BQU87VUFDTCxJQUFJLENBQUMsQ0FBQyxPQUFPLEVBQUUsSUFBSSxHQUFHO1FBQ3hCO01BQ0Y7TUFDQSxXQUFXLElBQUksQ0FBQyxDQUFDLE9BQU8sRUFBRSxJQUFJLENBQUMsQ0FBQyxlQUFlO0lBQ2pEO0lBRUEsWUFBWSxDQUFDO0lBQ2IsS0FBSyxNQUFNLENBQUMsR0FBRyxFQUFFLElBQUksT0FBTyxPQUFPLENBQUMsU0FBVTtNQUM1QyxJQUFJLE9BQU8sTUFBTSxVQUFVO1FBQ3pCLElBQUksQ0FBQyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsR0FBRztNQUN2QixPQUFPO1FBQ0wsSUFBSSxDQUFDLENBQUMsT0FBTyxDQUFDLE1BQU0sQ0FBQztRQUNyQixLQUFLLE1BQU0sTUFBTSxFQUFHO1VBQ2xCLElBQUksQ0FBQyxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsR0FBRztRQUMxQjtNQUNGO0lBQ0Y7SUFFQSxPQUFPLElBQUksU0FBUyxNQUFNO01BQ3hCO01BQ0EsU0FBUyxJQUFJLENBQUMsQ0FBQyxPQUFPO0lBQ3hCO0VBQ0YsRUFBQztFQUVEOzs7Ozs7Ozs7Ozs7Ozs7Ozs7R0FrQkMsR0FDRCxPQUFvQixDQUNsQixNQUNBLEtBQ0E7SUFFQSxPQUFPLE9BQU8sUUFBUSxXQUNsQixJQUFJLENBQUMsV0FBVyxDQUFDLE1BQU0sS0FBSyxXQUM1QixJQUFJLENBQUMsV0FBVyxDQUFDLE1BQU07RUFDN0IsRUFBQztFQUVEOzs7Ozs7Ozs7R0FTQyxHQUNELE9BQW9CLENBQ2xCLE1BQ0EsS0FDQTtJQUVBLHVEQUF1RDtJQUN2RCw0REFBNEQ7SUFDNUQsSUFBSSxDQUFDLElBQUksQ0FBQyxDQUFDLGVBQWUsRUFBRTtNQUMxQixJQUFJLElBQUksQ0FBQyxDQUFDLE9BQU8sSUFBSSxDQUFDLFdBQVcsQ0FBQyxLQUFLO1FBQ3JDLGtFQUFrRTtRQUNsRSxPQUFPLElBQUksU0FBUztNQUN0QjtNQUNBLElBQUksQ0FBQyxDQUFDLGVBQWUsR0FBRyxDQUFDO0lBQzNCO0lBQ0EsSUFBSSxDQUFDLENBQUMsZUFBZSxDQUFDLGVBQWUsR0FBRztJQUN4QyxrRUFBa0U7SUFDbEUsT0FBTyxPQUFPLFFBQVEsV0FDbEIsSUFBSSxDQUFDLFdBQVcsQ0FBQyxNQUFNLEtBQUssV0FDNUIsSUFBSSxDQUFDLFdBQVcsQ0FBQyxNQUFNO0VBQzdCLEVBQUM7RUFFRDs7Ozs7Ozs7O0dBU0MsR0FDRCxPQUFvQixDQUNsQixRQUNBLEtBQ0E7SUFFQSxNQUFNLE9BQU8sS0FBSyxTQUFTLENBQUM7SUFDNUIsSUFBSSxDQUFDLENBQUMsZUFBZSxLQUFLLENBQUM7SUFDM0IsSUFBSSxDQUFDLENBQUMsZUFBZSxDQUFDLGVBQWUsR0FBRztJQUN4QyxxREFBcUQsR0FDckQsT0FDRSxPQUFPLFFBQVEsV0FBVyxJQUFJLENBQUMsV0FBVyxDQUFDLE1BQU0sS0FBSyxXQUFXLElBQUksQ0FBQyxXQUFXLENBQUMsTUFBTTtFQUU1RixFQUFDO0VBRUQsT0FBb0IsQ0FDbEIsTUFDQSxLQUNBO0lBRUEsSUFBSSxDQUFDLENBQUMsZUFBZSxLQUFLLENBQUM7SUFDM0IsSUFBSSxDQUFDLENBQUMsZUFBZSxDQUFDLGVBQWUsR0FBRztJQUV4QyxJQUFJLE9BQU8sU0FBUyxVQUFVO01BQzVCLElBQUksQ0FBQyxDQUFDLGdCQUFnQixPQUFPLEdBQUc7UUFDOUIsT0FBTyxBQUFDLEtBQWdCLFFBQVEsR0FBRyxxQ0FBcUM7O01BQzFFO01BQ0EsSUFBSSxBQUFDLGdCQUE2QyxTQUFTO1FBQ3pELE9BQU8sQUFBQyxLQUNMLElBQUksQ0FBQyxDQUFDLE9BQVMsZ0JBQWdCLE1BQU0seUJBQXlCLFNBQVMsRUFBRSxPQUFPLENBQUMsSUFDakYsSUFBSSxDQUFDLENBQUM7VUFDTCxPQUFPLE9BQU8sUUFBUSxXQUNsQixJQUFJLENBQUMsV0FBVyxDQUFDLE1BQU0sS0FBSyxXQUM1QixJQUFJLENBQUMsV0FBVyxDQUFDLE1BQU07UUFDN0I7TUFDSjtJQUNGO0lBRUEsT0FBTyxPQUFPLFFBQVEsV0FDbEIsSUFBSSxDQUFDLFdBQVcsQ0FBQyxNQUFnQixLQUFLLFdBQ3RDLElBQUksQ0FBQyxXQUFXLENBQUMsTUFBZ0I7RUFDdkMsRUFBQztFQUVEOzs7Ozs7Ozs7Ozs7R0FZQyxHQUNELFdBQVcsQ0FBQyxVQUFrQixTQUE2QixHQUFHO0lBQzVELElBQUksQ0FBQyxDQUFDLE9BQU8sS0FBSyxJQUFJO0lBQ3RCLElBQUksQ0FBQyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsWUFBWTtJQUM5QixPQUFPLElBQUksQ0FBQyxXQUFXLENBQUMsTUFBTTtFQUNoQyxFQUFDO0VBRUQ7Ozs7Ozs7OztHQVNDLEdBQ0QsV0FBVztJQUNULE9BQU8sSUFBSSxDQUFDLGVBQWUsQ0FBQyxJQUFJO0VBQ2xDLEVBQUM7QUFDSCJ9