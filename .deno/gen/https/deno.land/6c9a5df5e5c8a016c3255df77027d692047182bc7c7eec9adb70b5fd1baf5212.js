import { compose } from './compose.ts';
import { Context } from './context.ts';
import { HTTPException } from './http-exception.ts';
import { HonoRequest } from './request.ts';
import { METHOD_NAME_ALL, METHOD_NAME_ALL_LOWERCASE, METHODS } from './router.ts';
import { getPath, getPathNoStrict, getQueryStrings, mergePath } from './utils/url.ts';
export const COMPOSED_HANDLER = Symbol('composedHandler');
function defineDynamicClass() {
  return class {
  };
}
const notFoundHandler = (c)=>{
  return c.text('404 Not Found', 404);
};
const errorHandler = (err, c)=>{
  if (err instanceof HTTPException) {
    return err.getResponse();
  }
  console.error(err);
  return c.text('Internal Server Error', 500);
};
class Hono extends defineDynamicClass() {
  /*
    This class is like an abstract class and does not have a router.
    To use it, inherit the class and implement router in the constructor.
  */ router;
  getPath;
  // Cannot use `#` because it requires visibility at JavaScript runtime.
  _basePath = '/';
  #path = '/';
  routes = [];
  constructor(options = {}){
    super();
    // Implementation of app.get(...handlers[]) or app.get(path, ...handlers[])
    const allMethods = [
      ...METHODS,
      METHOD_NAME_ALL_LOWERCASE
    ];
    allMethods.forEach((method)=>{
      this[method] = (args1, ...args)=>{
        if (typeof args1 === 'string') {
          this.#path = args1;
        } else {
          this.addRoute(method, this.#path, args1);
        }
        args.forEach((handler)=>{
          if (typeof handler !== 'string') {
            this.addRoute(method, this.#path, handler);
          }
        });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return this;
      };
    });
    // Implementation of app.on(method, path, ...handlers[])
    this.on = (method, path, ...handlers)=>{
      if (!method) {
        return this;
      }
      for (const p of [
        path
      ].flat()){
        this.#path = p;
        for (const m of [
          method
        ].flat()){
          handlers.map((handler)=>{
            this.addRoute(m.toUpperCase(), this.#path, handler);
          });
        }
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return this;
    };
    // Implementation of app.use(...handlers[]) or app.use(path, ...handlers[])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.use = (arg1, ...handlers)=>{
      if (typeof arg1 === 'string') {
        this.#path = arg1;
      } else {
        this.#path = '*';
        handlers.unshift(arg1);
      }
      handlers.forEach((handler)=>{
        this.addRoute(METHOD_NAME_ALL, this.#path, handler);
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return this;
    };
    const strict = options.strict ?? true;
    delete options.strict;
    Object.assign(this, options);
    this.getPath = strict ? options.getPath ?? getPath : getPathNoStrict;
  }
  clone() {
    const clone = new Hono({
      router: this.router,
      getPath: this.getPath
    });
    clone.routes = this.routes;
    return clone;
  }
  notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  route(path, app) {
    const subApp = this.basePath(path);
    if (!app) {
      return subApp;
    }
    app.routes.map((r)=>{
      let handler;
      if (app.errorHandler === errorHandler) {
        handler = r.handler;
      } else {
        handler = async (c, next)=>(await compose([], app.errorHandler)(c, ()=>r.handler(c, next))).res;
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.addRoute(r.method, r.path, handler);
    });
    return this;
  }
  /**
   * `.basePath()` allows base paths to be specified.
   * @example
   * ```ts
   * const api = new Hono().basePath('/api')
   * ```
   * @see https://hono.dev/api/routing#base-path
   */ basePath(path) {
    const subApp = this.clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  /**
   * `.onError()` handles an error and returns a customized Response.
   * ```ts
   * app.onError((err, c) => {
   *   console.error(`${err}`)
   *   return c.text('Custom Error Message', 500)
   * })
   * ```
   */ onError = (handler)=>{
    this.errorHandler = handler;
    return this;
  };
  /**
   * `.notFound()` allows you to customize a Not Found Response.
   * ```ts
   * app.notFound((c) => {
   *   return c.text('Custom 404 Message', 404)
   * })
   * ```
   * @see https://hono.dev/api/hono#not-found
   */ notFound = (handler)=>{
    this.notFoundHandler = handler;
    return this;
  };
  mount(path, // eslint-disable-next-line @typescript-eslint/no-explicit-any
  applicationHandler, optionHandler) {
    const mergedPath = mergePath(this._basePath, path);
    const pathPrefixLength = mergedPath === '/' ? 0 : mergedPath.length;
    const handler = async (c, next)=>{
      let executionContext = undefined;
      try {
        executionContext = c.executionCtx;
      } catch  {} // Do nothing
      const options = optionHandler ? optionHandler(c) : [
        c.env,
        executionContext
      ];
      const optionsArray = Array.isArray(options) ? options : [
        options
      ];
      const queryStrings = getQueryStrings(c.req.url);
      const res = await applicationHandler(new Request(new URL((c.req.path.slice(pathPrefixLength) || '/') + queryStrings, c.req.url), c.req.raw), ...optionsArray);
      if (res) {
        return res;
      }
      await next();
    };
    this.addRoute(METHOD_NAME_ALL, mergePath(path, '*'), handler);
    return this;
  }
  addRoute(method, path, handler) {
    method = method.toUpperCase();
    path = mergePath(this._basePath, path);
    const r = {
      path: path,
      method: method,
      handler: handler
    };
    this.router.add(method, path, [
      handler,
      r
    ]);
    this.routes.push(r);
  }
  matchRoute(method, path) {
    return this.router.match(method, path);
  }
  handleError(err, c) {
    if (err instanceof Error) {
      return this.errorHandler(err, c);
    }
    throw err;
  }
  dispatch(request, executionCtx, env, method) {
    // Handle HEAD method
    if (method === 'HEAD') {
      return (async ()=>new Response(null, await this.dispatch(request, executionCtx, env, 'GET')))();
    }
    const path = this.getPath(request, {
      env
    });
    const matchResult = this.matchRoute(method, path);
    const c = new Context(new HonoRequest(request, path, matchResult), {
      env,
      executionCtx,
      notFoundHandler: this.notFoundHandler
    });
    // Do not `compose` if it has only one handler
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async ()=>{
          c.res = await this.notFoundHandler(c);
        });
      } catch (err) {
        return this.handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved)=>resolved || (c.finalized ? c.res : this.notFoundHandler(c))).catch((err)=>this.handleError(err, c)) : res;
    }
    const composed = compose(matchResult[0], this.errorHandler, this.notFoundHandler);
    return (async ()=>{
      try {
        const context = await composed(c);
        if (!context.finalized) {
          throw new Error('Context is not finalized. You may forget returning Response object or `await next()`');
        }
        return context.res;
      } catch (err) {
        return this.handleError(err, c);
      }
    })();
  }
  /**
   * `.fetch()` will be entry point of your app.
   * @see https://hono.dev/api/hono#fetch
   */ fetch = (request, ...rest)=>{
    return this.dispatch(request, rest[1], rest[0], request.method);
  };
  /**
   * `.request()` is a useful method for testing.
   * You can pass a URL or pathname to send a GET request.
   * app will return a Response object.
   * ```ts
   * test('GET /hello is ok', async () => {
   *   const res = await app.request('/hello')
   *   expect(res.status).toBe(200)
   * })
   * ```
   * @see https://hono.dev/api/hono#request
   */ request = (input, requestInit, Env, executionCtx)=>{
    if (input instanceof Request) {
      if (requestInit !== undefined) {
        input = new Request(input, requestInit);
      }
      return this.fetch(input, Env, executionCtx);
    }
    input = input.toString();
    const path = /^https?:\/\//.test(input) ? input : `http://localhost${mergePath('/', input)}`;
    const req = new Request(path, requestInit);
    return this.fetch(req, Env, executionCtx);
  };
  /**
   * `.fire()` automatically adds a global fetch event listener.
   * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
   * @see https://hono.dev/api/hono#fire
   * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
   * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
   */ fire = ()=>{
    // @ts-expect-error `event` is not the type expected by addEventListener
    addEventListener('fetch', (event)=>{
      event.respondWith(this.dispatch(event.request, event, undefined, event.request.method));
    });
  };
}
export { Hono as HonoBase };
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2hvbm8tYmFzZS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBjb21wb3NlIH0gZnJvbSAnLi9jb21wb3NlLnRzJ1xuaW1wb3J0IHsgQ29udGV4dCB9IGZyb20gJy4vY29udGV4dC50cydcbmltcG9ydCB0eXBlIHsgRXhlY3V0aW9uQ29udGV4dCB9IGZyb20gJy4vY29udGV4dC50cydcbmltcG9ydCB7IEhUVFBFeGNlcHRpb24gfSBmcm9tICcuL2h0dHAtZXhjZXB0aW9uLnRzJ1xuaW1wb3J0IHsgSG9ub1JlcXVlc3QgfSBmcm9tICcuL3JlcXVlc3QudHMnXG5pbXBvcnQgdHlwZSB7IFJvdXRlciB9IGZyb20gJy4vcm91dGVyLnRzJ1xuaW1wb3J0IHsgTUVUSE9EX05BTUVfQUxMLCBNRVRIT0RfTkFNRV9BTExfTE9XRVJDQVNFLCBNRVRIT0RTIH0gZnJvbSAnLi9yb3V0ZXIudHMnXG5pbXBvcnQgdHlwZSB7XG4gIEVudixcbiAgRXJyb3JIYW5kbGVyLFxuICBILFxuICBIYW5kbGVySW50ZXJmYWNlLFxuICBNaWRkbGV3YXJlSGFuZGxlcixcbiAgTWlkZGxld2FyZUhhbmRsZXJJbnRlcmZhY2UsXG4gIE5leHQsXG4gIE5vdEZvdW5kSGFuZGxlcixcbiAgT25IYW5kbGVySW50ZXJmYWNlLFxuICBNZXJnZVBhdGgsXG4gIE1lcmdlU2NoZW1hUGF0aCxcbiAgRmV0Y2hFdmVudExpa2UsXG4gIFNjaGVtYSxcbiAgUm91dGVyUm91dGUsXG59IGZyb20gJy4vdHlwZXMudHMnXG5pbXBvcnQgeyBnZXRQYXRoLCBnZXRQYXRoTm9TdHJpY3QsIGdldFF1ZXJ5U3RyaW5ncywgbWVyZ2VQYXRoIH0gZnJvbSAnLi91dGlscy91cmwudHMnXG5cbmV4cG9ydCBjb25zdCBDT01QT1NFRF9IQU5ETEVSID0gU3ltYm9sKCdjb21wb3NlZEhhbmRsZXInKVxuXG50eXBlIE1ldGhvZHMgPSAodHlwZW9mIE1FVEhPRFMpW251bWJlcl0gfCB0eXBlb2YgTUVUSE9EX05BTUVfQUxMX0xPV0VSQ0FTRVxuXG5mdW5jdGlvbiBkZWZpbmVEeW5hbWljQ2xhc3MoKToge1xuICBuZXcgPEUgZXh0ZW5kcyBFbnYgPSBFbnYsIFMgZXh0ZW5kcyBTY2hlbWEgPSB7fSwgQmFzZVBhdGggZXh0ZW5kcyBzdHJpbmcgPSAnLyc+KCk6IHtcbiAgICBbTSBpbiBNZXRob2RzXTogSGFuZGxlckludGVyZmFjZTxFLCBNLCBTLCBCYXNlUGF0aD5cbiAgfSAmIHtcbiAgICBvbjogT25IYW5kbGVySW50ZXJmYWNlPEUsIFMsIEJhc2VQYXRoPlxuICB9ICYge1xuICAgIHVzZTogTWlkZGxld2FyZUhhbmRsZXJJbnRlcmZhY2U8RSwgUywgQmFzZVBhdGg+XG4gIH1cbn0ge1xuICByZXR1cm4gY2xhc3Mge30gYXMgbmV2ZXJcbn1cblxuY29uc3Qgbm90Rm91bmRIYW5kbGVyID0gKGM6IENvbnRleHQpID0+IHtcbiAgcmV0dXJuIGMudGV4dCgnNDA0IE5vdCBGb3VuZCcsIDQwNClcbn1cblxuY29uc3QgZXJyb3JIYW5kbGVyID0gKGVycjogRXJyb3IsIGM6IENvbnRleHQpID0+IHtcbiAgaWYgKGVyciBpbnN0YW5jZW9mIEhUVFBFeGNlcHRpb24pIHtcbiAgICByZXR1cm4gZXJyLmdldFJlc3BvbnNlKClcbiAgfVxuICBjb25zb2xlLmVycm9yKGVycilcbiAgcmV0dXJuIGMudGV4dCgnSW50ZXJuYWwgU2VydmVyIEVycm9yJywgNTAwKVxufVxuXG50eXBlIEdldFBhdGg8RSBleHRlbmRzIEVudj4gPSAocmVxdWVzdDogUmVxdWVzdCwgb3B0aW9ucz86IHsgZW52PzogRVsnQmluZGluZ3MnXSB9KSA9PiBzdHJpbmdcblxuZXhwb3J0IHR5cGUgSG9ub09wdGlvbnM8RSBleHRlbmRzIEVudj4gPSB7XG4gIC8qKlxuICAgKiBgc3RyaWN0YCBvcHRpb24gc3BlY2lmaWVzIHdoZXRoZXIgdG8gZGlzdGluZ3Vpc2ggd2hldGhlciB0aGUgbGFzdCBwYXRoIGlzIGEgZGlyZWN0b3J5IG9yIG5vdC5cbiAgICogQGRlZmF1bHQgdHJ1ZVxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2hvbm8jc3RyaWN0LW1vZGVcbiAgICovXG4gIHN0cmljdD86IGJvb2xlYW5cbiAgLyoqXG4gICAqIGByb3V0ZXJgIG9wdGlvbiBzcGVjaWZpY2VzIHdoaWNoIHJvdXRlciB0byB1c2UuXG4gICAqIGBgYHRzXG4gICAqIGNvbnN0IGFwcCA9IG5ldyBIb25vKHsgcm91dGVyOiBuZXcgUmVnRXhwUm91dGVyKCkgfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvaG9ubyNyb3V0ZXItb3B0aW9uXG4gICAqL1xuICByb3V0ZXI/OiBSb3V0ZXI8W0gsIFJvdXRlclJvdXRlXT5cbiAgLyoqXG4gICAqIGBnZXRQYXRoYCBjYW4gaGFuZGxlIHRoZSBob3N0IGhlYWRlciB2YWx1ZS5cbiAgICogQGV4YW1wbGVcbiAgICogYGBgdHNcbiAgICogY29uc3QgYXBwID0gbmV3IEhvbm8oe1xuICAgKiAgZ2V0UGF0aDogKHJlcSkgPT5cbiAgICogICAnLycgKyByZXEuaGVhZGVycy5nZXQoJ2hvc3QnKSArIHJlcS51cmwucmVwbGFjZSgvXmh0dHBzPzpcXC9cXC9bXi9dKyhcXC9bXj9dKikvLCAnJDEnKSxcbiAgICogfSlcbiAgICpcbiAgICogYXBwLmdldCgnL3d3dzEuZXhhbXBsZS5jb20vaGVsbG8nLCAoKSA9PiBjLnRleHQoJ2hlbGxvIHd3dzEnKSlcbiAgICpcbiAgICogLy8gQSBmb2xsb3dpbmcgcmVxdWVzdCB3aWxsIG1hdGNoIHRoZSByb3V0ZTpcbiAgICogLy8gbmV3IFJlcXVlc3QoJ2h0dHA6Ly93d3cxLmV4YW1wbGUuY29tL2hlbGxvJywge1xuICAgKiAvLyAgaGVhZGVyczogeyBob3N0OiAnd3d3MS5leGFtcGxlLmNvbScgfSxcbiAgICogLy8gfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcm91dGluZyNyb3V0aW5nLXdpdGgtaG9zdC1oZWFkZXItdmFsdWVcbiAgICovXG4gIGdldFBhdGg/OiBHZXRQYXRoPEU+XG59XG5cbmNsYXNzIEhvbm88XG4gIEUgZXh0ZW5kcyBFbnYgPSBFbnYsXG4gIFMgZXh0ZW5kcyBTY2hlbWEgPSB7fSxcbiAgQmFzZVBhdGggZXh0ZW5kcyBzdHJpbmcgPSAnLydcbj4gZXh0ZW5kcyBkZWZpbmVEeW5hbWljQ2xhc3MoKTxFLCBTLCBCYXNlUGF0aD4ge1xuICAvKlxuICAgIFRoaXMgY2xhc3MgaXMgbGlrZSBhbiBhYnN0cmFjdCBjbGFzcyBhbmQgZG9lcyBub3QgaGF2ZSBhIHJvdXRlci5cbiAgICBUbyB1c2UgaXQsIGluaGVyaXQgdGhlIGNsYXNzIGFuZCBpbXBsZW1lbnQgcm91dGVyIGluIHRoZSBjb25zdHJ1Y3Rvci5cbiAgKi9cbiAgcm91dGVyITogUm91dGVyPFtILCBSb3V0ZXJSb3V0ZV0+XG4gIHJlYWRvbmx5IGdldFBhdGg6IEdldFBhdGg8RT5cbiAgLy8gQ2Fubm90IHVzZSBgI2AgYmVjYXVzZSBpdCByZXF1aXJlcyB2aXNpYmlsaXR5IGF0IEphdmFTY3JpcHQgcnVudGltZS5cbiAgcHJpdmF0ZSBfYmFzZVBhdGg6IHN0cmluZyA9ICcvJ1xuICAjcGF0aDogc3RyaW5nID0gJy8nXG5cbiAgcm91dGVzOiBSb3V0ZXJSb3V0ZVtdID0gW11cblxuICBjb25zdHJ1Y3RvcihvcHRpb25zOiBIb25vT3B0aW9uczxFPiA9IHt9KSB7XG4gICAgc3VwZXIoKVxuXG4gICAgLy8gSW1wbGVtZW50YXRpb24gb2YgYXBwLmdldCguLi5oYW5kbGVyc1tdKSBvciBhcHAuZ2V0KHBhdGgsIC4uLmhhbmRsZXJzW10pXG4gICAgY29uc3QgYWxsTWV0aG9kcyA9IFsuLi5NRVRIT0RTLCBNRVRIT0RfTkFNRV9BTExfTE9XRVJDQVNFXVxuICAgIGFsbE1ldGhvZHMuZm9yRWFjaCgobWV0aG9kKSA9PiB7XG4gICAgICB0aGlzW21ldGhvZF0gPSAoYXJnczE6IHN0cmluZyB8IEgsIC4uLmFyZ3M6IEhbXSkgPT4ge1xuICAgICAgICBpZiAodHlwZW9mIGFyZ3MxID09PSAnc3RyaW5nJykge1xuICAgICAgICAgIHRoaXMuI3BhdGggPSBhcmdzMVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuYWRkUm91dGUobWV0aG9kLCB0aGlzLiNwYXRoLCBhcmdzMSlcbiAgICAgICAgfVxuICAgICAgICBhcmdzLmZvckVhY2goKGhhbmRsZXIpID0+IHtcbiAgICAgICAgICBpZiAodHlwZW9mIGhhbmRsZXIgIT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICB0aGlzLmFkZFJvdXRlKG1ldGhvZCwgdGhpcy4jcGF0aCwgaGFuZGxlcilcbiAgICAgICAgICB9XG4gICAgICAgIH0pXG4gICAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICAgIHJldHVybiB0aGlzIGFzIGFueVxuICAgICAgfVxuICAgIH0pXG5cbiAgICAvLyBJbXBsZW1lbnRhdGlvbiBvZiBhcHAub24obWV0aG9kLCBwYXRoLCAuLi5oYW5kbGVyc1tdKVxuICAgIHRoaXMub24gPSAobWV0aG9kOiBzdHJpbmcgfCBzdHJpbmdbXSwgcGF0aDogc3RyaW5nIHwgc3RyaW5nW10sIC4uLmhhbmRsZXJzOiBIW10pID0+IHtcbiAgICAgIGlmICghbWV0aG9kKSB7XG4gICAgICAgIHJldHVybiB0aGlzXG4gICAgICB9XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgW3BhdGhdLmZsYXQoKSkge1xuICAgICAgICB0aGlzLiNwYXRoID0gcFxuICAgICAgICBmb3IgKGNvbnN0IG0gb2YgW21ldGhvZF0uZmxhdCgpKSB7XG4gICAgICAgICAgaGFuZGxlcnMubWFwKChoYW5kbGVyKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmFkZFJvdXRlKG0udG9VcHBlckNhc2UoKSwgdGhpcy4jcGF0aCwgaGFuZGxlcilcbiAgICAgICAgICB9KVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgcmV0dXJuIHRoaXMgYXMgYW55XG4gICAgfVxuXG4gICAgLy8gSW1wbGVtZW50YXRpb24gb2YgYXBwLnVzZSguLi5oYW5kbGVyc1tdKSBvciBhcHAudXNlKHBhdGgsIC4uLmhhbmRsZXJzW10pXG4gICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICB0aGlzLnVzZSA9IChhcmcxOiBzdHJpbmcgfCBNaWRkbGV3YXJlSGFuZGxlcjxhbnk+LCAuLi5oYW5kbGVyczogTWlkZGxld2FyZUhhbmRsZXI8YW55PltdKSA9PiB7XG4gICAgICBpZiAodHlwZW9mIGFyZzEgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgIHRoaXMuI3BhdGggPSBhcmcxXG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLiNwYXRoID0gJyonXG4gICAgICAgIGhhbmRsZXJzLnVuc2hpZnQoYXJnMSlcbiAgICAgIH1cbiAgICAgIGhhbmRsZXJzLmZvckVhY2goKGhhbmRsZXIpID0+IHtcbiAgICAgICAgdGhpcy5hZGRSb3V0ZShNRVRIT0RfTkFNRV9BTEwsIHRoaXMuI3BhdGgsIGhhbmRsZXIpXG4gICAgICB9KVxuICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICAgIHJldHVybiB0aGlzIGFzIGFueVxuICAgIH1cblxuICAgIGNvbnN0IHN0cmljdCA9IG9wdGlvbnMuc3RyaWN0ID8/IHRydWVcbiAgICBkZWxldGUgb3B0aW9ucy5zdHJpY3RcbiAgICBPYmplY3QuYXNzaWduKHRoaXMsIG9wdGlvbnMpXG4gICAgdGhpcy5nZXRQYXRoID0gc3RyaWN0ID8gb3B0aW9ucy5nZXRQYXRoID8/IGdldFBhdGggOiBnZXRQYXRoTm9TdHJpY3RcbiAgfVxuXG4gIHByaXZhdGUgY2xvbmUoKTogSG9ubzxFLCBTLCBCYXNlUGF0aD4ge1xuICAgIGNvbnN0IGNsb25lID0gbmV3IEhvbm88RSwgUywgQmFzZVBhdGg+KHtcbiAgICAgIHJvdXRlcjogdGhpcy5yb3V0ZXIsXG4gICAgICBnZXRQYXRoOiB0aGlzLmdldFBhdGgsXG4gICAgfSlcbiAgICBjbG9uZS5yb3V0ZXMgPSB0aGlzLnJvdXRlc1xuICAgIHJldHVybiBjbG9uZVxuICB9XG5cbiAgcHJpdmF0ZSBub3RGb3VuZEhhbmRsZXI6IE5vdEZvdW5kSGFuZGxlciA9IG5vdEZvdW5kSGFuZGxlclxuICBwcml2YXRlIGVycm9ySGFuZGxlcjogRXJyb3JIYW5kbGVyID0gZXJyb3JIYW5kbGVyXG5cbiAgcm91dGU8XG4gICAgU3ViUGF0aCBleHRlbmRzIHN0cmluZyxcbiAgICBTdWJFbnYgZXh0ZW5kcyBFbnYsXG4gICAgU3ViU2NoZW1hIGV4dGVuZHMgU2NoZW1hLFxuICAgIFN1YkJhc2VQYXRoIGV4dGVuZHMgc3RyaW5nXG4gID4oXG4gICAgcGF0aDogU3ViUGF0aCxcbiAgICBhcHA/OiBIb25vPFN1YkVudiwgU3ViU2NoZW1hLCBTdWJCYXNlUGF0aD5cbiAgKTogSG9ubzxFLCBNZXJnZVNjaGVtYVBhdGg8U3ViU2NoZW1hLCBNZXJnZVBhdGg8QmFzZVBhdGgsIFN1YlBhdGg+PiAmIFMsIEJhc2VQYXRoPiB7XG4gICAgY29uc3Qgc3ViQXBwID0gdGhpcy5iYXNlUGF0aChwYXRoKVxuXG4gICAgaWYgKCFhcHApIHtcbiAgICAgIHJldHVybiBzdWJBcHBcbiAgICB9XG5cbiAgICBhcHAucm91dGVzLm1hcCgocikgPT4ge1xuICAgICAgbGV0IGhhbmRsZXJcbiAgICAgIGlmIChhcHAuZXJyb3JIYW5kbGVyID09PSBlcnJvckhhbmRsZXIpIHtcbiAgICAgICAgaGFuZGxlciA9IHIuaGFuZGxlclxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaGFuZGxlciA9IGFzeW5jIChjOiBDb250ZXh0LCBuZXh0OiBOZXh0KSA9PlxuICAgICAgICAgIChhd2FpdCBjb21wb3NlPENvbnRleHQ+KFtdLCBhcHAuZXJyb3JIYW5kbGVyKShjLCAoKSA9PiByLmhhbmRsZXIoYywgbmV4dCkpKS5yZXNcbiAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICAgICAgOyhoYW5kbGVyIGFzIGFueSlbQ09NUE9TRURfSEFORExFUl0gPSByLmhhbmRsZXJcbiAgICAgIH1cblxuICAgICAgc3ViQXBwLmFkZFJvdXRlKHIubWV0aG9kLCByLnBhdGgsIGhhbmRsZXIpXG4gICAgfSlcbiAgICByZXR1cm4gdGhpc1xuICB9XG5cbiAgLyoqXG4gICAqIGAuYmFzZVBhdGgoKWAgYWxsb3dzIGJhc2UgcGF0aHMgdG8gYmUgc3BlY2lmaWVkLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBjb25zdCBhcGkgPSBuZXcgSG9ubygpLmJhc2VQYXRoKCcvYXBpJylcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvcm91dGluZyNiYXNlLXBhdGhcbiAgICovXG4gIGJhc2VQYXRoPFN1YlBhdGggZXh0ZW5kcyBzdHJpbmc+KHBhdGg6IFN1YlBhdGgpOiBIb25vPEUsIFMsIE1lcmdlUGF0aDxCYXNlUGF0aCwgU3ViUGF0aD4+IHtcbiAgICBjb25zdCBzdWJBcHAgPSB0aGlzLmNsb25lKClcbiAgICBzdWJBcHAuX2Jhc2VQYXRoID0gbWVyZ2VQYXRoKHRoaXMuX2Jhc2VQYXRoLCBwYXRoKVxuICAgIHJldHVybiBzdWJBcHBcbiAgfVxuXG4gIC8qKlxuICAgKiBgLm9uRXJyb3IoKWAgaGFuZGxlcyBhbiBlcnJvciBhbmQgcmV0dXJucyBhIGN1c3RvbWl6ZWQgUmVzcG9uc2UuXG4gICAqIGBgYHRzXG4gICAqIGFwcC5vbkVycm9yKChlcnIsIGMpID0+IHtcbiAgICogICBjb25zb2xlLmVycm9yKGAke2Vycn1gKVxuICAgKiAgIHJldHVybiBjLnRleHQoJ0N1c3RvbSBFcnJvciBNZXNzYWdlJywgNTAwKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICovXG4gIG9uRXJyb3IgPSAoaGFuZGxlcjogRXJyb3JIYW5kbGVyPEU+KTogSG9ubzxFLCBTLCBCYXNlUGF0aD4gPT4ge1xuICAgIHRoaXMuZXJyb3JIYW5kbGVyID0gaGFuZGxlclxuICAgIHJldHVybiB0aGlzXG4gIH1cblxuICAvKipcbiAgICogYC5ub3RGb3VuZCgpYCBhbGxvd3MgeW91IHRvIGN1c3RvbWl6ZSBhIE5vdCBGb3VuZCBSZXNwb25zZS5cbiAgICogYGBgdHNcbiAgICogYXBwLm5vdEZvdW5kKChjKSA9PiB7XG4gICAqICAgcmV0dXJuIGMudGV4dCgnQ3VzdG9tIDQwNCBNZXNzYWdlJywgNDA0KVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9ob25vI25vdC1mb3VuZFxuICAgKi9cbiAgbm90Rm91bmQgPSAoaGFuZGxlcjogTm90Rm91bmRIYW5kbGVyPEU+KTogSG9ubzxFLCBTLCBCYXNlUGF0aD4gPT4ge1xuICAgIHRoaXMubm90Rm91bmRIYW5kbGVyID0gaGFuZGxlclxuICAgIHJldHVybiB0aGlzXG4gIH1cblxuICBtb3VudChcbiAgICBwYXRoOiBzdHJpbmcsXG4gICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICBhcHBsaWNhdGlvbkhhbmRsZXI6IChyZXF1ZXN0OiBSZXF1ZXN0LCAuLi5hcmdzOiBhbnkpID0+IFJlc3BvbnNlIHwgUHJvbWlzZTxSZXNwb25zZT4sXG4gICAgb3B0aW9uSGFuZGxlcj86IChjOiBDb250ZXh0KSA9PiB1bmtub3duXG4gICk6IEhvbm88RSwgUywgQmFzZVBhdGg+IHtcbiAgICBjb25zdCBtZXJnZWRQYXRoID0gbWVyZ2VQYXRoKHRoaXMuX2Jhc2VQYXRoLCBwYXRoKVxuICAgIGNvbnN0IHBhdGhQcmVmaXhMZW5ndGggPSBtZXJnZWRQYXRoID09PSAnLycgPyAwIDogbWVyZ2VkUGF0aC5sZW5ndGhcblxuICAgIGNvbnN0IGhhbmRsZXI6IE1pZGRsZXdhcmVIYW5kbGVyID0gYXN5bmMgKGMsIG5leHQpID0+IHtcbiAgICAgIGxldCBleGVjdXRpb25Db250ZXh0OiBFeGVjdXRpb25Db250ZXh0IHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkXG4gICAgICB0cnkge1xuICAgICAgICBleGVjdXRpb25Db250ZXh0ID0gYy5leGVjdXRpb25DdHhcbiAgICAgIH0gY2F0Y2gge30gLy8gRG8gbm90aGluZ1xuICAgICAgY29uc3Qgb3B0aW9ucyA9IG9wdGlvbkhhbmRsZXIgPyBvcHRpb25IYW5kbGVyKGMpIDogW2MuZW52LCBleGVjdXRpb25Db250ZXh0XVxuICAgICAgY29uc3Qgb3B0aW9uc0FycmF5ID0gQXJyYXkuaXNBcnJheShvcHRpb25zKSA/IG9wdGlvbnMgOiBbb3B0aW9uc11cblxuICAgICAgY29uc3QgcXVlcnlTdHJpbmdzID0gZ2V0UXVlcnlTdHJpbmdzKGMucmVxLnVybClcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGFwcGxpY2F0aW9uSGFuZGxlcihcbiAgICAgICAgbmV3IFJlcXVlc3QoXG4gICAgICAgICAgbmV3IFVSTCgoYy5yZXEucGF0aC5zbGljZShwYXRoUHJlZml4TGVuZ3RoKSB8fCAnLycpICsgcXVlcnlTdHJpbmdzLCBjLnJlcS51cmwpLFxuICAgICAgICAgIGMucmVxLnJhd1xuICAgICAgICApLFxuICAgICAgICAuLi5vcHRpb25zQXJyYXlcbiAgICAgIClcblxuICAgICAgaWYgKHJlcykge1xuICAgICAgICByZXR1cm4gcmVzXG4gICAgICB9XG5cbiAgICAgIGF3YWl0IG5leHQoKVxuICAgIH1cbiAgICB0aGlzLmFkZFJvdXRlKE1FVEhPRF9OQU1FX0FMTCwgbWVyZ2VQYXRoKHBhdGgsICcqJyksIGhhbmRsZXIpXG4gICAgcmV0dXJuIHRoaXNcbiAgfVxuXG4gIHByaXZhdGUgYWRkUm91dGUobWV0aG9kOiBzdHJpbmcsIHBhdGg6IHN0cmluZywgaGFuZGxlcjogSCkge1xuICAgIG1ldGhvZCA9IG1ldGhvZC50b1VwcGVyQ2FzZSgpXG4gICAgcGF0aCA9IG1lcmdlUGF0aCh0aGlzLl9iYXNlUGF0aCwgcGF0aClcbiAgICBjb25zdCByOiBSb3V0ZXJSb3V0ZSA9IHsgcGF0aDogcGF0aCwgbWV0aG9kOiBtZXRob2QsIGhhbmRsZXI6IGhhbmRsZXIgfVxuICAgIHRoaXMucm91dGVyLmFkZChtZXRob2QsIHBhdGgsIFtoYW5kbGVyLCByXSlcbiAgICB0aGlzLnJvdXRlcy5wdXNoKHIpXG4gIH1cblxuICBwcml2YXRlIG1hdGNoUm91dGUobWV0aG9kOiBzdHJpbmcsIHBhdGg6IHN0cmluZykge1xuICAgIHJldHVybiB0aGlzLnJvdXRlci5tYXRjaChtZXRob2QsIHBhdGgpXG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUVycm9yKGVycjogdW5rbm93biwgYzogQ29udGV4dDxFPikge1xuICAgIGlmIChlcnIgaW5zdGFuY2VvZiBFcnJvcikge1xuICAgICAgcmV0dXJuIHRoaXMuZXJyb3JIYW5kbGVyKGVyciwgYylcbiAgICB9XG4gICAgdGhyb3cgZXJyXG4gIH1cblxuICBwcml2YXRlIGRpc3BhdGNoKFxuICAgIHJlcXVlc3Q6IFJlcXVlc3QsXG4gICAgZXhlY3V0aW9uQ3R4OiBFeGVjdXRpb25Db250ZXh0IHwgRmV0Y2hFdmVudExpa2UgfCB1bmRlZmluZWQsXG4gICAgZW52OiBFWydCaW5kaW5ncyddLFxuICAgIG1ldGhvZDogc3RyaW5nXG4gICk6IFJlc3BvbnNlIHwgUHJvbWlzZTxSZXNwb25zZT4ge1xuICAgIC8vIEhhbmRsZSBIRUFEIG1ldGhvZFxuICAgIGlmIChtZXRob2QgPT09ICdIRUFEJykge1xuICAgICAgcmV0dXJuIChhc3luYyAoKSA9PlxuICAgICAgICBuZXcgUmVzcG9uc2UobnVsbCwgYXdhaXQgdGhpcy5kaXNwYXRjaChyZXF1ZXN0LCBleGVjdXRpb25DdHgsIGVudiwgJ0dFVCcpKSkoKVxuICAgIH1cblxuICAgIGNvbnN0IHBhdGggPSB0aGlzLmdldFBhdGgocmVxdWVzdCwgeyBlbnYgfSlcbiAgICBjb25zdCBtYXRjaFJlc3VsdCA9IHRoaXMubWF0Y2hSb3V0ZShtZXRob2QsIHBhdGgpXG5cbiAgICBjb25zdCBjID0gbmV3IENvbnRleHQobmV3IEhvbm9SZXF1ZXN0KHJlcXVlc3QsIHBhdGgsIG1hdGNoUmVzdWx0KSwge1xuICAgICAgZW52LFxuICAgICAgZXhlY3V0aW9uQ3R4LFxuICAgICAgbm90Rm91bmRIYW5kbGVyOiB0aGlzLm5vdEZvdW5kSGFuZGxlcixcbiAgICB9KVxuXG4gICAgLy8gRG8gbm90IGBjb21wb3NlYCBpZiBpdCBoYXMgb25seSBvbmUgaGFuZGxlclxuICAgIGlmIChtYXRjaFJlc3VsdFswXS5sZW5ndGggPT09IDEpIHtcbiAgICAgIGxldCByZXM6IFJldHVyblR5cGU8SD5cbiAgICAgIHRyeSB7XG4gICAgICAgIHJlcyA9IG1hdGNoUmVzdWx0WzBdWzBdWzBdWzBdKGMsIGFzeW5jICgpID0+IHtcbiAgICAgICAgICBjLnJlcyA9IGF3YWl0IHRoaXMubm90Rm91bmRIYW5kbGVyKGMpXG4gICAgICAgIH0pXG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuaGFuZGxlRXJyb3IoZXJyLCBjKVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gcmVzIGluc3RhbmNlb2YgUHJvbWlzZVxuICAgICAgICA/IHJlc1xuICAgICAgICAgICAgLnRoZW4oXG4gICAgICAgICAgICAgIChyZXNvbHZlZDogUmVzcG9uc2UgfCB1bmRlZmluZWQpID0+XG4gICAgICAgICAgICAgICAgcmVzb2x2ZWQgfHwgKGMuZmluYWxpemVkID8gYy5yZXMgOiB0aGlzLm5vdEZvdW5kSGFuZGxlcihjKSlcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5jYXRjaCgoZXJyOiBFcnJvcikgPT4gdGhpcy5oYW5kbGVFcnJvcihlcnIsIGMpKVxuICAgICAgICA6IHJlc1xuICAgIH1cblxuICAgIGNvbnN0IGNvbXBvc2VkID0gY29tcG9zZTxDb250ZXh0PihtYXRjaFJlc3VsdFswXSwgdGhpcy5lcnJvckhhbmRsZXIsIHRoaXMubm90Rm91bmRIYW5kbGVyKVxuXG4gICAgcmV0dXJuIChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBjb250ZXh0ID0gYXdhaXQgY29tcG9zZWQoYylcbiAgICAgICAgaWYgKCFjb250ZXh0LmZpbmFsaXplZCkge1xuICAgICAgICAgIHRocm93IG5ldyBFcnJvcihcbiAgICAgICAgICAgICdDb250ZXh0IGlzIG5vdCBmaW5hbGl6ZWQuIFlvdSBtYXkgZm9yZ2V0IHJldHVybmluZyBSZXNwb25zZSBvYmplY3Qgb3IgYGF3YWl0IG5leHQoKWAnXG4gICAgICAgICAgKVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGNvbnRleHQucmVzXG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuaGFuZGxlRXJyb3IoZXJyLCBjKVxuICAgICAgfVxuICAgIH0pKClcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmZldGNoKClgIHdpbGwgYmUgZW50cnkgcG9pbnQgb2YgeW91ciBhcHAuXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvaG9ubyNmZXRjaFxuICAgKi9cbiAgZmV0Y2g6IChcbiAgICByZXF1ZXN0OiBSZXF1ZXN0LFxuICAgIEVudj86IEVbJ0JpbmRpbmdzJ10gfCB7fSxcbiAgICBleGVjdXRpb25DdHg/OiBFeGVjdXRpb25Db250ZXh0XG4gICkgPT4gUmVzcG9uc2UgfCBQcm9taXNlPFJlc3BvbnNlPiA9IChyZXF1ZXN0LCAuLi5yZXN0KSA9PiB7XG4gICAgcmV0dXJuIHRoaXMuZGlzcGF0Y2gocmVxdWVzdCwgcmVzdFsxXSwgcmVzdFswXSwgcmVxdWVzdC5tZXRob2QpXG4gIH1cblxuICAvKipcbiAgICogYC5yZXF1ZXN0KClgIGlzIGEgdXNlZnVsIG1ldGhvZCBmb3IgdGVzdGluZy5cbiAgICogWW91IGNhbiBwYXNzIGEgVVJMIG9yIHBhdGhuYW1lIHRvIHNlbmQgYSBHRVQgcmVxdWVzdC5cbiAgICogYXBwIHdpbGwgcmV0dXJuIGEgUmVzcG9uc2Ugb2JqZWN0LlxuICAgKiBgYGB0c1xuICAgKiB0ZXN0KCdHRVQgL2hlbGxvIGlzIG9rJywgYXN5bmMgKCkgPT4ge1xuICAgKiAgIGNvbnN0IHJlcyA9IGF3YWl0IGFwcC5yZXF1ZXN0KCcvaGVsbG8nKVxuICAgKiAgIGV4cGVjdChyZXMuc3RhdHVzKS50b0JlKDIwMClcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvaG9ubyNyZXF1ZXN0XG4gICAqL1xuICByZXF1ZXN0ID0gKFxuICAgIGlucHV0OiBSZXF1ZXN0SW5mbyB8IFVSTCxcbiAgICByZXF1ZXN0SW5pdD86IFJlcXVlc3RJbml0LFxuICAgIEVudj86IEVbJ0JpbmRpbmdzJ10gfCB7fSxcbiAgICBleGVjdXRpb25DdHg/OiBFeGVjdXRpb25Db250ZXh0XG4gICk6IFJlc3BvbnNlIHwgUHJvbWlzZTxSZXNwb25zZT4gPT4ge1xuICAgIGlmIChpbnB1dCBpbnN0YW5jZW9mIFJlcXVlc3QpIHtcbiAgICAgIGlmIChyZXF1ZXN0SW5pdCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIGlucHV0ID0gbmV3IFJlcXVlc3QoaW5wdXQsIHJlcXVlc3RJbml0KVxuICAgICAgfVxuICAgICAgcmV0dXJuIHRoaXMuZmV0Y2goaW5wdXQsIEVudiwgZXhlY3V0aW9uQ3R4KVxuICAgIH1cbiAgICBpbnB1dCA9IGlucHV0LnRvU3RyaW5nKClcbiAgICBjb25zdCBwYXRoID0gL15odHRwcz86XFwvXFwvLy50ZXN0KGlucHV0KSA/IGlucHV0IDogYGh0dHA6Ly9sb2NhbGhvc3Qke21lcmdlUGF0aCgnLycsIGlucHV0KX1gXG4gICAgY29uc3QgcmVxID0gbmV3IFJlcXVlc3QocGF0aCwgcmVxdWVzdEluaXQpXG4gICAgcmV0dXJuIHRoaXMuZmV0Y2gocmVxLCBFbnYsIGV4ZWN1dGlvbkN0eClcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmZpcmUoKWAgYXV0b21hdGljYWxseSBhZGRzIGEgZ2xvYmFsIGZldGNoIGV2ZW50IGxpc3RlbmVyLlxuICAgKiBUaGlzIGNhbiBiZSB1c2VmdWwgZm9yIGVudmlyb25tZW50cyB0aGF0IGFkaGVyZSB0byB0aGUgU2VydmljZSBXb3JrZXIgQVBJLCBzdWNoIGFzIG5vbi1FUyBtb2R1bGUgQ2xvdWRmbGFyZSBXb3JrZXJzLlxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2hvbm8jZmlyZVxuICAgKiBAc2VlIGh0dHBzOi8vZGV2ZWxvcGVyLm1vemlsbGEub3JnL2VuLVVTL2RvY3MvV2ViL0FQSS9TZXJ2aWNlX1dvcmtlcl9BUElcbiAgICogQHNlZSBodHRwczovL2RldmVsb3BlcnMuY2xvdWRmbGFyZS5jb20vd29ya2Vycy9yZWZlcmVuY2UvbWlncmF0ZS10by1tb2R1bGUtd29ya2Vycy9cbiAgICovXG4gIGZpcmUgPSAoKSA9PiB7XG4gICAgLy8gQHRzLWV4cGVjdC1lcnJvciBgZXZlbnRgIGlzIG5vdCB0aGUgdHlwZSBleHBlY3RlZCBieSBhZGRFdmVudExpc3RlbmVyXG4gICAgYWRkRXZlbnRMaXN0ZW5lcignZmV0Y2gnLCAoZXZlbnQ6IEZldGNoRXZlbnRMaWtlKTogdm9pZCA9PiB7XG4gICAgICBldmVudC5yZXNwb25kV2l0aCh0aGlzLmRpc3BhdGNoKGV2ZW50LnJlcXVlc3QsIGV2ZW50LCB1bmRlZmluZWQsIGV2ZW50LnJlcXVlc3QubWV0aG9kKSlcbiAgICB9KVxuICB9XG59XG5cbmV4cG9ydCB7IEhvbm8gYXMgSG9ub0Jhc2UgfVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFNBQVMsT0FBTyxRQUFRLGVBQWM7QUFDdEMsU0FBUyxPQUFPLFFBQVEsZUFBYztBQUV0QyxTQUFTLGFBQWEsUUFBUSxzQkFBcUI7QUFDbkQsU0FBUyxXQUFXLFFBQVEsZUFBYztBQUUxQyxTQUFTLGVBQWUsRUFBRSx5QkFBeUIsRUFBRSxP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