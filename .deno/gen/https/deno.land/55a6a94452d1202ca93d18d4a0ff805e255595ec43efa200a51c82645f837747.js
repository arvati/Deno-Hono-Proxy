import { METHOD_NAME_ALL } from '../../router.ts';
import { splitPath, splitRoutingPath, getPattern } from '../../utils/url.ts';
function findParam(node, name) {
  for(let i = 0, len = node.patterns.length; i < len; i++){
    if (typeof node.patterns[i] === 'object' && node.patterns[i][1] === name) {
      return true;
    }
  }
  const nodes = Object.values(node.children);
  for(let i = 0, len = nodes.length; i < len; i++){
    if (findParam(nodes[i], name)) {
      return true;
    }
  }
  return false;
}
export class Node {
  methods;
  children;
  patterns;
  order = 0;
  name;
  handlerSetCache;
  shouldCapture = false;
  constructor(method, handler, children){
    this.children = children || {};
    this.methods = [];
    this.name = '';
    if (method && handler) {
      const m = {};
      m[method] = {
        handler: handler,
        score: 0,
        name: this.name
      };
      this.methods = [
        m
      ];
    }
    this.patterns = [];
    this.handlerSetCache = {};
  }
  insert(method, path, handler) {
    this.name = `${method} ${path}`;
    this.order = ++this.order;
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    let curNode = this;
    const parts = splitRoutingPath(path);
    const parentPatterns = [];
    const errorMessage = (name)=>{
      return `Duplicate param name, use another name instead of '${name}' - ${method} ${path} <--- '${name}'`;
    };
    for(let i = 0, len = parts.length; i < len; i++){
      const p = parts[i];
      if (Object.keys(curNode.children).includes(p)) {
        parentPatterns.push(...curNode.patterns);
        curNode = curNode.children[p];
        continue;
      }
      curNode.children[p] = new Node();
      const pattern = getPattern(p);
      if (pattern) {
        if (typeof pattern === 'object') {
          this.shouldCapture = true;
          for(let j = 0, len = parentPatterns.length; j < len; j++){
            if (typeof parentPatterns[j] === 'object' && parentPatterns[j][1] === pattern[1]) {
              throw new Error(errorMessage(pattern[1]));
            }
          }
          if (Object.values(curNode.children).some((n)=>findParam(n, pattern[1]))) {
            throw new Error(errorMessage(pattern[1]));
          }
        }
        curNode.patterns.push(pattern);
        parentPatterns.push(...curNode.patterns);
      }
      parentPatterns.push(...curNode.patterns);
      curNode = curNode.children[p];
      curNode.shouldCapture = this.shouldCapture;
    }
    if (!curNode.methods.length) {
      curNode.methods = [];
    }
    const m = {};
    const handlerSet = {
      handler: handler,
      name: this.name,
      score: this.order
    };
    m[method] = handlerSet;
    curNode.methods.push(m);
    return curNode;
  }
  getHandlerSets(node, method, wildcard) {
    return node.handlerSetCache[`${method}:${wildcard ? '1' : '0'}`] ||= (()=>{
      const handlerSets = [];
      for(let i = 0, len = node.methods.length; i < len; i++){
        const m = node.methods[i];
        const handlerSet = m[method] || m[METHOD_NAME_ALL];
        if (handlerSet !== undefined) {
          handlerSets.push(handlerSet);
        }
      }
      return handlerSets;
    })();
  }
  search(method, path) {
    const handlerSets = [];
    const params = {};
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const curNode = this;
    let curNodes = [
      curNode
    ];
    const parts = splitPath(path);
    for(let i = 0, len = parts.length; i < len; i++){
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      let matched = false;
      for(let j = 0, len2 = curNodes.length; j < len2; j++){
        const node = curNodes[j];
        const nextNode = node.children[part];
        if (nextNode) {
          if (isLast === true) {
            // '/hello/*' => match '/hello'
            if (nextNode.children['*']) {
              handlerSets.push(...this.getHandlerSets(nextNode.children['*'], method, true));
            }
            handlerSets.push(...this.getHandlerSets(nextNode, method));
            matched = true;
          } else {
            tempNodes.push(nextNode);
          }
        }
        for(let k = 0, len3 = node.patterns.length; k < len3; k++){
          const pattern = node.patterns[k];
          // Wildcard
          // '/hello/*/foo' => match /hello/bar/foo
          if (pattern === '*') {
            const astNode = node.children['*'];
            if (astNode) {
              handlerSets.push(...this.getHandlerSets(astNode, method));
              tempNodes.push(astNode);
            }
            continue;
          }
          if (part === '') continue;
          // Named match
          // `/posts/:id` => match /posts/123
          const [key, name, matcher] = pattern;
          // `/js/:filename{[a-z]+.js}` => match /js/chunk/123.js
          const restPathString = parts.slice(i).join('/');
          if (matcher instanceof RegExp && matcher.test(restPathString)) {
            handlerSets.push(...this.getHandlerSets(node.children[key], method));
            params[name] = restPathString;
            continue;
          }
          if (matcher === true || matcher instanceof RegExp && matcher.test(part)) {
            if (typeof key === 'string') {
              if (isLast === true) {
                handlerSets.push(...this.getHandlerSets(node.children[key], method));
              } else {
                tempNodes.push(node.children[key]);
              }
            }
            // `/book/a`     => no-slug
            // `/book/:slug` => slug
            // `/book/b`     => no-slug-b
            // GET /book/a   ~> no-slug, param['slug'] => undefined
            // GET /book/foo ~> slug, param['slug'] => foo
            // GET /book/b   ~> no-slug-b, param['slug'] => b
            if (typeof name === 'string' && !matched) {
              params[name] = part;
            } else {
              if (node.children[part] && node.children[part].shouldCapture) {
                params[name] = part;
              }
            }
          }
        }
      }
      curNodes = tempNodes;
    }
    const len = handlerSets.length;
    if (len === 0) return null;
    if (len === 1) return {
      handlers: [
        handlerSets[0].handler
      ],
      params
    };
    const handlers = handlerSets.sort((a, b)=>{
      return a.score - b.score;
    }).map((s)=>{
      return s.handler;
    });
    return {
      handlers,
      params
    };
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2My4xLjYvcm91dGVyL3RyaWUtcm91dGVyL25vZGUudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBSZXN1bHQgfSBmcm9tICcuLi8uLi9yb3V0ZXIudHMnXG5pbXBvcnQgeyBNRVRIT0RfTkFNRV9BTEwgfSBmcm9tICcuLi8uLi9yb3V0ZXIudHMnXG5pbXBvcnQgdHlwZSB7IFBhdHRlcm4gfSBmcm9tICcuLi8uLi91dGlscy91cmwudHMnXG5pbXBvcnQgeyBzcGxpdFBhdGgsIHNwbGl0Um91dGluZ1BhdGgsIGdldFBhdHRlcm4gfSBmcm9tICcuLi8uLi91dGlscy91cmwudHMnXG5cbnR5cGUgSGFuZGxlclNldDxUPiA9IHtcbiAgaGFuZGxlcjogVFxuICBzY29yZTogbnVtYmVyXG4gIG5hbWU6IHN0cmluZyAvLyBGb3IgZGVidWdcbn1cblxuZnVuY3Rpb24gZmluZFBhcmFtPFQ+KG5vZGU6IE5vZGU8VD4sIG5hbWU6IHN0cmluZyk6IGJvb2xlYW4ge1xuICBmb3IgKGxldCBpID0gMCwgbGVuID0gbm9kZS5wYXR0ZXJucy5sZW5ndGg7IGkgPCBsZW47IGkrKykge1xuICAgIGlmICh0eXBlb2Ygbm9kZS5wYXR0ZXJuc1tpXSA9PT0gJ29iamVjdCcgJiYgbm9kZS5wYXR0ZXJuc1tpXVsxXSA9PT0gbmFtZSkge1xuICAgICAgcmV0dXJuIHRydWVcbiAgICB9XG4gIH1cbiAgY29uc3Qgbm9kZXMgPSBPYmplY3QudmFsdWVzKG5vZGUuY2hpbGRyZW4pXG4gIGZvciAobGV0IGkgPSAwLCBsZW4gPSBub2Rlcy5sZW5ndGg7IGkgPCBsZW47IGkrKykge1xuICAgIGlmIChmaW5kUGFyYW0obm9kZXNbaV0sIG5hbWUpKSB7XG4gICAgICByZXR1cm4gdHJ1ZVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiBmYWxzZVxufVxuXG5leHBvcnQgY2xhc3MgTm9kZTxUPiB7XG4gIG1ldGhvZHM6IFJlY29yZDxzdHJpbmcsIEhhbmRsZXJTZXQ8VD4+W11cblxuICBjaGlsZHJlbjogUmVjb3JkPHN0cmluZywgTm9kZTxUPj5cbiAgcGF0dGVybnM6IFBhdHRlcm5bXVxuICBvcmRlcjogbnVtYmVyID0gMFxuICBuYW1lOiBzdHJpbmdcbiAgaGFuZGxlclNldENhY2hlOiBSZWNvcmQ8c3RyaW5nLCBIYW5kbGVyU2V0PFQ+W10+XG4gIHNob3VsZENhcHR1cmU6IGJvb2xlYW4gPSBmYWxzZVxuXG4gIGNvbnN0cnVjdG9yKG1ldGhvZD86IHN0cmluZywgaGFuZGxlcj86IFQsIGNoaWxkcmVuPzogUmVjb3JkPHN0cmluZywgTm9kZTxUPj4pIHtcbiAgICB0aGlzLmNoaWxkcmVuID0gY2hpbGRyZW4gfHwge31cbiAgICB0aGlzLm1ldGhvZHMgPSBbXVxuICAgIHRoaXMubmFtZSA9ICcnXG4gICAgaWYgKG1ldGhvZCAmJiBoYW5kbGVyKSB7XG4gICAgICBjb25zdCBtOiBSZWNvcmQ8c3RyaW5nLCBIYW5kbGVyU2V0PFQ+PiA9IHt9XG4gICAgICBtW21ldGhvZF0gPSB7IGhhbmRsZXI6IGhhbmRsZXIsIHNjb3JlOiAwLCBuYW1lOiB0aGlzLm5hbWUgfVxuICAgICAgdGhpcy5tZXRob2RzID0gW21dXG4gICAgfVxuICAgIHRoaXMucGF0dGVybnMgPSBbXVxuICAgIHRoaXMuaGFuZGxlclNldENhY2hlID0ge31cbiAgfVxuXG4gIGluc2VydChtZXRob2Q6IHN0cmluZywgcGF0aDogc3RyaW5nLCBoYW5kbGVyOiBUKTogTm9kZTxUPiB7XG4gICAgdGhpcy5uYW1lID0gYCR7bWV0aG9kfSAke3BhdGh9YFxuICAgIHRoaXMub3JkZXIgPSArK3RoaXMub3JkZXJcblxuICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tdGhpcy1hbGlhc1xuICAgIGxldCBjdXJOb2RlOiBOb2RlPFQ+ID0gdGhpc1xuICAgIGNvbnN0IHBhcnRzID0gc3BsaXRSb3V0aW5nUGF0aChwYXRoKVxuXG4gICAgY29uc3QgcGFyZW50UGF0dGVybnM6IFBhdHRlcm5bXSA9IFtdXG4gICAgY29uc3QgZXJyb3JNZXNzYWdlID0gKG5hbWU6IHN0cmluZyk6IHN0cmluZyA9PiB7XG4gICAgICByZXR1cm4gYER1cGxpY2F0ZSBwYXJhbSBuYW1lLCB1c2UgYW5vdGhlciBuYW1lIGluc3RlYWQgb2YgJyR7bmFtZX0nIC0gJHttZXRob2R9ICR7cGF0aH0gPC0tLSAnJHtuYW1lfSdgXG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IDAsIGxlbiA9IHBhcnRzLmxlbmd0aDsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBjb25zdCBwOiBzdHJpbmcgPSBwYXJ0c1tpXVxuXG4gICAgICBpZiAoT2JqZWN0LmtleXMoY3VyTm9kZS5jaGlsZHJlbikuaW5jbHVkZXMocCkpIHtcbiAgICAgICAgcGFyZW50UGF0dGVybnMucHVzaCguLi5jdXJOb2RlLnBhdHRlcm5zKVxuICAgICAgICBjdXJOb2RlID0gY3VyTm9kZS5jaGlsZHJlbltwXVxuICAgICAgICBjb250aW51ZVxuICAgICAgfVxuXG4gICAgICBjdXJOb2RlLmNoaWxkcmVuW3BdID0gbmV3IE5vZGUoKVxuXG4gICAgICBjb25zdCBwYXR0ZXJuID0gZ2V0UGF0dGVybihwKVxuICAgICAgaWYgKHBhdHRlcm4pIHtcbiAgICAgICAgaWYgKHR5cGVvZiBwYXR0ZXJuID09PSAnb2JqZWN0Jykge1xuICAgICAgICAgIHRoaXMuc2hvdWxkQ2FwdHVyZSA9IHRydWVcbiAgICAgICAgICBmb3IgKGxldCBqID0gMCwgbGVuID0gcGFyZW50UGF0dGVybnMubGVuZ3RoOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGlmICh0eXBlb2YgcGFyZW50UGF0dGVybnNbal0gPT09ICdvYmplY3QnICYmIHBhcmVudFBhdHRlcm5zW2pdWzFdID09PSBwYXR0ZXJuWzFdKSB7XG4gICAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihlcnJvck1lc3NhZ2UocGF0dGVyblsxXSkpXG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICAgIGlmIChPYmplY3QudmFsdWVzKGN1ck5vZGUuY2hpbGRyZW4pLnNvbWUoKG4pID0+IGZpbmRQYXJhbShuLCBwYXR0ZXJuWzFdKSkpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihlcnJvck1lc3NhZ2UocGF0dGVyblsxXSkpXG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGN1ck5vZGUucGF0dGVybnMucHVzaChwYXR0ZXJuKVxuICAgICAgICBwYXJlbnRQYXR0ZXJucy5wdXNoKC4uLmN1ck5vZGUucGF0dGVybnMpXG4gICAgICB9XG4gICAgICBwYXJlbnRQYXR0ZXJucy5wdXNoKC4uLmN1ck5vZGUucGF0dGVybnMpXG4gICAgICBjdXJOb2RlID0gY3VyTm9kZS5jaGlsZHJlbltwXVxuICAgICAgY3VyTm9kZS5zaG91bGRDYXB0dXJlID0gdGhpcy5zaG91bGRDYXB0dXJlXG4gICAgfVxuXG4gICAgaWYgKCFjdXJOb2RlLm1ldGhvZHMubGVuZ3RoKSB7XG4gICAgICBjdXJOb2RlLm1ldGhvZHMgPSBbXVxuICAgIH1cblxuICAgIGNvbnN0IG06IFJlY29yZDxzdHJpbmcsIEhhbmRsZXJTZXQ8VD4+ID0ge31cblxuICAgIGNvbnN0IGhhbmRsZXJTZXQ6IEhhbmRsZXJTZXQ8VD4gPSB7IGhhbmRsZXI6IGhhbmRsZXIsIG5hbWU6IHRoaXMubmFtZSwgc2NvcmU6IHRoaXMub3JkZXIgfVxuXG4gICAgbVttZXRob2RdID0gaGFuZGxlclNldFxuICAgIGN1ck5vZGUubWV0aG9kcy5wdXNoKG0pXG5cbiAgICByZXR1cm4gY3VyTm9kZVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRIYW5kbGVyU2V0cyhub2RlOiBOb2RlPFQ+LCBtZXRob2Q6IHN0cmluZywgd2lsZGNhcmQ/OiBib29sZWFuKTogSGFuZGxlclNldDxUPltdIHtcbiAgICByZXR1cm4gKG5vZGUuaGFuZGxlclNldENhY2hlW2Ake21ldGhvZH06JHt3aWxkY2FyZCA/ICcxJyA6ICcwJ31gXSB8fD0gKCgpID0+IHtcbiAgICAgIGNvbnN0IGhhbmRsZXJTZXRzOiBIYW5kbGVyU2V0PFQ+W10gPSBbXVxuICAgICAgZm9yIChsZXQgaSA9IDAsIGxlbiA9IG5vZGUubWV0aG9kcy5sZW5ndGg7IGkgPCBsZW47IGkrKykge1xuICAgICAgICBjb25zdCBtID0gbm9kZS5tZXRob2RzW2ldXG4gICAgICAgIGNvbnN0IGhhbmRsZXJTZXQgPSBtW21ldGhvZF0gfHwgbVtNRVRIT0RfTkFNRV9BTExdXG4gICAgICAgIGlmIChoYW5kbGVyU2V0ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICBoYW5kbGVyU2V0cy5wdXNoKGhhbmRsZXJTZXQpXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybiBoYW5kbGVyU2V0c1xuICAgIH0pKCkpXG4gIH1cblxuICBzZWFyY2gobWV0aG9kOiBzdHJpbmcsIHBhdGg6IHN0cmluZyk6IFJlc3VsdDxUPiB8IG51bGwge1xuICAgIGNvbnN0IGhhbmRsZXJTZXRzOiBIYW5kbGVyU2V0PFQ+W10gPSBbXVxuICAgIGNvbnN0IHBhcmFtczogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHt9XG5cbiAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLXRoaXMtYWxpYXNcbiAgICBjb25zdCBjdXJOb2RlOiBOb2RlPFQ+ID0gdGhpc1xuICAgIGxldCBjdXJOb2RlcyA9IFtjdXJOb2RlXVxuICAgIGNvbnN0IHBhcnRzID0gc3BsaXRQYXRoKHBhdGgpXG5cbiAgICBmb3IgKGxldCBpID0gMCwgbGVuID0gcGFydHMubGVuZ3RoOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGNvbnN0IHBhcnQ6IHN0cmluZyA9IHBhcnRzW2ldXG4gICAgICBjb25zdCBpc0xhc3QgPSBpID09PSBsZW4gLSAxXG4gICAgICBjb25zdCB0ZW1wTm9kZXM6IE5vZGU8VD5bXSA9IFtdXG4gICAgICBsZXQgbWF0Y2hlZCA9IGZhbHNlXG5cbiAgICAgIGZvciAobGV0IGogPSAwLCBsZW4yID0gY3VyTm9kZXMubGVuZ3RoOyBqIDwgbGVuMjsgaisrKSB7XG4gICAgICAgIGNvbnN0IG5vZGUgPSBjdXJOb2Rlc1tqXVxuICAgICAgICBjb25zdCBuZXh0Tm9kZSA9IG5vZGUuY2hpbGRyZW5bcGFydF1cblxuICAgICAgICBpZiAobmV4dE5vZGUpIHtcbiAgICAgICAgICBpZiAoaXNMYXN0ID09PSB0cnVlKSB7XG4gICAgICAgICAgICAvLyAnL2hlbGxvLyonID0+IG1hdGNoICcvaGVsbG8nXG4gICAgICAgICAgICBpZiAobmV4dE5vZGUuY2hpbGRyZW5bJyonXSkge1xuICAgICAgICAgICAgICBoYW5kbGVyU2V0cy5wdXNoKC4uLnRoaXMuZ2V0SGFuZGxlclNldHMobmV4dE5vZGUuY2hpbGRyZW5bJyonXSwgbWV0aG9kLCB0cnVlKSlcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGhhbmRsZXJTZXRzLnB1c2goLi4udGhpcy5nZXRIYW5kbGVyU2V0cyhuZXh0Tm9kZSwgbWV0aG9kKSlcbiAgICAgICAgICAgIG1hdGNoZWQgPSB0cnVlXG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRlbXBOb2Rlcy5wdXNoKG5leHROb2RlKVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGZvciAobGV0IGsgPSAwLCBsZW4zID0gbm9kZS5wYXR0ZXJucy5sZW5ndGg7IGsgPCBsZW4zOyBrKyspIHtcbiAgICAgICAgICBjb25zdCBwYXR0ZXJuID0gbm9kZS5wYXR0ZXJuc1trXVxuXG4gICAgICAgICAgLy8gV2lsZGNhcmRcbiAgICAgICAgICAvLyAnL2hlbGxvLyovZm9vJyA9PiBtYXRjaCAvaGVsbG8vYmFyL2Zvb1xuICAgICAgICAgIGlmIChwYXR0ZXJuID09PSAnKicpIHtcbiAgICAgICAgICAgIGNvbnN0IGFzdE5vZGUgPSBub2RlLmNoaWxkcmVuWycqJ11cbiAgICAgICAgICAgIGlmIChhc3ROb2RlKSB7XG4gICAgICAgICAgICAgIGhhbmRsZXJTZXRzLnB1c2goLi4udGhpcy5nZXRIYW5kbGVyU2V0cyhhc3ROb2RlLCBtZXRob2QpKVxuICAgICAgICAgICAgICB0ZW1wTm9kZXMucHVzaChhc3ROb2RlKVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29udGludWVcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAocGFydCA9PT0gJycpIGNvbnRpbnVlXG5cbiAgICAgICAgICAvLyBOYW1lZCBtYXRjaFxuICAgICAgICAgIC8vIGAvcG9zdHMvOmlkYCA9PiBtYXRjaCAvcG9zdHMvMTIzXG4gICAgICAgICAgY29uc3QgW2tleSwgbmFtZSwgbWF0Y2hlcl0gPSBwYXR0ZXJuXG5cbiAgICAgICAgICAvLyBgL2pzLzpmaWxlbmFtZXtbYS16XSsuanN9YCA9PiBtYXRjaCAvanMvY2h1bmsvMTIzLmpzXG4gICAgICAgICAgY29uc3QgcmVzdFBhdGhTdHJpbmcgPSBwYXJ0cy5zbGljZShpKS5qb2luKCcvJylcbiAgICAgICAgICBpZiAobWF0Y2hlciBpbnN0YW5jZW9mIFJlZ0V4cCAmJiBtYXRjaGVyLnRlc3QocmVzdFBhdGhTdHJpbmcpKSB7XG4gICAgICAgICAgICBoYW5kbGVyU2V0cy5wdXNoKC4uLnRoaXMuZ2V0SGFuZGxlclNldHMobm9kZS5jaGlsZHJlbltrZXldLCBtZXRob2QpKVxuICAgICAgICAgICAgcGFyYW1zW25hbWVdID0gcmVzdFBhdGhTdHJpbmdcbiAgICAgICAgICAgIGNvbnRpbnVlXG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKG1hdGNoZXIgPT09IHRydWUgfHwgKG1hdGNoZXIgaW5zdGFuY2VvZiBSZWdFeHAgJiYgbWF0Y2hlci50ZXN0KHBhcnQpKSkge1xuICAgICAgICAgICAgaWYgKHR5cGVvZiBrZXkgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICAgIGlmIChpc0xhc3QgPT09IHRydWUpIHtcbiAgICAgICAgICAgICAgICBoYW5kbGVyU2V0cy5wdXNoKC4uLnRoaXMuZ2V0SGFuZGxlclNldHMobm9kZS5jaGlsZHJlbltrZXldLCBtZXRob2QpKVxuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHRlbXBOb2Rlcy5wdXNoKG5vZGUuY2hpbGRyZW5ba2V5XSlcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBgL2Jvb2svYWAgICAgID0+IG5vLXNsdWdcbiAgICAgICAgICAgIC8vIGAvYm9vay86c2x1Z2AgPT4gc2x1Z1xuICAgICAgICAgICAgLy8gYC9ib29rL2JgICAgICA9PiBuby1zbHVnLWJcbiAgICAgICAgICAgIC8vIEdFVCAvYm9vay9hICAgfj4gbm8tc2x1ZywgcGFyYW1bJ3NsdWcnXSA9PiB1bmRlZmluZWRcbiAgICAgICAgICAgIC8vIEdFVCAvYm9vay9mb28gfj4gc2x1ZywgcGFyYW1bJ3NsdWcnXSA9PiBmb29cbiAgICAgICAgICAgIC8vIEdFVCAvYm9vay9iICAgfj4gbm8tc2x1Zy1iLCBwYXJhbVsnc2x1ZyddID0+IGJcbiAgICAgICAgICAgIGlmICh0eXBlb2YgbmFtZSA9PT0gJ3N0cmluZycgJiYgIW1hdGNoZWQpIHtcbiAgICAgICAgICAgICAgcGFyYW1zW25hbWVdID0gcGFydFxuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgaWYgKG5vZGUuY2hpbGRyZW5bcGFydF0gJiYgbm9kZS5jaGlsZHJlbltwYXJ0XS5zaG91bGRDYXB0dXJlKSB7XG4gICAgICAgICAgICAgICAgcGFyYW1zW25hbWVdID0gcGFydFxuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGN1ck5vZGVzID0gdGVtcE5vZGVzXG4gICAgfVxuXG4gICAgY29uc3QgbGVuID0gaGFuZGxlclNldHMubGVuZ3RoXG4gICAgaWYgKGxlbiA9PT0gMCkgcmV0dXJuIG51bGxcbiAgICBpZiAobGVuID09PSAxKSByZXR1cm4geyBoYW5kbGVyczogW2hhbmRsZXJTZXRzWzBdLmhhbmRsZXJdLCBwYXJhbXMgfVxuXG4gICAgY29uc3QgaGFuZGxlcnMgPSBoYW5kbGVyU2V0c1xuICAgICAgLnNvcnQoKGEsIGIpID0+IHtcbiAgICAgICAgcmV0dXJuIGEuc2NvcmUgLSBiLnNjb3JlXG4gICAgICB9KVxuICAgICAgLm1hcCgocykgPT4ge1xuICAgICAgICByZXR1cm4gcy5oYW5kbGVyXG4gICAgICB9KVxuXG4gICAgcmV0dXJuIHsgaGFuZGxlcnMsIHBhcmFtcyB9XG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFDQSxTQUFTLGVBQWUsUUFBUSxrQkFBaUI7QUFFakQsU0FBUyxTQUFTLEVBQUUsZ0JBQWdCLEVBQUUsVUFBVSxRQUFRLHFCQUFvQjtBQVE1RSxTQUFTLFVBQWEsSUFBYSxFQUFFLElBQVk7RUFDL0MsSUFBSyxJQUFJLElBQUksR0FBRyxNQUFNLEtBQUssUUFBUSxDQUFDLE1BQU0sRUFBRSxJQUFJLEtBQUssSUFBSztJQUN4RCxJQUFJLE9BQU8sS0FBSyxRQUFRLENBQUMsRUFBRSxLQUFLLFlBQVksS0FBSyxRQUFRLENBQUMsRUFBRSxDQUFDLEVBQUUsS0FBSyxNQUFNO01BQ3hFLE9BQU87SUFDVDtFQUNGO0VBQ0EsTUFBTSxRQUFRLE9BQU8sTUFBTSxDQUFDLEtBQUssUUFBUTtFQUN6QyxJQUFLLElBQUksSUFBSSxHQUFHLE1BQU0sTUFBTSxNQUFNLEVBQUUsSUFBSSxLQUFLLElBQUs7SUFDaEQsSUFBSSxVQUFVLEtBQUssQ0FBQyxFQUFFLEVBQUUsT0FBTztNQUM3QixPQUFPO0lBQ1Q7RUFDRjtFQUVBLE9BQU87QUFDVDtBQUVBLE9BQU8sTUFBTTtFQUNYLFFBQXdDO0VBRXhDLFNBQWlDO0VBQ2pDLFNBQW1CO0VBQ25CLFFBQWdCLEVBQUM7RUFDakIsS0FBWTtFQUNaLGdCQUFnRDtFQUNoRCxnQkFBeUIsTUFBSztFQUU5QixZQUFZLE1BQWUsRUFBRSxPQUFXLEVBQUUsUUFBa0MsQ0FBRTtJQUM1RSxJQUFJLENBQUMsUUFBUSxHQUFHLFlBQVksQ0FBQztJQUM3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