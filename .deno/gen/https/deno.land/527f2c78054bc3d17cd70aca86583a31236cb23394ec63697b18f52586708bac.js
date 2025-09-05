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
   */ fetch = (request, Env, executionCtx)=>{
    return this.dispatch(request, executionCtx, Env, request.method);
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvaG9uby1iYXNlLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGNvbXBvc2UgfSBmcm9tICcuL2NvbXBvc2UudHMnXG5pbXBvcnQgeyBDb250ZXh0IH0gZnJvbSAnLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHR5cGUgeyBFeGVjdXRpb25Db250ZXh0IH0gZnJvbSAnLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHsgSFRUUEV4Y2VwdGlvbiB9IGZyb20gJy4vaHR0cC1leGNlcHRpb24udHMnXG5pbXBvcnQgeyBIb25vUmVxdWVzdCB9IGZyb20gJy4vcmVxdWVzdC50cydcbmltcG9ydCB0eXBlIHsgUm91dGVyIH0gZnJvbSAnLi9yb3V0ZXIudHMnXG5pbXBvcnQgeyBNRVRIT0RfTkFNRV9BTEwsIE1FVEhPRF9OQU1FX0FMTF9MT1dFUkNBU0UsIE1FVEhPRFMgfSBmcm9tICcuL3JvdXRlci50cydcbmltcG9ydCB0eXBlIHtcbiAgRW52LFxuICBFcnJvckhhbmRsZXIsXG4gIEgsXG4gIEhhbmRsZXJJbnRlcmZhY2UsXG4gIE1pZGRsZXdhcmVIYW5kbGVyLFxuICBNaWRkbGV3YXJlSGFuZGxlckludGVyZmFjZSxcbiAgTmV4dCxcbiAgTm90Rm91bmRIYW5kbGVyLFxuICBPbkhhbmRsZXJJbnRlcmZhY2UsXG4gIE1lcmdlUGF0aCxcbiAgTWVyZ2VTY2hlbWFQYXRoLFxuICBGZXRjaEV2ZW50TGlrZSxcbiAgU2NoZW1hLFxuICBSb3V0ZXJSb3V0ZSxcbn0gZnJvbSAnLi90eXBlcy50cydcbmltcG9ydCB7IGdldFBhdGgsIGdldFBhdGhOb1N0cmljdCwgZ2V0UXVlcnlTdHJpbmdzLCBtZXJnZVBhdGggfSBmcm9tICcuL3V0aWxzL3VybC50cydcblxuZXhwb3J0IGNvbnN0IENPTVBPU0VEX0hBTkRMRVIgPSBTeW1ib2woJ2NvbXBvc2VkSGFuZGxlcicpXG5cbnR5cGUgTWV0aG9kcyA9ICh0eXBlb2YgTUVUSE9EUylbbnVtYmVyXSB8IHR5cGVvZiBNRVRIT0RfTkFNRV9BTExfTE9XRVJDQVNFXG5cbmZ1bmN0aW9uIGRlZmluZUR5bmFtaWNDbGFzcygpOiB7XG4gIG5ldyA8RSBleHRlbmRzIEVudiA9IEVudiwgUyBleHRlbmRzIFNjaGVtYSA9IHt9LCBCYXNlUGF0aCBleHRlbmRzIHN0cmluZyA9ICcvJz4oKToge1xuICAgIFtNIGluIE1ldGhvZHNdOiBIYW5kbGVySW50ZXJmYWNlPEUsIE0sIFMsIEJhc2VQYXRoPlxuICB9ICYge1xuICAgIG9uOiBPbkhhbmRsZXJJbnRlcmZhY2U8RSwgUywgQmFzZVBhdGg+XG4gIH0gJiB7XG4gICAgdXNlOiBNaWRkbGV3YXJlSGFuZGxlckludGVyZmFjZTxFLCBTLCBCYXNlUGF0aD5cbiAgfVxufSB7XG4gIHJldHVybiBjbGFzcyB7fSBhcyBuZXZlclxufVxuXG5jb25zdCBub3RGb3VuZEhhbmRsZXIgPSAoYzogQ29udGV4dCkgPT4ge1xuICByZXR1cm4gYy50ZXh0KCc0MDQgTm90IEZvdW5kJywgNDA0KVxufVxuXG5jb25zdCBlcnJvckhhbmRsZXIgPSAoZXJyOiBFcnJvciwgYzogQ29udGV4dCkgPT4ge1xuICBpZiAoZXJyIGluc3RhbmNlb2YgSFRUUEV4Y2VwdGlvbikge1xuICAgIHJldHVybiBlcnIuZ2V0UmVzcG9uc2UoKVxuICB9XG4gIGNvbnNvbGUuZXJyb3IoZXJyKVxuICByZXR1cm4gYy50ZXh0KCdJbnRlcm5hbCBTZXJ2ZXIgRXJyb3InLCA1MDApXG59XG5cbnR5cGUgR2V0UGF0aDxFIGV4dGVuZHMgRW52PiA9IChyZXF1ZXN0OiBSZXF1ZXN0LCBvcHRpb25zPzogeyBlbnY/OiBFWydCaW5kaW5ncyddIH0pID0+IHN0cmluZ1xuXG5leHBvcnQgdHlwZSBIb25vT3B0aW9uczxFIGV4dGVuZHMgRW52PiA9IHtcbiAgLyoqXG4gICAqIGBzdHJpY3RgIG9wdGlvbiBzcGVjaWZpZXMgd2hldGhlciB0byBkaXN0aW5ndWlzaCB3aGV0aGVyIHRoZSBsYXN0IHBhdGggaXMgYSBkaXJlY3Rvcnkgb3Igbm90LlxuICAgKiBAZGVmYXVsdCB0cnVlXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvaG9ubyNzdHJpY3QtbW9kZVxuICAgKi9cbiAgc3RyaWN0PzogYm9vbGVhblxuICAvKipcbiAgICogYHJvdXRlcmAgb3B0aW9uIHNwZWNpZmljZXMgd2hpY2ggcm91dGVyIHRvIHVzZS5cbiAgICogYGBgdHNcbiAgICogY29uc3QgYXBwID0gbmV3IEhvbm8oeyByb3V0ZXI6IG5ldyBSZWdFeHBSb3V0ZXIoKSB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9ob25vI3JvdXRlci1vcHRpb25cbiAgICovXG4gIHJvdXRlcj86IFJvdXRlcjxbSCwgUm91dGVyUm91dGVdPlxuICAvKipcbiAgICogYGdldFBhdGhgIGNhbiBoYW5kbGUgdGhlIGhvc3QgaGVhZGVyIHZhbHVlLlxuICAgKiBAZXhhbXBsZVxuICAgKiBgYGB0c1xuICAgKiBjb25zdCBhcHAgPSBuZXcgSG9ubyh7XG4gICAqICBnZXRQYXRoOiAocmVxKSA9PlxuICAgKiAgICcvJyArIHJlcS5oZWFkZXJzLmdldCgnaG9zdCcpICsgcmVxLnVybC5yZXBsYWNlKC9eaHR0cHM/OlxcL1xcL1teL10rKFxcL1teP10qKS8sICckMScpLFxuICAgKiB9KVxuICAgKlxuICAgKiBhcHAuZ2V0KCcvd3d3MS5leGFtcGxlLmNvbS9oZWxsbycsICgpID0+IGMudGV4dCgnaGVsbG8gd3d3MScpKVxuICAgKlxuICAgKiAvLyBBIGZvbGxvd2luZyByZXF1ZXN0IHdpbGwgbWF0Y2ggdGhlIHJvdXRlOlxuICAgKiAvLyBuZXcgUmVxdWVzdCgnaHR0cDovL3d3dzEuZXhhbXBsZS5jb20vaGVsbG8nLCB7XG4gICAqIC8vICBoZWFkZXJzOiB7IGhvc3Q6ICd3d3cxLmV4YW1wbGUuY29tJyB9LFxuICAgKiAvLyB9KVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yb3V0aW5nI3JvdXRpbmctd2l0aC1ob3N0LWhlYWRlci12YWx1ZVxuICAgKi9cbiAgZ2V0UGF0aD86IEdldFBhdGg8RT5cbn1cblxuY2xhc3MgSG9ubzxcbiAgRSBleHRlbmRzIEVudiA9IEVudixcbiAgUyBleHRlbmRzIFNjaGVtYSA9IHt9LFxuICBCYXNlUGF0aCBleHRlbmRzIHN0cmluZyA9ICcvJ1xuPiBleHRlbmRzIGRlZmluZUR5bmFtaWNDbGFzcygpPEUsIFMsIEJhc2VQYXRoPiB7XG4gIC8qXG4gICAgVGhpcyBjbGFzcyBpcyBsaWtlIGFuIGFic3RyYWN0IGNsYXNzIGFuZCBkb2VzIG5vdCBoYXZlIGEgcm91dGVyLlxuICAgIFRvIHVzZSBpdCwgaW5oZXJpdCB0aGUgY2xhc3MgYW5kIGltcGxlbWVudCByb3V0ZXIgaW4gdGhlIGNvbnN0cnVjdG9yLlxuICAqL1xuICByb3V0ZXIhOiBSb3V0ZXI8W0gsIFJvdXRlclJvdXRlXT5cbiAgcmVhZG9ubHkgZ2V0UGF0aDogR2V0UGF0aDxFPlxuICAvLyBDYW5ub3QgdXNlIGAjYCBiZWNhdXNlIGl0IHJlcXVpcmVzIHZpc2liaWxpdHkgYXQgSmF2YVNjcmlwdCBydW50aW1lLlxuICBwcml2YXRlIF9iYXNlUGF0aDogc3RyaW5nID0gJy8nXG4gICNwYXRoOiBzdHJpbmcgPSAnLydcblxuICByb3V0ZXM6IFJvdXRlclJvdXRlW10gPSBbXVxuXG4gIGNvbnN0cnVjdG9yKG9wdGlvbnM6IEhvbm9PcHRpb25zPEU+ID0ge30pIHtcbiAgICBzdXBlcigpXG5cbiAgICAvLyBJbXBsZW1lbnRhdGlvbiBvZiBhcHAuZ2V0KC4uLmhhbmRsZXJzW10pIG9yIGFwcC5nZXQocGF0aCwgLi4uaGFuZGxlcnNbXSlcbiAgICBjb25zdCBhbGxNZXRob2RzID0gWy4uLk1FVEhPRFMsIE1FVEhPRF9OQU1FX0FMTF9MT1dFUkNBU0VdXG4gICAgYWxsTWV0aG9kcy5mb3JFYWNoKChtZXRob2QpID0+IHtcbiAgICAgIHRoaXNbbWV0aG9kXSA9IChhcmdzMTogc3RyaW5nIHwgSCwgLi4uYXJnczogSFtdKSA9PiB7XG4gICAgICAgIGlmICh0eXBlb2YgYXJnczEgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgdGhpcy4jcGF0aCA9IGFyZ3MxXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5hZGRSb3V0ZShtZXRob2QsIHRoaXMuI3BhdGgsIGFyZ3MxKVxuICAgICAgICB9XG4gICAgICAgIGFyZ3MuZm9yRWFjaCgoaGFuZGxlcikgPT4ge1xuICAgICAgICAgIGlmICh0eXBlb2YgaGFuZGxlciAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHRoaXMuYWRkUm91dGUobWV0aG9kLCB0aGlzLiNwYXRoLCBoYW5kbGVyKVxuICAgICAgICAgIH1cbiAgICAgICAgfSlcbiAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICAgICAgcmV0dXJuIHRoaXMgYXMgYW55XG4gICAgICB9XG4gICAgfSlcblxuICAgIC8vIEltcGxlbWVudGF0aW9uIG9mIGFwcC5vbihtZXRob2QsIHBhdGgsIC4uLmhhbmRsZXJzW10pXG4gICAgdGhpcy5vbiA9IChtZXRob2Q6IHN0cmluZyB8IHN0cmluZ1tdLCBwYXRoOiBzdHJpbmcgfCBzdHJpbmdbXSwgLi4uaGFuZGxlcnM6IEhbXSkgPT4ge1xuICAgICAgaWYgKCFtZXRob2QpIHtcbiAgICAgICAgcmV0dXJuIHRoaXNcbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3QgcCBvZiBbcGF0aF0uZmxhdCgpKSB7XG4gICAgICAgIHRoaXMuI3BhdGggPSBwXG4gICAgICAgIGZvciAoY29uc3QgbSBvZiBbbWV0aG9kXS5mbGF0KCkpIHtcbiAgICAgICAgICBoYW5kbGVycy5tYXAoKGhhbmRsZXIpID0+IHtcbiAgICAgICAgICAgIHRoaXMuYWRkUm91dGUobS50b1VwcGVyQ2FzZSgpLCB0aGlzLiNwYXRoLCBoYW5kbGVyKVxuICAgICAgICAgIH0pXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICByZXR1cm4gdGhpcyBhcyBhbnlcbiAgICB9XG5cbiAgICAvLyBJbXBsZW1lbnRhdGlvbiBvZiBhcHAudXNlKC4uLmhhbmRsZXJzW10pIG9yIGFwcC51c2UocGF0aCwgLi4uaGFuZGxlcnNbXSlcbiAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgIHRoaXMudXNlID0gKGFyZzE6IHN0cmluZyB8IE1pZGRsZXdhcmVIYW5kbGVyPGFueT4sIC4uLmhhbmRsZXJzOiBNaWRkbGV3YXJlSGFuZGxlcjxhbnk+W10pID0+IHtcbiAgICAgIGlmICh0eXBlb2YgYXJnMSA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgdGhpcy4jcGF0aCA9IGFyZzFcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuI3BhdGggPSAnKidcbiAgICAgICAgaGFuZGxlcnMudW5zaGlmdChhcmcxKVxuICAgICAgfVxuICAgICAgaGFuZGxlcnMuZm9yRWFjaCgoaGFuZGxlcikgPT4ge1xuICAgICAgICB0aGlzLmFkZFJvdXRlKE1FVEhPRF9OQU1FX0FMTCwgdGhpcy4jcGF0aCwgaGFuZGxlcilcbiAgICAgIH0pXG4gICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgcmV0dXJuIHRoaXMgYXMgYW55XG4gICAgfVxuXG4gICAgY29uc3Qgc3RyaWN0ID0gb3B0aW9ucy5zdHJpY3QgPz8gdHJ1ZVxuICAgIGRlbGV0ZSBvcHRpb25zLnN0cmljdFxuICAgIE9iamVjdC5hc3NpZ24odGhpcywgb3B0aW9ucylcbiAgICB0aGlzLmdldFBhdGggPSBzdHJpY3QgPyBvcHRpb25zLmdldFBhdGggPz8gZ2V0UGF0aCA6IGdldFBhdGhOb1N0cmljdFxuICB9XG5cbiAgcHJpdmF0ZSBjbG9uZSgpOiBIb25vPEUsIFMsIEJhc2VQYXRoPiB7XG4gICAgY29uc3QgY2xvbmUgPSBuZXcgSG9ubzxFLCBTLCBCYXNlUGF0aD4oe1xuICAgICAgcm91dGVyOiB0aGlzLnJvdXRlcixcbiAgICAgIGdldFBhdGg6IHRoaXMuZ2V0UGF0aCxcbiAgICB9KVxuICAgIGNsb25lLnJvdXRlcyA9IHRoaXMucm91dGVzXG4gICAgcmV0dXJuIGNsb25lXG4gIH1cblxuICBwcml2YXRlIG5vdEZvdW5kSGFuZGxlcjogTm90Rm91bmRIYW5kbGVyID0gbm90Rm91bmRIYW5kbGVyXG4gIHByaXZhdGUgZXJyb3JIYW5kbGVyOiBFcnJvckhhbmRsZXIgPSBlcnJvckhhbmRsZXJcblxuICByb3V0ZTxcbiAgICBTdWJQYXRoIGV4dGVuZHMgc3RyaW5nLFxuICAgIFN1YkVudiBleHRlbmRzIEVudixcbiAgICBTdWJTY2hlbWEgZXh0ZW5kcyBTY2hlbWEsXG4gICAgU3ViQmFzZVBhdGggZXh0ZW5kcyBzdHJpbmdcbiAgPihcbiAgICBwYXRoOiBTdWJQYXRoLFxuICAgIGFwcD86IEhvbm88U3ViRW52LCBTdWJTY2hlbWEsIFN1YkJhc2VQYXRoPlxuICApOiBIb25vPEUsIE1lcmdlU2NoZW1hUGF0aDxTdWJTY2hlbWEsIE1lcmdlUGF0aDxCYXNlUGF0aCwgU3ViUGF0aD4+ICYgUywgQmFzZVBhdGg+IHtcbiAgICBjb25zdCBzdWJBcHAgPSB0aGlzLmJhc2VQYXRoKHBhdGgpXG5cbiAgICBpZiAoIWFwcCkge1xuICAgICAgcmV0dXJuIHN1YkFwcFxuICAgIH1cblxuICAgIGFwcC5yb3V0ZXMubWFwKChyKSA9PiB7XG4gICAgICBsZXQgaGFuZGxlclxuICAgICAgaWYgKGFwcC5lcnJvckhhbmRsZXIgPT09IGVycm9ySGFuZGxlcikge1xuICAgICAgICBoYW5kbGVyID0gci5oYW5kbGVyXG4gICAgICB9IGVsc2Uge1xuICAgICAgICBoYW5kbGVyID0gYXN5bmMgKGM6IENvbnRleHQsIG5leHQ6IE5leHQpID0+XG4gICAgICAgICAgKGF3YWl0IGNvbXBvc2U8Q29udGV4dD4oW10sIGFwcC5lcnJvckhhbmRsZXIpKGMsICgpID0+IHIuaGFuZGxlcihjLCBuZXh0KSkpLnJlc1xuICAgICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgICA7KGhhbmRsZXIgYXMgYW55KVtDT01QT1NFRF9IQU5ETEVSXSA9IHIuaGFuZGxlclxuICAgICAgfVxuXG4gICAgICBzdWJBcHAuYWRkUm91dGUoci5tZXRob2QsIHIucGF0aCwgaGFuZGxlcilcbiAgICB9KVxuICAgIHJldHVybiB0aGlzXG4gIH1cblxuICAvKipcbiAgICogYC5iYXNlUGF0aCgpYCBhbGxvd3MgYmFzZSBwYXRocyB0byBiZSBzcGVjaWZpZWQuXG4gICAqIEBleGFtcGxlXG4gICAqIGBgYHRzXG4gICAqIGNvbnN0IGFwaSA9IG5ldyBIb25vKCkuYmFzZVBhdGgoJy9hcGknKVxuICAgKiBgYGBcbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9yb3V0aW5nI2Jhc2UtcGF0aFxuICAgKi9cbiAgYmFzZVBhdGg8U3ViUGF0aCBleHRlbmRzIHN0cmluZz4ocGF0aDogU3ViUGF0aCk6IEhvbm88RSwgUywgTWVyZ2VQYXRoPEJhc2VQYXRoLCBTdWJQYXRoPj4ge1xuICAgIGNvbnN0IHN1YkFwcCA9IHRoaXMuY2xvbmUoKVxuICAgIHN1YkFwcC5fYmFzZVBhdGggPSBtZXJnZVBhdGgodGhpcy5fYmFzZVBhdGgsIHBhdGgpXG4gICAgcmV0dXJuIHN1YkFwcFxuICB9XG5cbiAgLyoqXG4gICAqIGAub25FcnJvcigpYCBoYW5kbGVzIGFuIGVycm9yIGFuZCByZXR1cm5zIGEgY3VzdG9taXplZCBSZXNwb25zZS5cbiAgICogYGBgdHNcbiAgICogYXBwLm9uRXJyb3IoKGVyciwgYykgPT4ge1xuICAgKiAgIGNvbnNvbGUuZXJyb3IoYCR7ZXJyfWApXG4gICAqICAgcmV0dXJuIGMudGV4dCgnQ3VzdG9tIEVycm9yIE1lc3NhZ2UnLCA1MDApXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKi9cbiAgb25FcnJvciA9IChoYW5kbGVyOiBFcnJvckhhbmRsZXI8RT4pID0+IHtcbiAgICB0aGlzLmVycm9ySGFuZGxlciA9IGhhbmRsZXJcbiAgICByZXR1cm4gdGhpc1xuICB9XG5cbiAgLyoqXG4gICAqIGAubm90Rm91bmQoKWAgYWxsb3dzIHlvdSB0byBjdXN0b21pemUgYSBOb3QgRm91bmQgUmVzcG9uc2UuXG4gICAqIGBgYHRzXG4gICAqIGFwcC5ub3RGb3VuZCgoYykgPT4ge1xuICAgKiAgIHJldHVybiBjLnRleHQoJ0N1c3RvbSA0MDQgTWVzc2FnZScsIDQwNClcbiAgICogfSlcbiAgICogYGBgXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvaG9ubyNub3QtZm91bmRcbiAgICovXG4gIG5vdEZvdW5kID0gKGhhbmRsZXI6IE5vdEZvdW5kSGFuZGxlcjxFPikgPT4ge1xuICAgIHRoaXMubm90Rm91bmRIYW5kbGVyID0gaGFuZGxlclxuICAgIHJldHVybiB0aGlzXG4gIH1cblxuICBtb3VudChcbiAgICBwYXRoOiBzdHJpbmcsXG4gICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICBhcHBsaWNhdGlvbkhhbmRsZXI6IChyZXF1ZXN0OiBSZXF1ZXN0LCAuLi5hcmdzOiBhbnkpID0+IFJlc3BvbnNlIHwgUHJvbWlzZTxSZXNwb25zZT4sXG4gICAgb3B0aW9uSGFuZGxlcj86IChjOiBDb250ZXh0KSA9PiB1bmtub3duXG4gICk6IEhvbm88RSwgUywgQmFzZVBhdGg+IHtcbiAgICBjb25zdCBtZXJnZWRQYXRoID0gbWVyZ2VQYXRoKHRoaXMuX2Jhc2VQYXRoLCBwYXRoKVxuICAgIGNvbnN0IHBhdGhQcmVmaXhMZW5ndGggPSBtZXJnZWRQYXRoID09PSAnLycgPyAwIDogbWVyZ2VkUGF0aC5sZW5ndGhcblxuICAgIGNvbnN0IGhhbmRsZXI6IE1pZGRsZXdhcmVIYW5kbGVyID0gYXN5bmMgKGMsIG5leHQpID0+IHtcbiAgICAgIGxldCBleGVjdXRpb25Db250ZXh0OiBFeGVjdXRpb25Db250ZXh0IHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkXG4gICAgICB0cnkge1xuICAgICAgICBleGVjdXRpb25Db250ZXh0ID0gYy5leGVjdXRpb25DdHhcbiAgICAgIH0gY2F0Y2gge30gLy8gRG8gbm90aGluZ1xuICAgICAgY29uc3Qgb3B0aW9ucyA9IG9wdGlvbkhhbmRsZXIgPyBvcHRpb25IYW5kbGVyKGMpIDogW2MuZW52LCBleGVjdXRpb25Db250ZXh0XVxuICAgICAgY29uc3Qgb3B0aW9uc0FycmF5ID0gQXJyYXkuaXNBcnJheShvcHRpb25zKSA/IG9wdGlvbnMgOiBbb3B0aW9uc11cblxuICAgICAgY29uc3QgcXVlcnlTdHJpbmdzID0gZ2V0UXVlcnlTdHJpbmdzKGMucmVxLnVybClcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGFwcGxpY2F0aW9uSGFuZGxlcihcbiAgICAgICAgbmV3IFJlcXVlc3QoXG4gICAgICAgICAgbmV3IFVSTCgoYy5yZXEucGF0aC5zbGljZShwYXRoUHJlZml4TGVuZ3RoKSB8fCAnLycpICsgcXVlcnlTdHJpbmdzLCBjLnJlcS51cmwpLFxuICAgICAgICAgIGMucmVxLnJhd1xuICAgICAgICApLFxuICAgICAgICAuLi5vcHRpb25zQXJyYXlcbiAgICAgIClcblxuICAgICAgaWYgKHJlcykge1xuICAgICAgICByZXR1cm4gcmVzXG4gICAgICB9XG5cbiAgICAgIGF3YWl0IG5leHQoKVxuICAgIH1cbiAgICB0aGlzLmFkZFJvdXRlKE1FVEhPRF9OQU1FX0FMTCwgbWVyZ2VQYXRoKHBhdGgsICcqJyksIGhhbmRsZXIpXG4gICAgcmV0dXJuIHRoaXNcbiAgfVxuXG4gIHByaXZhdGUgYWRkUm91dGUobWV0aG9kOiBzdHJpbmcsIHBhdGg6IHN0cmluZywgaGFuZGxlcjogSCkge1xuICAgIG1ldGhvZCA9IG1ldGhvZC50b1VwcGVyQ2FzZSgpXG4gICAgcGF0aCA9IG1lcmdlUGF0aCh0aGlzLl9iYXNlUGF0aCwgcGF0aClcbiAgICBjb25zdCByOiBSb3V0ZXJSb3V0ZSA9IHsgcGF0aDogcGF0aCwgbWV0aG9kOiBtZXRob2QsIGhhbmRsZXI6IGhhbmRsZXIgfVxuICAgIHRoaXMucm91dGVyLmFkZChtZXRob2QsIHBhdGgsIFtoYW5kbGVyLCByXSlcbiAgICB0aGlzLnJvdXRlcy5wdXNoKHIpXG4gIH1cblxuICBwcml2YXRlIG1hdGNoUm91dGUobWV0aG9kOiBzdHJpbmcsIHBhdGg6IHN0cmluZykge1xuICAgIHJldHVybiB0aGlzLnJvdXRlci5tYXRjaChtZXRob2QsIHBhdGgpXG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUVycm9yKGVycjogdW5rbm93biwgYzogQ29udGV4dDxFPikge1xuICAgIGlmIChlcnIgaW5zdGFuY2VvZiBFcnJvcikge1xuICAgICAgcmV0dXJuIHRoaXMuZXJyb3JIYW5kbGVyKGVyciwgYylcbiAgICB9XG4gICAgdGhyb3cgZXJyXG4gIH1cblxuICBwcml2YXRlIGRpc3BhdGNoKFxuICAgIHJlcXVlc3Q6IFJlcXVlc3QsXG4gICAgZXhlY3V0aW9uQ3R4OiBFeGVjdXRpb25Db250ZXh0IHwgRmV0Y2hFdmVudExpa2UgfCB1bmRlZmluZWQsXG4gICAgZW52OiBFWydCaW5kaW5ncyddLFxuICAgIG1ldGhvZDogc3RyaW5nXG4gICk6IFJlc3BvbnNlIHwgUHJvbWlzZTxSZXNwb25zZT4ge1xuICAgIC8vIEhhbmRsZSBIRUFEIG1ldGhvZFxuICAgIGlmIChtZXRob2QgPT09ICdIRUFEJykge1xuICAgICAgcmV0dXJuIChhc3luYyAoKSA9PlxuICAgICAgICBuZXcgUmVzcG9uc2UobnVsbCwgYXdhaXQgdGhpcy5kaXNwYXRjaChyZXF1ZXN0LCBleGVjdXRpb25DdHgsIGVudiwgJ0dFVCcpKSkoKVxuICAgIH1cblxuICAgIGNvbnN0IHBhdGggPSB0aGlzLmdldFBhdGgocmVxdWVzdCwgeyBlbnYgfSlcbiAgICBjb25zdCBtYXRjaFJlc3VsdCA9IHRoaXMubWF0Y2hSb3V0ZShtZXRob2QsIHBhdGgpXG5cbiAgICBjb25zdCBjID0gbmV3IENvbnRleHQobmV3IEhvbm9SZXF1ZXN0KHJlcXVlc3QsIHBhdGgsIG1hdGNoUmVzdWx0KSwge1xuICAgICAgZW52LFxuICAgICAgZXhlY3V0aW9uQ3R4LFxuICAgICAgbm90Rm91bmRIYW5kbGVyOiB0aGlzLm5vdEZvdW5kSGFuZGxlcixcbiAgICB9KVxuXG4gICAgLy8gRG8gbm90IGBjb21wb3NlYCBpZiBpdCBoYXMgb25seSBvbmUgaGFuZGxlclxuICAgIGlmIChtYXRjaFJlc3VsdFswXS5sZW5ndGggPT09IDEpIHtcbiAgICAgIGxldCByZXM6IFJldHVyblR5cGU8SD5cbiAgICAgIHRyeSB7XG4gICAgICAgIHJlcyA9IG1hdGNoUmVzdWx0WzBdWzBdWzBdWzBdKGMsIGFzeW5jICgpID0+IHtcbiAgICAgICAgICBjLnJlcyA9IGF3YWl0IHRoaXMubm90Rm91bmRIYW5kbGVyKGMpXG4gICAgICAgIH0pXG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuaGFuZGxlRXJyb3IoZXJyLCBjKVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gcmVzIGluc3RhbmNlb2YgUHJvbWlzZVxuICAgICAgICA/IHJlc1xuICAgICAgICAgICAgLnRoZW4oXG4gICAgICAgICAgICAgIChyZXNvbHZlZDogUmVzcG9uc2UgfCB1bmRlZmluZWQpID0+XG4gICAgICAgICAgICAgICAgcmVzb2x2ZWQgfHwgKGMuZmluYWxpemVkID8gYy5yZXMgOiB0aGlzLm5vdEZvdW5kSGFuZGxlcihjKSlcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5jYXRjaCgoZXJyOiBFcnJvcikgPT4gdGhpcy5oYW5kbGVFcnJvcihlcnIsIGMpKVxuICAgICAgICA6IHJlc1xuICAgIH1cblxuICAgIGNvbnN0IGNvbXBvc2VkID0gY29tcG9zZTxDb250ZXh0PihtYXRjaFJlc3VsdFswXSwgdGhpcy5lcnJvckhhbmRsZXIsIHRoaXMubm90Rm91bmRIYW5kbGVyKVxuXG4gICAgcmV0dXJuIChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBjb250ZXh0ID0gYXdhaXQgY29tcG9zZWQoYylcbiAgICAgICAgaWYgKCFjb250ZXh0LmZpbmFsaXplZCkge1xuICAgICAgICAgIHRocm93IG5ldyBFcnJvcihcbiAgICAgICAgICAgICdDb250ZXh0IGlzIG5vdCBmaW5hbGl6ZWQuIFlvdSBtYXkgZm9yZ2V0IHJldHVybmluZyBSZXNwb25zZSBvYmplY3Qgb3IgYGF3YWl0IG5leHQoKWAnXG4gICAgICAgICAgKVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGNvbnRleHQucmVzXG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuaGFuZGxlRXJyb3IoZXJyLCBjKVxuICAgICAgfVxuICAgIH0pKClcbiAgfVxuXG4gIC8qKlxuICAgKiBgLmZldGNoKClgIHdpbGwgYmUgZW50cnkgcG9pbnQgb2YgeW91ciBhcHAuXG4gICAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvaG9ubyNmZXRjaFxuICAgKi9cbiAgZmV0Y2ggPSAocmVxdWVzdDogUmVxdWVzdCwgRW52PzogRVsnQmluZGluZ3MnXSB8IHt9LCBleGVjdXRpb25DdHg/OiBFeGVjdXRpb25Db250ZXh0KSA9PiB7XG4gICAgcmV0dXJuIHRoaXMuZGlzcGF0Y2gocmVxdWVzdCwgZXhlY3V0aW9uQ3R4LCBFbnYsIHJlcXVlc3QubWV0aG9kKVxuICB9XG5cbiAgLyoqXG4gICAqIGAucmVxdWVzdCgpYCBpcyBhIHVzZWZ1bCBtZXRob2QgZm9yIHRlc3RpbmcuXG4gICAqIFlvdSBjYW4gcGFzcyBhIFVSTCBvciBwYXRobmFtZSB0byBzZW5kIGEgR0VUIHJlcXVlc3QuXG4gICAqIGFwcCB3aWxsIHJldHVybiBhIFJlc3BvbnNlIG9iamVjdC5cbiAgICogYGBgdHNcbiAgICogdGVzdCgnR0VUIC9oZWxsbyBpcyBvaycsIGFzeW5jICgpID0+IHtcbiAgICogICBjb25zdCByZXMgPSBhd2FpdCBhcHAucmVxdWVzdCgnL2hlbGxvJylcbiAgICogICBleHBlY3QocmVzLnN0YXR1cykudG9CZSgyMDApXG4gICAqIH0pXG4gICAqIGBgYFxuICAgKiBAc2VlIGh0dHBzOi8vaG9uby5kZXYvYXBpL2hvbm8jcmVxdWVzdFxuICAgKi9cbiAgcmVxdWVzdCA9IChcbiAgICBpbnB1dDogUmVxdWVzdEluZm8gfCBVUkwsXG4gICAgcmVxdWVzdEluaXQ/OiBSZXF1ZXN0SW5pdCxcbiAgICBFbnY/OiBFWydCaW5kaW5ncyddIHwge30sXG4gICAgZXhlY3V0aW9uQ3R4PzogRXhlY3V0aW9uQ29udGV4dFxuICApID0+IHtcbiAgICBpZiAoaW5wdXQgaW5zdGFuY2VvZiBSZXF1ZXN0KSB7XG4gICAgICBpZiAocmVxdWVzdEluaXQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICBpbnB1dCA9IG5ldyBSZXF1ZXN0KGlucHV0LCByZXF1ZXN0SW5pdClcbiAgICAgIH1cbiAgICAgIHJldHVybiB0aGlzLmZldGNoKGlucHV0LCBFbnYsIGV4ZWN1dGlvbkN0eClcbiAgICB9XG4gICAgaW5wdXQgPSBpbnB1dC50b1N0cmluZygpXG4gICAgY29uc3QgcGF0aCA9IC9eaHR0cHM/OlxcL1xcLy8udGVzdChpbnB1dCkgPyBpbnB1dCA6IGBodHRwOi8vbG9jYWxob3N0JHttZXJnZVBhdGgoJy8nLCBpbnB1dCl9YFxuICAgIGNvbnN0IHJlcSA9IG5ldyBSZXF1ZXN0KHBhdGgsIHJlcXVlc3RJbml0KVxuICAgIHJldHVybiB0aGlzLmZldGNoKHJlcSwgRW52LCBleGVjdXRpb25DdHgpXG4gIH1cblxuICAvKipcbiAgICogYC5maXJlKClgIGF1dG9tYXRpY2FsbHkgYWRkcyBhIGdsb2JhbCBmZXRjaCBldmVudCBsaXN0ZW5lci5cbiAgICogVGhpcyBjYW4gYmUgdXNlZnVsIGZvciBlbnZpcm9ubWVudHMgdGhhdCBhZGhlcmUgdG8gdGhlIFNlcnZpY2UgV29ya2VyIEFQSSwgc3VjaCBhcyBub24tRVMgbW9kdWxlIENsb3VkZmxhcmUgV29ya2Vycy5cbiAgICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9ob25vI2ZpcmVcbiAgICogQHNlZSBodHRwczovL2RldmVsb3Blci5tb3ppbGxhLm9yZy9lbi1VUy9kb2NzL1dlYi9BUEkvU2VydmljZV9Xb3JrZXJfQVBJXG4gICAqIEBzZWUgaHR0cHM6Ly9kZXZlbG9wZXJzLmNsb3VkZmxhcmUuY29tL3dvcmtlcnMvcmVmZXJlbmNlL21pZ3JhdGUtdG8tbW9kdWxlLXdvcmtlcnMvXG4gICAqL1xuICBmaXJlID0gKCkgPT4ge1xuICAgIC8vIEB0cy1leHBlY3QtZXJyb3IgYGV2ZW50YCBpcyBub3QgdGhlIHR5cGUgZXhwZWN0ZWQgYnkgYWRkRXZlbnRMaXN0ZW5lclxuICAgIGFkZEV2ZW50TGlzdGVuZXIoJ2ZldGNoJywgKGV2ZW50OiBGZXRjaEV2ZW50TGlrZSk6IHZvaWQgPT4ge1xuICAgICAgZXZlbnQucmVzcG9uZFdpdGgodGhpcy5kaXNwYXRjaChldmVudC5yZXF1ZXN0LCBldmVudCwgdW5kZWZpbmVkLCBldmVudC5yZXF1ZXN0Lm1ldGhvZCkpXG4gICAgfSlcbiAgfVxufVxuXG5leHBvcnQgeyBIb25vIGFzIEhvbm9CYXNlIH1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxTQUFTLE9BQU8sUUFBUSxlQUFjO0FBQ3RDLFNBQVMsT0FBTyxRQUFRLGVBQWM7QUFFdEMsU0FBUyxhQUFhLFFBQVEsc0JBQXFCO0FBQ25ELFNBQVMsV0FBVyxRQUFRLGVBQWM7QUFFMUMsU0FBUyxlQUFlLEVBQUUseUJBQXlCLEVBQUUsT0FBTyxRQUFRLGNBQWE7QUFpQmpGLFNBQVMsT0FBTyxFQUFFLGVBQWUsRUFBRSxlQUFlLEVBQUUsU0FBUyxRQUFRLGlCQUFnQjtBQUVyRixPQUFPLE1BQU0sbUJBQW1CLE9BQU8sbUJBQWtCO0FBSXpELFNBQVM7RUFTUCxPQUFPO0VBQU87QUFDaEI7QUFFQSxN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