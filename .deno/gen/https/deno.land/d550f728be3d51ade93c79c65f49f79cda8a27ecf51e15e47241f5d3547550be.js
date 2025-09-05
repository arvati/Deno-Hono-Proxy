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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjYvaG9uby1iYXNlLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGNvbXBvc2UgfSBmcm9tICcuL2NvbXBvc2UudHMnXG5pbXBvcnQgeyBDb250ZXh0IH0gZnJvbSAnLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHR5cGUgeyBFeGVjdXRpb25Db250ZXh0IH0gZnJvbSAnLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHsgSFRUUEV4Y2VwdGlvbiB9IGZyb20gJy4vaHR0cC1leGNlcHRpb24udHMnXG5pbXBvcnQgeyBIb25vUmVxdWVzdCB9IGZyb20gJy4vcmVxdWVzdC50cydcbmltcG9ydCB0eXBlIHsgUm91dGVyIH0gZnJvbSAnLi9yb3V0ZXIudHMnXG5pbXBvcnQgeyBNRVRIT0RfTkFNRV9BTEwsIE1FVEhPRF9OQU1FX0FMTF9MT1dFUkNBU0UsIE1FVEhPRFMgfSBmcm9tICcuL3JvdXRlci50cydcbmltcG9ydCB0eXBlIHtcbiAgRW52LFxuICBFcnJvckhhbmRsZXIsXG4gIEgsXG4gIEhhbmRsZXJJbnRlcmZhY2UsXG4gIE1pZGRsZXdhcmVIYW5kbGVyLFxuICBNaWRkbGV3YXJlSGFuZGxlckludGVyZmFjZSxcbiAgTmV4dCxcbiAgTm90Rm91bmRIYW5kbGVyLFxuICBPbkhhbmRsZXJJbnRlcmZhY2UsXG4gIE1lcmdlUGF0aCxcbiAgTWVyZ2VTY2hlbWFQYXRoLFxuICBGZXRjaEV2ZW50TGlrZSxcbiAgU2NoZW1hLFxuICBSb3V0ZXJSb3V0ZSxcbn0gZnJvbSAnLi90eXBlcy50cydcbmltcG9ydCB7IGdldFBhdGgsIGdldFBhdGhOb1N0cmljdCwgZ2V0UXVlcnlTdHJpbmdzLCBtZXJnZVBhdGggfSBmcm9tICcuL3V0aWxzL3VybC50cydcblxuZXhwb3J0IGNvbnN0IENPTVBPU0VEX0hBTkRMRVIgPSBTeW1ib2woJ2NvbXBvc2VkSGFuZGxlcicpXG5cbnR5cGUgTWV0aG9kcyA9ICh0eXBlb2YgTUVUSE9EUylbbnVtYmVyXSB8IHR5cGVvZiBNRVRIT0RfTkFNRV9BTExfTE9XRVJDQVNFXG5cbmZ1bmN0aW9uIGRlZmluZUR5bmFtaWNDbGFzcygpOiB7XG4gIG5ldyA8RSBleHRlbmRzIEVudiA9IEVudiwgUyBleHRlbmRzIFNjaGVtYSA9IHt9LCBCYXNlUGF0aCBleHRlbmRzIHN0cmluZyA9ICcvJz4oKToge1xuICAgIFtNIGluIE1ldGhvZHNdOiBIYW5kbGVySW50ZXJmYWNlPEUsIE0sIFMsIEJhc2VQYXRoPlxuICB9ICYge1xuICAgIG9uOiBPbkhhbmRsZXJJbnRlcmZhY2U8RSwgUywgQmFzZVBhdGg+XG4gIH0gJiB7XG4gICAgdXNlOiBNaWRkbGV3YXJlSGFuZGxlckludGVyZmFjZTxFLCBTLCBCYXNlUGF0aD5cbiAgfVxufSB7XG4gIHJldHVybiBjbGFzcyB7fSBhcyBuZXZlclxufVxuXG5jb25zdCBub3RGb3VuZEhhbmRsZXIgPSAoYzogQ29udGV4dCkgPT4ge1xuICByZXR1cm4gYy50ZXh0KCc0MDQgTm90IEZvdW5kJywgNDA0KVxufVxuXG5jb25zdCBlcnJvckhhbmRsZXIgPSAoZXJyOiBFcnJvciwgYzogQ29udGV4dCkgPT4ge1xuICBpZiAoZXJyIGluc3RhbmNlb2YgSFRUUEV4Y2VwdGlvbikge1xuICAgIHJldHVybiBlcnIuZ2V0UmVzcG9uc2UoKVxuICB9XG4gIGNvbnNvbGUuZXJyb3IoZXJyKVxuICByZXR1cm4gYy50ZXh0KCdJbnRlcm5hbCBTZXJ2ZXIgRXJyb3InLCA1MDApXG59XG5cbnR5cGUgR2V0UGF0aDxFIGV4dGVuZHMgRW52PiA9IChyZXF1ZXN0OiBSZXF1ZXN0LCBvcHRpb25zPzogeyBlbnY/OiBFWydCaW5kaW5ncyddIH0pID0+IHN0cmluZ1xuXG5leHBvcnQgdHlwZSBIb25vT3B0aW9uczxFIGV4dGVuZHMgRW52PiA9IHtcbiAgLyoqXG4gICAqIGBzdHJpY3RgIG9wdGlvbiBzcGVjaWZpZXMgd2hldGhlciB0byBkaXN0aW5ndWlzaCB3aGV0aGVyIHRoZSBsYXN0IHBhdGggaXMgYSBkaXJlY3Rvcnkgb3Igbm90LlxuICAgKiBAZGVmYXVsdCB0cnVlXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvaG9ubyNzdHJpY3QtbW9kZVxuICAgKi9cbiAgc3RyaWN0PzogYm9vbGVhblxuICAvKipcbiAgICogYHJvdXRlcmAgb3B0aW9uIHNwZWNpZmljZXMgd2hpY2ggcm91dGVyIHRvIHVzZS5cbiAgICogYGBgdHNcbiAgICogY29uc3QgYXBwID0gbmV3IEhvbm8oeyByb3V0ZXI6IG5ldyBSZWdFeHBSb3V0ZXIoKSB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9ob25vI3JvdXRlci1vcHRpb25cbiAgICovXG4gIHJvdXRlcj86IFJvdXRlcjxbSCwgUm91dGVyUm91dGVdPlxuICAvKipcbiAgICogYGdldFBhdGhgIGNhbiBoYW5kbGUgdGhlIGhvc3QgaGVhZGVyIHZhbHVlLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBjb25zdCBhcHAgPSBuZXcgSG9ubyh7XG4gICAqICBnZXRQYXRoOiAocmVxKSA9PlxuICAgKiAgICcvJyArIHJlcS5oZWFkZXJzLmdldCgnaG9zdCcpICsgcmVxLnVybC5yZXBsYWNlKC9eaHR0cHM/OlxcL1xcL1teL10rKFxcL1teP10qKS8sICckMScpLFxuICAgKiB9KVxuICAgKlxuICAgKiBhcHAuZ2V0KCcvd3d3MS5leGFtcGxlLmNvbS9oZWxsbycsICgpID0+IGMudGV4dCgnaGVsbG8gd3d3MScpKVxuICAgKlxuICAgKiAvLyBBIGZvbGxvd2luZyByZXF1ZXN0IHdpbGwgbWF0Y2ggdGhlIHJvdXRlOlxuICAgKiAvLyBuZXcgUmVxdWVzdCgnaHR0cDovL3d3dzEuZXhhbXBsZS5jb20vaGVsbG8nLCB7XG4gICAqIC8vICBoZWFkZXJzOiB7IGhvc3Q6ICd3d3cxLmV4YW1wbGUuY29tJyB9LFxuICAgKiAvLyB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yb3V0aW5nI3JvdXRpbmctd2l0aC1ob3N0LWhlYWRlci12YWx1ZVxuICAgKi9cbiAgZ2V0UGF0aD86IEdldFBhdGg8RT5cbn1cblxuY2xhc3MgSG9ubzxcbiAgRSBleHRlbmRzIEVudiA9IEVudixcbiAgUyBleHRlbmRzIFNjaGVtYSA9IHt9LFxuICBCYXNlUGF0aCBleHRlbmRzIHN0cmluZyA9ICcvJ1xuPiBleHRlbmRzIGRlZmluZUR5bmFtaWNDbGFzcygpPEUsIFMsIEJhc2VQYXRoPiB7XG4gIC8qXG4gICAgVGhpcyBjbGFzcyBpcyBsaWtlIGFuIGFic3RyYWN0IGNsYXNzIGFuZCBkb2VzIG5vdCBoYXZlIGEgcm91dGVyLlxuICAgIFRvIHVzZSBpdCwgaW5oZXJpdCB0aGUgY2xhc3MgYW5kIGltcGxlbWVudCByb3V0ZXIgaW4gdGhlIGNvbnN0cnVjdG9yLlxuICAqL1xuICByb3V0ZXIhOiBSb3V0ZXI8W0gsIFJvdXRlclJvdXRlXT5cbiAgcmVhZG9ubHkgZ2V0UGF0aDogR2V0UGF0aDxFPlxuICAvLyBDYW5ub3QgdXNlIGAjYCBiZWNhdXNlIGl0IHJlcXVpcmVzIHZpc2liaWxpdHkgYXQgSmF2YVNjcmlwdCBydW50aW1lLlxuICBwcml2YXRlIF9iYXNlUGF0aDogc3RyaW5nID0gJy8nXG4gICNwYXRoOiBzdHJpbmcgPSAnLydcblxuICByb3V0ZXM6IFJvdXRlclJvdXRlW10gPSBbXVxuXG4gIGNvbnN0cnVjdG9yKG9wdGlvbnM6IEhvbm9PcHRpb25zPEU+ID0ge30pIHtcbiAgICBzdXBlcigpXG5cbiAgICAvLyBJbXBsZW1lbnRhdGlvbiBvZiBhcHAuZ2V0KC4uLmhhbmRsZXJzW10pIG9yIGFwcC5nZXQocGF0aCwgLi4uaGFuZGxlcnNbXSlcbiAgICBjb25zdCBhbGxNZXRob2RzID0gWy4uLk1FVEhPRFMsIE1FVEhPRF9OQU1FX0FMTF9MT1dFUkNBU0VdXG4gICAgYWxsTWV0aG9kcy5mb3JFYWNoKChtZXRob2QpID0+IHtcbiAgICAgIHRoaXNbbWV0aG9kXSA9IChhcmdzMTogc3RyaW5nIHwgSCwgLi4uYXJnczogSFtdKSA9PiB7XG4gICAgICAgIGlmICh0eXBlb2YgYXJnczEgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgdGhpcy4jcGF0aCA9IGFyZ3MxXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5hZGRSb3V0ZShtZXRob2QsIHRoaXMuI3BhdGgsIGFyZ3MxKVxuICAgICAgICB9XG4gICAgICAgIGFyZ3MuZm9yRWFjaCgoaGFuZGxlcikgPT4ge1xuICAgICAgICAgIGlmICh0eXBlb2YgaGFuZGxlciAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHRoaXMuYWRkUm91dGUobWV0aG9kLCB0aGlzLiNwYXRoLCBoYW5kbGVyKVxuICAgICAgICAgIH1cbiAgICAgICAgfSlcbiAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICAgICAgcmV0dXJuIHRoaXMgYXMgYW55XG4gICAgICB9XG4gICAgfSlcblxuICAgIC8vIEltcGxlbWVudGF0aW9uIG9mIGFwcC5vbihtZXRob2QsIHBhdGgsIC4uLmhhbmRsZXJzW10pXG4gICAgdGhpcy5vbiA9IChtZXRob2Q6IHN0cmluZyB8IHN0cmluZ1tdLCBwYXRoOiBzdHJpbmcgfCBzdHJpbmdbXSwgLi4uaGFuZGxlcnM6IEhbXSkgPT4ge1xuICAgICAgaWYgKCFtZXRob2QpIHtcbiAgICAgICAgcmV0dXJuIHRoaXNcbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3QgcCBvZiBbcGF0aF0uZmxhdCgpKSB7XG4gICAgICAgIHRoaXMuI3BhdGggPSBwXG4gICAgICAgIGZvciAoY29uc3QgbSBvZiBbbWV0aG9kXS5mbGF0KCkpIHtcbiAgICAgICAgICBoYW5kbGVycy5tYXAoKGhhbmRsZXIpID0+IHtcbiAgICAgICAgICAgIHRoaXMuYWRkUm91dGUobS50b1VwcGVyQ2FzZSgpLCB0aGlzLiNwYXRoLCBoYW5kbGVyKVxuICAgICAgICAgIH0pXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICByZXR1cm4gdGhpcyBhcyBhbnlcbiAgICB9XG5cbiAgICAvLyBJbXBsZW1lbnRhdGlvbiBvZiBhcHAudXNlKC4uLmhhbmRsZXJzW10pIG9yIGFwcC51c2UocGF0aCwgLi4uaGFuZGxlcnNbXSlcbiAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgIHRoaXMudXNlID0gKGFyZzE6IHN0cmluZyB8IE1pZGRsZXdhcmVIYW5kbGVyPGFueT4sIC4uLmhhbmRsZXJzOiBNaWRkbGV3YXJlSGFuZGxlcjxhbnk+W10pID0+IHtcbiAgICAgIGlmICh0eXBlb2YgYXJnMSA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgdGhpcy4jcGF0aCA9IGFyZzFcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuI3BhdGggPSAnKidcbiAgICAgICAgaGFuZGxlcnMudW5zaGlmdChhcmcxKVxuICAgICAgfVxuICAgICAgaGFuZGxlcnMuZm9yRWFjaCgoaGFuZGxlcikgPT4ge1xuICAgICAgICB0aGlzLmFkZFJvdXRlKE1FVEhPRF9OQU1FX0FMTCwgdGhpcy4jcGF0aCwgaGFuZGxlcilcbiAgICAgIH0pXG4gICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgcmV0dXJuIHRoaXMgYXMgYW55XG4gICAgfVxuXG4gICAgY29uc3Qgc3RyaWN0ID0gb3B0aW9ucy5zdHJpY3QgPz8gdHJ1ZVxuICAgIGRlbGV0ZSBvcHRpb25zLnN0cmljdFxuICAgIE9iamVjdC5hc3NpZ24odGhpcywgb3B0aW9ucylcbiAgICB0aGlzLmdldFBhdGggPSBzdHJpY3QgPyBvcHRpb25zLmdldFBhdGggPz8gZ2V0UGF0aCA6IGdldFBhdGhOb1N0cmljdFxuICB9XG5cbiAgcHJpdmF0ZSBjbG9uZSgpOiBIb25vPEUsIFMsIEJhc2VQYXRoPiB7XG4gICAgY29uc3QgY2xvbmUgPSBuZXcgSG9ubzxFLCBTLCBCYXNlUGF0aD4oe1xuICAgICAgcm91dGVyOiB0aGlzLnJvdXRlcixcbiAgICAgIGdldFBhdGg6IHRoaXMuZ2V0UGF0aCxcbiAgICB9KVxuICAgIGNsb25lLnJvdXRlcyA9IHRoaXMucm91dGVzXG4gICAgcmV0dXJuIGNsb25lXG4gIH1cblxuICBwcml2YXRlIG5vdEZvdW5kSGFuZGxlcjogTm90Rm91bmRIYW5kbGVyID0gbm90Rm91bmRIYW5kbGVyXG4gIHByaXZhdGUgZXJyb3JIYW5kbGVyOiBFcnJvckhhbmRsZXIgPSBlcnJvckhhbmRsZXJcblxuICByb3V0ZTxcbiAgICBTdWJQYXRoIGV4dGVuZHMgc3RyaW5nLFxuICAgIFN1YkVudiBleHRlbmRzIEVudixcbiAgICBTdWJTY2hlbWEgZXh0ZW5kcyBTY2hlbWEsXG4gICAgU3ViQmFzZVBhdGggZXh0ZW5kcyBzdHJpbmdcbiAgPihcbiAgICBwYXRoOiBTdWJQYXRoLFxuICAgIGFwcD86IEhvbm88U3ViRW52LCBTdWJTY2hlbWEsIFN1YkJhc2VQYXRoPlxuICApOiBIb25vPEUsIE1lcmdlU2NoZW1hUGF0aDxTdWJTY2hlbWEsIE1lcmdlUGF0aDxCYXNlUGF0aCwgU3ViUGF0aD4+ICYgUywgQmFzZVBhdGg+IHtcbiAgICBjb25zdCBzdWJBcHAgPSB0aGlzLmJhc2VQYXRoKHBhdGgpXG5cbiAgICBpZiAoIWFwcCkge1xuICAgICAgcmV0dXJuIHN1YkFwcFxuICAgIH1cblxuICAgIGFwcC5yb3V0ZXMubWFwKChyKSA9PiB7XG4gICAgICBsZXQgaGFuZGxlclxuICAgICAgaWYgKGFwcC5lcnJvckhhbmRsZXIgPT09IGVycm9ySGFuZGxlcikge1xuICAgICAgICBoYW5kbGVyID0gci5oYW5kbGVyXG4gICAgICB9IGVsc2Uge1xuICAgICAgICBoYW5kbGVyID0gYXN5bmMgKGM6IENvbnRleHQsIG5leHQ6IE5leHQpID0+XG4gICAgICAgICAgKGF3YWl0IGNvbXBvc2U8Q29udGV4dD4oW10sIGFwcC5lcnJvckhhbmRsZXIpKGMsICgpID0+IHIuaGFuZGxlcihjLCBuZXh0KSkpLnJlc1xuICAgICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgICA7KGhhbmRsZXIgYXMgYW55KVtDT01QT1NFRF9IQU5ETEVSXSA9IHIuaGFuZGxlclxuICAgICAgfVxuXG4gICAgICBzdWJBcHAuYWRkUm91dGUoci5tZXRob2QsIHIucGF0aCwgaGFuZGxlcilcbiAgICB9KVxuICAgIHJldHVybiB0aGlzXG4gIH1cblxuICAvKipcbiAgICogYC5iYXNlUGF0aCgpYCBhbGxvd3MgYmFzZSBwYXRocyB0byBiZSBzcGVjaWZpZWQuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGNvbnN0IGFwaSA9IG5ldyBIb25vKCkuYmFzZVBhdGgoJy9hcGknKVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yb3V0aW5nI2Jhc2UtcGF0aFxuICAgKi9cbiAgYmFzZVBhdGg8U3ViUGF0aCBleHRlbmRzIHN0cmluZz4ocGF0aDogU3ViUGF0aCk6IEhvbm88RSwgUywgTWVyZ2VQYXRoPEJhc2VQYXRoLCBTdWJQYXRoPj4ge1xuICAgIGNvbnN0IHN1YkFwcCA9IHRoaXMuY2xvbmUoKVxuICAgIHN1YkFwcC5fYmFzZVBhdGggPSBtZXJnZVBhdGgodGhpcy5fYmFzZVBhdGgsIHBhdGgpXG4gICAgcmV0dXJuIHN1YkFwcFxuICB9XG5cbiAgLyoqXG4gICAqIGAub25FcnJvcigpYCBoYW5kbGVzIGFuIGVycm9yIGFuZCByZXR1cm5zIGEgY3VzdG9taXplZCBSZXNwb25zZS5cbiAgICogYGBgdHNcbiAgICogYXBwLm9uRXJyb3IoKGVyciwgYykgPT4ge1xuICAgKiAgIGNvbnNvbGUuZXJyb3IoYCR7ZXJyfWApXG4gICAqICAgcmV0dXJuIGMudGV4dCgnQ3VzdG9tIEVycm9yIE1lc3NhZ2UnLCA1MDApXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKi9cbiAgb25FcnJvciA9IChoYW5kbGVyOiBFcnJvckhhbmRsZXI8RT4pOiBIb25vPEUsIFMsIEJhc2VQYXRoPiA9PiB7XG4gICAgdGhpcy5lcnJvckhhbmRsZXIgPSBoYW5kbGVyXG4gICAgcmV0dXJuIHRoaXNcbiAgfVxuXG4gIC8qKlxuICAgKiBgLm5vdEZvdW5kKClgIGFsbG93cyB5b3UgdG8gY3VzdG9taXplIGEgTm90IEZvdW5kIFJlc3BvbnNlLlxuICAgKiBgYGB0c1xuICAgKiBhcHAubm90Rm91bmQoKGMpID0+IHtcbiAgICogICByZXR1cm4gYy50ZXh0KCdDdXN0b20gNDA0IE1lc3NhZ2UnLCA0MDQpXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2hvbm8jbm90LWZvdW5kXG4gICAqL1xuICBub3RGb3VuZCA9IChoYW5kbGVyOiBOb3RGb3VuZEhhbmRsZXI8RT4pOiBIb25vPEUsIFMsIEJhc2VQYXRoPiA9PiB7XG4gICAgdGhpcy5ub3RGb3VuZEhhbmRsZXIgPSBoYW5kbGVyXG4gICAgcmV0dXJuIHRoaXNcbiAgfVxuXG4gIG1vdW50KFxuICAgIHBhdGg6IHN0cmluZyxcbiAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgIGFwcGxpY2F0aW9uSGFuZGxlcjogKHJlcXVlc3Q6IFJlcXVlc3QsIC4uLmFyZ3M6IGFueSkgPT4gUmVzcG9uc2UgfCBQcm9taXNlPFJlc3BvbnNlPixcbiAgICBvcHRpb25IYW5kbGVyPzogKGM6IENvbnRleHQpID0+IHVua25vd25cbiAgKTogSG9ubzxFLCBTLCBCYXNlUGF0aD4ge1xuICAgIGNvbnN0IG1lcmdlZFBhdGggPSBtZXJnZVBhdGgodGhpcy5fYmFzZVBhdGgsIHBhdGgpXG4gICAgY29uc3QgcGF0aFByZWZpeExlbmd0aCA9IG1lcmdlZFBhdGggPT09ICcvJyA/IDAgOiBtZXJnZWRQYXRoLmxlbmd0aFxuXG4gICAgY29uc3QgaGFuZGxlcjogTWlkZGxld2FyZUhhbmRsZXIgPSBhc3luYyAoYywgbmV4dCkgPT4ge1xuICAgICAgbGV0IGV4ZWN1dGlvbkNvbnRleHQ6IEV4ZWN1dGlvbkNvbnRleHQgfCB1bmRlZmluZWQgPSB1bmRlZmluZWRcbiAgICAgIHRyeSB7XG4gICAgICAgIGV4ZWN1dGlvbkNvbnRleHQgPSBjLmV4ZWN1dGlvbkN0eFxuICAgICAgfSBjYXRjaCB7fSAvLyBEbyBub3RoaW5nXG4gICAgICBjb25zdCBvcHRpb25zID0gb3B0aW9uSGFuZGxlciA/IG9wdGlvbkhhbmRsZXIoYykgOiBbYy5lbnYsIGV4ZWN1dGlvbkNvbnRleHRdXG4gICAgICBjb25zdCBvcHRpb25zQXJyYXkgPSBBcnJheS5pc0FycmF5KG9wdGlvbnMpID8gb3B0aW9ucyA6IFtvcHRpb25zXVxuXG4gICAgICBjb25zdCBxdWVyeVN0cmluZ3MgPSBnZXRRdWVyeVN0cmluZ3MoYy5yZXEudXJsKVxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgYXBwbGljYXRpb25IYW5kbGVyKFxuICAgICAgICBuZXcgUmVxdWVzdChcbiAgICAgICAgICBuZXcgVVJMKChjLnJlcS5wYXRoLnNsaWNlKHBhdGhQcmVmaXhMZW5ndGgpIHx8ICcvJykgKyBxdWVyeVN0cmluZ3MsIGMucmVxLnVybCksXG4gICAgICAgICAgYy5yZXEucmF3XG4gICAgICAgICksXG4gICAgICAgIC4uLm9wdGlvbnNBcnJheVxuICAgICAgKVxuXG4gICAgICBpZiAocmVzKSB7XG4gICAgICAgIHJldHVybiByZXNcbiAgICAgIH1cblxuICAgICAgYXdhaXQgbmV4dCgpXG4gICAgfVxuICAgIHRoaXMuYWRkUm91dGUoTUVUSE9EX05BTUVfQUxMLCBtZXJnZVBhdGgocGF0aCwgJyonKSwgaGFuZGxlcilcbiAgICByZXR1cm4gdGhpc1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRSb3V0ZShtZXRob2Q6IHN0cmluZywgcGF0aDogc3RyaW5nLCBoYW5kbGVyOiBIKSB7XG4gICAgbWV0aG9kID0gbWV0aG9kLnRvVXBwZXJDYXNlKClcbiAgICBwYXRoID0gbWVyZ2VQYXRoKHRoaXMuX2Jhc2VQYXRoLCBwYXRoKVxuICAgIGNvbnN0IHI6IFJvdXRlclJvdXRlID0geyBwYXRoOiBwYXRoLCBtZXRob2Q6IG1ldGhvZCwgaGFuZGxlcjogaGFuZGxlciB9XG4gICAgdGhpcy5yb3V0ZXIuYWRkKG1ldGhvZCwgcGF0aCwgW2hhbmRsZXIsIHJdKVxuICAgIHRoaXMucm91dGVzLnB1c2gocilcbiAgfVxuXG4gIHByaXZhdGUgbWF0Y2hSb3V0ZShtZXRob2Q6IHN0cmluZywgcGF0aDogc3RyaW5nKSB7XG4gICAgcmV0dXJuIHRoaXMucm91dGVyLm1hdGNoKG1ldGhvZCwgcGF0aClcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlRXJyb3IoZXJyOiB1bmtub3duLCBjOiBDb250ZXh0PEU+KSB7XG4gICAgaWYgKGVyciBpbnN0YW5jZW9mIEVycm9yKSB7XG4gICAgICByZXR1cm4gdGhpcy5lcnJvckhhbmRsZXIoZXJyLCBjKVxuICAgIH1cbiAgICB0aHJvdyBlcnJcbiAgfVxuXG4gIHByaXZhdGUgZGlzcGF0Y2goXG4gICAgcmVxdWVzdDogUmVxdWVzdCxcbiAgICBleGVjdXRpb25DdHg6IEV4ZWN1dGlvbkNvbnRleHQgfCBGZXRjaEV2ZW50TGlrZSB8IHVuZGVmaW5lZCxcbiAgICBlbnY6IEVbJ0JpbmRpbmdzJ10sXG4gICAgbWV0aG9kOiBzdHJpbmdcbiAgKTogUmVzcG9uc2UgfCBQcm9taXNlPFJlc3BvbnNlPiB7XG4gICAgLy8gSGFuZGxlIEhFQUQgbWV0aG9kXG4gICAgaWYgKG1ldGhvZCA9PT0gJ0hFQUQnKSB7XG4gICAgICByZXR1cm4gKGFzeW5jICgpID0+XG4gICAgICAgIG5ldyBSZXNwb25zZShudWxsLCBhd2FpdCB0aGlzLmRpc3BhdGNoKHJlcXVlc3QsIGV4ZWN1dGlvbkN0eCwgZW52LCAnR0VUJykpKSgpXG4gICAgfVxuXG4gICAgY29uc3QgcGF0aCA9IHRoaXMuZ2V0UGF0aChyZXF1ZXN0LCB7IGVudiB9KVxuICAgIGNvbnN0IG1hdGNoUmVzdWx0ID0gdGhpcy5tYXRjaFJvdXRlKG1ldGhvZCwgcGF0aClcblxuICAgIGNvbnN0IGMgPSBuZXcgQ29udGV4dChuZXcgSG9ub1JlcXVlc3QocmVxdWVzdCwgcGF0aCwgbWF0Y2hSZXN1bHQpLCB7XG4gICAgICBlbnYsXG4gICAgICBleGVjdXRpb25DdHgsXG4gICAgICBub3RGb3VuZEhhbmRsZXI6IHRoaXMubm90Rm91bmRIYW5kbGVyLFxuICAgIH0pXG5cbiAgICAvLyBEbyBub3QgYGNvbXBvc2VgIGlmIGl0IGhhcyBvbmx5IG9uZSBoYW5kbGVyXG4gICAgaWYgKG1hdGNoUmVzdWx0WzBdLmxlbmd0aCA9PT0gMSkge1xuICAgICAgbGV0IHJlczogUmV0dXJuVHlwZTxIPlxuICAgICAgdHJ5IHtcbiAgICAgICAgcmVzID0gbWF0Y2hSZXN1bHRbMF1bMF1bMF1bMF0oYywgYXN5bmMgKCkgPT4ge1xuICAgICAgICAgIGMucmVzID0gYXdhaXQgdGhpcy5ub3RGb3VuZEhhbmRsZXIoYylcbiAgICAgICAgfSlcbiAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICByZXR1cm4gdGhpcy5oYW5kbGVFcnJvcihlcnIsIGMpXG4gICAgICB9XG5cbiAgICAgIHJldHVybiByZXMgaW5zdGFuY2VvZiBQcm9taXNlXG4gICAgICAgID8gcmVzXG4gICAgICAgICAgICAudGhlbihcbiAgICAgICAgICAgICAgKHJlc29sdmVkOiBSZXNwb25zZSB8IHVuZGVmaW5lZCkgPT5cbiAgICAgICAgICAgICAgICByZXNvbHZlZCB8fCAoYy5maW5hbGl6ZWQgPyBjLnJlcyA6IHRoaXMubm90Rm91bmRIYW5kbGVyKGMpKVxuICAgICAgICAgICAgKVxuICAgICAgICAgICAgLmNhdGNoKChlcnI6IEVycm9yKSA9PiB0aGlzLmhhbmRsZUVycm9yKGVyciwgYykpXG4gICAgICAgIDogcmVzXG4gICAgfVxuXG4gICAgY29uc3QgY29tcG9zZWQgPSBjb21wb3NlPENvbnRleHQ+KG1hdGNoUmVzdWx0WzBdLCB0aGlzLmVycm9ySGFuZGxlciwgdGhpcy5ub3RGb3VuZEhhbmRsZXIpXG5cbiAgICByZXR1cm4gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IGNvbnRleHQgPSBhd2FpdCBjb21wb3NlZChjKVxuICAgICAgICBpZiAoIWNvbnRleHQuZmluYWxpemVkKSB7XG4gICAgICAgICAgdGhyb3cgbmV3IEVycm9yKFxuICAgICAgICAgICAgJ0NvbnRleHQgaXMgbm90IGZpbmFsaXplZC4gWW91IG1heSBmb3JnZXQgcmV0dXJuaW5nIFJlc3BvbnNlIG9iamVjdCBvciBgYXdhaXQgbmV4dCgpYCdcbiAgICAgICAgICApXG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gY29udGV4dC5yZXNcbiAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICByZXR1cm4gdGhpcy5oYW5kbGVFcnJvcihlcnIsIGMpXG4gICAgICB9XG4gICAgfSkoKVxuICB9XG5cbiAgLyoqXG4gICAqIGAuZmV0Y2goKWAgd2lsbCBiZSBlbnRyeSBwb2ludCBvZiB5b3VyIGFwcC5cbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9ob25vI2ZldGNoXG4gICAqL1xuICBmZXRjaDogKFxuICAgIHJlcXVlc3Q6IFJlcXVlc3QsXG4gICAgRW52PzogRVsnQmluZGluZ3MnXSB8IHt9LFxuICAgIGV4ZWN1dGlvbkN0eD86IEV4ZWN1dGlvbkNvbnRleHRcbiAgKSA9PiBSZXNwb25zZSB8IFByb21pc2U8UmVzcG9uc2U+ID0gKHJlcXVlc3QsIC4uLnJlc3QpID0+IHtcbiAgICByZXR1cm4gdGhpcy5kaXNwYXRjaChyZXF1ZXN0LCByZXN0WzFdLCByZXN0WzBdLCByZXF1ZXN0Lm1ldGhvZClcbiAgfVxuXG4gIC8qKlxuICAgKiBgLnJlcXVlc3QoKWAgaXMgYSB1c2VmdWwgbWV0aG9kIGZvciB0ZXN0aW5nLlxuICAgKiBZb3UgY2FuIHBhc3MgYSBVUkwgb3IgcGF0aG5hbWUgdG8gc2VuZCBhIEdFVCByZXF1ZXN0LlxuICAgKiBhcHAgd2lsbCByZXR1cm4gYSBSZXNwb25zZSBvYmplY3QuXG4gICAqIGBgYHRzXG4gICAqIHRlc3QoJ0dFVCAvaGVsbG8gaXMgb2snLCBhc3luYyAoKSA9PiB7XG4gICAqICAgY29uc3QgcmVzID0gYXdhaXQgYXBwLnJlcXVlc3QoJy9oZWxsbycpXG4gICAqICAgZXhwZWN0KHJlcy5zdGF0dXMpLnRvQmUoMjAwKVxuICAgKiB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9ob25vI3JlcXVlc3RcbiAgICovXG4gIHJlcXVlc3QgPSAoXG4gICAgaW5wdXQ6IFJlcXVlc3RJbmZvIHwgVVJMLFxuICAgIHJlcXVlc3RJbml0PzogUmVxdWVzdEluaXQsXG4gICAgRW52PzogRVsnQmluZGluZ3MnXSB8IHt9LFxuICAgIGV4ZWN1dGlvbkN0eD86IEV4ZWN1dGlvbkNvbnRleHRcbiAgKTogUmVzcG9uc2UgfCBQcm9taXNlPFJlc3BvbnNlPiA9PiB7XG4gICAgaWYgKGlucHV0IGluc3RhbmNlb2YgUmVxdWVzdCkge1xuICAgICAgaWYgKHJlcXVlc3RJbml0ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgaW5wdXQgPSBuZXcgUmVxdWVzdChpbnB1dCwgcmVxdWVzdEluaXQpXG4gICAgICB9XG4gICAgICByZXR1cm4gdGhpcy5mZXRjaChpbnB1dCwgRW52LCBleGVjdXRpb25DdHgpXG4gICAgfVxuICAgIGlucHV0ID0gaW5wdXQudG9TdHJpbmcoKVxuICAgIGNvbnN0IHBhdGggPSAvXmh0dHBzPzpcXC9cXC8vLnRlc3QoaW5wdXQpID8gaW5wdXQgOiBgaHR0cDovL2xvY2FsaG9zdCR7bWVyZ2VQYXRoKCcvJywgaW5wdXQpfWBcbiAgICBjb25zdCByZXEgPSBuZXcgUmVxdWVzdChwYXRoLCByZXF1ZXN0SW5pdClcbiAgICByZXR1cm4gdGhpcy5mZXRjaChyZXEsIEVudiwgZXhlY3V0aW9uQ3R4KVxuICB9XG5cbiAgLyoqXG4gICAqIGAuZmlyZSgpYCBhdXRvbWF0aWNhbGx5IGFkZHMgYSBnbG9iYWwgZmV0Y2ggZXZlbnQgbGlzdGVuZXIuXG4gICAqIFRoaXMgY2FuIGJlIHVzZWZ1bCBmb3IgZW52aXJvbm1lbnRzIHRoYXQgYWRoZXJlIHRvIHRoZSBTZXJ2aWNlIFdvcmtlciBBUEksIHN1Y2ggYXMgbm9uLUVTIG1vZHVsZSBDbG91ZGZsYXJlIFdvcmtlcnMuXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvaG9ubyNmaXJlXG4gICAqIEBzZWUgaHR0cHM6Ly9kZXZlbG9wZXIubW96aWxsYS5vcmcvZW4tVVMvZG9jcy9XZWIvQVBJL1NlcnZpY2VfV29ya2VyX0FQSVxuICAgKiBAc2VlIGh0dHBzOi8vZGV2ZWxvcGVycy5jbG91ZGZsYXJlLmNvbS93b3JrZXJzL3JlZmVyZW5jZS9taWdyYXRlLXRvLW1vZHVsZS13b3JrZXJzL1xuICAgKi9cbiAgZmlyZSA9ICgpID0+IHtcbiAgICAvLyBAdHMtZXhwZWN0LWVycm9yIGBldmVudGAgaXMgbm90IHRoZSB0eXBlIGV4cGVjdGVkIGJ5IGFkZEV2ZW50TGlzdGVuZXJcbiAgICBhZGRFdmVudExpc3RlbmVyKCdmZXRjaCcsIChldmVudDogRmV0Y2hFdmVudExpa2UpOiB2b2lkID0+IHtcbiAgICAgIGV2ZW50LnJlc3BvbmRXaXRoKHRoaXMuZGlzcGF0Y2goZXZlbnQucmVxdWVzdCwgZXZlbnQsIHVuZGVmaW5lZCwgZXZlbnQucmVxdWVzdC5tZXRob2QpKVxuICAgIH0pXG4gIH1cbn1cblxuZXhwb3J0IHsgSG9ubyBhcyBIb25vQmFzZSB9XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsU0FBUyxPQUFPLFFBQVEsZUFBYztBQUN0QyxTQUFTLE9BQU8sUUFBUSxlQUFjO0FBRXRDLFNBQVMsYUFBYSxRQUFRLHNCQUFxQjtBQUNuRCxTQUFTLFdBQVcsUUFBUSxlQUFjO0FBRTFDLFNBQVMsZUFBZSxFQUFFLHlCQUF5QixFQUFFLE9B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