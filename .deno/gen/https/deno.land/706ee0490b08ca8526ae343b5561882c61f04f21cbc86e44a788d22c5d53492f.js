import { DOM_RENDERER, DOM_ERROR_HANDLER, DOM_STASH } from '../constants.ts';
import { globalContexts as globalJSXContexts, useContext } from '../context.ts';
import { STASH_EFFECT } from '../hooks/index.ts';
import { createContext } from './context.ts'; // import dom-specific versions
const eventAliasMap = {
  Change: 'Input',
  DoubleClick: 'DblClick'
};
const nameSpaceMap = {
  svg: 'http://www.w3.org/2000/svg',
  math: 'http://www.w3.org/1998/Math/MathML'
};
export const buildDataStack = [];
let nameSpaceContext = undefined;
const isNodeString = (node)=>Array.isArray(node);
const getEventSpec = (key)=>{
  const match = key.match(/^on([A-Z][a-zA-Z]+?)((?<!Pointer)Capture)?$/);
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
    if (!oldAttributes || oldAttributes[key] !== value) {
      const eventSpec = getEventSpec(key);
      if (eventSpec) {
        if (typeof value !== 'function') {
          throw new Error(`Event handler for "${key}" is not a function`);
        }
        if (oldAttributes) {
          container.removeEventListener(eventSpec[0], oldAttributes[key], eventSpec[1]);
        }
        container.addEventListener(eventSpec[0], value, eventSpec[1]);
      } else if (key === 'dangerouslySetInnerHTML' && value) {
        container.innerHTML = value.__html;
      } else if (key === 'ref') {
        if (typeof value === 'function') {
          value(container);
        } else if ('current' in value) {
          value.current = container;
        }
      } else if (key === 'style') {
        if (typeof value === 'string') {
          container.style.cssText = value;
        } else {
          container.style.cssText = '';
          Object.assign(container.style, value);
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
      if (!(key in attributes)) {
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
        ...node.props,
        children: node.children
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
    node.vC?.forEach(removeNode);
  }
  node.e?.remove();
  node.tag = undefined;
};
const apply = (node, container)=>{
  if (node.tag === undefined) {
    return;
  }
  node.c = container;
  applyNodeObject(node, container);
};
const applyNode = (node, container)=>{
  if (isNodeString(node)) {
    container.textContent = node[0];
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
      if (child.e && child[1]) {
        child.e.textContent = child[0];
      }
      child[1] = false;
      el = child.e ||= document.createTextNode(child[0]);
    } else {
      el = child.e ||= child.n ? document.createElementNS(child.n, child.tag) : document.createElement(child.tag);
      applyProps(el, child.props, child.pP);
      applyNode(child, el);
    }
    if (childNodes[offset] !== el && childNodes[offset - 1] !== child.e) {
      container.insertBefore(el, childNodes[offset] || null);
    }
  }
  remove.forEach(removeNode);
  callbacks.forEach(([, cb])=>cb?.());
  requestAnimationFrame(()=>{
    callbacks.forEach(([, , , cb])=>cb?.());
  });
};
export const build = (context, node, topLevelErrorHandlerNode, children)=>{
  if (node.tag === undefined) {
    return;
  }
  let errorHandler;
  children ||= typeof node.tag == 'function' ? invokeTag(context, node) : node.children;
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
        if (typeof child.tag === 'function' && globalJSXContexts.length > 0) {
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
              if (oldChild[0] !== child[0]) {
                oldChild[0] = child[0] // update text content
                ;
                oldChild[1] = true;
              }
              child = oldChild;
            }
          } else if (oldChild.tag !== child.tag) {
            vChildrenToRemove.push(oldChild);
          } else {
            oldChild.pP = oldChild.props;
            oldChild.props = child.props;
            oldChild.children = child.children;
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
      const fallback = errorHandler(e, ()=>update([
          0,
          false,
          context[2]
        ], topLevelErrorHandlerNode));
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
    return [
      node.toString(),
      true
    ];
  } else {
    if (typeof node.tag === 'function') {
      node[DOM_STASH] = [
        0,
        []
      ];
    } else {
      const ns = nameSpaceMap[node.tag];
      if (ns) {
        node.n = ns;
        nameSpaceContext ||= createContext('');
        node.children = [
          {
            tag: nameSpaceContext.Provider,
            props: {
              value: ns
            },
            children: node.children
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
  await Promise.resolve();
  const latest = updateMap.get(node);
  if (latest) {
    updateMap.delete(node);
    latest[1]();
  }
  return promise;
};
export const render = (jsxNode, container)=>{
  const node = buildNode({
    tag: '',
    children: [
      jsxNode
    ]
  });
  build([], node, undefined);
  const fragment = document.createDocumentFragment();
  apply(node, fragment);
  replaceContainer(node, fragment, container);
  container.replaceChildren(fragment);
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvanN4L2RvbS9yZW5kZXIudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBKU1hOb2RlIH0gZnJvbSAnLi4vYmFzZS50cydcbmltcG9ydCB0eXBlIHsgRkMsIENoaWxkLCBQcm9wcyB9IGZyb20gJy4uL2Jhc2UudHMnXG5pbXBvcnQgeyBET01fUkVOREVSRVIsIERPTV9FUlJPUl9IQU5ETEVSLCBET01fU1RBU0ggfSBmcm9tICcuLi9jb25zdGFudHMudHMnXG5pbXBvcnQgdHlwZSB7IENvbnRleHQgYXMgSlNYQ29udGV4dCB9IGZyb20gJy4uL2NvbnRleHQudHMnXG5pbXBvcnQgeyBnbG9iYWxDb250ZXh0cyBhcyBnbG9iYWxKU1hDb250ZXh0cywgdXNlQ29udGV4dCB9IGZyb20gJy4uL2NvbnRleHQudHMnXG5pbXBvcnQgdHlwZSB7IEVmZmVjdERhdGEgfSBmcm9tICcuLi9ob29rcy9pbmRleC50cydcbmltcG9ydCB7IFNUQVNIX0VGRkVDVCB9IGZyb20gJy4uL2hvb2tzL2luZGV4LnRzJ1xuaW1wb3J0IHsgY3JlYXRlQ29udGV4dCB9IGZyb20gJy4vY29udGV4dC50cycgLy8gaW1wb3J0IGRvbS1zcGVjaWZpYyB2ZXJzaW9uc1xuXG5jb25zdCBldmVudEFsaWFzTWFwOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBDaGFuZ2U6ICdJbnB1dCcsXG4gIERvdWJsZUNsaWNrOiAnRGJsQ2xpY2snLFxufSBhcyBjb25zdFxuXG5jb25zdCBuYW1lU3BhY2VNYXA6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIHN2ZzogJ2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJyxcbiAgbWF0aDogJ2h0dHA6Ly93d3cudzMub3JnLzE5OTgvTWF0aC9NYXRoTUwnLFxufSBhcyBjb25zdFxuXG4vLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuZXhwb3J0IHR5cGUgSGFzUmVuZGVyVG9Eb20gPSBGQzxhbnk+ICYgeyBbRE9NX1JFTkRFUkVSXTogRkM8YW55PiB9XG4vLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuZXhwb3J0IHR5cGUgRXJyb3JIYW5kbGVyID0gKGVycm9yOiBhbnksIHJldHJ5OiAoKSA9PiB2b2lkKSA9PiBDaGlsZCB8IHVuZGVmaW5lZFxuXG50eXBlIENvbnRhaW5lciA9IEhUTUxFbGVtZW50IHwgRG9jdW1lbnRGcmFnbWVudFxudHlwZSBMb2NhbEpTWENvbnRleHRzID0gW0pTWENvbnRleHQ8dW5rbm93bj4sIHVua25vd25dW10gfCB1bmRlZmluZWRcbnR5cGUgU3VwcG9ydGVkRWxlbWVudCA9IEhUTUxFbGVtZW50IHwgU1ZHRWxlbWVudCB8IE1hdGhNTEVsZW1lbnRcblxuZXhwb3J0IHR5cGUgTm9kZU9iamVjdCA9IHtcbiAgcFA6IFByb3BzIHwgdW5kZWZpbmVkIC8vIHByZXZpb3VzIHByb3BzXG4gIG5OOiBOb2RlIHwgdW5kZWZpbmVkIC8vIG5leHQgbm9kZVxuICB2QzogTm9kZVtdIC8vIHZpcnR1YWwgZG9tIGNoaWxkcmVuXG4gIHZSOiBOb2RlW10gLy8gdmlydHVhbCBkb20gY2hpbGRyZW4gdG8gcmVtb3ZlXG4gIHM/OiBOb2RlW10gLy8gc2hhZG93IHZpcnR1YWwgZG9tIGNoaWxkcmVuXG4gIG4/OiBzdHJpbmcgLy8gbmFtZXNwYWNlXG4gIGM6IENvbnRhaW5lciB8IHVuZGVmaW5lZCAvLyBjb250YWluZXJcbiAgZTogU3VwcG9ydGVkRWxlbWVudCB8IFRleHQgfCB1bmRlZmluZWQgLy8gcmVuZGVyZWQgZWxlbWVudFxuICBbRE9NX1NUQVNIXTpcbiAgICB8IFtcbiAgICAgICAgbnVtYmVyLCAvLyBjdXJyZW50IGhvb2sgaW5kZXhcbiAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICAgICAgYW55W11bXSwgLy8gc3Rhc2ggZm9yIGhvb2tzXG4gICAgICAgIExvY2FsSlNYQ29udGV4dHMgLy8gY29udGV4dFxuICAgICAgXVxuICAgIHwgW1xuICAgICAgICBudW1iZXIsXG4gICAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICAgIGFueVtdW11cbiAgICAgIF1cbn0gJiBKU1hOb2RlXG50eXBlIE5vZGVTdHJpbmcgPSBbXG4gIHN0cmluZywgLy8gdGV4dCBjb250ZW50XG4gIGJvb2xlYW4gLy8gaXMgZGlydHlcbl0gJiB7XG4gIGU/OiBUZXh0XG4gIC8vIGxpa2UgYSBOb2RlT2JqZWN0XG4gIHZDOiB1bmRlZmluZWRcbiAgbk46IHVuZGVmaW5lZFxuICAvLyBmcm9tIEpTWE5vZGVcbiAga2V5OiB1bmRlZmluZWRcbiAgdGFnOiB1bmRlZmluZWRcbn1cbmV4cG9ydCB0eXBlIE5vZGUgPSBOb2RlU3RyaW5nIHwgTm9kZU9iamVjdFxuXG5leHBvcnQgdHlwZSBQZW5kaW5nVHlwZSA9XG4gIHwgMCAvLyBubyBwZW5kaW5nXG4gIHwgMSAvLyBnbG9iYWxcbiAgfCAyIC8vIGhvb2tcbmV4cG9ydCB0eXBlIFVwZGF0ZUhvb2sgPSAoXG4gIGNvbnRleHQ6IENvbnRleHQsXG4gIG5vZGU6IE5vZGUsXG4gIGNiOiAoY29udGV4dDogQ29udGV4dCkgPT4gdm9pZFxuKSA9PiBQcm9taXNlPHZvaWQ+XG5leHBvcnQgdHlwZSBDb250ZXh0ID1cbiAgfCBbXG4gICAgICBQZW5kaW5nVHlwZSwgLy8gUGVuZGluZ1R5cGVcbiAgICAgIGJvb2xlYW4sIC8vIGdvdCBhbiBlcnJvclxuICAgICAgVXBkYXRlSG9vaywgLy8gdXBkYXRlIGhvb2tcbiAgICAgIGJvb2xlYW4gLy8gaXMgaW4gdmlldyB0cmFuc2l0aW9uXG4gICAgXVxuICB8IFtQZW5kaW5nVHlwZSwgYm9vbGVhbiwgVXBkYXRlSG9va11cbiAgfCBbUGVuZGluZ1R5cGUsIGJvb2xlYW5dXG4gIHwgW1BlbmRpbmdUeXBlXVxuICB8IFtdXG5cbmV4cG9ydCBjb25zdCBidWlsZERhdGFTdGFjazogW0NvbnRleHQsIE5vZGVdW10gPSBbXVxuXG5sZXQgbmFtZVNwYWNlQ29udGV4dDogSlNYQ29udGV4dDxzdHJpbmc+IHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkXG5cbmNvbnN0IGlzTm9kZVN0cmluZyA9IChub2RlOiBOb2RlKTogbm9kZSBpcyBOb2RlU3RyaW5nID0+IEFycmF5LmlzQXJyYXkobm9kZSlcblxuY29uc3QgZ2V0RXZlbnRTcGVjID0gKGtleTogc3RyaW5nKTogW3N0cmluZywgYm9vbGVhbl0gfCB1bmRlZmluZWQgPT4ge1xuICBjb25zdCBtYXRjaCA9IGtleS5tYXRjaCgvXm9uKFtBLVpdW2EtekEtWl0rPykoKD88IVBvaW50ZXIpQ2FwdHVyZSk/JC8pXG4gIGlmIChtYXRjaCkge1xuICAgIGNvbnN0IFssIGV2ZW50TmFtZSwgY2FwdHVyZV0gPSBtYXRjaFxuICAgIHJldHVybiBbKGV2ZW50QWxpYXNNYXBbZXZlbnROYW1lXSB8fCBldmVudE5hbWUpLnRvTG93ZXJDYXNlKCksICEhY2FwdHVyZV1cbiAgfVxuICByZXR1cm4gdW5kZWZpbmVkXG59XG5cbmNvbnN0IGFwcGx5UHJvcHMgPSAoY29udGFpbmVyOiBTdXBwb3J0ZWRFbGVtZW50LCBhdHRyaWJ1dGVzOiBQcm9wcywgb2xkQXR0cmlidXRlcz86IFByb3BzKSA9PiB7XG4gIGF0dHJpYnV0ZXMgfHw9IHt9XG4gIGZvciAoY29uc3QgW2tleSwgdmFsdWVdIG9mIE9iamVjdC5lbnRyaWVzKGF0dHJpYnV0ZXMpKSB7XG4gICAgaWYgKCFvbGRBdHRyaWJ1dGVzIHx8IG9sZEF0dHJpYnV0ZXNba2V5XSAhPT0gdmFsdWUpIHtcbiAgICAgIGNvbnN0IGV2ZW50U3BlYyA9IGdldEV2ZW50U3BlYyhrZXkpXG4gICAgICBpZiAoZXZlbnRTcGVjKSB7XG4gICAgICAgIGlmICh0eXBlb2YgdmFsdWUgIT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYEV2ZW50IGhhbmRsZXIgZm9yIFwiJHtrZXl9XCIgaXMgbm90IGEgZnVuY3Rpb25gKVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKG9sZEF0dHJpYnV0ZXMpIHtcbiAgICAgICAgICBjb250YWluZXIucmVtb3ZlRXZlbnRMaXN0ZW5lcihldmVudFNwZWNbMF0sIG9sZEF0dHJpYnV0ZXNba2V5XSwgZXZlbnRTcGVjWzFdKVxuICAgICAgICB9XG4gICAgICAgIGNvbnRhaW5lci5hZGRFdmVudExpc3RlbmVyKGV2ZW50U3BlY1swXSwgdmFsdWUsIGV2ZW50U3BlY1sxXSlcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnZGFuZ2Vyb3VzbHlTZXRJbm5lckhUTUwnICYmIHZhbHVlKSB7XG4gICAgICAgIGNvbnRhaW5lci5pbm5lckhUTUwgPSB2YWx1ZS5fX2h0bWxcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAncmVmJykge1xuICAgICAgICBpZiAodHlwZW9mIHZhbHVlID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgdmFsdWUoY29udGFpbmVyKVxuICAgICAgICB9IGVsc2UgaWYgKCdjdXJyZW50JyBpbiB2YWx1ZSkge1xuICAgICAgICAgIHZhbHVlLmN1cnJlbnQgPSBjb250YWluZXJcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdzdHlsZScpIHtcbiAgICAgICAgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgICBjb250YWluZXIuc3R5bGUuY3NzVGV4dCA9IHZhbHVlXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29udGFpbmVyLnN0eWxlLmNzc1RleHQgPSAnJ1xuICAgICAgICAgIE9iamVjdC5hc3NpZ24oY29udGFpbmVyLnN0eWxlLCB2YWx1ZSlcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3Qgbm9kZU5hbWUgPSBjb250YWluZXIubm9kZU5hbWVcbiAgICAgICAgaWYgKGtleSA9PT0gJ3ZhbHVlJykge1xuICAgICAgICAgIGlmIChub2RlTmFtZSA9PT0gJ0lOUFVUJyB8fCBub2RlTmFtZSA9PT0gJ1RFWFRBUkVBJyB8fCBub2RlTmFtZSA9PT0gJ1NFTEVDVCcpIHtcbiAgICAgICAgICAgIDsoY29udGFpbmVyIGFzIEhUTUxJbnB1dEVsZW1lbnQpLnZhbHVlID1cbiAgICAgICAgICAgICAgdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCB8fCB2YWx1ZSA9PT0gZmFsc2UgPyBudWxsIDogdmFsdWVcblxuICAgICAgICAgICAgaWYgKG5vZGVOYW1lID09PSAnVEVYVEFSRUEnKSB7XG4gICAgICAgICAgICAgIGNvbnRhaW5lci50ZXh0Q29udGVudCA9IHZhbHVlXG4gICAgICAgICAgICAgIGNvbnRpbnVlXG4gICAgICAgICAgICB9IGVsc2UgaWYgKG5vZGVOYW1lID09PSAnU0VMRUNUJykge1xuICAgICAgICAgICAgICBpZiAoKGNvbnRhaW5lciBhcyBIVE1MU2VsZWN0RWxlbWVudCkuc2VsZWN0ZWRJbmRleCA9PT0gLTEpIHtcbiAgICAgICAgICAgICAgICA7KGNvbnRhaW5lciBhcyBIVE1MU2VsZWN0RWxlbWVudCkuc2VsZWN0ZWRJbmRleCA9IDBcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICBjb250aW51ZVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgICAoa2V5ID09PSAnY2hlY2tlZCcgJiYgbm9kZU5hbWUgPT09ICdJTlBVVCcpIHx8XG4gICAgICAgICAgKGtleSA9PT0gJ3NlbGVjdGVkJyAmJiBub2RlTmFtZSA9PT0gJ09QVElPTicpXG4gICAgICAgICkge1xuICAgICAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICAgICAgOyhjb250YWluZXIgYXMgYW55KVtrZXldID0gdmFsdWVcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkIHx8IHZhbHVlID09PSBmYWxzZSkge1xuICAgICAgICAgIGNvbnRhaW5lci5yZW1vdmVBdHRyaWJ1dGUoa2V5KVxuICAgICAgICB9IGVsc2UgaWYgKHZhbHVlID09PSB0cnVlKSB7XG4gICAgICAgICAgY29udGFpbmVyLnNldEF0dHJpYnV0ZShrZXksICcnKVxuICAgICAgICB9IGVsc2UgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gJ3N0cmluZycgfHwgdHlwZW9mIHZhbHVlID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIGNvbnRhaW5lci5zZXRBdHRyaWJ1dGUoa2V5LCB2YWx1ZSBhcyBzdHJpbmcpXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29udGFpbmVyLnNldEF0dHJpYnV0ZShrZXksIHZhbHVlLnRvU3RyaW5nKCkpXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgaWYgKG9sZEF0dHJpYnV0ZXMpIHtcbiAgICBmb3IgKGNvbnN0IFtrZXksIHZhbHVlXSBvZiBPYmplY3QuZW50cmllcyhvbGRBdHRyaWJ1dGVzKSkge1xuICAgICAgaWYgKCEoa2V5IGluIGF0dHJpYnV0ZXMpKSB7XG4gICAgICAgIGNvbnN0IGV2ZW50U3BlYyA9IGdldEV2ZW50U3BlYyhrZXkpXG4gICAgICAgIGlmIChldmVudFNwZWMpIHtcbiAgICAgICAgICBjb250YWluZXIucmVtb3ZlRXZlbnRMaXN0ZW5lcihldmVudFNwZWNbMF0sIHZhbHVlLCBldmVudFNwZWNbMV0pXG4gICAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAncmVmJykge1xuICAgICAgICAgIGlmICh0eXBlb2YgdmFsdWUgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICAgIHZhbHVlKG51bGwpXG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHZhbHVlLmN1cnJlbnQgPSBudWxsXG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnRhaW5lci5yZW1vdmVBdHRyaWJ1dGUoa2V5KVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG59XG5cbmNvbnN0IGludm9rZVRhZyA9IChjb250ZXh0OiBDb250ZXh0LCBub2RlOiBOb2RlT2JqZWN0KTogQ2hpbGRbXSA9PiB7XG4gIGlmIChub2RlLnMpIHtcbiAgICBjb25zdCByZXMgPSBub2RlLnNcbiAgICBub2RlLnMgPSB1bmRlZmluZWRcbiAgICByZXR1cm4gcmVzIGFzIENoaWxkW11cbiAgfVxuXG4gIG5vZGVbRE9NX1NUQVNIXVswXSA9IDBcbiAgYnVpbGREYXRhU3RhY2sucHVzaChbY29udGV4dCwgbm9kZV0pXG4gIGNvbnN0IGZ1bmMgPSAobm9kZS50YWcgYXMgSGFzUmVuZGVyVG9Eb20pW0RPTV9SRU5ERVJFUl0gfHwgbm9kZS50YWdcbiAgdHJ5IHtcbiAgICByZXR1cm4gW1xuICAgICAgZnVuYy5jYWxsKG51bGwsIHtcbiAgICAgICAgLi4ubm9kZS5wcm9wcyxcbiAgICAgICAgY2hpbGRyZW46IG5vZGUuY2hpbGRyZW4sXG4gICAgICB9KSxcbiAgICBdXG4gIH0gZmluYWxseSB7XG4gICAgYnVpbGREYXRhU3RhY2sucG9wKClcbiAgfVxufVxuXG5jb25zdCBnZXROZXh0Q2hpbGRyZW4gPSAoXG4gIG5vZGU6IE5vZGVPYmplY3QsXG4gIGNvbnRhaW5lcjogQ29udGFpbmVyLFxuICBuZXh0Q2hpbGRyZW46IE5vZGVbXSxcbiAgY2hpbGRyZW5Ub1JlbW92ZTogTm9kZVtdLFxuICBjYWxsYmFja3M6IEVmZmVjdERhdGFbXVxuKSA9PiB7XG4gIGNoaWxkcmVuVG9SZW1vdmUucHVzaCguLi5ub2RlLnZSKVxuICBpZiAodHlwZW9mIG5vZGUudGFnID09PSAnZnVuY3Rpb24nKSB7XG4gICAgbm9kZVtET01fU1RBU0hdWzFdW1NUQVNIX0VGRkVDVF0/LmZvckVhY2goKGRhdGE6IEVmZmVjdERhdGEpID0+IGNhbGxiYWNrcy5wdXNoKGRhdGEpKVxuICB9XG4gIG5vZGUudkMuZm9yRWFjaCgoY2hpbGQpID0+IHtcbiAgICBpZiAoaXNOb2RlU3RyaW5nKGNoaWxkKSkge1xuICAgICAgbmV4dENoaWxkcmVuLnB1c2goY2hpbGQpXG4gICAgfSBlbHNlIHtcbiAgICAgIGlmICh0eXBlb2YgY2hpbGQudGFnID09PSAnZnVuY3Rpb24nIHx8IGNoaWxkLnRhZyA9PT0gJycpIHtcbiAgICAgICAgY2hpbGQuYyA9IGNvbnRhaW5lclxuICAgICAgICBnZXROZXh0Q2hpbGRyZW4oY2hpbGQsIGNvbnRhaW5lciwgbmV4dENoaWxkcmVuLCBjaGlsZHJlblRvUmVtb3ZlLCBjYWxsYmFja3MpXG4gICAgICB9IGVsc2Uge1xuICAgICAgICBuZXh0Q2hpbGRyZW4ucHVzaChjaGlsZClcbiAgICAgICAgY2hpbGRyZW5Ub1JlbW92ZS5wdXNoKC4uLmNoaWxkLnZSKVxuICAgICAgfVxuICAgIH1cbiAgfSlcbn1cblxuY29uc3QgZmluZEluc2VydEJlZm9yZSA9IChub2RlOiBOb2RlIHwgdW5kZWZpbmVkKTogQ2hpbGROb2RlIHwgbnVsbCA9PiB7XG4gIGlmICghbm9kZSkge1xuICAgIHJldHVybiBudWxsXG4gIH0gZWxzZSBpZiAobm9kZS5lKSB7XG4gICAgcmV0dXJuIG5vZGUuZVxuICB9XG5cbiAgaWYgKG5vZGUudkMpIHtcbiAgICBmb3IgKGxldCBpID0gMCwgbGVuID0gbm9kZS52Qy5sZW5ndGg7IGkgPCBsZW47IGkrKykge1xuICAgICAgY29uc3QgZSA9IGZpbmRJbnNlcnRCZWZvcmUobm9kZS52Q1tpXSlcbiAgICAgIGlmIChlKSB7XG4gICAgICAgIHJldHVybiBlXG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIGZpbmRJbnNlcnRCZWZvcmUobm9kZS5uTilcbn1cblxuY29uc3QgcmVtb3ZlTm9kZSA9IChub2RlOiBOb2RlKSA9PiB7XG4gIGlmICghaXNOb2RlU3RyaW5nKG5vZGUpKSB7XG4gICAgbm9kZVtET01fU1RBU0hdPy5bMV1bU1RBU0hfRUZGRUNUXT8uZm9yRWFjaCgoZGF0YTogRWZmZWN0RGF0YSkgPT4gZGF0YVsyXT8uKCkpXG4gICAgbm9kZS52Qz8uZm9yRWFjaChyZW1vdmVOb2RlKVxuICB9XG4gIG5vZGUuZT8ucmVtb3ZlKClcbiAgbm9kZS50YWcgPSB1bmRlZmluZWRcbn1cblxuY29uc3QgYXBwbHkgPSAobm9kZTogTm9kZU9iamVjdCwgY29udGFpbmVyOiBDb250YWluZXIpID0+IHtcbiAgaWYgKG5vZGUudGFnID09PSB1bmRlZmluZWQpIHtcbiAgICByZXR1cm5cbiAgfVxuXG4gIG5vZGUuYyA9IGNvbnRhaW5lclxuICBhcHBseU5vZGVPYmplY3Qobm9kZSwgY29udGFpbmVyKVxufVxuXG5jb25zdCBhcHBseU5vZGUgPSAobm9kZTogTm9kZSwgY29udGFpbmVyOiBDb250YWluZXIpID0+IHtcbiAgaWYgKGlzTm9kZVN0cmluZyhub2RlKSkge1xuICAgIGNvbnRhaW5lci50ZXh0Q29udGVudCA9IG5vZGVbMF1cbiAgfSBlbHNlIHtcbiAgICBhcHBseU5vZGVPYmplY3Qobm9kZSwgY29udGFpbmVyKVxuICB9XG59XG5cbmNvbnN0IGZpbmRDaGlsZE5vZGVJbmRleCA9IChcbiAgY2hpbGROb2RlczogTm9kZUxpc3RPZjxDaGlsZE5vZGU+LFxuICBjaGlsZDogQ2hpbGROb2RlIHwgbnVsbCB8IHVuZGVmaW5lZFxuKTogbnVtYmVyIHwgdW5kZWZpbmVkID0+IHtcbiAgaWYgKCFjaGlsZCkge1xuICAgIHJldHVyblxuICB9XG5cbiAgZm9yIChsZXQgaSA9IDAsIGxlbiA9IGNoaWxkTm9kZXMubGVuZ3RoOyBpIDwgbGVuOyBpKyspIHtcbiAgICBpZiAoY2hpbGROb2Rlc1tpXSA9PT0gY2hpbGQpIHtcbiAgICAgIHJldHVybiBpXG4gICAgfVxuICB9XG5cbiAgcmV0dXJuXG59XG5cbmNvbnN0IGFwcGx5Tm9kZU9iamVjdCA9IChub2RlOiBOb2RlT2JqZWN0LCBjb250YWluZXI6IENvbnRhaW5lcikgPT4ge1xuICBjb25zdCBuZXh0OiBOb2RlW10gPSBbXVxuICBjb25zdCByZW1vdmU6IE5vZGVbXSA9IFtdXG4gIGNvbnN0IGNhbGxiYWNrczogRWZmZWN0RGF0YVtdID0gW11cbiAgZ2V0TmV4dENoaWxkcmVuKG5vZGUsIGNvbnRhaW5lciwgbmV4dCwgcmVtb3ZlLCBjYWxsYmFja3MpXG5cbiAgY29uc3QgY2hpbGROb2RlcyA9IGNvbnRhaW5lci5jaGlsZE5vZGVzXG4gIGxldCBvZmZzZXQgPVxuICAgIGZpbmRDaGlsZE5vZGVJbmRleChjaGlsZE5vZGVzLCBmaW5kSW5zZXJ0QmVmb3JlKG5vZGUubk4pKSA/P1xuICAgIGZpbmRDaGlsZE5vZGVJbmRleChjaGlsZE5vZGVzLCBuZXh0LmZpbmQoKG4pID0+IG4uZSk/LmUpID8/XG4gICAgY2hpbGROb2Rlcy5sZW5ndGhcblxuICBmb3IgKGxldCBpID0gMCwgbGVuID0gbmV4dC5sZW5ndGg7IGkgPCBsZW47IGkrKywgb2Zmc2V0KyspIHtcbiAgICBjb25zdCBjaGlsZCA9IG5leHRbaV1cblxuICAgIGxldCBlbDogU3VwcG9ydGVkRWxlbWVudCB8IFRleHRcbiAgICBpZiAoaXNOb2RlU3RyaW5nKGNoaWxkKSkge1xuICAgICAgaWYgKGNoaWxkLmUgJiYgY2hpbGRbMV0pIHtcbiAgICAgICAgY2hpbGQuZS50ZXh0Q29udGVudCA9IGNoaWxkWzBdXG4gICAgICB9XG4gICAgICBjaGlsZFsxXSA9IGZhbHNlXG4gICAgICBlbCA9IGNoaWxkLmUgfHw9IGRvY3VtZW50LmNyZWF0ZVRleHROb2RlKGNoaWxkWzBdKVxuICAgIH0gZWxzZSB7XG4gICAgICBlbCA9IGNoaWxkLmUgfHw9IGNoaWxkLm5cbiAgICAgICAgPyAoZG9jdW1lbnQuY3JlYXRlRWxlbWVudE5TKGNoaWxkLm4sIGNoaWxkLnRhZyBhcyBzdHJpbmcpIGFzIFNWR0VsZW1lbnQgfCBNYXRoTUxFbGVtZW50KVxuICAgICAgICA6IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoY2hpbGQudGFnIGFzIHN0cmluZylcbiAgICAgIGFwcGx5UHJvcHMoZWwgYXMgSFRNTEVsZW1lbnQsIGNoaWxkLnByb3BzLCBjaGlsZC5wUClcbiAgICAgIGFwcGx5Tm9kZShjaGlsZCwgZWwgYXMgSFRNTEVsZW1lbnQpXG4gICAgfVxuICAgIGlmIChjaGlsZE5vZGVzW29mZnNldF0gIT09IGVsICYmIGNoaWxkTm9kZXNbb2Zmc2V0IC0gMV0gIT09IGNoaWxkLmUpIHtcbiAgICAgIGNvbnRhaW5lci5pbnNlcnRCZWZvcmUoZWwsIGNoaWxkTm9kZXNbb2Zmc2V0XSB8fCBudWxsKVxuICAgIH1cbiAgfVxuICByZW1vdmUuZm9yRWFjaChyZW1vdmVOb2RlKVxuICBjYWxsYmFja3MuZm9yRWFjaCgoWywgY2JdKSA9PiBjYj8uKCkpXG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB7XG4gICAgY2FsbGJhY2tzLmZvckVhY2goKFssICwgLCBjYl0pID0+IGNiPy4oKSlcbiAgfSlcbn1cblxuZXhwb3J0IGNvbnN0IGJ1aWxkID0gKFxuICBjb250ZXh0OiBDb250ZXh0LFxuICBub2RlOiBOb2RlT2JqZWN0LFxuICB0b3BMZXZlbEVycm9ySGFuZGxlck5vZGU6IE5vZGVPYmplY3QgfCB1bmRlZmluZWQsXG4gIGNoaWxkcmVuPzogQ2hpbGRbXVxuKTogdm9pZCA9PiB7XG4gIGlmIChub2RlLnRhZyA9PT0gdW5kZWZpbmVkKSB7XG4gICAgcmV0dXJuXG4gIH1cblxuICBsZXQgZXJyb3JIYW5kbGVyOiBFcnJvckhhbmRsZXIgfCB1bmRlZmluZWRcbiAgY2hpbGRyZW4gfHw9IHR5cGVvZiBub2RlLnRhZyA9PSAnZnVuY3Rpb24nID8gaW52b2tlVGFnKGNvbnRleHQsIG5vZGUpIDogbm9kZS5jaGlsZHJlblxuICBpZiAoKGNoaWxkcmVuWzBdIGFzIEpTWE5vZGUpPy50YWcgPT09ICcnKSB7XG4gICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICBlcnJvckhhbmRsZXIgPSAoY2hpbGRyZW5bMF0gYXMgYW55KVtET01fRVJST1JfSEFORExFUl0gYXMgRXJyb3JIYW5kbGVyXG4gICAgdG9wTGV2ZWxFcnJvckhhbmRsZXJOb2RlIHx8PSBub2RlXG4gIH1cbiAgY29uc3Qgb2xkVkNoaWxkcmVuOiBOb2RlW10gPSBub2RlLnZDID8gWy4uLm5vZGUudkNdIDogW11cbiAgY29uc3QgdkNoaWxkcmVuOiBOb2RlW10gPSBbXVxuICBjb25zdCB2Q2hpbGRyZW5Ub1JlbW92ZTogTm9kZVtdID0gW11cbiAgbGV0IHByZXZOb2RlOiBOb2RlIHwgdW5kZWZpbmVkXG4gIHRyeSB7XG4gICAgY2hpbGRyZW4uZmxhdCgpLmZvckVhY2goKGM6IENoaWxkKSA9PiB7XG4gICAgICBsZXQgY2hpbGQgPSBidWlsZE5vZGUoYylcbiAgICAgIGlmIChjaGlsZCkge1xuICAgICAgICBpZiAocHJldk5vZGUpIHtcbiAgICAgICAgICBwcmV2Tm9kZS5uTiA9IGNoaWxkXG4gICAgICAgIH1cbiAgICAgICAgcHJldk5vZGUgPSBjaGlsZFxuXG4gICAgICAgIGlmICh0eXBlb2YgY2hpbGQudGFnID09PSAnZnVuY3Rpb24nICYmIGdsb2JhbEpTWENvbnRleHRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICBjaGlsZFtET01fU1RBU0hdWzJdID0gZ2xvYmFsSlNYQ29udGV4dHMubWFwKChjKSA9PiBbYywgYy52YWx1ZXMuYXQoLTEpXSlcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCBvbGRDaGlsZDogTm9kZSB8IHVuZGVmaW5lZFxuICAgICAgICBjb25zdCBpID0gb2xkVkNoaWxkcmVuLmZpbmRJbmRleCgoYykgPT4gYy5rZXkgPT09IChjaGlsZCBhcyBOb2RlKS5rZXkpXG4gICAgICAgIGlmIChpICE9PSAtMSkge1xuICAgICAgICAgIG9sZENoaWxkID0gb2xkVkNoaWxkcmVuW2ldXG4gICAgICAgICAgb2xkVkNoaWxkcmVuLnNwbGljZShpLCAxKVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKG9sZENoaWxkKSB7XG4gICAgICAgICAgaWYgKGlzTm9kZVN0cmluZyhjaGlsZCkpIHtcbiAgICAgICAgICAgIGlmICghaXNOb2RlU3RyaW5nKG9sZENoaWxkKSkge1xuICAgICAgICAgICAgICB2Q2hpbGRyZW5Ub1JlbW92ZS5wdXNoKG9sZENoaWxkKVxuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgaWYgKG9sZENoaWxkWzBdICE9PSBjaGlsZFswXSkge1xuICAgICAgICAgICAgICAgIG9sZENoaWxkWzBdID0gY2hpbGRbMF0gLy8gdXBkYXRlIHRleHQgY29udGVudFxuICAgICAgICAgICAgICAgIG9sZENoaWxkWzFdID0gdHJ1ZVxuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIGNoaWxkID0gb2xkQ2hpbGRcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2UgaWYgKG9sZENoaWxkLnRhZyAhPT0gY2hpbGQudGFnKSB7XG4gICAgICAgICAgICB2Q2hpbGRyZW5Ub1JlbW92ZS5wdXNoKG9sZENoaWxkKVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBvbGRDaGlsZC5wUCA9IG9sZENoaWxkLnByb3BzXG4gICAgICAgICAgICBvbGRDaGlsZC5wcm9wcyA9IGNoaWxkLnByb3BzXG4gICAgICAgICAgICBvbGRDaGlsZC5jaGlsZHJlbiA9IGNoaWxkLmNoaWxkcmVuXG4gICAgICAgICAgICBjaGlsZCA9IG9sZENoaWxkXG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2UgaWYgKCFpc05vZGVTdHJpbmcoY2hpbGQpICYmIG5hbWVTcGFjZUNvbnRleHQpIHtcbiAgICAgICAgICBjb25zdCBucyA9IHVzZUNvbnRleHQobmFtZVNwYWNlQ29udGV4dClcbiAgICAgICAgICBpZiAobnMpIHtcbiAgICAgICAgICAgIGNoaWxkLm4gPSBuc1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmICghaXNOb2RlU3RyaW5nKGNoaWxkKSkge1xuICAgICAgICAgIGJ1aWxkKGNvbnRleHQsIGNoaWxkLCB0b3BMZXZlbEVycm9ySGFuZGxlck5vZGUpXG4gICAgICAgIH1cbiAgICAgICAgdkNoaWxkcmVuLnB1c2goY2hpbGQpXG4gICAgICB9XG4gICAgfSlcbiAgICBub2RlLnZDID0gdkNoaWxkcmVuXG4gICAgdkNoaWxkcmVuVG9SZW1vdmUucHVzaCguLi5vbGRWQ2hpbGRyZW4pXG4gICAgbm9kZS52UiA9IHZDaGlsZHJlblRvUmVtb3ZlXG4gIH0gY2F0Y2ggKGUpIHtcbiAgICBpZiAoZXJyb3JIYW5kbGVyKSB7XG4gICAgICBjb25zdCBmYWxsYmFjayA9IGVycm9ySGFuZGxlcihlLCAoKSA9PlxuICAgICAgICB1cGRhdGUoWzAsIGZhbHNlLCBjb250ZXh0WzJdIGFzIFVwZGF0ZUhvb2tdLCB0b3BMZXZlbEVycm9ySGFuZGxlck5vZGUgYXMgTm9kZU9iamVjdClcbiAgICAgIClcbiAgICAgIGlmIChmYWxsYmFjaykge1xuICAgICAgICBpZiAoY29udGV4dFswXSA9PT0gMSkge1xuICAgICAgICAgIGNvbnRleHRbMV0gPSB0cnVlXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYnVpbGQoY29udGV4dCwgbm9kZSwgdG9wTGV2ZWxFcnJvckhhbmRsZXJOb2RlLCBbZmFsbGJhY2tdKVxuICAgICAgICB9XG4gICAgICAgIHJldHVyblxuICAgICAgfVxuICAgIH1cbiAgICB0aHJvdyBlXG4gIH1cbn1cblxuY29uc3QgYnVpbGROb2RlID0gKG5vZGU6IENoaWxkKTogTm9kZSB8IHVuZGVmaW5lZCA9PiB7XG4gIGlmIChub2RlID09PSB1bmRlZmluZWQgfHwgbm9kZSA9PT0gbnVsbCB8fCB0eXBlb2Ygbm9kZSA9PT0gJ2Jvb2xlYW4nKSB7XG4gICAgcmV0dXJuIHVuZGVmaW5lZFxuICB9IGVsc2UgaWYgKHR5cGVvZiBub2RlID09PSAnc3RyaW5nJyB8fCB0eXBlb2Ygbm9kZSA9PT0gJ251bWJlcicpIHtcbiAgICByZXR1cm4gW25vZGUudG9TdHJpbmcoKSwgdHJ1ZV0gYXMgTm9kZVN0cmluZ1xuICB9IGVsc2Uge1xuICAgIGlmICh0eXBlb2YgKG5vZGUgYXMgSlNYTm9kZSkudGFnID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICA7KG5vZGUgYXMgTm9kZU9iamVjdClbRE9NX1NUQVNIXSA9IFswLCBbXV1cbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgbnMgPSBuYW1lU3BhY2VNYXBbKG5vZGUgYXMgSlNYTm9kZSkudGFnIGFzIHN0cmluZ11cbiAgICAgIGlmIChucykge1xuICAgICAgICA7KG5vZGUgYXMgTm9kZU9iamVjdCkubiA9IG5zXG4gICAgICAgIG5hbWVTcGFjZUNvbnRleHQgfHw9IGNyZWF0ZUNvbnRleHQoJycpXG4gICAgICAgIDsobm9kZSBhcyBKU1hOb2RlKS5jaGlsZHJlbiA9IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICB0YWc6IG5hbWVTcGFjZUNvbnRleHQuUHJvdmlkZXIsXG4gICAgICAgICAgICBwcm9wczoge1xuICAgICAgICAgICAgICB2YWx1ZTogbnMsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAgY2hpbGRyZW46IChub2RlIGFzIEpTWE5vZGUpLmNoaWxkcmVuLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICAgICAgXSBhcyBhbnlcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG5vZGUgYXMgTm9kZU9iamVjdFxuICB9XG59XG5cbmNvbnN0IHJlcGxhY2VDb250YWluZXIgPSAobm9kZTogTm9kZU9iamVjdCwgZnJvbTogRG9jdW1lbnRGcmFnbWVudCwgdG86IENvbnRhaW5lcikgPT4ge1xuICBpZiAobm9kZS5jID09PSBmcm9tKSB7XG4gICAgbm9kZS5jID0gdG9cbiAgICBub2RlLnZDLmZvckVhY2goKGNoaWxkKSA9PiByZXBsYWNlQ29udGFpbmVyKGNoaWxkIGFzIE5vZGVPYmplY3QsIGZyb20sIHRvKSlcbiAgfVxufVxuXG5jb25zdCB1cGRhdGVTeW5jID0gKGNvbnRleHQ6IENvbnRleHQsIG5vZGU6IE5vZGVPYmplY3QpID0+IHtcbiAgbm9kZVtET01fU1RBU0hdWzJdPy5mb3JFYWNoKChbYywgdl0pID0+IHtcbiAgICBjLnZhbHVlcy5wdXNoKHYpXG4gIH0pXG4gIGJ1aWxkKGNvbnRleHQsIG5vZGUsIHVuZGVmaW5lZClcbiAgbm9kZVtET01fU1RBU0hdWzJdPy5mb3JFYWNoKChbY10pID0+IHtcbiAgICBjLnZhbHVlcy5wb3AoKVxuICB9KVxuICBpZiAoY29udGV4dFswXSAhPT0gMSB8fCAhY29udGV4dFsxXSkge1xuICAgIGFwcGx5KG5vZGUsIG5vZGUuYyBhcyBDb250YWluZXIpXG4gIH1cbn1cblxudHlwZSBVcGRhdGVNYXBSZXNvbHZlID0gKG5vZGU6IE5vZGVPYmplY3QgfCB1bmRlZmluZWQpID0+IHZvaWRcbmNvbnN0IHVwZGF0ZU1hcCA9IG5ldyBXZWFrTWFwPE5vZGVPYmplY3QsIFtVcGRhdGVNYXBSZXNvbHZlLCBGdW5jdGlvbl0+KClcbmV4cG9ydCBjb25zdCB1cGRhdGUgPSBhc3luYyAoXG4gIGNvbnRleHQ6IENvbnRleHQsXG4gIG5vZGU6IE5vZGVPYmplY3Rcbik6IFByb21pc2U8Tm9kZU9iamVjdCB8IHVuZGVmaW5lZD4gPT4ge1xuICBjb25zdCBleGlzdGluZyA9IHVwZGF0ZU1hcC5nZXQobm9kZSlcbiAgaWYgKGV4aXN0aW5nKSB7XG4gICAgLy8gZXhlY3V0ZSBvbmx5IHRoZSBsYXN0IHVwZGF0ZSgpIGNhbGwsIHNvIHRoZSBwcmV2aW91cyB1cGRhdGUgd2lsbCBiZSBjYW5jZWxlZC5cbiAgICBleGlzdGluZ1swXSh1bmRlZmluZWQpXG4gIH1cblxuICBsZXQgcmVzb2x2ZTogVXBkYXRlTWFwUmVzb2x2ZSB8IHVuZGVmaW5lZFxuICBjb25zdCBwcm9taXNlID0gbmV3IFByb21pc2U8Tm9kZU9iamVjdCB8IHVuZGVmaW5lZD4oKHIpID0+IChyZXNvbHZlID0gcikpXG4gIHVwZGF0ZU1hcC5zZXQobm9kZSwgW1xuICAgIHJlc29sdmUgYXMgVXBkYXRlTWFwUmVzb2x2ZSxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoY29udGV4dFsyXSkge1xuICAgICAgICBjb250ZXh0WzJdKGNvbnRleHQsIG5vZGUsIChjb250ZXh0KSA9PiB7XG4gICAgICAgICAgdXBkYXRlU3luYyhjb250ZXh0LCBub2RlKVxuICAgICAgICB9KS50aGVuKCgpID0+IChyZXNvbHZlIGFzIFVwZGF0ZU1hcFJlc29sdmUpKG5vZGUpKVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdXBkYXRlU3luYyhjb250ZXh0LCBub2RlKVxuICAgICAgICA7KHJlc29sdmUgYXMgVXBkYXRlTWFwUmVzb2x2ZSkobm9kZSlcbiAgICAgIH1cbiAgICB9LFxuICBdKVxuXG4gIGF3YWl0IFByb21pc2UucmVzb2x2ZSgpXG5cbiAgY29uc3QgbGF0ZXN0ID0gdXBkYXRlTWFwLmdldChub2RlKVxuICBpZiAobGF0ZXN0KSB7XG4gICAgdXBkYXRlTWFwLmRlbGV0ZShub2RlKVxuICAgIGxhdGVzdFsxXSgpXG4gIH1cblxuICByZXR1cm4gcHJvbWlzZVxufVxuXG5leHBvcnQgY29uc3QgcmVuZGVyID0gKGpzeE5vZGU6IHVua25vd24sIGNvbnRhaW5lcjogQ29udGFpbmVyKSA9PiB7XG4gIGNvbnN0IG5vZGUgPSBidWlsZE5vZGUoeyB0YWc6ICcnLCBjaGlsZHJlbjogW2pzeE5vZGVdIH0gYXMgSlNYTm9kZSkgYXMgTm9kZU9iamVjdFxuICBidWlsZChbXSwgbm9kZSwgdW5kZWZpbmVkKVxuXG4gIGNvbnN0IGZyYWdtZW50ID0gZG9jdW1lbnQuY3JlYXRlRG9jdW1lbnRGcmFnbWVudCgpXG4gIGFwcGx5KG5vZGUsIGZyYWdtZW50KVxuICByZXBsYWNlQ29udGFpbmVyKG5vZGUsIGZyYWdtZW50LCBjb250YWluZXIpXG4gIGNvbnRhaW5lci5yZXBsYWNlQ2hpbGRyZW4oZnJhZ21lbnQpXG59XG4iXSwibmFtZXMiOltdLCJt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