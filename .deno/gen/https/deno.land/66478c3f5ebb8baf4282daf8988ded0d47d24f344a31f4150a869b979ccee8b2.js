import { raw } from '../helper/html/index.ts';
import { escapeToBuffer, stringBufferToString } from '../utils/html.ts';
import { globalContexts } from './context.ts';
import { normalizeIntrinsicElementProps } from './utils.ts';
const emptyTags = [
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'keygen',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr'
];
const booleanAttributes = [
  'allowfullscreen',
  'async',
  'autofocus',
  'autoplay',
  'checked',
  'controls',
  'default',
  'defer',
  'disabled',
  'formnovalidate',
  'hidden',
  'inert',
  'ismap',
  'itemscope',
  'loop',
  'multiple',
  'muted',
  'nomodule',
  'novalidate',
  'open',
  'playsinline',
  'readonly',
  'required',
  'reversed',
  'selected'
];
const childrenToStringToBuffer = (children, buffer)=>{
  for(let i = 0, len = children.length; i < len; i++){
    const child = children[i];
    if (typeof child === 'string') {
      escapeToBuffer(child, buffer);
    } else if (typeof child === 'boolean' || child === null || child === undefined) {
      continue;
    } else if (child instanceof JSXNode) {
      child.toStringToBuffer(buffer);
    } else if (typeof child === 'number' || child.isEscaped) {
      buffer[0] += child;
    } else if (child instanceof Promise) {
      buffer.unshift('', child);
    } else {
      // `child` type is `Child[]`, so stringify recursively
      childrenToStringToBuffer(child, buffer);
    }
  }
};
export class JSXNode {
  tag;
  props;
  key;
  children;
  isEscaped = true;
  localContexts;
  constructor(tag, props, children){
    this.tag = tag;
    this.props = props;
    this.children = children;
  }
  toString() {
    const buffer = [
      ''
    ];
    this.localContexts?.forEach(([context, value])=>{
      context.values.push(value);
    });
    try {
      this.toStringToBuffer(buffer);
    } finally{
      this.localContexts?.forEach(([context])=>{
        context.values.pop();
      });
    }
    return buffer.length === 1 ? buffer[0] : stringBufferToString(buffer);
  }
  toStringToBuffer(buffer) {
    const tag = this.tag;
    const props = this.props;
    let { children } = this;
    buffer[0] += `<${tag}`;
    const propsKeys = Object.keys(props || {});
    for(let i = 0, len = propsKeys.length; i < len; i++){
      const key = propsKeys[i];
      const v = props[key];
      // object to style strings
      if (key === 'style' && typeof v === 'object') {
        const styles = Object.keys(v).map((k)=>{
          const property = k.replace(/[A-Z]/g, (match)=>`-${match.toLowerCase()}`);
          return `${property}:${v[k]}`;
        }).join(';');
        buffer[0] += ' style="';
        escapeToBuffer(styles, buffer);
        buffer[0] += '"';
      } else if (typeof v === 'string') {
        buffer[0] += ` ${key}="`;
        escapeToBuffer(v, buffer);
        buffer[0] += '"';
      } else if (v === null || v === undefined) {
      // Do nothing
      } else if (typeof v === 'number' || v.isEscaped) {
        buffer[0] += ` ${key}="${v}"`;
      } else if (typeof v === 'boolean' && booleanAttributes.includes(key)) {
        if (v) {
          buffer[0] += ` ${key}=""`;
        }
      } else if (key === 'dangerouslySetInnerHTML') {
        if (children.length > 0) {
          throw 'Can only set one of `children` or `props.dangerouslySetInnerHTML`.';
        }
        children = [
          raw(v.__html)
        ];
      } else if (v instanceof Promise) {
        buffer[0] += ` ${key}="`;
        buffer.unshift('"', v);
      } else if (typeof v === 'function') {
        if (!key.startsWith('on')) {
          throw `Invalid prop '${key}' of type 'function' supplied to '${tag}'.`;
        }
      // maybe event handler for client components, just ignore in server components
      } else {
        buffer[0] += ` ${key}="`;
        escapeToBuffer(v.toString(), buffer);
        buffer[0] += '"';
      }
    }
    if (emptyTags.includes(tag) && children.length === 0) {
      buffer[0] += '/>';
      return;
    }
    buffer[0] += '>';
    childrenToStringToBuffer(children, buffer);
    buffer[0] += `</${tag}>`;
  }
}
class JSXFunctionNode extends JSXNode {
  toStringToBuffer(buffer) {
    const { children } = this;
    const res = this.tag.call(null, {
      ...this.props,
      children: children.length <= 1 ? children[0] : children
    });
    if (res instanceof Promise) {
      if (globalContexts.length === 0) {
        buffer.unshift('', res);
      } else {
        // save current contexts for resuming
        const currentContexts = globalContexts.map((c)=>[
            c,
            c.values.at(-1)
          ]);
        buffer.unshift('', res.then((childRes)=>{
          if (childRes instanceof JSXNode) {
            childRes.localContexts = currentContexts;
          }
          return childRes;
        }));
      }
    } else if (res instanceof JSXNode) {
      res.toStringToBuffer(buffer);
    } else if (typeof res === 'number' || res.isEscaped) {
      buffer[0] += res;
    } else {
      escapeToBuffer(res, buffer);
    }
  }
}
export class JSXFragmentNode extends JSXNode {
  toStringToBuffer(buffer) {
    childrenToStringToBuffer(this.children, buffer);
  }
}
export const jsx = (tag, props, ...children)=>{
  let key;
  if (props) {
    key = props?.key;
    delete props['key'];
  }
  const node = jsxFn(tag, props, children);
  node.key = key;
  return node;
};
export const jsxFn = (tag, props, children)=>{
  if (typeof tag === 'function') {
    return new JSXFunctionNode(tag, props, children);
  } else {
    normalizeIntrinsicElementProps(props);
    return new JSXNode(tag, props, children);
  }
};
const shallowEqual = (a, b)=>{
  if (a === b) {
    return true;
  }
  const aKeys = Object.keys(a).sort();
  const bKeys = Object.keys(b).sort();
  if (aKeys.length !== bKeys.length) {
    return false;
  }
  for(let i = 0, len = aKeys.length; i < len; i++){
    if (aKeys[i] === 'children' && bKeys[i] === 'children' && !a.children?.length && !b.children?.length) {
      continue;
    } else if (a[aKeys[i]] !== b[aKeys[i]]) {
      return false;
    }
  }
  return true;
};
export const memo = (component, propsAreEqual = shallowEqual)=>{
  let computed = undefined;
  let prevProps = undefined;
  return (props)=>{
    if (prevProps && !propsAreEqual(prevProps, props)) {
      computed = undefined;
    }
    prevProps = props;
    return computed ||= component(props);
  };
};
export const Fragment = ({ children })=>{
  return new JSXFragmentNode('', {}, Array.isArray(children) ? children : children ? [
    children
  ] : []);
};
export const isValidElement = (element)=>{
  return !!(element && typeof element === 'object' && 'tag' in element && 'props' in element && 'children' in element);
};
export const cloneElement = (element, props, ...children)=>{
  return jsxFn(element.tag, {
    ...element.props,
    ...props
  }, // eslint-disable-next-line @typescript-eslint/no-explicit-any
  children.length ? children : element.children || []);
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvanN4L2Jhc2UudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgcmF3IH0gZnJvbSAnLi4vaGVscGVyL2h0bWwvaW5kZXgudHMnXG5pbXBvcnQgeyBlc2NhcGVUb0J1ZmZlciwgc3RyaW5nQnVmZmVyVG9TdHJpbmcgfSBmcm9tICcuLi91dGlscy9odG1sLnRzJ1xuaW1wb3J0IHR5cGUgeyBTdHJpbmdCdWZmZXIsIEh0bWxFc2NhcGVkLCBIdG1sRXNjYXBlZFN0cmluZyB9IGZyb20gJy4uL3V0aWxzL2h0bWwudHMnXG5pbXBvcnQgdHlwZSB7IENvbnRleHQgfSBmcm9tICcuL2NvbnRleHQudHMnXG5pbXBvcnQgeyBnbG9iYWxDb250ZXh0cyB9IGZyb20gJy4vY29udGV4dC50cydcbmltcG9ydCB0eXBlIHsgSW50cmluc2ljRWxlbWVudHMgYXMgSW50cmluc2ljRWxlbWVudHNEZWZpbmVkIH0gZnJvbSAnLi9pbnRyaW5zaWMtZWxlbWVudHMudHMnXG5pbXBvcnQgeyBub3JtYWxpemVJbnRyaW5zaWNFbGVtZW50UHJvcHMgfSBmcm9tICcuL3V0aWxzLnRzJ1xuXG4vLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuZXhwb3J0IHR5cGUgUHJvcHMgPSBSZWNvcmQ8c3RyaW5nLCBhbnk+XG5leHBvcnQgdHlwZSBGQzxUID0gUHJvcHM+ID0gKHByb3BzOiBUKSA9PiBIdG1sRXNjYXBlZFN0cmluZyB8IFByb21pc2U8SHRtbEVzY2FwZWRTdHJpbmc+XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1uYW1lc3BhY2VcbiAgbmFtZXNwYWNlIEpTWCB7XG4gICAgdHlwZSBFbGVtZW50ID0gSHRtbEVzY2FwZWRTdHJpbmcgfCBQcm9taXNlPEh0bWxFc2NhcGVkU3RyaW5nPlxuICAgIGludGVyZmFjZSBFbGVtZW50Q2hpbGRyZW5BdHRyaWJ1dGUge1xuICAgICAgY2hpbGRyZW46IENoaWxkXG4gICAgfVxuICAgIGludGVyZmFjZSBJbnRyaW5zaWNFbGVtZW50cyBleHRlbmRzIEludHJpbnNpY0VsZW1lbnRzRGVmaW5lZCB7XG4gICAgICBbdGFnTmFtZTogc3RyaW5nXTogUHJvcHNcbiAgICB9XG4gIH1cbn1cblxuY29uc3QgZW1wdHlUYWdzID0gW1xuICAnYXJlYScsXG4gICdiYXNlJyxcbiAgJ2JyJyxcbiAgJ2NvbCcsXG4gICdlbWJlZCcsXG4gICdocicsXG4gICdpbWcnLFxuICAnaW5wdXQnLFxuICAna2V5Z2VuJyxcbiAgJ2xpbmsnLFxuICAnbWV0YScsXG4gICdwYXJhbScsXG4gICdzb3VyY2UnLFxuICAndHJhY2snLFxuICAnd2JyJyxcbl1cbmNvbnN0IGJvb2xlYW5BdHRyaWJ1dGVzID0gW1xuICAnYWxsb3dmdWxsc2NyZWVuJyxcbiAgJ2FzeW5jJyxcbiAgJ2F1dG9mb2N1cycsXG4gICdhdXRvcGxheScsXG4gICdjaGVja2VkJyxcbiAgJ2NvbnRyb2xzJyxcbiAgJ2RlZmF1bHQnLFxuICAnZGVmZXInLFxuICAnZGlzYWJsZWQnLFxuICAnZm9ybW5vdmFsaWRhdGUnLFxuICAnaGlkZGVuJyxcbiAgJ2luZXJ0JyxcbiAgJ2lzbWFwJyxcbiAgJ2l0ZW1zY29wZScsXG4gICdsb29wJyxcbiAgJ211bHRpcGxlJyxcbiAgJ211dGVkJyxcbiAgJ25vbW9kdWxlJyxcbiAgJ25vdmFsaWRhdGUnLFxuICAnb3BlbicsXG4gICdwbGF5c2lubGluZScsXG4gICdyZWFkb25seScsXG4gICdyZXF1aXJlZCcsXG4gICdyZXZlcnNlZCcsXG4gICdzZWxlY3RlZCcsXG5dXG5cbmNvbnN0IGNoaWxkcmVuVG9TdHJpbmdUb0J1ZmZlciA9IChjaGlsZHJlbjogQ2hpbGRbXSwgYnVmZmVyOiBTdHJpbmdCdWZmZXIpOiB2b2lkID0+IHtcbiAgZm9yIChsZXQgaSA9IDAsIGxlbiA9IGNoaWxkcmVuLmxlbmd0aDsgaSA8IGxlbjsgaSsrKSB7XG4gICAgY29uc3QgY2hpbGQgPSBjaGlsZHJlbltpXVxuICAgIGlmICh0eXBlb2YgY2hpbGQgPT09ICdzdHJpbmcnKSB7XG4gICAgICBlc2NhcGVUb0J1ZmZlcihjaGlsZCwgYnVmZmVyKVxuICAgIH0gZWxzZSBpZiAodHlwZW9mIGNoaWxkID09PSAnYm9vbGVhbicgfHwgY2hpbGQgPT09IG51bGwgfHwgY2hpbGQgPT09IHVuZGVmaW5lZCkge1xuICAgICAgY29udGludWVcbiAgICB9IGVsc2UgaWYgKGNoaWxkIGluc3RhbmNlb2YgSlNYTm9kZSkge1xuICAgICAgY2hpbGQudG9TdHJpbmdUb0J1ZmZlcihidWZmZXIpXG4gICAgfSBlbHNlIGlmIChcbiAgICAgIHR5cGVvZiBjaGlsZCA9PT0gJ251bWJlcicgfHxcbiAgICAgIChjaGlsZCBhcyB1bmtub3duIGFzIHsgaXNFc2NhcGVkOiBib29sZWFuIH0pLmlzRXNjYXBlZFxuICAgICkge1xuICAgICAgOyhidWZmZXJbMF0gYXMgc3RyaW5nKSArPSBjaGlsZFxuICAgIH0gZWxzZSBpZiAoY2hpbGQgaW5zdGFuY2VvZiBQcm9taXNlKSB7XG4gICAgICBidWZmZXIudW5zaGlmdCgnJywgY2hpbGQpXG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIGBjaGlsZGAgdHlwZSBpcyBgQ2hpbGRbXWAsIHNvIHN0cmluZ2lmeSByZWN1cnNpdmVseVxuICAgICAgY2hpbGRyZW5Ub1N0cmluZ1RvQnVmZmVyKGNoaWxkLCBidWZmZXIpXG4gICAgfVxuICB9XG59XG5cbnR5cGUgTG9jYWxDb250ZXh0cyA9IFtDb250ZXh0PHVua25vd24+LCB1bmtub3duXVtdXG5leHBvcnQgdHlwZSBDaGlsZCA9XG4gIHwgc3RyaW5nXG4gIHwgUHJvbWlzZTxzdHJpbmc+XG4gIHwgbnVtYmVyXG4gIHwgSlNYTm9kZVxuICB8IG51bGxcbiAgfCB1bmRlZmluZWRcbiAgfCBib29sZWFuXG4gIHwgQ2hpbGRbXVxuZXhwb3J0IGNsYXNzIEpTWE5vZGUgaW1wbGVtZW50cyBIdG1sRXNjYXBlZCB7XG4gIHRhZzogc3RyaW5nIHwgRnVuY3Rpb25cbiAgcHJvcHM6IFByb3BzXG4gIGtleT86IHN0cmluZ1xuICBjaGlsZHJlbjogQ2hpbGRbXVxuICBpc0VzY2FwZWQ6IHRydWUgPSB0cnVlIGFzIGNvbnN0XG4gIGxvY2FsQ29udGV4dHM/OiBMb2NhbENvbnRleHRzXG4gIGNvbnN0cnVjdG9yKHRhZzogc3RyaW5nIHwgRnVuY3Rpb24sIHByb3BzOiBQcm9wcywgY2hpbGRyZW46IENoaWxkW10pIHtcbiAgICB0aGlzLnRhZyA9IHRhZ1xuICAgIHRoaXMucHJvcHMgPSBwcm9wc1xuICAgIHRoaXMuY2hpbGRyZW4gPSBjaGlsZHJlblxuICB9XG5cbiAgdG9TdHJpbmcoKTogc3RyaW5nIHwgUHJvbWlzZTxzdHJpbmc+IHtcbiAgICBjb25zdCBidWZmZXI6IFN0cmluZ0J1ZmZlciA9IFsnJ11cbiAgICB0aGlzLmxvY2FsQ29udGV4dHM/LmZvckVhY2goKFtjb250ZXh0LCB2YWx1ZV0pID0+IHtcbiAgICAgIGNvbnRleHQudmFsdWVzLnB1c2godmFsdWUpXG4gICAgfSlcbiAgICB0cnkge1xuICAgICAgdGhpcy50b1N0cmluZ1RvQnVmZmVyKGJ1ZmZlcilcbiAgICB9IGZpbmFsbHkge1xuICAgICAgdGhpcy5sb2NhbENvbnRleHRzPy5mb3JFYWNoKChbY29udGV4dF0pID0+IHtcbiAgICAgICAgY29udGV4dC52YWx1ZXMucG9wKClcbiAgICAgIH0pXG4gICAgfVxuICAgIHJldHVybiBidWZmZXIubGVuZ3RoID09PSAxID8gYnVmZmVyWzBdIDogc3RyaW5nQnVmZmVyVG9TdHJpbmcoYnVmZmVyKVxuICB9XG5cbiAgdG9TdHJpbmdUb0J1ZmZlcihidWZmZXI6IFN0cmluZ0J1ZmZlcik6IHZvaWQge1xuICAgIGNvbnN0IHRhZyA9IHRoaXMudGFnIGFzIHN0cmluZ1xuICAgIGNvbnN0IHByb3BzID0gdGhpcy5wcm9wc1xuICAgIGxldCB7IGNoaWxkcmVuIH0gPSB0aGlzXG5cbiAgICBidWZmZXJbMF0gKz0gYDwke3RhZ31gXG5cbiAgICBjb25zdCBwcm9wc0tleXMgPSBPYmplY3Qua2V5cyhwcm9wcyB8fCB7fSlcblxuICAgIGZvciAobGV0IGkgPSAwLCBsZW4gPSBwcm9wc0tleXMubGVuZ3RoOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGNvbnN0IGtleSA9IHByb3BzS2V5c1tpXVxuICAgICAgY29uc3QgdiA9IHByb3BzW2tleV1cbiAgICAgIC8vIG9iamVjdCB0byBzdHlsZSBzdHJpbmdzXG4gICAgICBpZiAoa2V5ID09PSAnc3R5bGUnICYmIHR5cGVvZiB2ID09PSAnb2JqZWN0Jykge1xuICAgICAgICBjb25zdCBzdHlsZXMgPSBPYmplY3Qua2V5cyh2KVxuICAgICAgICAgIC5tYXAoKGspID0+IHtcbiAgICAgICAgICAgIGNvbnN0IHByb3BlcnR5ID0gay5yZXBsYWNlKC9bQS1aXS9nLCAobWF0Y2gpID0+IGAtJHttYXRjaC50b0xvd2VyQ2FzZSgpfWApXG4gICAgICAgICAgICByZXR1cm4gYCR7cHJvcGVydHl9OiR7dltrXX1gXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuam9pbignOycpXG4gICAgICAgIGJ1ZmZlclswXSArPSAnIHN0eWxlPVwiJ1xuICAgICAgICBlc2NhcGVUb0J1ZmZlcihzdHlsZXMsIGJ1ZmZlcilcbiAgICAgICAgYnVmZmVyWzBdICs9ICdcIidcbiAgICAgIH0gZWxzZSBpZiAodHlwZW9mIHYgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgIGJ1ZmZlclswXSArPSBgICR7a2V5fT1cImBcbiAgICAgICAgZXNjYXBlVG9CdWZmZXIodiwgYnVmZmVyKVxuICAgICAgICBidWZmZXJbMF0gKz0gJ1wiJ1xuICAgICAgfSBlbHNlIGlmICh2ID09PSBudWxsIHx8IHYgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAvLyBEbyBub3RoaW5nXG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiB2ID09PSAnbnVtYmVyJyB8fCAodiBhcyBIdG1sRXNjYXBlZCkuaXNFc2NhcGVkKSB7XG4gICAgICAgIGJ1ZmZlclswXSArPSBgICR7a2V5fT1cIiR7dn1cImBcbiAgICAgIH0gZWxzZSBpZiAodHlwZW9mIHYgPT09ICdib29sZWFuJyAmJiBib29sZWFuQXR0cmlidXRlcy5pbmNsdWRlcyhrZXkpKSB7XG4gICAgICAgIGlmICh2KSB7XG4gICAgICAgICAgYnVmZmVyWzBdICs9IGAgJHtrZXl9PVwiXCJgXG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnZGFuZ2Vyb3VzbHlTZXRJbm5lckhUTUwnKSB7XG4gICAgICAgIGlmIChjaGlsZHJlbi5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgdGhyb3cgJ0NhbiBvbmx5IHNldCBvbmUgb2YgYGNoaWxkcmVuYCBvciBgcHJvcHMuZGFuZ2Vyb3VzbHlTZXRJbm5lckhUTUxgLidcbiAgICAgICAgfVxuXG4gICAgICAgIGNoaWxkcmVuID0gW3Jhdyh2Ll9faHRtbCldXG4gICAgICB9IGVsc2UgaWYgKHYgaW5zdGFuY2VvZiBQcm9taXNlKSB7XG4gICAgICAgIGJ1ZmZlclswXSArPSBgICR7a2V5fT1cImBcbiAgICAgICAgYnVmZmVyLnVuc2hpZnQoJ1wiJywgdilcbiAgICAgIH0gZWxzZSBpZiAodHlwZW9mIHYgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgaWYgKCFrZXkuc3RhcnRzV2l0aCgnb24nKSkge1xuICAgICAgICAgIHRocm93IGBJbnZhbGlkIHByb3AgJyR7a2V5fScgb2YgdHlwZSAnZnVuY3Rpb24nIHN1cHBsaWVkIHRvICcke3RhZ30nLmBcbiAgICAgICAgfVxuICAgICAgICAvLyBtYXliZSBldmVudCBoYW5kbGVyIGZvciBjbGllbnQgY29tcG9uZW50cywganVzdCBpZ25vcmUgaW4gc2VydmVyIGNvbXBvbmVudHNcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGJ1ZmZlclswXSArPSBgICR7a2V5fT1cImBcbiAgICAgICAgZXNjYXBlVG9CdWZmZXIodi50b1N0cmluZygpLCBidWZmZXIpXG4gICAgICAgIGJ1ZmZlclswXSArPSAnXCInXG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGVtcHR5VGFncy5pbmNsdWRlcyh0YWcgYXMgc3RyaW5nKSAmJiBjaGlsZHJlbi5sZW5ndGggPT09IDApIHtcbiAgICAgIGJ1ZmZlclswXSArPSAnLz4nXG4gICAgICByZXR1cm5cbiAgICB9XG5cbiAgICBidWZmZXJbMF0gKz0gJz4nXG5cbiAgICBjaGlsZHJlblRvU3RyaW5nVG9CdWZmZXIoY2hpbGRyZW4sIGJ1ZmZlcilcblxuICAgIGJ1ZmZlclswXSArPSBgPC8ke3RhZ30+YFxuICB9XG59XG5cbmNsYXNzIEpTWEZ1bmN0aW9uTm9kZSBleHRlbmRzIEpTWE5vZGUge1xuICB0b1N0cmluZ1RvQnVmZmVyKGJ1ZmZlcjogU3RyaW5nQnVmZmVyKTogdm9pZCB7XG4gICAgY29uc3QgeyBjaGlsZHJlbiB9ID0gdGhpc1xuXG4gICAgY29uc3QgcmVzID0gKHRoaXMudGFnIGFzIEZ1bmN0aW9uKS5jYWxsKG51bGwsIHtcbiAgICAgIC4uLnRoaXMucHJvcHMsXG4gICAgICBjaGlsZHJlbjogY2hpbGRyZW4ubGVuZ3RoIDw9IDEgPyBjaGlsZHJlblswXSA6IGNoaWxkcmVuLFxuICAgIH0pXG5cbiAgICBpZiAocmVzIGluc3RhbmNlb2YgUHJvbWlzZSkge1xuICAgICAgaWYgKGdsb2JhbENvbnRleHRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICBidWZmZXIudW5zaGlmdCgnJywgcmVzKVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gc2F2ZSBjdXJyZW50IGNvbnRleHRzIGZvciByZXN1bWluZ1xuICAgICAgICBjb25zdCBjdXJyZW50Q29udGV4dHM6IExvY2FsQ29udGV4dHMgPSBnbG9iYWxDb250ZXh0cy5tYXAoKGMpID0+IFtjLCBjLnZhbHVlcy5hdCgtMSldKVxuICAgICAgICBidWZmZXIudW5zaGlmdChcbiAgICAgICAgICAnJyxcbiAgICAgICAgICByZXMudGhlbigoY2hpbGRSZXMpID0+IHtcbiAgICAgICAgICAgIGlmIChjaGlsZFJlcyBpbnN0YW5jZW9mIEpTWE5vZGUpIHtcbiAgICAgICAgICAgICAgY2hpbGRSZXMubG9jYWxDb250ZXh0cyA9IGN1cnJlbnRDb250ZXh0c1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmV0dXJuIGNoaWxkUmVzXG4gICAgICAgICAgfSlcbiAgICAgICAgKVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocmVzIGluc3RhbmNlb2YgSlNYTm9kZSkge1xuICAgICAgcmVzLnRvU3RyaW5nVG9CdWZmZXIoYnVmZmVyKVxuICAgIH0gZWxzZSBpZiAodHlwZW9mIHJlcyA9PT0gJ251bWJlcicgfHwgKHJlcyBhcyBIdG1sRXNjYXBlZCkuaXNFc2NhcGVkKSB7XG4gICAgICBidWZmZXJbMF0gKz0gcmVzXG4gICAgfSBlbHNlIHtcbiAgICAgIGVzY2FwZVRvQnVmZmVyKHJlcywgYnVmZmVyKVxuICAgIH1cbiAgfVxufVxuXG5leHBvcnQgY2xhc3MgSlNYRnJhZ21lbnROb2RlIGV4dGVuZHMgSlNYTm9kZSB7XG4gIHRvU3RyaW5nVG9CdWZmZXIoYnVmZmVyOiBTdHJpbmdCdWZmZXIpOiB2b2lkIHtcbiAgICBjaGlsZHJlblRvU3RyaW5nVG9CdWZmZXIodGhpcy5jaGlsZHJlbiwgYnVmZmVyKVxuICB9XG59XG5cbmV4cG9ydCBjb25zdCBqc3ggPSAoXG4gIHRhZzogc3RyaW5nIHwgRnVuY3Rpb24sXG4gIHByb3BzOiBQcm9wcyxcbiAgLi4uY2hpbGRyZW46IChzdHJpbmcgfCBIdG1sRXNjYXBlZFN0cmluZylbXVxuKTogSlNYTm9kZSA9PiB7XG4gIGxldCBrZXlcbiAgaWYgKHByb3BzKSB7XG4gICAga2V5ID0gcHJvcHM/LmtleVxuICAgIGRlbGV0ZSBwcm9wc1sna2V5J11cbiAgfVxuICBjb25zdCBub2RlID0ganN4Rm4odGFnLCBwcm9wcywgY2hpbGRyZW4pXG4gIG5vZGUua2V5ID0ga2V5XG4gIHJldHVybiBub2RlXG59XG5cbmV4cG9ydCBjb25zdCBqc3hGbiA9IChcbiAgdGFnOiBzdHJpbmcgfCBGdW5jdGlvbixcbiAgcHJvcHM6IFByb3BzLFxuICBjaGlsZHJlbjogKHN0cmluZyB8IEh0bWxFc2NhcGVkU3RyaW5nKVtdXG4pOiBKU1hOb2RlID0+IHtcbiAgaWYgKHR5cGVvZiB0YWcgPT09ICdmdW5jdGlvbicpIHtcbiAgICByZXR1cm4gbmV3IEpTWEZ1bmN0aW9uTm9kZSh0YWcsIHByb3BzLCBjaGlsZHJlbilcbiAgfSBlbHNlIHtcbiAgICBub3JtYWxpemVJbnRyaW5zaWNFbGVtZW50UHJvcHMocHJvcHMpXG4gICAgcmV0dXJuIG5ldyBKU1hOb2RlKHRhZywgcHJvcHMsIGNoaWxkcmVuKVxuICB9XG59XG5cbmNvbnN0IHNoYWxsb3dFcXVhbCA9IChhOiBQcm9wcywgYjogUHJvcHMpOiBib29sZWFuID0+IHtcbiAgaWYgKGEgPT09IGIpIHtcbiAgICByZXR1cm4gdHJ1ZVxuICB9XG5cbiAgY29uc3QgYUtleXMgPSBPYmplY3Qua2V5cyhhKS5zb3J0KClcbiAgY29uc3QgYktleXMgPSBPYmplY3Qua2V5cyhiKS5zb3J0KClcbiAgaWYgKGFLZXlzLmxlbmd0aCAhPT0gYktleXMubGVuZ3RoKSB7XG4gICAgcmV0dXJuIGZhbHNlXG4gIH1cblxuICBmb3IgKGxldCBpID0gMCwgbGVuID0gYUtleXMubGVuZ3RoOyBpIDwgbGVuOyBpKyspIHtcbiAgICBpZiAoXG4gICAgICBhS2V5c1tpXSA9PT0gJ2NoaWxkcmVuJyAmJlxuICAgICAgYktleXNbaV0gPT09ICdjaGlsZHJlbicgJiZcbiAgICAgICFhLmNoaWxkcmVuPy5sZW5ndGggJiZcbiAgICAgICFiLmNoaWxkcmVuPy5sZW5ndGhcbiAgICApIHtcbiAgICAgIGNvbnRpbnVlXG4gICAgfSBlbHNlIGlmIChhW2FLZXlzW2ldXSAhPT0gYlthS2V5c1tpXV0pIHtcbiAgICAgIHJldHVybiBmYWxzZVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlXG59XG5cbmV4cG9ydCBjb25zdCBtZW1vID0gPFQ+KFxuICBjb21wb25lbnQ6IEZDPFQ+LFxuICBwcm9wc0FyZUVxdWFsOiAocHJldlByb3BzOiBSZWFkb25seTxUPiwgbmV4dFByb3BzOiBSZWFkb25seTxUPikgPT4gYm9vbGVhbiA9IHNoYWxsb3dFcXVhbFxuKTogRkM8VD4gPT4ge1xuICBsZXQgY29tcHV0ZWQ6IEh0bWxFc2NhcGVkU3RyaW5nIHwgUHJvbWlzZTxIdG1sRXNjYXBlZFN0cmluZz4gfCB1bmRlZmluZWQgPSB1bmRlZmluZWRcbiAgbGV0IHByZXZQcm9wczogVCB8IHVuZGVmaW5lZCA9IHVuZGVmaW5lZFxuICByZXR1cm4gKChwcm9wczogVCAmIHsgY2hpbGRyZW4/OiBDaGlsZCB9KTogSHRtbEVzY2FwZWRTdHJpbmcgfCBQcm9taXNlPEh0bWxFc2NhcGVkU3RyaW5nPiA9PiB7XG4gICAgaWYgKHByZXZQcm9wcyAmJiAhcHJvcHNBcmVFcXVhbChwcmV2UHJvcHMsIHByb3BzKSkge1xuICAgICAgY29tcHV0ZWQgPSB1bmRlZmluZWRcbiAgICB9XG4gICAgcHJldlByb3BzID0gcHJvcHNcbiAgICByZXR1cm4gKGNvbXB1dGVkIHx8PSBjb21wb25lbnQocHJvcHMpKVxuICB9KSBhcyBGQzxUPlxufVxuXG5leHBvcnQgY29uc3QgRnJhZ21lbnQgPSAoe1xuICBjaGlsZHJlbixcbn06IHtcbiAga2V5Pzogc3RyaW5nXG4gIGNoaWxkcmVuPzogQ2hpbGQgfCBIdG1sRXNjYXBlZFN0cmluZ1xufSk6IEh0bWxFc2NhcGVkU3RyaW5nID0+IHtcbiAgcmV0dXJuIG5ldyBKU1hGcmFnbWVudE5vZGUoXG4gICAgJycsXG4gICAge30sXG4gICAgQXJyYXkuaXNBcnJheShjaGlsZHJlbikgPyBjaGlsZHJlbiA6IGNoaWxkcmVuID8gW2NoaWxkcmVuXSA6IFtdXG4gICkgYXMgbmV2ZXJcbn1cblxuZXhwb3J0IGNvbnN0IGlzVmFsaWRFbGVtZW50ID0gKGVsZW1lbnQ6IHVua25vd24pOiBlbGVtZW50IGlzIEpTWE5vZGUgPT4ge1xuICByZXR1cm4gISEoXG4gICAgZWxlbWVudCAmJlxuICAgIHR5cGVvZiBlbGVtZW50ID09PSAnb2JqZWN0JyAmJlxuICAgICd0YWcnIGluIGVsZW1lbnQgJiZcbiAgICAncHJvcHMnIGluIGVsZW1lbnQgJiZcbiAgICAnY2hpbGRyZW4nIGluIGVsZW1lbnRcbiAgKVxufVxuXG5leHBvcnQgY29uc3QgY2xvbmVFbGVtZW50ID0gPFQgZXh0ZW5kcyBKU1hOb2RlIHwgSlNYLkVsZW1lbnQ+KFxuICBlbGVtZW50OiBULFxuICBwcm9wczogUGFydGlhbDxQcm9wcz4sXG4gIC4uLmNoaWxkcmVuOiBDaGlsZFtdXG4pOiBUID0+IHtcbiAgcmV0dXJuIGpzeEZuKFxuICAgIChlbGVtZW50IGFzIEpTWE5vZGUpLnRhZyxcbiAgICB7IC4uLihlbGVtZW50IGFzIEpTWE5vZGUpLnByb3BzLCAuLi5wcm9wcyB9LFxuICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgY2hpbGRyZW4ubGVuZ3RoID8gY2hpbGRyZW4gOiAoKGVsZW1lbnQgYXMgSlNYTm9kZSkuY2hpbGRyZW4gYXMgYW55KSB8fCBbXVxuICApIGFzIFRcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxTQUFTLEdBQUcsUUFBUSwwQkFBeUI7QUFDN0MsU0FBUyxjQUFjLEVBQUUsb0JBQW9CLFFBQVEsbUJBQWtCO0FBR3ZFLFNBQVMsY0FBYyxRQUFRLGVBQWM7QUFFN0MsU0FBUyw4QkFBOEIsUUFBUSxhQUFZO0FBbUIzRCxNQUFNLFlBQVk7RUFDaEI7RUFDQTtFQUNBO0VBQ0E7RUFDQTtFQUNBO0VBQ0E7RUFDQTtFQUNBO0VBQ0E7RUFDQTtFQUNBO0VBQ0E7RUFDQTtFQUNBO0NBQ0Q7QUFDRCxNQUFNLG9CQUFvQjtFQUN4QjtFQUNBO0VBQ0E7RUFDQTtFQUNBO0VBQ0E7RUFDQTtFQUNBO0VBQ0E7RUFDQTtFQUNBO0VBQ0E7RUFDQTtFQUNBO0VBQ0E7RUFDQTtFQUNBO0VBQ0E7RUFDQTtFQUNBO0VBQ0E7RUFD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