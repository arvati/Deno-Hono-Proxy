import { toArray } from '../children.ts';
import { DOM_RENDERER, DOM_ERROR_HANDLER, DOM_STASH, DOM_INTERNAL_TAG } from '../constants.ts';
import { globalContexts as globalJSXContexts, useContext } from '../context.ts';
import { STASH_EFFECT } from '../hooks/index.ts';
import { styleObjectForEach } from '../utils.ts';
import { createContext } from './context.ts'; // import dom-specific versions
const HONO_PORTAL_ELEMENT = '_hp';
const eventAliasMap = {
  Change: 'Input',
  DoubleClick: 'DblClick'
};
const nameSpaceMap = {
  svg: 'http://www.w3.org/2000/svg',
  math: 'http://www.w3.org/1998/Math/MathML'
};
const skipProps = new Set([
  'children'
]);
export const buildDataStack = [];
let nameSpaceContext = undefined;
const isNodeString = (node)=>'t' in node;
const getEventSpec = (key)=>{
  const match = key.match(/^on([A-Z][a-zA-Z]+?(?:PointerCapture)?)(Capture)?$/);
  if (match) {
    const [, eventName, capture] = match;
    return [
      (eventAliasMap[eventName] || eventName).toLowerCase(),
      !!capture
    ];
  }
  return undefined;
};
const applyProps = (container, attributes, oldAttributes)=>{
  attributes ||= {};
  for (const [key, value] of Object.entries(attributes)){
    if (!skipProps.has(key) && (!oldAttributes || oldAttributes[key] !== value)) {
      const eventSpec = getEventSpec(key);
      if (eventSpec) {
        if (oldAttributes) {
          container.removeEventListener(eventSpec[0], oldAttributes[key], eventSpec[1]);
        }
        if (value != null) {
          if (typeof value !== 'function') {
            throw new Error(`Event handler for "${key}" is not a function`);
          }
          container.addEventListener(eventSpec[0], value, eventSpec[1]);
        }
      } else if (key === 'dangerouslySetInnerHTML' && value) {
        container.innerHTML = value.__html;
      } else if (key === 'ref') {
        if (typeof value === 'function') {
          value(container);
        } else if (value && 'current' in value) {
          value.current = container;
        }
      } else if (key === 'style') {
        const style = container.style;
        if (typeof value === 'string') {
          style.cssText = value;
        } else {
          style.cssText = '';
          if (value != null) {
            styleObjectForEach(value, style.setProperty.bind(style));
          }
        }
      } else {
        const nodeName = container.nodeName;
        if (key === 'value') {
          if (nodeName === 'INPUT' || nodeName === 'TEXTAREA' || nodeName === 'SELECT') {
            container.value = value === null || value === undefined || value === false ? null : value;
            if (nodeName === 'TEXTAREA') {
              container.textContent = value;
              continue;
            } else if (nodeName === 'SELECT') {
              if (container.selectedIndex === -1) {
                container.selectedIndex = 0;
              }
              continue;
            }
          }
        } else if (key === 'checked' && nodeName === 'INPUT' || key === 'selected' && nodeName === 'OPTION') {
          container[key] = value;
        }
        if (value === null || value === undefined || value === false) {
          container.removeAttribute(key);
        } else if (value === true) {
          container.setAttribute(key, '');
        } else if (typeof value === 'string' || typeof value === 'number') {
          container.setAttribute(key, value);
        } else {
          container.setAttribute(key, value.toString());
        }
      }
    }
  }
  if (oldAttributes) {
    for (const [key, value] of Object.entries(oldAttributes)){
      if (!skipProps.has(key) && !(key in attributes)) {
        const eventSpec = getEventSpec(key);
        if (eventSpec) {
          container.removeEventListener(eventSpec[0], value, eventSpec[1]);
        } else if (key === 'ref') {
          if (typeof value === 'function') {
            value(null);
          } else {
            value.current = null;
          }
        } else {
          container.removeAttribute(key);
        }
      }
    }
  }
};
const invokeTag = (context, node)=>{
  if (node.s) {
    const res = node.s;
    node.s = undefined;
    return res;
  }
  node[DOM_STASH][0] = 0;
  buildDataStack.push([
    context,
    node
  ]);
  const func = node.tag[DOM_RENDERER] || node.tag;
  try {
    return [
      func.call(null, {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ...func.defaultProps || {},
        ...node.props
      })
    ];
  } finally{
    buildDataStack.pop();
  }
};
const getNextChildren = (node, container, nextChildren, childrenToRemove, callbacks)=>{
  childrenToRemove.push(...node.vR);
  if (typeof node.tag === 'function') {
    node[DOM_STASH][1][STASH_EFFECT]?.forEach((data)=>callbacks.push(data));
  }
  node.vC.forEach((child)=>{
    if (isNodeString(child)) {
      nextChildren.push(child);
    } else {
      if (typeof child.tag === 'function' || child.tag === '') {
        child.c = container;
        getNextChildren(child, container, nextChildren, childrenToRemove, callbacks);
      } else {
        nextChildren.push(child);
        childrenToRemove.push(...child.vR);
      }
    }
  });
};
const findInsertBefore = (node)=>{
  if (!node) {
    return null;
  } else if (node.e) {
    return node.e;
  }
  if (node.vC) {
    for(let i = 0, len = node.vC.length; i < len; i++){
      const e = findInsertBefore(node.vC[i]);
      if (e) {
        return e;
      }
    }
  }
  return findInsertBefore(node.nN);
};
const removeNode = (node)=>{
  if (!isNodeString(node)) {
    node[DOM_STASH]?.[1][STASH_EFFECT]?.forEach((data)=>data[2]?.());
    if (node.e && node.props?.ref) {
      if (typeof node.props.ref === 'function') {
        node.props.ref(null);
      } else {
        node.props.ref.current = null;
      }
    }
    node.vC?.forEach(removeNode);
  }
  if (node.tag !== HONO_PORTAL_ELEMENT) {
    node.e?.remove();
  }
  if (typeof node.tag === 'function') {
    updateMap.delete(node);
    fallbackUpdateFnArrayMap.delete(node);
  }
};
const apply = (node, container)=>{
  node.c = container;
  applyNodeObject(node, container);
};
const applyNode = (node, container)=>{
  if (isNodeString(node)) {
    container.textContent = node.t;
  } else {
    applyNodeObject(node, container);
  }
};
const findChildNodeIndex = (childNodes, child)=>{
  if (!child) {
    return;
  }
  for(let i = 0, len = childNodes.length; i < len; i++){
    if (childNodes[i] === child) {
      return i;
    }
  }
  return;
};
const applyNodeObject = (node, container)=>{
  const next = [];
  const remove = [];
  const callbacks = [];
  getNextChildren(node, container, next, remove, callbacks);
  const childNodes = container.childNodes;
  let offset = findChildNodeIndex(childNodes, findInsertBefore(node.nN)) ?? findChildNodeIndex(childNodes, next.find((n)=>n.e)?.e) ?? childNodes.length;
  for(let i = 0, len = next.length; i < len; i++, offset++){
    const child = next[i];
    let el;
    if (isNodeString(child)) {
      if (child.e && child.d) {
        child.e.textContent = child.t;
      }
      child.d = false;
      el = child.e ||= document.createTextNode(child.t);
    } else {
      el = child.e ||= child.n ? document.createElementNS(child.n, child.tag) : document.createElement(child.tag);
      applyProps(el, child.props, child.pP);
      applyNode(child, el);
    }
    if (childNodes[offset] !== el && childNodes[offset - 1] !== child.e && child.tag !== HONO_PORTAL_ELEMENT) {
      container.insertBefore(el, childNodes[offset] || null);
    }
  }
  remove.forEach(removeNode);
  callbacks.forEach(([, cb])=>cb?.());
  requestAnimationFrame(()=>{
    callbacks.forEach(([, , , cb])=>cb?.());
  });
};
const fallbackUpdateFnArrayMap = new WeakMap();
export const build = (context, node, topLevelErrorHandlerNode, children)=>{
  let errorHandler;
  children ||= typeof node.tag == 'function' ? invokeTag(context, node) : toArray(node.props.children);
  if (children[0]?.tag === '') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    errorHandler = children[0][DOM_ERROR_HANDLER];
    topLevelErrorHandlerNode ||= node;
  }
  const oldVChildren = node.vC ? [
    ...node.vC
  ] : [];
  const vChildren = [];
  const vChildrenToRemove = [];
  let prevNode;
  try {
    children.flat().forEach((c)=>{
      let child = buildNode(c);
      if (child) {
        if (prevNode) {
          prevNode.nN = child;
        }
        prevNode = child;
        if (typeof child.tag === 'function' && // eslint-disable-next-line @typescript-eslint/no-explicit-any
        !child.tag[DOM_INTERNAL_TAG] && globalJSXContexts.length > 0) {
          child[DOM_STASH][2] = globalJSXContexts.map((c)=>[
              c,
              c.values.at(-1)
            ]);
        }
        let oldChild;
        const i = oldVChildren.findIndex((c)=>c.key === child.key);
        if (i !== -1) {
          oldChild = oldVChildren[i];
          oldVChildren.splice(i, 1);
        }
        if (oldChild) {
          if (isNodeString(child)) {
            if (!isNodeString(oldChild)) {
              vChildrenToRemove.push(oldChild);
            } else {
              if (oldChild.t !== child.t) {
                oldChild.t = child.t // update text content
                ;
                oldChild.d = true;
              }
              child = oldChild;
            }
          } else if (oldChild.tag !== child.tag) {
            vChildrenToRemove.push(oldChild);
          } else {
            oldChild.pP = oldChild.props;
            oldChild.props = child.props;
            if (typeof child.tag === 'function') {
              oldChild[DOM_STASH][2] = child[DOM_STASH][2] || [];
            }
            child = oldChild;
          }
        } else if (!isNodeString(child) && nameSpaceContext) {
          const ns = useContext(nameSpaceContext);
          if (ns) {
            child.n = ns;
          }
        }
        if (!isNodeString(child)) {
          build(context, child, topLevelErrorHandlerNode);
        }
        vChildren.push(child);
      }
    });
    node.vC = vChildren;
    vChildrenToRemove.push(...oldVChildren);
    node.vR = vChildrenToRemove;
  } catch (e) {
    if (errorHandler) {
      const fallbackUpdateFn = ()=>update([
          0,
          false,
          context[2]
        ], topLevelErrorHandlerNode);
      const fallbackUpdateFnArray = fallbackUpdateFnArrayMap.get(topLevelErrorHandlerNode) || [];
      fallbackUpdateFnArray.push(fallbackUpdateFn);
      fallbackUpdateFnArrayMap.set(topLevelErrorHandlerNode, fallbackUpdateFnArray);
      const fallback = errorHandler(e, ()=>{
        const fnArray = fallbackUpdateFnArrayMap.get(topLevelErrorHandlerNode);
        if (fnArray) {
          const i = fnArray.indexOf(fallbackUpdateFn);
          if (i !== -1) {
            fnArray.splice(i, 1);
            return fallbackUpdateFn();
          }
        }
      });
      if (fallback) {
        if (context[0] === 1) {
          context[1] = true;
        } else {
          build(context, node, topLevelErrorHandlerNode, [
            fallback
          ]);
        }
        return;
      }
    }
    throw e;
  }
};
const buildNode = (node)=>{
  if (node === undefined || node === null || typeof node === 'boolean') {
    return undefined;
  } else if (typeof node === 'string' || typeof node === 'number') {
    return {
      t: node.toString(),
      d: true
    };
  } else {
    if (typeof node.tag === 'function') {
      if (node[DOM_STASH]) {
        node = {
          ...node
        };
      }
      node[DOM_STASH] = [
        0,
        []
      ];
    } else {
      const ns = nameSpaceMap[node.tag];
      if (ns) {
        node.n = ns;
        nameSpaceContext ||= createContext('');
        node.props.children = [
          {
            tag: nameSpaceContext.Provider,
            props: {
              value: ns,
              children: node.props.children
            }
          }
        ];
      }
    }
    return node;
  }
};
const replaceContainer = (node, from, to)=>{
  if (node.c === from) {
    node.c = to;
    node.vC.forEach((child)=>replaceContainer(child, from, to));
  }
};
const updateSync = (context, node)=>{
  node[DOM_STASH][2]?.forEach(([c, v])=>{
    c.values.push(v);
  });
  build(context, node, undefined);
  node[DOM_STASH][2]?.forEach(([c])=>{
    c.values.pop();
  });
  if (context[0] !== 1 || !context[1]) {
    apply(node, node.c);
  }
};
const updateMap = new WeakMap();
const currentUpdateSets = [];
export const update = async (context, node)=>{
  const existing = updateMap.get(node);
  if (existing) {
    // execute only the last update() call, so the previous update will be canceled.
    existing[0](undefined);
  }
  let resolve;
  const promise = new Promise((r)=>resolve = r);
  updateMap.set(node, [
    resolve,
    ()=>{
      if (context[2]) {
        context[2](context, node, (context)=>{
          updateSync(context, node);
        }).then(()=>resolve(node));
      } else {
        updateSync(context, node);
        resolve(node);
      }
    }
  ]);
  if (currentUpdateSets.length) {
    currentUpdateSets.at(-1).add(node);
  } else {
    await Promise.resolve();
    const latest = updateMap.get(node);
    if (latest) {
      updateMap.delete(node);
      latest[1]();
    }
  }
  return promise;
};
export const render = (jsxNode, container)=>{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const node = buildNode({
    tag: '',
    props: {
      children: jsxNode
    }
  });
  const context = [];
  context[4] = true // start top level render
  ;
  build(context, node, undefined);
  context[4] = false // finish top level render
  ;
  const fragment = document.createDocumentFragment();
  apply(node, fragment);
  replaceContainer(node, fragment, container);
  container.replaceChildren(fragment);
};
export const flushSync = (callback)=>{
  const set = new Set();
  currentUpdateSets.push(set);
  callback();
  set.forEach((node)=>{
    const latest = updateMap.get(node);
    if (latest) {
      updateMap.delete(node);
      latest[1]();
    }
  });
  currentUpdateSets.pop();
};
export const createPortal = (children, container, key)=>({
    tag: HONO_PORTAL_ELEMENT,
    props: {
      children
    },
    key,
    e: container
  });
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2pzeC9kb20vcmVuZGVyLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgSlNYTm9kZSB9IGZyb20gJy4uL2Jhc2UudHMnXG5pbXBvcnQgdHlwZSB7IEZDLCBDaGlsZCwgUHJvcHMgfSBmcm9tICcuLi9iYXNlLnRzJ1xuaW1wb3J0IHsgdG9BcnJheSB9IGZyb20gJy4uL2NoaWxkcmVuLnRzJ1xuaW1wb3J0IHsgRE9NX1JFTkRFUkVSLCBET01fRVJST1JfSEFORExFUiwgRE9NX1NUQVNILCBET01fSU5URVJOQUxfVEFHIH0gZnJvbSAnLi4vY29uc3RhbnRzLnRzJ1xuaW1wb3J0IHR5cGUgeyBDb250ZXh0IGFzIEpTWENvbnRleHQgfSBmcm9tICcuLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHsgZ2xvYmFsQ29udGV4dHMgYXMgZ2xvYmFsSlNYQ29udGV4dHMsIHVzZUNvbnRleHQgfSBmcm9tICcuLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHR5cGUgeyBFZmZlY3REYXRhIH0gZnJvbSAnLi4vaG9va3MvaW5kZXgudHMnXG5pbXBvcnQgeyBTVEFTSF9FRkZFQ1QgfSBmcm9tICcuLi9ob29rcy9pbmRleC50cydcbmltcG9ydCB7IHN0eWxlT2JqZWN0Rm9yRWFjaCB9IGZyb20gJy4uL3V0aWxzLnRzJ1xuaW1wb3J0IHsgY3JlYXRlQ29udGV4dCB9IGZyb20gJy4vY29udGV4dC50cycgLy8gaW1wb3J0IGRvbS1zcGVjaWZpYyB2ZXJzaW9uc1xuXG5jb25zdCBIT05PX1BPUlRBTF9FTEVNRU5UID0gJ19ocCdcblxuY29uc3QgZXZlbnRBbGlhc01hcDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgQ2hhbmdlOiAnSW5wdXQnLFxuICBEb3VibGVDbGljazogJ0RibENsaWNrJyxcbn0gYXMgY29uc3RcblxuY29uc3QgbmFtZVNwYWNlTWFwOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBzdmc6ICdodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZycsXG4gIG1hdGg6ICdodHRwOi8vd3d3LnczLm9yZy8xOTk4L01hdGgvTWF0aE1MJyxcbn0gYXMgY29uc3RcblxuY29uc3Qgc2tpcFByb3BzID0gbmV3IFNldChbJ2NoaWxkcmVuJ10pXG5cbi8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG5leHBvcnQgdHlwZSBIYXNSZW5kZXJUb0RvbSA9IEZDPGFueT4gJiB7IFtET01fUkVOREVSRVJdOiBGQzxhbnk+IH1cbi8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG5leHBvcnQgdHlwZSBFcnJvckhhbmRsZXIgPSAoZXJyb3I6IGFueSwgcmV0cnk6ICgpID0+IHZvaWQpID0+IENoaWxkIHwgdW5kZWZpbmVkXG5cbnR5cGUgQ29udGFpbmVyID0gSFRNTEVsZW1lbnQgfCBEb2N1bWVudEZyYWdtZW50XG50eXBlIExvY2FsSlNYQ29udGV4dHMgPSBbSlNYQ29udGV4dDx1bmtub3duPiwgdW5rbm93bl1bXSB8IHVuZGVmaW5lZFxudHlwZSBTdXBwb3J0ZWRFbGVtZW50ID0gSFRNTEVsZW1lbnQgfCBTVkdFbGVtZW50IHwgTWF0aE1MRWxlbWVudFxuXG5leHBvcnQgdHlwZSBOb2RlT2JqZWN0ID0ge1xuICBwUDogUHJvcHMgfCB1bmRlZmluZWQgLy8gcHJldmlvdXMgcHJvcHNcbiAgbk46IE5vZGUgfCB1bmRlZmluZWQgLy8gbmV4dCBub2RlXG4gIHZDOiBOb2RlW10gLy8gdmlydHVhbCBkb20gY2hpbGRyZW5cbiAgdlI6IE5vZGVbXSAvLyB2aXJ0dWFsIGRvbSBjaGlsZHJlbiB0byByZW1vdmVcbiAgcz86IE5vZGVbXSAvLyBzaGFkb3cgdmlydHVhbCBkb20gY2hpbGRyZW5cbiAgbj86IHN0cmluZyAvLyBuYW1lc3BhY2VcbiAgYzogQ29udGFpbmVyIHwgdW5kZWZpbmVkIC8vIGNvbnRhaW5lclxuICBlOiBTdXBwb3J0ZWRFbGVtZW50IHwgVGV4dCB8IHVuZGVmaW5lZCAvLyByZW5kZXJlZCBlbGVtZW50XG4gIFtET01fU1RBU0hdOlxuICAgIHwgW1xuICAgICAgICBudW1iZXIsIC8vIGN1cnJlbnQgaG9vayBpbmRleFxuICAgICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgICBhbnlbXVtdLCAvLyBzdGFzaCBmb3IgaG9va3NcbiAgICAgICAgTG9jYWxKU1hDb250ZXh0cyAvLyBjb250ZXh0XG4gICAgICBdXG4gICAgfCBbXG4gICAgICAgIG51bWJlcixcbiAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICAgICAgYW55W11bXVxuICAgICAgXVxufSAmIEpTWE5vZGVcbnR5cGUgTm9kZVN0cmluZyA9IHtcbiAgdDogc3RyaW5nIC8vIHRleHQgY29udGVudFxuICBkOiBib29sZWFuIC8vIGlzIGRpcnR5XG59ICYge1xuICBlPzogVGV4dFxuICAvLyBsaWtlIGEgTm9kZU9iamVjdFxuICB2QzogdW5kZWZpbmVkXG4gIG5OOiB1bmRlZmluZWRcbiAgLy8gZnJvbSBKU1hOb2RlXG4gIGtleTogdW5kZWZpbmVkXG4gIHRhZzogdW5kZWZpbmVkXG59XG5leHBvcnQgdHlwZSBOb2RlID0gTm9kZVN0cmluZyB8IE5vZGVPYmplY3RcblxuZXhwb3J0IHR5cGUgUGVuZGluZ1R5cGUgPVxuICB8IDAgLy8gbm8gcGVuZGluZ1xuICB8IDEgLy8gZ2xvYmFsXG4gIHwgMiAvLyBob29rXG5leHBvcnQgdHlwZSBVcGRhdGVIb29rID0gKFxuICBjb250ZXh0OiBDb250ZXh0LFxuICBub2RlOiBOb2RlLFxuICBjYjogKGNvbnRleHQ6IENvbnRleHQpID0+IHZvaWRcbikgPT4gUHJvbWlzZTx2b2lkPlxuZXhwb3J0IHR5cGUgQ29udGV4dCA9XG4gIHwgW1xuICAgICAgUGVuZGluZ1R5cGUsIC8vIFBlbmRpbmdUeXBlXG4gICAgICBib29sZWFuLCAvLyBnb3QgYW4gZXJyb3JcbiAgICAgIFVwZGF0ZUhvb2ssIC8vIHVwZGF0ZSBob29rXG4gICAgICBib29sZWFuLCAvLyBpcyBpbiB2aWV3IHRyYW5zaXRpb25cbiAgICAgIGJvb2xlYW4gLy8gaXMgaW4gdG9wIGxldmVsIHJlbmRlclxuICAgIF1cbiAgfCBbUGVuZGluZ1R5cGUsIGJvb2xlYW4sIFVwZGF0ZUhvb2ssIGJvb2xlYW5dXG4gIHwgW1BlbmRpbmdUeXBlLCBib29sZWFuLCBVcGRhdGVIb29rXVxuICB8IFtQZW5kaW5nVHlwZSwgYm9vbGVhbl1cbiAgfCBbUGVuZGluZ1R5cGVdXG4gIHwgW11cblxuZXhwb3J0IGNvbnN0IGJ1aWxkRGF0YVN0YWNrOiBbQ29udGV4dCwgTm9kZV1bXSA9IFtdXG5cbmxldCBuYW1lU3BhY2VDb250ZXh0OiBKU1hDb250ZXh0PHN0cmluZz4gfCB1bmRlZmluZWQgPSB1bmRlZmluZWRcblxuY29uc3QgaXNOb2RlU3RyaW5nID0gKG5vZGU6IE5vZGUpOiBub2RlIGlzIE5vZGVTdHJpbmcgPT4gJ3QnIGluIChub2RlIGFzIE5vZGVTdHJpbmcpXG5cbmNvbnN0IGdldEV2ZW50U3BlYyA9IChrZXk6IHN0cmluZyk6IFtzdHJpbmcsIGJvb2xlYW5dIHwgdW5kZWZpbmVkID0+IHtcbiAgY29uc3QgbWF0Y2ggPSBrZXkubWF0Y2goL15vbihbQS1aXVthLXpBLVpdKz8oPzpQb2ludGVyQ2FwdHVyZSk/KShDYXB0dXJlKT8kLylcbiAgaWYgKG1hdGNoKSB7XG4gICAgY29uc3QgWywgZXZlbnROYW1lLCBjYXB0dXJlXSA9IG1hdGNoXG4gICAgcmV0dXJuIFsoZXZlbnRBbGlhc01hcFtldmVudE5hbWVdIHx8IGV2ZW50TmFtZSkudG9Mb3dlckNhc2UoKSwgISFjYXB0dXJlXVxuICB9XG4gIHJldHVybiB1bmRlZmluZWRcbn1cblxuY29uc3QgYXBwbHlQcm9wcyA9IChjb250YWluZXI6IFN1cHBvcnRlZEVsZW1lbnQsIGF0dHJpYnV0ZXM6IFByb3BzLCBvbGRBdHRyaWJ1dGVzPzogUHJvcHMpID0+IHtcbiAgYXR0cmlidXRlcyB8fD0ge31cbiAgZm9yIChjb25zdCBba2V5LCB2YWx1ZV0gb2YgT2JqZWN0LmVudHJpZXMoYXR0cmlidXRlcykpIHtcbiAgICBpZiAoIXNraXBQcm9wcy5oYXMoa2V5KSAmJiAoIW9sZEF0dHJpYnV0ZXMgfHwgb2xkQXR0cmlidXRlc1trZXldICE9PSB2YWx1ZSkpIHtcbiAgICAgIGNvbnN0IGV2ZW50U3BlYyA9IGdldEV2ZW50U3BlYyhrZXkpXG4gICAgICBpZiAoZXZlbnRTcGVjKSB7XG4gICAgICAgIGlmIChvbGRBdHRyaWJ1dGVzKSB7XG4gICAgICAgICAgY29udGFpbmVyLnJlbW92ZUV2ZW50TGlzdGVuZXIoZXZlbnRTcGVjWzBdLCBvbGRBdHRyaWJ1dGVzW2tleV0sIGV2ZW50U3BlY1sxXSlcbiAgICAgICAgfVxuICAgICAgICBpZiAodmFsdWUgIT0gbnVsbCkge1xuICAgICAgICAgIGlmICh0eXBlb2YgdmFsdWUgIT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICAgIHRocm93IG5ldyBFcnJvcihgRXZlbnQgaGFuZGxlciBmb3IgXCIke2tleX1cIiBpcyBub3QgYSBmdW5jdGlvbmApXG4gICAgICAgICAgfVxuICAgICAgICAgIGNvbnRhaW5lci5hZGRFdmVudExpc3RlbmVyKGV2ZW50U3BlY1swXSwgdmFsdWUsIGV2ZW50U3BlY1sxXSlcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdkYW5nZXJvdXNseVNldElubmVySFRNTCcgJiYgdmFsdWUpIHtcbiAgICAgICAgY29udGFpbmVyLmlubmVySFRNTCA9IHZhbHVlLl9faHRtbFxuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdyZWYnKSB7XG4gICAgICAgIGlmICh0eXBlb2YgdmFsdWUgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICB2YWx1ZShjb250YWluZXIpXG4gICAgICAgIH0gZWxzZSBpZiAodmFsdWUgJiYgJ2N1cnJlbnQnIGluIHZhbHVlKSB7XG4gICAgICAgICAgdmFsdWUuY3VycmVudCA9IGNvbnRhaW5lclxuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ3N0eWxlJykge1xuICAgICAgICBjb25zdCBzdHlsZSA9IGNvbnRhaW5lci5zdHlsZVxuICAgICAgICBpZiAodHlwZW9mIHZhbHVlID09PSAnc3RyaW5nJykge1xuICAgICAgICAgIHN0eWxlLmNzc1RleHQgPSB2YWx1ZVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN0eWxlLmNzc1RleHQgPSAnJ1xuICAgICAgICAgIGlmICh2YWx1ZSAhPSBudWxsKSB7XG4gICAgICAgICAgICBzdHlsZU9iamVjdEZvckVhY2godmFsdWUsIHN0eWxlLnNldFByb3BlcnR5LmJpbmQoc3R5bGUpKVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3Qgbm9kZU5hbWUgPSBjb250YWluZXIubm9kZU5hbWVcbiAgICAgICAgaWYgKGtleSA9PT0gJ3ZhbHVlJykge1xuICAgICAgICAgIGlmIChub2RlTmFtZSA9PT0gJ0lOUFVUJyB8fCBub2RlTmFtZSA9PT0gJ1RFWFRBUkVBJyB8fCBub2RlTmFtZSA9PT0gJ1NFTEVDVCcpIHtcbiAgICAgICAgICAgIDsoY29udGFpbmVyIGFzIEhUTUxJbnB1dEVsZW1lbnQpLnZhbHVlID1cbiAgICAgICAgICAgICAgdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCB8fCB2YWx1ZSA9PT0gZmFsc2UgPyBudWxsIDogdmFsdWVcblxuICAgICAgICAgICAgaWYgKG5vZGVOYW1lID09PSAnVEVYVEFSRUEnKSB7XG4gICAgICAgICAgICAgIGNvbnRhaW5lci50ZXh0Q29udGVudCA9IHZhbHVlXG4gICAgICAgICAgICAgIGNvbnRpbnVlXG4gICAgICAgICAgICB9IGVsc2UgaWYgKG5vZGVOYW1lID09PSAnU0VMRUNUJykge1xuICAgICAgICAgICAgICBpZiAoKGNvbnRhaW5lciBhcyBIVE1MU2VsZWN0RWxlbWVudCkuc2VsZWN0ZWRJbmRleCA9PT0gLTEpIHtcbiAgICAgICAgICAgICAgICA7KGNvbnRhaW5lciBhcyBIVE1MU2VsZWN0RWxlbWVudCkuc2VsZWN0ZWRJbmRleCA9IDBcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICBjb250aW51ZVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgICAoa2V5ID09PSAnY2hlY2tlZCcgJiYgbm9kZU5hbWUgPT09ICdJTlBVVCcpIHx8XG4gICAgICAgICAgKGtleSA9PT0gJ3NlbGVjdGVkJyAmJiBub2RlTmFtZSA9PT0gJ09QVElPTicpXG4gICAgICAgICkge1xuICAgICAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICAgICAgOyhjb250YWluZXIgYXMgYW55KVtrZXldID0gdmFsdWVcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkIHx8IHZhbHVlID09PSBmYWxzZSkge1xuICAgICAgICAgIGNvbnRhaW5lci5yZW1vdmVBdHRyaWJ1dGUoa2V5KVxuICAgICAgICB9IGVsc2UgaWYgKHZhbHVlID09PSB0cnVlKSB7XG4gICAgICAgICAgY29udGFpbmVyLnNldEF0dHJpYnV0ZShrZXksICcnKVxuICAgICAgICB9IGVsc2UgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gJ3N0cmluZycgfHwgdHlwZW9mIHZhbHVlID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIGNvbnRhaW5lci5zZXRBdHRyaWJ1dGUoa2V5LCB2YWx1ZSBhcyBzdHJpbmcpXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29udGFpbmVyLnNldEF0dHJpYnV0ZShrZXksIHZhbHVlLnRvU3RyaW5nKCkpXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgaWYgKG9sZEF0dHJpYnV0ZXMpIHtcbiAgICBmb3IgKGNvbnN0IFtrZXksIHZhbHVlXSBvZiBPYmplY3QuZW50cmllcyhvbGRBdHRyaWJ1dGVzKSkge1xuICAgICAgaWYgKCFza2lwUHJvcHMuaGFzKGtleSkgJiYgIShrZXkgaW4gYXR0cmlidXRlcykpIHtcbiAgICAgICAgY29uc3QgZXZlbnRTcGVjID0gZ2V0RXZlbnRTcGVjKGtleSlcbiAgICAgICAgaWYgKGV2ZW50U3BlYykge1xuICAgICAgICAgIGNvbnRhaW5lci5yZW1vdmVFdmVudExpc3RlbmVyKGV2ZW50U3BlY1swXSwgdmFsdWUsIGV2ZW50U3BlY1sxXSlcbiAgICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdyZWYnKSB7XG4gICAgICAgICAgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICAgICAgdmFsdWUobnVsbClcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdmFsdWUuY3VycmVudCA9IG51bGxcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29udGFpbmVyLnJlbW92ZUF0dHJpYnV0ZShrZXkpXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cblxuY29uc3QgaW52b2tlVGFnID0gKGNvbnRleHQ6IENvbnRleHQsIG5vZGU6IE5vZGVPYmplY3QpOiBDaGlsZFtdID0+IHtcbiAgaWYgKG5vZGUucykge1xuICAgIGNvbnN0IHJlcyA9IG5vZGUuc1xuICAgIG5vZGUucyA9IHVuZGVmaW5lZFxuICAgIHJldHVybiByZXMgYXMgQ2hpbGRbXVxuICB9XG5cbiAgbm9kZVtET01fU1RBU0hdWzBdID0gMFxuICBidWlsZERhdGFTdGFjay5wdXNoKFtjb250ZXh0LCBub2RlXSlcbiAgY29uc3QgZnVuYyA9IChub2RlLnRhZyBhcyBIYXNSZW5kZXJUb0RvbSlbRE9NX1JFTkRFUkVSXSB8fCBub2RlLnRhZ1xuICB0cnkge1xuICAgIHJldHVybiBbXG4gICAgICBmdW5jLmNhbGwobnVsbCwge1xuICAgICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgICAuLi4oKGZ1bmMgYXMgYW55KS5kZWZhdWx0UHJvcHMgfHwge30pLFxuICAgICAgICAuLi5ub2RlLnByb3BzLFxuICAgICAgfSksXG4gICAgXVxuICB9IGZpbmFsbHkge1xuICAgIGJ1aWxkRGF0YVN0YWNrLnBvcCgpXG4gIH1cbn1cblxuY29uc3QgZ2V0TmV4dENoaWxkcmVuID0gKFxuICBub2RlOiBOb2RlT2JqZWN0LFxuICBjb250YWluZXI6IENvbnRhaW5lcixcbiAgbmV4dENoaWxkcmVuOiBOb2RlW10sXG4gIGNoaWxkcmVuVG9SZW1vdmU6IE5vZGVbXSxcbiAgY2FsbGJhY2tzOiBFZmZlY3REYXRhW11cbikgPT4ge1xuICBjaGlsZHJlblRvUmVtb3ZlLnB1c2goLi4ubm9kZS52UilcbiAgaWYgKHR5cGVvZiBub2RlLnRhZyA9PT0gJ2Z1bmN0aW9uJykge1xuICAgIG5vZGVbRE9NX1NUQVNIXVsxXVtTVEFTSF9FRkZFQ1RdPy5mb3JFYWNoKChkYXRhOiBFZmZlY3REYXRhKSA9PiBjYWxsYmFja3MucHVzaChkYXRhKSlcbiAgfVxuICBub2RlLnZDLmZvckVhY2goKGNoaWxkKSA9PiB7XG4gICAgaWYgKGlzTm9kZVN0cmluZyhjaGlsZCkpIHtcbiAgICAgIG5leHRDaGlsZHJlbi5wdXNoKGNoaWxkKVxuICAgIH0gZWxzZSB7XG4gICAgICBpZiAodHlwZW9mIGNoaWxkLnRhZyA9PT0gJ2Z1bmN0aW9uJyB8fCBjaGlsZC50YWcgPT09ICcnKSB7XG4gICAgICAgIGNoaWxkLmMgPSBjb250YWluZXJcbiAgICAgICAgZ2V0TmV4dENoaWxkcmVuKGNoaWxkLCBjb250YWluZXIsIG5leHRDaGlsZHJlbiwgY2hpbGRyZW5Ub1JlbW92ZSwgY2FsbGJhY2tzKVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgbmV4dENoaWxkcmVuLnB1c2goY2hpbGQpXG4gICAgICAgIGNoaWxkcmVuVG9SZW1vdmUucHVzaCguLi5jaGlsZC52UilcbiAgICAgIH1cbiAgICB9XG4gIH0pXG59XG5cbmNvbnN0IGZpbmRJbnNlcnRCZWZvcmUgPSAobm9kZTogTm9kZSB8IHVuZGVmaW5lZCk6IENoaWxkTm9kZSB8IG51bGwgPT4ge1xuICBpZiAoIW5vZGUpIHtcbiAgICByZXR1cm4gbnVsbFxuICB9IGVsc2UgaWYgKG5vZGUuZSkge1xuICAgIHJldHVybiBub2RlLmVcbiAgfVxuXG4gIGlmIChub2RlLnZDKSB7XG4gICAgZm9yIChsZXQgaSA9IDAsIGxlbiA9IG5vZGUudkMubGVuZ3RoOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGNvbnN0IGUgPSBmaW5kSW5zZXJ0QmVmb3JlKG5vZGUudkNbaV0pXG4gICAgICBpZiAoZSkge1xuICAgICAgICByZXR1cm4gZVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiBmaW5kSW5zZXJ0QmVmb3JlKG5vZGUubk4pXG59XG5cbmNvbnN0IHJlbW92ZU5vZGUgPSAobm9kZTogTm9kZSkgPT4ge1xuICBpZiAoIWlzTm9kZVN0cmluZyhub2RlKSkge1xuICAgIG5vZGVbRE9NX1NUQVNIXT8uWzFdW1NUQVNIX0VGRkVDVF0/LmZvckVhY2goKGRhdGE6IEVmZmVjdERhdGEpID0+IGRhdGFbMl0/LigpKVxuXG4gICAgaWYgKG5vZGUuZSAmJiBub2RlLnByb3BzPy5yZWYpIHtcbiAgICAgIGlmICh0eXBlb2Ygbm9kZS5wcm9wcy5yZWYgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgbm9kZS5wcm9wcy5yZWYobnVsbClcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG5vZGUucHJvcHMucmVmLmN1cnJlbnQgPSBudWxsXG4gICAgICB9XG4gICAgfVxuICAgIG5vZGUudkM/LmZvckVhY2gocmVtb3ZlTm9kZSlcbiAgfVxuICBpZiAobm9kZS50YWcgIT09IEhPTk9fUE9SVEFMX0VMRU1FTlQpIHtcbiAgICBub2RlLmU/LnJlbW92ZSgpXG4gIH1cbiAgaWYgKHR5cGVvZiBub2RlLnRhZyA9PT0gJ2Z1bmN0aW9uJykge1xuICAgIHVwZGF0ZU1hcC5kZWxldGUobm9kZSlcbiAgICBmYWxsYmFja1VwZGF0ZUZuQXJyYXlNYXAuZGVsZXRlKG5vZGUpXG4gIH1cbn1cblxuY29uc3QgYXBwbHkgPSAobm9kZTogTm9kZU9iamVjdCwgY29udGFpbmVyOiBDb250YWluZXIpID0+IHtcbiAgbm9kZS5jID0gY29udGFpbmVyXG4gIGFwcGx5Tm9kZU9iamVjdChub2RlLCBjb250YWluZXIpXG59XG5cbmNvbnN0IGFwcGx5Tm9kZSA9IChub2RlOiBOb2RlLCBjb250YWluZXI6IENvbnRhaW5lcikgPT4ge1xuICBpZiAoaXNOb2RlU3RyaW5nKG5vZGUpKSB7XG4gICAgY29udGFpbmVyLnRleHRDb250ZW50ID0gbm9kZS50XG4gIH0gZWxzZSB7XG4gICAgYXBwbHlOb2RlT2JqZWN0KG5vZGUsIGNvbnRhaW5lcilcbiAgfVxufVxuXG5jb25zdCBmaW5kQ2hpbGROb2RlSW5kZXggPSAoXG4gIGNoaWxkTm9kZXM6IE5vZGVMaXN0T2Y8Q2hpbGROb2RlPixcbiAgY2hpbGQ6IENoaWxkTm9kZSB8IG51bGwgfCB1bmRlZmluZWRcbik6IG51bWJlciB8IHVuZGVmaW5lZCA9PiB7XG4gIGlmICghY2hpbGQpIHtcbiAgICByZXR1cm5cbiAgfVxuXG4gIGZvciAobGV0IGkgPSAwLCBsZW4gPSBjaGlsZE5vZGVzLmxlbmd0aDsgaSA8IGxlbjsgaSsrKSB7XG4gICAgaWYgKGNoaWxkTm9kZXNbaV0gPT09IGNoaWxkKSB7XG4gICAgICByZXR1cm4gaVxuICAgIH1cbiAgfVxuXG4gIHJldHVyblxufVxuXG5jb25zdCBhcHBseU5vZGVPYmplY3QgPSAobm9kZTogTm9kZU9iamVjdCwgY29udGFpbmVyOiBDb250YWluZXIpID0+IHtcbiAgY29uc3QgbmV4dDogTm9kZVtdID0gW11cbiAgY29uc3QgcmVtb3ZlOiBOb2RlW10gPSBbXVxuICBjb25zdCBjYWxsYmFja3M6IEVmZmVjdERhdGFbXSA9IFtdXG4gIGdldE5leHRDaGlsZHJlbihub2RlLCBjb250YWluZXIsIG5leHQsIHJlbW92ZSwgY2FsbGJhY2tzKVxuXG4gIGNvbnN0IGNoaWxkTm9kZXMgPSBjb250YWluZXIuY2hpbGROb2Rlc1xuICBsZXQgb2Zmc2V0ID1cbiAgICBmaW5kQ2hpbGROb2RlSW5kZXgoY2hpbGROb2RlcywgZmluZEluc2VydEJlZm9yZShub2RlLm5OKSkgPz9cbiAgICBmaW5kQ2hpbGROb2RlSW5kZXgoY2hpbGROb2RlcywgbmV4dC5maW5kKChuKSA9PiBuLmUpPy5lKSA/P1xuICAgIGNoaWxkTm9kZXMubGVuZ3RoXG5cbiAgZm9yIChsZXQgaSA9IDAsIGxlbiA9IG5leHQubGVuZ3RoOyBpIDwgbGVuOyBpKyssIG9mZnNldCsrKSB7XG4gICAgY29uc3QgY2hpbGQgPSBuZXh0W2ldXG5cbiAgICBsZXQgZWw6IFN1cHBvcnRlZEVsZW1lbnQgfCBUZXh0XG4gICAgaWYgKGlzTm9kZVN0cmluZyhjaGlsZCkpIHtcbiAgICAgIGlmIChjaGlsZC5lICYmIGNoaWxkLmQpIHtcbiAgICAgICAgY2hpbGQuZS50ZXh0Q29udGVudCA9IGNoaWxkLnRcbiAgICAgIH1cbiAgICAgIGNoaWxkLmQgPSBmYWxzZVxuICAgICAgZWwgPSBjaGlsZC5lIHx8PSBkb2N1bWVudC5jcmVhdGVUZXh0Tm9kZShjaGlsZC50KVxuICAgIH0gZWxzZSB7XG4gICAgICBlbCA9IGNoaWxkLmUgfHw9IGNoaWxkLm5cbiAgICAgICAgPyAoZG9jdW1lbnQuY3JlYXRlRWxlbWVudE5TKGNoaWxkLm4sIGNoaWxkLnRhZyBhcyBzdHJpbmcpIGFzIFNWR0VsZW1lbnQgfCBNYXRoTUxFbGVtZW50KVxuICAgICAgICA6IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoY2hpbGQudGFnIGFzIHN0cmluZylcbiAgICAgIGFwcGx5UHJvcHMoZWwgYXMgSFRNTEVsZW1lbnQsIGNoaWxkLnByb3BzLCBjaGlsZC5wUClcbiAgICAgIGFwcGx5Tm9kZShjaGlsZCwgZWwgYXMgSFRNTEVsZW1lbnQpXG4gICAgfVxuICAgIGlmIChcbiAgICAgIGNoaWxkTm9kZXNbb2Zmc2V0XSAhPT0gZWwgJiZcbiAgICAgIGNoaWxkTm9kZXNbb2Zmc2V0IC0gMV0gIT09IGNoaWxkLmUgJiZcbiAgICAgIGNoaWxkLnRhZyAhPT0gSE9OT19QT1JUQUxfRUxFTUVOVFxuICAgICkge1xuICAgICAgY29udGFpbmVyLmluc2VydEJlZm9yZShlbCwgY2hpbGROb2Rlc1tvZmZzZXRdIHx8IG51bGwpXG4gICAgfVxuICB9XG4gIHJlbW92ZS5mb3JFYWNoKHJlbW92ZU5vZGUpXG4gIGNhbGxiYWNrcy5mb3JFYWNoKChbLCBjYl0pID0+IGNiPy4oKSlcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHtcbiAgICBjYWxsYmFja3MuZm9yRWFjaCgoWywgLCAsIGNiXSkgPT4gY2I/LigpKVxuICB9KVxufVxuXG5jb25zdCBmYWxsYmFja1VwZGF0ZUZuQXJyYXlNYXAgPSBuZXcgV2Vha01hcDxcbiAgTm9kZU9iamVjdCxcbiAgQXJyYXk8KCkgPT4gUHJvbWlzZTxOb2RlT2JqZWN0IHwgdW5kZWZpbmVkPj5cbj4oKVxuZXhwb3J0IGNvbnN0IGJ1aWxkID0gKFxuICBjb250ZXh0OiBDb250ZXh0LFxuICBub2RlOiBOb2RlT2JqZWN0LFxuICB0b3BMZXZlbEVycm9ySGFuZGxlck5vZGU6IE5vZGVPYmplY3QgfCB1bmRlZmluZWQsXG4gIGNoaWxkcmVuPzogQ2hpbGRbXVxuKTogdm9pZCA9PiB7XG4gIGxldCBlcnJvckhhbmRsZXI6IEVycm9ySGFuZGxlciB8IHVuZGVmaW5lZFxuICBjaGlsZHJlbiB8fD1cbiAgICB0eXBlb2Ygbm9kZS50YWcgPT0gJ2Z1bmN0aW9uJyA/IGludm9rZVRhZyhjb250ZXh0LCBub2RlKSA6IHRvQXJyYXkobm9kZS5wcm9wcy5jaGlsZHJlbilcbiAgaWYgKChjaGlsZHJlblswXSBhcyBKU1hOb2RlKT8udGFnID09PSAnJykge1xuICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgZXJyb3JIYW5kbGVyID0gKGNoaWxkcmVuWzBdIGFzIGFueSlbRE9NX0VSUk9SX0hBTkRMRVJdIGFzIEVycm9ySGFuZGxlclxuICAgIHRvcExldmVsRXJyb3JIYW5kbGVyTm9kZSB8fD0gbm9kZVxuICB9XG4gIGNvbnN0IG9sZFZDaGlsZHJlbjogTm9kZVtdID0gbm9kZS52QyA/IFsuLi5ub2RlLnZDXSA6IFtdXG4gIGNvbnN0IHZDaGlsZHJlbjogTm9kZVtdID0gW11cbiAgY29uc3QgdkNoaWxkcmVuVG9SZW1vdmU6IE5vZGVbXSA9IFtdXG4gIGxldCBwcmV2Tm9kZTogTm9kZSB8IHVuZGVmaW5lZFxuICB0cnkge1xuICAgIGNoaWxkcmVuLmZsYXQoKS5mb3JFYWNoKChjOiBDaGlsZCkgPT4ge1xuICAgICAgbGV0IGNoaWxkID0gYnVpbGROb2RlKGMpXG4gICAgICBpZiAoY2hpbGQpIHtcbiAgICAgICAgaWYgKHByZXZOb2RlKSB7XG4gICAgICAgICAgcHJldk5vZGUubk4gPSBjaGlsZFxuICAgICAgICB9XG4gICAgICAgIHByZXZOb2RlID0gY2hpbGRcblxuICAgICAgICBpZiAoXG4gICAgICAgICAgdHlwZW9mIGNoaWxkLnRhZyA9PT0gJ2Z1bmN0aW9uJyAmJlxuICAgICAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICAgICAgIShjaGlsZC50YWcgYXMgYW55KVtET01fSU5URVJOQUxfVEFHXSAmJlxuICAgICAgICAgIGdsb2JhbEpTWENvbnRleHRzLmxlbmd0aCA+IDBcbiAgICAgICAgKSB7XG4gICAgICAgICAgY2hpbGRbRE9NX1NUQVNIXVsyXSA9IGdsb2JhbEpTWENvbnRleHRzLm1hcCgoYykgPT4gW2MsIGMudmFsdWVzLmF0KC0xKV0pXG4gICAgICAgIH1cblxuICAgICAgICBsZXQgb2xkQ2hpbGQ6IE5vZGUgfCB1bmRlZmluZWRcbiAgICAgICAgY29uc3QgaSA9IG9sZFZDaGlsZHJlbi5maW5kSW5kZXgoKGMpID0+IGMua2V5ID09PSAoY2hpbGQgYXMgTm9kZSkua2V5KVxuICAgICAgICBpZiAoaSAhPT0gLTEpIHtcbiAgICAgICAgICBvbGRDaGlsZCA9IG9sZFZDaGlsZHJlbltpXVxuICAgICAgICAgIG9sZFZDaGlsZHJlbi5zcGxpY2UoaSwgMSlcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChvbGRDaGlsZCkge1xuICAgICAgICAgIGlmIChpc05vZGVTdHJpbmcoY2hpbGQpKSB7XG4gICAgICAgICAgICBpZiAoIWlzTm9kZVN0cmluZyhvbGRDaGlsZCkpIHtcbiAgICAgICAgICAgICAgdkNoaWxkcmVuVG9SZW1vdmUucHVzaChvbGRDaGlsZClcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIGlmIChvbGRDaGlsZC50ICE9PSBjaGlsZC50KSB7XG4gICAgICAgICAgICAgICAgb2xkQ2hpbGQudCA9IGNoaWxkLnQgLy8gdXBkYXRlIHRleHQgY29udGVudFxuICAgICAgICAgICAgICAgIG9sZENoaWxkLmQgPSB0cnVlXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgY2hpbGQgPSBvbGRDaGlsZFxuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSBpZiAob2xkQ2hpbGQudGFnICE9PSBjaGlsZC50YWcpIHtcbiAgICAgICAgICAgIHZDaGlsZHJlblRvUmVtb3ZlLnB1c2gob2xkQ2hpbGQpXG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIG9sZENoaWxkLnBQID0gb2xkQ2hpbGQucHJvcHNcbiAgICAgICAgICAgIG9sZENoaWxkLnByb3BzID0gY2hpbGQucHJvcHNcbiAgICAgICAgICAgIGlmICh0eXBlb2YgY2hpbGQudGFnID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgICAgIG9sZENoaWxkW0RPTV9TVEFTSF1bMl0gPSBjaGlsZFtET01fU1RBU0hdWzJdIHx8IFtdXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjaGlsZCA9IG9sZENoaWxkXG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2UgaWYgKCFpc05vZGVTdHJpbmcoY2hpbGQpICYmIG5hbWVTcGFjZUNvbnRleHQpIHtcbiAgICAgICAgICBjb25zdCBucyA9IHVzZUNvbnRleHQobmFtZVNwYWNlQ29udGV4dClcbiAgICAgICAgICBpZiAobnMpIHtcbiAgICAgICAgICAgIGNoaWxkLm4gPSBuc1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmICghaXNOb2RlU3RyaW5nKGNoaWxkKSkge1xuICAgICAgICAgIGJ1aWxkKGNvbnRleHQsIGNoaWxkLCB0b3BMZXZlbEVycm9ySGFuZGxlck5vZGUpXG4gICAgICAgIH1cbiAgICAgICAgdkNoaWxkcmVuLnB1c2goY2hpbGQpXG4gICAgICB9XG4gICAgfSlcbiAgICBub2RlLnZDID0gdkNoaWxkcmVuXG4gICAgdkNoaWxkcmVuVG9SZW1vdmUucHVzaCguLi5vbGRWQ2hpbGRyZW4pXG4gICAgbm9kZS52UiA9IHZDaGlsZHJlblRvUmVtb3ZlXG4gIH0gY2F0Y2ggKGUpIHtcbiAgICBpZiAoZXJyb3JIYW5kbGVyKSB7XG4gICAgICBjb25zdCBmYWxsYmFja1VwZGF0ZUZuID0gKCkgPT5cbiAgICAgICAgdXBkYXRlKFswLCBmYWxzZSwgY29udGV4dFsyXSBhcyBVcGRhdGVIb29rXSwgdG9wTGV2ZWxFcnJvckhhbmRsZXJOb2RlIGFzIE5vZGVPYmplY3QpXG4gICAgICBjb25zdCBmYWxsYmFja1VwZGF0ZUZuQXJyYXkgPVxuICAgICAgICBmYWxsYmFja1VwZGF0ZUZuQXJyYXlNYXAuZ2V0KHRvcExldmVsRXJyb3JIYW5kbGVyTm9kZSBhcyBOb2RlT2JqZWN0KSB8fCBbXVxuICAgICAgZmFsbGJhY2tVcGRhdGVGbkFycmF5LnB1c2goZmFsbGJhY2tVcGRhdGVGbilcbiAgICAgIGZhbGxiYWNrVXBkYXRlRm5BcnJheU1hcC5zZXQodG9wTGV2ZWxFcnJvckhhbmRsZXJOb2RlIGFzIE5vZGVPYmplY3QsIGZhbGxiYWNrVXBkYXRlRm5BcnJheSlcbiAgICAgIGNvbnN0IGZhbGxiYWNrID0gZXJyb3JIYW5kbGVyKGUsICgpID0+IHtcbiAgICAgICAgY29uc3QgZm5BcnJheSA9IGZhbGxiYWNrVXBkYXRlRm5BcnJheU1hcC5nZXQodG9wTGV2ZWxFcnJvckhhbmRsZXJOb2RlIGFzIE5vZGVPYmplY3QpXG4gICAgICAgIGlmIChmbkFycmF5KSB7XG4gICAgICAgICAgY29uc3QgaSA9IGZuQXJyYXkuaW5kZXhPZihmYWxsYmFja1VwZGF0ZUZuKVxuICAgICAgICAgIGlmIChpICE9PSAtMSkge1xuICAgICAgICAgICAgZm5BcnJheS5zcGxpY2UoaSwgMSlcbiAgICAgICAgICAgIHJldHVybiBmYWxsYmFja1VwZGF0ZUZuKClcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0pXG4gICAgICBpZiAoZmFsbGJhY2spIHtcbiAgICAgICAgaWYgKGNvbnRleHRbMF0gPT09IDEpIHtcbiAgICAgICAgICBjb250ZXh0WzFdID0gdHJ1ZVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGJ1aWxkKGNvbnRleHQsIG5vZGUsIHRvcExldmVsRXJyb3JIYW5kbGVyTm9kZSwgW2ZhbGxiYWNrXSlcbiAgICAgICAgfVxuICAgICAgICByZXR1cm5cbiAgICAgIH1cbiAgICB9XG4gICAgdGhyb3cgZVxuICB9XG59XG5cbmNvbnN0IGJ1aWxkTm9kZSA9IChub2RlOiBDaGlsZCk6IE5vZGUgfCB1bmRlZmluZWQgPT4ge1xuICBpZiAobm9kZSA9PT0gdW5kZWZpbmVkIHx8IG5vZGUgPT09IG51bGwgfHwgdHlwZW9mIG5vZGUgPT09ICdib29sZWFuJykge1xuICAgIHJldHVybiB1bmRlZmluZWRcbiAgfSBlbHNlIGlmICh0eXBlb2Ygbm9kZSA9PT0gJ3N0cmluZycgfHwgdHlwZW9mIG5vZGUgPT09ICdudW1iZXInKSB7XG4gICAgcmV0dXJuIHsgdDogbm9kZS50b1N0cmluZygpLCBkOiB0cnVlIH0gYXMgTm9kZVN0cmluZ1xuICB9IGVsc2Uge1xuICAgIGlmICh0eXBlb2YgKG5vZGUgYXMgSlNYTm9kZSkudGFnID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICBpZiAoKG5vZGUgYXMgTm9kZU9iamVjdClbRE9NX1NUQVNIXSkge1xuICAgICAgICBub2RlID0geyAuLi5ub2RlIH0gYXMgTm9kZU9iamVjdFxuICAgICAgfVxuICAgICAgOyhub2RlIGFzIE5vZGVPYmplY3QpW0RPTV9TVEFTSF0gPSBbMCwgW11dXG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IG5zID0gbmFtZVNwYWNlTWFwWyhub2RlIGFzIEpTWE5vZGUpLnRhZyBhcyBzdHJpbmddXG4gICAgICBpZiAobnMpIHtcbiAgICAgICAgOyhub2RlIGFzIE5vZGVPYmplY3QpLm4gPSBuc1xuICAgICAgICBuYW1lU3BhY2VDb250ZXh0IHx8PSBjcmVhdGVDb250ZXh0KCcnKVxuICAgICAgICA7KG5vZGUgYXMgSlNYTm9kZSkucHJvcHMuY2hpbGRyZW4gPSBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgdGFnOiBuYW1lU3BhY2VDb250ZXh0LlByb3ZpZGVyLFxuICAgICAgICAgICAgcHJvcHM6IHtcbiAgICAgICAgICAgICAgdmFsdWU6IG5zLFxuICAgICAgICAgICAgICBjaGlsZHJlbjogKG5vZGUgYXMgSlNYTm9kZSkucHJvcHMuY2hpbGRyZW4sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIH0sXG4gICAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICAgICAgXSBhcyBhbnlcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG5vZGUgYXMgTm9kZU9iamVjdFxuICB9XG59XG5cbmNvbnN0IHJlcGxhY2VDb250YWluZXIgPSAobm9kZTogTm9kZU9iamVjdCwgZnJvbTogRG9jdW1lbnRGcmFnbWVudCwgdG86IENvbnRhaW5lcikgPT4ge1xuICBpZiAobm9kZS5jID09PSBmcm9tKSB7XG4gICAgbm9kZS5jID0gdG9cbiAgICBub2RlLnZDLmZvckVhY2goKGNoaWxkKSA9PiByZXBsYWNlQ29udGFpbmVyKGNoaWxkIGFzIE5vZGVPYmplY3QsIGZyb20sIHRvKSlcbiAgfVxufVxuXG5jb25zdCB1cGRhdGVTeW5jID0gKGNvbnRleHQ6IENvbnRleHQsIG5vZGU6IE5vZGVPYmplY3QpID0+IHtcbiAgbm9kZVtET01fU1RBU0hdWzJdPy5mb3JFYWNoKChbYywgdl0pID0+IHtcbiAgICBjLnZhbHVlcy5wdXNoKHYpXG4gIH0pXG4gIGJ1aWxkKGNvbnRleHQsIG5vZGUsIHVuZGVmaW5lZClcbiAgbm9kZVtET01fU1RBU0hdWzJdPy5mb3JFYWNoKChbY10pID0+IHtcbiAgICBjLnZhbHVlcy5wb3AoKVxuICB9KVxuICBpZiAoY29udGV4dFswXSAhPT0gMSB8fCAhY29udGV4dFsxXSkge1xuICAgIGFwcGx5KG5vZGUsIG5vZGUuYyBhcyBDb250YWluZXIpXG4gIH1cbn1cblxudHlwZSBVcGRhdGVNYXBSZXNvbHZlID0gKG5vZGU6IE5vZGVPYmplY3QgfCB1bmRlZmluZWQpID0+IHZvaWRcbmNvbnN0IHVwZGF0ZU1hcCA9IG5ldyBXZWFrTWFwPE5vZGVPYmplY3QsIFtVcGRhdGVNYXBSZXNvbHZlLCBGdW5jdGlvbl0+KClcbmNvbnN0IGN1cnJlbnRVcGRhdGVTZXRzOiBTZXQ8Tm9kZU9iamVjdD5bXSA9IFtdXG5leHBvcnQgY29uc3QgdXBkYXRlID0gYXN5bmMgKFxuICBjb250ZXh0OiBDb250ZXh0LFxuICBub2RlOiBOb2RlT2JqZWN0XG4pOiBQcm9taXNlPE5vZGVPYmplY3QgfCB1bmRlZmluZWQ+ID0+IHtcbiAgY29uc3QgZXhpc3RpbmcgPSB1cGRhdGVNYXAuZ2V0KG5vZGUpXG4gIGlmIChleGlzdGluZykge1xuICAgIC8vIGV4ZWN1dGUgb25seSB0aGUgbGFzdCB1cGRhdGUoKSBjYWxsLCBzbyB0aGUgcHJldmlvdXMgdXBkYXRlIHdpbGwgYmUgY2FuY2VsZWQuXG4gICAgZXhpc3RpbmdbMF0odW5kZWZpbmVkKVxuICB9XG5cbiAgbGV0IHJlc29sdmU6IFVwZGF0ZU1hcFJlc29sdmUgfCB1bmRlZmluZWRcbiAgY29uc3QgcHJvbWlzZSA9IG5ldyBQcm9taXNlPE5vZGVPYmplY3QgfCB1bmRlZmluZWQ+KChyKSA9PiAocmVzb2x2ZSA9IHIpKVxuICB1cGRhdGVNYXAuc2V0KG5vZGUsIFtcbiAgICByZXNvbHZlIGFzIFVwZGF0ZU1hcFJlc29sdmUsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGNvbnRleHRbMl0pIHtcbiAgICAgICAgY29udGV4dFsyXShjb250ZXh0LCBub2RlLCAoY29udGV4dCkgPT4ge1xuICAgICAgICAgIHVwZGF0ZVN5bmMoY29udGV4dCwgbm9kZSlcbiAgICAgICAgfSkudGhlbigoKSA9PiAocmVzb2x2ZSBhcyBVcGRhdGVNYXBSZXNvbHZlKShub2RlKSlcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHVwZGF0ZVN5bmMoY29udGV4dCwgbm9kZSlcbiAgICAgICAgOyhyZXNvbHZlIGFzIFVwZGF0ZU1hcFJlc29sdmUpKG5vZGUpXG4gICAgICB9XG4gICAgfSxcbiAgXSlcblxuICBpZiAoY3VycmVudFVwZGF0ZVNldHMubGVuZ3RoKSB7XG4gICAgOyhjdXJyZW50VXBkYXRlU2V0cy5hdCgtMSkgYXMgU2V0PE5vZGVPYmplY3Q+KS5hZGQobm9kZSlcbiAgfSBlbHNlIHtcbiAgICBhd2FpdCBQcm9taXNlLnJlc29sdmUoKVxuXG4gICAgY29uc3QgbGF0ZXN0ID0gdXBkYXRlTWFwLmdldChub2RlKVxuICAgIGlmIChsYXRlc3QpIHtcbiAgICAgIHVwZGF0ZU1hcC5kZWxldGUobm9kZSlcbiAgICAgIGxhdGVzdFsxXSgpXG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHByb21pc2Vcbn1cblxuZXhwb3J0IGNvbnN0IHJlbmRlciA9IChqc3hOb2RlOiB1bmtub3duLCBjb250YWluZXI6IENvbnRhaW5lcikgPT4ge1xuICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICBjb25zdCBub2RlID0gYnVpbGROb2RlKHsgdGFnOiAnJywgcHJvcHM6IHsgY2hpbGRyZW46IGpzeE5vZGUgfSB9IGFzIGFueSkgYXMgTm9kZU9iamVjdFxuICBjb25zdCBjb250ZXh0OiBDb250ZXh0ID0gW11cbiAgOyhjb250ZXh0IGFzIENvbnRleHQpWzRdID0gdHJ1ZSAvLyBzdGFydCB0b3AgbGV2ZWwgcmVuZGVyXG4gIGJ1aWxkKGNvbnRleHQsIG5vZGUsIHVuZGVmaW5lZClcbiAgOyhjb250ZXh0IGFzIENvbnRleHQpWzRdID0gZmFsc2UgLy8gZmluaXNoIHRvcCBsZXZlbCByZW5kZXJcblxuICBjb25zdCBmcmFnbWVudCA9IGRvY3VtZW50LmNyZWF0ZURvY3VtZW50RnJhZ21lbnQoKVxuICBhcHBseShub2RlLCBmcmFnbWVudClcbiAgcmVwbGFjZUNvbnRhaW5lcihub2RlLCBmcmFnbWVudCwgY29udGFpbmVyKVxuICBjb250YWluZXIucmVwbGFjZUNoaWxkcmVuKGZyYWdtZW50KVxufVxuXG5leHBvcnQgY29uc3QgZmx1c2hTeW5jID0gKGNhbGxiYWNrOiAoKSA9PiB2b2lkKSA9PiB7XG4gIGNvbnN0IHNldCA9IG5ldyBTZXQ8Tm9kZU9iamVjdD4oKVxuICBjdXJyZW50VXBkYXRlU2V0cy5wdXNoKHNldClcbiAgY2FsbGJhY2soKVxuICBzZXQuZm9yRWFjaCgobm9kZSkgPT4ge1xuICAgIGNvbnN0IGxhdGVzdCA9IHVwZGF0ZU1hcC5nZXQobm9kZSlcbiAgICBpZiAobGF0ZXN0KSB7XG4gICAgICB1cGRhdGVNYXAuZGVsZXRlKG5vZGUpXG4gICAgICBsYXRlc3RbMV0oKVxuICAgIH1cbiAgfSlcbiAgY3VycmVudFVwZGF0ZVNldHMucG9wKClcbn1cblxuZXhwb3J0IGNvbnN0IGNyZWF0ZVBvcnRhbCA9IChjaGlsZHJlbjogQ2hpbGQsIGNvbnRhaW5lcjogSFRNTEVsZW1lbnQsIGtleT86IHN0cmluZyk6IENoaWxkID0+XG4gICh7XG4gICAgdGFnOiBIT05PX1BPUlRBTF9FTEVNRU5ULFxuICAgIHByb3BzOiB7XG4gICAgICBjaGlsZHJlbixcbiAgICB9LFxuICAgIGtleSxcbiAgICBlOiBjb250YWluZXIsXG4gICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgfSBhcyBhbnkpXG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBRUEsU0FBUyxPQUFPLFFBQVEsaUJBQWdCO0FBQ3hDLFNBQVMsWUFBWSxFQUFFLGlCQUFpQixFQUFFLFNBQVMsRUFBRSxnQkFBZ0IsUUFBUSxrQkFBaUI7QUFFOUYsU0FBUyxrQkFBa0IsaUJBQWlCLEVBQUUsVUFBVSxRQUFRLGdCQUFlO0FBRS9FLFNBQVMsWUFBWSxRQUFRLG9CQUFtQjtBQUNoRCxTQUFTLGtCQUFrQixRQUFRLGNBQWE7QUFDaEQsU0FBUyxhQUFhLFFBQVEsZUFBYyxDQUFDLCtCQUErQjtBQUU1RSxNQUFNLHNCQUFzQjtBQUU1QixNQUFNLGdCQUF3QztFQUM1QyxRQUFRO0VBQ1IsYUFBYTtBQUNmO0FBRUEsTUFBTSxlQUF1QztFQUMzQyxLQUFLO0VBQ0wsTUFBTTtBQUNSO0FBRUEsTUFBTSxZQUFZLElBQUksSUFBSTtFQUFDO0NBQVc7QUFzRXRDLE9BQU8sTUFBTSxpQkFBb0MsRUFBRSxDQUFBO0FBRW5ELElBQUksbUJBQW1EO0FBRXZELE1BQU0sZUFBZSxDQUFDLE9BQW1DLE9BQVE7QUFFakUsTUFBTSxlQUFlLENBQUM7RUFDcEIsTUFBTSxRQUFRLElBQUksS0FBSyxDQUFDO0VBQ3hCLElBQUksT0FBTztJQUNULE1BQU0sR0FBRyxXQUFXLFFBQVEsR0FBRztJQUMvQixPQUFPO01BQUMsQ0FBQyxhQUFhLENBQUMsVUFBVSxJQUFJLFNBQVMsRUFBRSxXQUFXO01BQUksQ0FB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