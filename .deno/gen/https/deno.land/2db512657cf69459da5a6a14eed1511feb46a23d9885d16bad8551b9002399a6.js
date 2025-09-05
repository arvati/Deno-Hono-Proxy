import { serialize } from '../utils/cookie.ts';
import { deepMerge, mergePath, removeIndexString, replaceUrlParam, replaceUrlProtocol } from './utils.ts';
const createProxy = (callback, path)=>{
  const proxy = new Proxy(()=>{}, {
    get (_obj, key) {
      if (typeof key !== 'string' || key === 'then') {
        return undefined;
      }
      return createProxy(callback, [
        ...path,
        key
      ]);
    },
    apply (_1, _2, args) {
      return callback({
        path,
        args
      });
    }
  });
  return proxy;
};
class ClientRequestImpl {
  url;
  method;
  queryParams = undefined;
  pathParams = {};
  rBody;
  cType = undefined;
  constructor(url, method){
    this.url = url;
    this.method = method;
  }
  fetch = async (args, opt)=>{
    if (args) {
      if (args.query) {
        for (const [k, v] of Object.entries(args.query)){
          if (v === undefined) {
            continue;
          }
          this.queryParams ||= new URLSearchParams();
          if (Array.isArray(v)) {
            for (const v2 of v){
              this.queryParams.append(k, v2);
            }
          } else {
            this.queryParams.set(k, v);
          }
        }
      }
      if (args.form) {
        const form = new FormData();
        for (const [k, v] of Object.entries(args.form)){
          form.append(k, v);
        }
        this.rBody = form;
      }
      if (args.json) {
        this.rBody = JSON.stringify(args.json);
        this.cType = 'application/json';
      }
      if (args.param) {
        this.pathParams = args.param;
      }
    }
    let methodUpperCase = this.method.toUpperCase();
    const headerValues = {
      ...args?.header ?? {},
      ...typeof opt?.headers === 'function' ? await opt.headers() : opt?.headers ? opt.headers : {}
    };
    if (args?.cookie) {
      const cookies = [];
      for (const [key, value] of Object.entries(args.cookie)){
        cookies.push(serialize(key, value, {
          path: '/'
        }));
      }
      headerValues['Cookie'] = cookies.join(',');
    }
    if (this.cType) {
      headerValues['Content-Type'] = this.cType;
    }
    const headers = new Headers(headerValues ?? undefined);
    let url = this.url;
    url = removeIndexString(url);
    url = replaceUrlParam(url, this.pathParams);
    if (this.queryParams) {
      url = url + '?' + this.queryParams.toString();
    }
    methodUpperCase = this.method.toUpperCase();
    const setBody = !(methodUpperCase === 'GET' || methodUpperCase === 'HEAD');
    // Pass URL string to 1st arg for testing with MSW and node-fetch
    return (opt?.fetch || fetch)(url, {
      body: setBody ? this.rBody : undefined,
      method: methodUpperCase,
      headers: headers,
      ...opt?.init
    });
  };
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const hc = (baseUrl, options)=>createProxy(function proxyCallback(opts) {
    const parts = [
      ...opts.path
    ];
    // allow calling .toString() and .valueOf() on the proxy
    if (parts[parts.length - 1] === 'toString') {
      if (parts[parts.length - 2] === 'name') {
        // e.g. hc().somePath.name.toString() -> "somePath"
        return parts[parts.length - 3] || '';
      }
      // e.g. hc().somePath.toString()
      return proxyCallback.toString();
    }
    if (parts[parts.length - 1] === 'valueOf') {
      if (parts[parts.length - 2] === 'name') {
        // e.g. hc().somePath.name.valueOf() -> "somePath"
        return parts[parts.length - 3] || '';
      }
      // e.g. hc().somePath.valueOf()
      return proxyCallback;
    }
    let method = '';
    if (/^\$/.test(parts[parts.length - 1])) {
      const last = parts.pop();
      if (last) {
        method = last.replace(/^\$/, '');
      }
    }
    const path = parts.join('/');
    const url = mergePath(baseUrl, path);
    if (method === 'url') {
      if (opts.args[0] && opts.args[0].param) {
        return new URL(replaceUrlParam(url, opts.args[0].param));
      }
      return new URL(url);
    }
    if (method === 'ws') {
      const targetUrl = replaceUrlProtocol(opts.args[0] && opts.args[0].param ? replaceUrlParam(url, opts.args[0].param) : url, 'ws');
      return new WebSocket(targetUrl);
    }
    const req = new ClientRequestImpl(url, method);
    if (method) {
      options ??= {};
      const args = deepMerge(options, {
        ...opts.args[1] ?? {}
      });
      return req.fetch(opts.args[0], args);
    }
    return req;
  }, []);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjYvY2xpZW50L2NsaWVudC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IEhvbm8gfSBmcm9tICcuLi9ob25vLnRzJ1xuaW1wb3J0IHR5cGUgeyBWYWxpZGF0aW9uVGFyZ2V0cyB9IGZyb20gJy4uL3R5cGVzLnRzJ1xuaW1wb3J0IHsgc2VyaWFsaXplIH0gZnJvbSAnLi4vdXRpbHMvY29va2llLnRzJ1xuaW1wb3J0IHR5cGUgeyBVbmlvblRvSW50ZXJzZWN0aW9uIH0gZnJvbSAnLi4vdXRpbHMvdHlwZXMudHMnXG5pbXBvcnQgdHlwZSB7IENhbGxiYWNrLCBDbGllbnQsIENsaWVudFJlcXVlc3RPcHRpb25zIH0gZnJvbSAnLi90eXBlcy50cydcbmltcG9ydCB7XG4gIGRlZXBNZXJnZSxcbiAgbWVyZ2VQYXRoLFxuICByZW1vdmVJbmRleFN0cmluZyxcbiAgcmVwbGFjZVVybFBhcmFtLFxuICByZXBsYWNlVXJsUHJvdG9jb2wsXG59IGZyb20gJy4vdXRpbHMudHMnXG5cbmNvbnN0IGNyZWF0ZVByb3h5ID0gKGNhbGxiYWNrOiBDYWxsYmFjaywgcGF0aDogc3RyaW5nW10pID0+IHtcbiAgY29uc3QgcHJveHk6IHVua25vd24gPSBuZXcgUHJveHkoKCkgPT4ge30sIHtcbiAgICBnZXQoX29iaiwga2V5KSB7XG4gICAgICBpZiAodHlwZW9mIGtleSAhPT0gJ3N0cmluZycgfHwga2V5ID09PSAndGhlbicpIHtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZFxuICAgICAgfVxuICAgICAgcmV0dXJuIGNyZWF0ZVByb3h5KGNhbGxiYWNrLCBbLi4ucGF0aCwga2V5XSlcbiAgICB9LFxuICAgIGFwcGx5KF8xLCBfMiwgYXJncykge1xuICAgICAgcmV0dXJuIGNhbGxiYWNrKHtcbiAgICAgICAgcGF0aCxcbiAgICAgICAgYXJncyxcbiAgICAgIH0pXG4gICAgfSxcbiAgfSlcbiAgcmV0dXJuIHByb3h5XG59XG5cbmNsYXNzIENsaWVudFJlcXVlc3RJbXBsIHtcbiAgcHJpdmF0ZSB1cmw6IHN0cmluZ1xuICBwcml2YXRlIG1ldGhvZDogc3RyaW5nXG4gIHByaXZhdGUgcXVlcnlQYXJhbXM6IFVSTFNlYXJjaFBhcmFtcyB8IHVuZGVmaW5lZCA9IHVuZGVmaW5lZFxuICBwcml2YXRlIHBhdGhQYXJhbXM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7fVxuICBwcml2YXRlIHJCb2R5OiBCb2R5SW5pdCB8IHVuZGVmaW5lZFxuICBwcml2YXRlIGNUeXBlOiBzdHJpbmcgfCB1bmRlZmluZWQgPSB1bmRlZmluZWRcblxuICBjb25zdHJ1Y3Rvcih1cmw6IHN0cmluZywgbWV0aG9kOiBzdHJpbmcpIHtcbiAgICB0aGlzLnVybCA9IHVybFxuICAgIHRoaXMubWV0aG9kID0gbWV0aG9kXG4gIH1cbiAgZmV0Y2ggPSBhc3luYyAoXG4gICAgYXJncz86IFZhbGlkYXRpb25UYXJnZXRzICYge1xuICAgICAgcGFyYW0/OiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+XG4gICAgfSxcbiAgICBvcHQ/OiBDbGllbnRSZXF1ZXN0T3B0aW9uc1xuICApID0+IHtcbiAgICBpZiAoYXJncykge1xuICAgICAgaWYgKGFyZ3MucXVlcnkpIHtcbiAgICAgICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoYXJncy5xdWVyeSkpIHtcbiAgICAgICAgICBpZiAodiA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICBjb250aW51ZVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHRoaXMucXVlcnlQYXJhbXMgfHw9IG5ldyBVUkxTZWFyY2hQYXJhbXMoKVxuICAgICAgICAgIGlmIChBcnJheS5pc0FycmF5KHYpKSB7XG4gICAgICAgICAgICBmb3IgKGNvbnN0IHYyIG9mIHYpIHtcbiAgICAgICAgICAgICAgdGhpcy5xdWVyeVBhcmFtcy5hcHBlbmQoaywgdjIpXG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMucXVlcnlQYXJhbXMuc2V0KGssIHYpXG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChhcmdzLmZvcm0pIHtcbiAgICAgICAgY29uc3QgZm9ybSA9IG5ldyBGb3JtRGF0YSgpXG4gICAgICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGFyZ3MuZm9ybSkpIHtcbiAgICAgICAgICBmb3JtLmFwcGVuZChrLCB2KVxuICAgICAgICB9XG4gICAgICAgIHRoaXMuckJvZHkgPSBmb3JtXG4gICAgICB9XG5cbiAgICAgIGlmIChhcmdzLmpzb24pIHtcbiAgICAgICAgdGhpcy5yQm9keSA9IEpTT04uc3RyaW5naWZ5KGFyZ3MuanNvbilcbiAgICAgICAgdGhpcy5jVHlwZSA9ICdhcHBsaWNhdGlvbi9qc29uJ1xuICAgICAgfVxuXG4gICAgICBpZiAoYXJncy5wYXJhbSkge1xuICAgICAgICB0aGlzLnBhdGhQYXJhbXMgPSBhcmdzLnBhcmFtXG4gICAgICB9XG4gICAgfVxuXG4gICAgbGV0IG1ldGhvZFVwcGVyQ2FzZSA9IHRoaXMubWV0aG9kLnRvVXBwZXJDYXNlKClcblxuICAgIGNvbnN0IGhlYWRlclZhbHVlczogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgICAgIC4uLihhcmdzPy5oZWFkZXIgPz8ge30pLFxuICAgICAgLi4uKHR5cGVvZiBvcHQ/LmhlYWRlcnMgPT09ICdmdW5jdGlvbidcbiAgICAgICAgPyBhd2FpdCBvcHQuaGVhZGVycygpXG4gICAgICAgIDogb3B0Py5oZWFkZXJzXG4gICAgICAgID8gb3B0LmhlYWRlcnNcbiAgICAgICAgOiB7fSksXG4gICAgfVxuXG4gICAgaWYgKGFyZ3M/LmNvb2tpZSkge1xuICAgICAgY29uc3QgY29va2llczogc3RyaW5nW10gPSBbXVxuICAgICAgZm9yIChjb25zdCBba2V5LCB2YWx1ZV0gb2YgT2JqZWN0LmVudHJpZXMoYXJncy5jb29raWUpKSB7XG4gICAgICAgIGNvb2tpZXMucHVzaChzZXJpYWxpemUoa2V5LCB2YWx1ZSwgeyBwYXRoOiAnLycgfSkpXG4gICAgICB9XG4gICAgICBoZWFkZXJWYWx1ZXNbJ0Nvb2tpZSddID0gY29va2llcy5qb2luKCcsJylcbiAgICB9XG5cbiAgICBpZiAodGhpcy5jVHlwZSkge1xuICAgICAgaGVhZGVyVmFsdWVzWydDb250ZW50LVR5cGUnXSA9IHRoaXMuY1R5cGVcbiAgICB9XG5cbiAgICBjb25zdCBoZWFkZXJzID0gbmV3IEhlYWRlcnMoaGVhZGVyVmFsdWVzID8/IHVuZGVmaW5lZClcbiAgICBsZXQgdXJsID0gdGhpcy51cmxcblxuICAgIHVybCA9IHJlbW92ZUluZGV4U3RyaW5nKHVybClcbiAgICB1cmwgPSByZXBsYWNlVXJsUGFyYW0odXJsLCB0aGlzLnBhdGhQYXJhbXMpXG5cbiAgICBpZiAodGhpcy5xdWVyeVBhcmFtcykge1xuICAgICAgdXJsID0gdXJsICsgJz8nICsgdGhpcy5xdWVyeVBhcmFtcy50b1N0cmluZygpXG4gICAgfVxuICAgIG1ldGhvZFVwcGVyQ2FzZSA9IHRoaXMubWV0aG9kLnRvVXBwZXJDYXNlKClcbiAgICBjb25zdCBzZXRCb2R5ID0gIShtZXRob2RVcHBlckNhc2UgPT09ICdHRVQnIHx8IG1ldGhvZFVwcGVyQ2FzZSA9PT0gJ0hFQUQnKVxuXG4gICAgLy8gUGFzcyBVUkwgc3RyaW5nIHRvIDFzdCBhcmcgZm9yIHRlc3Rpbmcgd2l0aCBNU1cgYW5kIG5vZGUtZmV0Y2hcbiAgICByZXR1cm4gKG9wdD8uZmV0Y2ggfHwgZmV0Y2gpKHVybCwge1xuICAgICAgYm9keTogc2V0Qm9keSA/IHRoaXMuckJvZHkgOiB1bmRlZmluZWQsXG4gICAgICBtZXRob2Q6IG1ldGhvZFVwcGVyQ2FzZSxcbiAgICAgIGhlYWRlcnM6IGhlYWRlcnMsXG4gICAgICAuLi5vcHQ/LmluaXQsXG4gICAgfSlcbiAgfVxufVxuXG4vLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuZXhwb3J0IGNvbnN0IGhjID0gPFQgZXh0ZW5kcyBIb25vPGFueSwgYW55LCBhbnk+PihcbiAgYmFzZVVybDogc3RyaW5nLFxuICBvcHRpb25zPzogQ2xpZW50UmVxdWVzdE9wdGlvbnNcbikgPT5cbiAgY3JlYXRlUHJveHkoZnVuY3Rpb24gcHJveHlDYWxsYmFjayhvcHRzKSB7XG4gICAgY29uc3QgcGFydHMgPSBbLi4ub3B0cy5wYXRoXVxuXG4gICAgLy8gYWxsb3cgY2FsbGluZyAudG9TdHJpbmcoKSBhbmQgLnZhbHVlT2YoKSBvbiB0aGUgcHJveHlcbiAgICBpZiAocGFydHNbcGFydHMubGVuZ3RoIC0gMV0gPT09ICd0b1N0cmluZycpIHtcbiAgICAgIGlmIChwYXJ0c1twYXJ0cy5sZW5ndGggLSAyXSA9PT0gJ25hbWUnKSB7XG4gICAgICAgIC8vIGUuZy4gaGMoKS5zb21lUGF0aC5uYW1lLnRvU3RyaW5nKCkgLT4gXCJzb21lUGF0aFwiXG4gICAgICAgIHJldHVybiBwYXJ0c1twYXJ0cy5sZW5ndGggLSAzXSB8fCAnJ1xuICAgICAgfVxuICAgICAgLy8gZS5nLiBoYygpLnNvbWVQYXRoLnRvU3RyaW5nKClcbiAgICAgIHJldHVybiBwcm94eUNhbGxiYWNrLnRvU3RyaW5nKClcbiAgICB9XG5cbiAgICBpZiAocGFydHNbcGFydHMubGVuZ3RoIC0gMV0gPT09ICd2YWx1ZU9mJykge1xuICAgICAgaWYgKHBhcnRzW3BhcnRzLmxlbmd0aCAtIDJdID09PSAnbmFtZScpIHtcbiAgICAgICAgLy8gZS5nLiBoYygpLnNvbWVQYXRoLm5hbWUudmFsdWVPZigpIC0+IFwic29tZVBhdGhcIlxuICAgICAgICByZXR1cm4gcGFydHNbcGFydHMubGVuZ3RoIC0gM10gfHwgJydcbiAgICAgIH1cbiAgICAgIC8vIGUuZy4gaGMoKS5zb21lUGF0aC52YWx1ZU9mKClcbiAgICAgIHJldHVybiBwcm94eUNhbGxiYWNrXG4gICAgfVxuXG4gICAgbGV0IG1ldGhvZCA9ICcnXG4gICAgaWYgKC9eXFwkLy50ZXN0KHBhcnRzW3BhcnRzLmxlbmd0aCAtIDFdKSkge1xuICAgICAgY29uc3QgbGFzdCA9IHBhcnRzLnBvcCgpXG4gICAgICBpZiAobGFzdCkge1xuICAgICAgICBtZXRob2QgPSBsYXN0LnJlcGxhY2UoL15cXCQvLCAnJylcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBwYXRoID0gcGFydHMuam9pbignLycpXG4gICAgY29uc3QgdXJsID0gbWVyZ2VQYXRoKGJhc2VVcmwsIHBhdGgpXG4gICAgaWYgKG1ldGhvZCA9PT0gJ3VybCcpIHtcbiAgICAgIGlmIChvcHRzLmFyZ3NbMF0gJiYgb3B0cy5hcmdzWzBdLnBhcmFtKSB7XG4gICAgICAgIHJldHVybiBuZXcgVVJMKHJlcGxhY2VVcmxQYXJhbSh1cmwsIG9wdHMuYXJnc1swXS5wYXJhbSkpXG4gICAgICB9XG4gICAgICByZXR1cm4gbmV3IFVSTCh1cmwpXG4gICAgfVxuICAgIGlmIChtZXRob2QgPT09ICd3cycpIHtcbiAgICAgIGNvbnN0IHRhcmdldFVybCA9IHJlcGxhY2VVcmxQcm90b2NvbChcbiAgICAgICAgb3B0cy5hcmdzWzBdICYmIG9wdHMuYXJnc1swXS5wYXJhbSA/IHJlcGxhY2VVcmxQYXJhbSh1cmwsIG9wdHMuYXJnc1swXS5wYXJhbSkgOiB1cmwsXG4gICAgICAgICd3cydcbiAgICAgIClcblxuICAgICAgcmV0dXJuIG5ldyBXZWJTb2NrZXQodGFyZ2V0VXJsKVxuICAgIH1cblxuICAgIGNvbnN0IHJlcSA9IG5ldyBDbGllbnRSZXF1ZXN0SW1wbCh1cmwsIG1ldGhvZClcbiAgICBpZiAobWV0aG9kKSB7XG4gICAgICBvcHRpb25zID8/PSB7fVxuICAgICAgY29uc3QgYXJncyA9IGRlZXBNZXJnZTxDbGllbnRSZXF1ZXN0T3B0aW9ucz4ob3B0aW9ucywgeyAuLi4ob3B0cy5hcmdzWzFdID8/IHt9KSB9KVxuICAgICAgcmV0dXJuIHJlcS5mZXRjaChvcHRzLmFyZ3NbMF0sIGFyZ3MpXG4gICAgfVxuICAgIHJldHVybiByZXFcbiAgfSwgW10pIGFzIFVuaW9uVG9JbnRlcnNlY3Rpb248Q2xpZW50PFQ+PlxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUVBLFNBQVMsU0FBUyxRQUFRLHFCQUFvQjtBQUc5QyxTQUNFLFNBQVMsRUFDVCxTQUFTLEVBQ1QsaUJBQWlCLEVBQ2pCLGVBQWUsRUFDZixrQkFBa0IsUUFDYixhQUFZO0FBRW5CLE1BQU0sY0FBYyxDQUFDLFVBQW9CO0VBQ3ZDLE1BQU0sUUFBaUIsSUFBSSxNQUFNLEtBQU8sR0FBRztJQUN6QyxLQUFJLElBQUksRUFBRSxHQUFHO01BQ1gsSUFBSSxPQUFPLFFBQVEsWUFBWSxRQUFRLFFBQVE7UUFDN0MsT0FBTztNQUNUO01BQ0EsT0FBTyxZQUFZLFVBQVU7V0FBSTtRQUFNO09BQUk7SUFDN0M7SUFDQSxPQUFNLEVBQUUsRUFBRSxFQUFFLEVBQUUsSUFBSTtNQUNoQixPQUFPLFNBQVM7UUFDZDtRQUNBO01BQ0Y7SUFDRjtFQUNGO0VBQ0EsT0FBTztBQUNUO0FBRUEsTUFBTTtFQUNJLElBQVc7RUFDWCxPQUFjO0VBQ2QsY0FBMkMsVUFBUztFQUNwRCxhQUFxQyxDQUFDLEVBQUM7RUFDdkMsTUFBMkI7RUFDM0IsUUFBNEIsVUFBUztFQUU3QyxZQUFZLEdBQVcsRUFBRSxNQUFjLENBQUU7SUFDdkMsSUFBSSxDQUFDLEdBQUcsR0FBRztJQUNYLElBQUksQ0FBQyxNQUFNLEdBQUc7RUFDaEI7RUFDQSxRQUFRLE9BQ04sTUFHQTtJQUVBLElBQUksTUFBTTtNQUNSLElBQUksS0FBSyxLQUFLLEVBQUU7UUFDZCxLQUFLLE1BQU0sQ0FBQyxHQUFHLEVBQUUsSUFBSSxPQUFPLE9BQU8sQ0FBQyxLQUFLLEtBQUssRUFBRztVQUMvQyxJQUFJLE1BQU0sV0FBVztZQUNuQjtVQUNGO1VBRUEsSUFBSSxDQUFDLFdBQVcsS0FBSyxJQUFJO1VBQ3pCLElBQUksTUFBTSxPQUFPLENBQUMsSUFBSTtZQUNwQixLQUFLLE1BQU0sTUFBTSxFQUFHO2NBQ2xCLElBQUksQ0FBQyxXQUFXLENBQUMsTUFBTSxDQUFDLEdBQUc7WUFDN0I7VUFDRixPQUFPO1lBQ0wsSUFBSSxDQUFDLFdBQVcsQ0FBQyxHQUFHLENBQUMsR0FBRztVQUMxQjtRQUNGO01BQ0Y7TUFFQSxJQUFJLEtBQUssSUFBSSxFQUFFO1FBQ2IsTUFBTSxPQUFPLElBQUk7UUFDakIsS0FBSyxNQUFNLENBQUMsR0FBRyxFQUFFLElBQUksT0FBTyxPQUFPLENBQUMsS0FBSyxJQUFJLEVBQUc7VUFDOUMsS0FBSyxNQUFNLENBQUMsR0FBRztRQUNqQjtRQUNBLElBQUksQ0FBQyxLQUFLLEdBQUc7TUFDZjtNQUVBLElBQUksS0FBSyxJQUFJLEVBQUU7UUFDYixJQUFJLENBQUMsS0FBSyxHQUFHLEtBQUssU0FBUyxDQUFDLEtBQUssSUFBSTtRQUNyQyxJQUFJLENBQUMsS0FBSyxHQUFHO01BQ2Y7TUFFQSxJQUFJLEtBQUssS0FBSyxFQUFFO1FBQ2QsSUFBSSxDQUFDLFVBQVUsR0FBRyxLQUFLLEtBQUs7TUFDOUI7SUFDRjtJQUVBLElBQUksa0JBQWtCLElBQUksQ0FBQyxNQUFNLENBQUMsV0FBVztJQUU3QyxNQUFNLGVBQXVDO01BQzNDLEdBQUksTUFBTSxVQUFVLENBQUMsQ0FBQztNQUN0QixHQUFJLE9BQU8sS0FBSyxZQUFZLGFBQ3hCLE1BQU0sSUFBSSxPQUFPLEtBQ2pCLEtBQUssVUFDTCxJQUFJLE9BQU8sR0FDWCxDQUFDLENBQUM7SUFDUjtJQUVBLElBQUksTUFBTSxRQUFRO01BQ2hCLE1BQU0sVUFBb0IsRUFBRTtNQUM1QixLQUFLLE1BQU0sQ0FBQyxLQUFLLE1BQU0sSUFBSSxPQUFPLE9BQU8sQ0FBQyxLQUFLLE1BQU0sRUFBRztRQUN0RCxRQUFRLElBQUksQ0FBQyxVQUFVLEtBQUssT0FBTztVQUFFLE1BQU07UUFBSTtNQUNqRDtNQUNBLFlBQVksQ0FBQyxTQUFTLEdBQUcsUUFBUSxJQUFJLENBQUM7SUFDeEM7SUFFQSxJQUFJLElBQUksQ0FBQyxLQUFLLEVBQUU7TUFDZCxZQUFZLENBQUMsZUFBZSxHQUFHLElBQUksQ0FBQyxLQUFLO0lBQzNDO0lBRUEsTUFBTSxVQUFVLElBQUksUUFBUSxnQkFBZ0I7SUFDNUMsSUFBSSxNQUFNLElBQUksQ0FBQyxHQUFHO0lBRWxCLE1BQU0sa0JBQWtCO0lBQ3hCLE1BQU0sZ0JBQWdCLEtBQUssSUFBSSxDQUFDLFVBQVU7SUFFMUMsSUFBSSxJQUFJLENBQUMsV0FBVyxFQUFFO01BQ3BCLE1BQU0sTUFBTSxNQUFNLElBQUksQ0FBQyxXQUFXLENBQUMsUUFBUTtJQUM3QztJQUNBLGtCQUFrQixJQUFJLENBQUMsTUFBTSxDQUFDLFdBQVc7SUFDekMsTUFBTSxVQUFVLENBQUMsQ0FBQyxvQkFBb0IsU0FBUyxvQkFBb0IsTUFBTTtJQUV6RSxpRUFBaUU7SUFDakUsT0FBTyxDQUFDLEtBQUssU0FBUyxLQUFLLEVBQUUsS0FBSztNQUNoQyxNQUFNLFVBQVUsSUFBSSxDQUFDLEtBQUssR0FBRztNQUM3QixRQUFRO01BQ1IsU0FBUztNQUNULEdBQUcsS0FBSyxJQUFJO0lBQ2Q7RUFDRixFQUFDO0FBQ0g7QUFFQSw4REFBOEQ7QUFDOUQsT0FBTyxNQUFNLEtBQUssQ0FDaEIsU0FDQSxVQUVBLFlBQVksU0FBUyxjQUFjLElBQUk7SUFDckMsTUFBTSxRQUFRO1NBQUksS0FBSyxJQUFJO0tBQUM7SUFFNUIsd0RBQXdEO0lBQ3hELElBQUksS0FBSyxDQUFDLE1BQU0sTUFBTSxHQUFHLEVBQUUsS0FBSyxZQUFZO01BQzFDLElBQUksS0FBSyxDQUFDLE1BQU0sTUFBTSxHQUFHLEVBQUUsS0FBSyxRQUFRO1FBQ3RDLG1EQUFtRDtRQUNuRCxPQUFPLEtBQUssQ0FBQyxNQUFNLE1BQU0sR0FBRyxFQUFFLElBQUk7TUFDcEM7TUFDQSxnQ0FBZ0M7TUFDaEMsT0FBTyxjQUFjLFFBQVE7SUFDL0I7SUFFQSxJQUFJLEtBQUssQ0FBQyxNQUFNLE1BQU0sR0FBRyxFQUFFLEtBQUssV0FBVztNQUN6QyxJQUFJLEtBQUssQ0FBQyxNQUFNLE1BQU0sR0FBRyxFQUFFLEtBQUssUUFBUTtRQUN0QyxrREFBa0Q7UUFDbEQsT0FBTyxLQUFLLENBQUMsTUFBTSxNQUFNLEdBQUcsRUFBRSxJQUFJO01BQ3BDO01BQ0EsK0JBQStCO01BQy9CLE9BQU87SUFDVDtJQUVBLElBQUksU0FBUztJQUNiLElBQUksTUFBTSxJQUFJLENBQUMsS0FBSyxDQUFDLE1BQU0sTUFBTSxHQUFHLEVBQUUsR0FBRztNQUN2QyxNQUFNLE9BQU8sTUFBTSxHQUFHO01BQ3RCLElBQUksTUFBTTtRQUNSLFNBQVMsS0FBSyxPQUFPLENBQUMsT0FBTztNQUMvQjtJQUNGO0lBRUEsTUFBTSxPQUFPLE1BQU0sSUFBSSxDQUFDO0lBQ3hCLE1BQU0sTUFBTSxVQUFVLFNBQVM7SUFDL0IsSUFBSSxXQUFXLE9BQU87TUFDcEIsSUFBSSxLQUFLLElBQUksQ0FBQyxFQUFFLElBQUksS0FBSyxJQUFJLENBQUMsRUFBRSxDQUFDLEtBQUssRUFBRTtRQUN0QyxPQUFPLElBQUksSUFBSSxnQkFBZ0IsS0FBSyxLQUFLLElBQUksQ0FBQyxFQUFFLENBQUMsS0FBSztNQUN4RDtNQUNBLE9BQU8sSUFBSSxJQUFJO0lBQ2pCO0lBQ0EsSUFBSSxXQUFXLE1BQU07TUFDbkIsTUFBTSxZQUFZLG1CQUNoQixLQUFLLElBQUksQ0FBQyxFQUFFLElBQUksS0FBSyxJQUFJLENBQUMsRUFBRSxDQUFDLEtBQUssR0FBRyxnQkFBZ0IsS0FBSyxLQUFLLElBQUksQ0FBQyxFQUFFLENBQUMsS0FBSyxJQUFJLEtBQ2hGO01BR0YsT0FBTyxJQUFJLFVBQVU7SUFDdkI7SUFFQSxNQUFNLE1BQU0sSUFBSSxrQkFBa0IsS0FBSztJQUN2QyxJQUFJLFFBQVE7TUFDVixZQUFZLENBQUM7TUFDYixNQUFNLE9BQU8sVUFBZ0MsU0FBUztRQUFFLEdBQUksS0FBSyxJQUFJLENBQUMsRUFBRSxJQUFJLENBQUMsQ0FBQztNQUFFO01BQ2hGLE9BQU8sSUFBSSxLQUFLLENBQUMsS0FBSyxJQUFJLENBQUMsRUFBRSxFQUFFO0lBQ2pDO0lBQ0EsT0FBTztFQUNULEdBQUcsRUFBRSxFQUFtQyJ9