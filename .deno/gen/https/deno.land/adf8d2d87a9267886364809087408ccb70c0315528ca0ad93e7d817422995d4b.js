import { raw } from '../helper/html/index.ts';
import { HtmlEscapedCallbackPhase, resolveCallback } from '../utils/html.ts';
import { childrenToString } from './components.ts';
import { DOM_RENDERER, DOM_STASH } from './constants.ts';
import { Suspense as SuspenseDomRenderer } from './dom/components.ts';
import { buildDataStack } from './dom/render.ts';
let suspenseCounter = 0;
/**
 * @experimental
 * `Suspense` is an experimental feature.
 * The API might be changed.
 */ // eslint-disable-next-line @typescript-eslint/no-explicit-any
export const Suspense = async ({ children, fallback })=>{
  if (!children) {
    return fallback.toString();
  }
  if (!Array.isArray(children)) {
    children = [
      children
    ];
  }
  let resArray = [];
  // for use() hook
  const stackNode = {
    [DOM_STASH]: [
      0,
      []
    ]
  };
  const popNodeStack = (value)=>{
    buildDataStack.pop();
    return value;
  };
  try {
    stackNode[DOM_STASH][0] = 0;
    buildDataStack.push([
      [],
      stackNode
    ]);
    resArray = children.map((c)=>c == null || typeof c === 'boolean' ? '' : c.toString());
  } catch (e) {
    if (e instanceof Promise) {
      resArray = [
        e.then(()=>{
          stackNode[DOM_STASH][0] = 0;
          buildDataStack.push([
            [],
            stackNode
          ]);
          return childrenToString(children).then(popNodeStack);
        })
      ];
    } else {
      throw e;
    }
  } finally{
    popNodeStack();
  }
  if (resArray.some((res)=>res instanceof Promise)) {
    const index = suspenseCounter++;
    const fallbackStr = await fallback.toString();
    return raw(`<template id="H:${index}"></template>${fallbackStr}<!--/$-->`, [
      ...fallbackStr.callbacks || [],
      ({ phase, buffer, context })=>{
        if (phase === HtmlEscapedCallbackPhase.BeforeStream) {
          return;
        }
        return Promise.all(resArray).then(async (htmlArray)=>{
          htmlArray = htmlArray.flat();
          const content = htmlArray.join('');
          if (buffer) {
            buffer[0] = buffer[0].replace(new RegExp(`<template id="H:${index}"></template>.*?<!--/\\$-->`), content);
          }
          let html = buffer ? '' : `<template data-hono-target="H:${index}">${content}</template><script>
((d,c,n) => {
c=d.currentScript.previousSibling
d=d.getElementById('H:${index}')
if(!d)return
do{n=d.nextSibling;n.remove()}while(n.nodeType!=8||n.nodeValue!='/$')
d.replaceWith(c.content)
})(document)
</script>`;
          const callbacks = htmlArray.map((html)=>html.callbacks || []).flat();
          if (!callbacks.length) {
            return html;
          }
          if (phase === HtmlEscapedCallbackPhase.Stream) {
            html = await resolveCallback(html, HtmlEscapedCallbackPhase.BeforeStream, true, context);
          }
          return raw(html, callbacks);
        });
      }
    ]);
  } else {
    return raw(resArray.join(''));
  }
};
Suspense[DOM_RENDERER] = SuspenseDomRenderer;
const textEncoder = new TextEncoder();
/**
 * @experimental
 * `renderToReadableStream()` is an experimental feature.
 * The API might be changed.
 */ export const renderToReadableStream = (str)=>{
  const reader = new ReadableStream({
    async start (controller) {
      const tmp = str instanceof Promise ? await str : await str.toString();
      const context = typeof tmp === 'object' ? tmp : {};
      const resolved = await resolveCallback(tmp, HtmlEscapedCallbackPhase.BeforeStream, true, context);
      controller.enqueue(textEncoder.encode(resolved));
      let resolvedCount = 0;
      const callbacks = [];
      const then = (promise)=>{
        callbacks.push(promise.catch((err)=>{
          console.trace(err);
          return '';
        }).then(async (res)=>{
          res = await resolveCallback(res, HtmlEscapedCallbackPhase.BeforeStream, true, context);
          res.callbacks?.map((c)=>c({
              phase: HtmlEscapedCallbackPhase.Stream,
              context
            })).filter(Boolean).forEach(then);
          resolvedCount++;
          controller.enqueue(textEncoder.encode(res));
        }));
      };
      resolved.callbacks?.map((c)=>c({
          phase: HtmlEscapedCallbackPhase.Stream,
          context
        })).filter(Boolean).forEach(then);
      while(resolvedCount !== callbacks.length){
        await Promise.all(callbacks);
      }
      controller.close();
    }
  });
  return reader;
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvanN4L3N0cmVhbWluZy50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyByYXcgfSBmcm9tICcuLi9oZWxwZXIvaHRtbC9pbmRleC50cydcbmltcG9ydCB7IEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZSwgcmVzb2x2ZUNhbGxiYWNrIH0gZnJvbSAnLi4vdXRpbHMvaHRtbC50cydcbmltcG9ydCB0eXBlIHsgSHRtbEVzY2FwZWRTdHJpbmcgfSBmcm9tICcuLi91dGlscy9odG1sLnRzJ1xuaW1wb3J0IHsgY2hpbGRyZW5Ub1N0cmluZyB9IGZyb20gJy4vY29tcG9uZW50cy50cydcbmltcG9ydCB7IERPTV9SRU5ERVJFUiwgRE9NX1NUQVNIIH0gZnJvbSAnLi9jb25zdGFudHMudHMnXG5pbXBvcnQgeyBTdXNwZW5zZSBhcyBTdXNwZW5zZURvbVJlbmRlcmVyIH0gZnJvbSAnLi9kb20vY29tcG9uZW50cy50cydcbmltcG9ydCB7IGJ1aWxkRGF0YVN0YWNrIH0gZnJvbSAnLi9kb20vcmVuZGVyLnRzJ1xuaW1wb3J0IHR5cGUgeyBIYXNSZW5kZXJUb0RvbSwgTm9kZU9iamVjdCB9IGZyb20gJy4vZG9tL3JlbmRlci50cydcbmltcG9ydCB0eXBlIHsgRkMsIFByb3BzV2l0aENoaWxkcmVuLCBDaGlsZCB9IGZyb20gJy4vaW5kZXgudHMnXG5cbmxldCBzdXNwZW5zZUNvdW50ZXIgPSAwXG5cbi8qKlxuICogQGV4cGVyaW1lbnRhbFxuICogYFN1c3BlbnNlYCBpcyBhbiBleHBlcmltZW50YWwgZmVhdHVyZS5cbiAqIFRoZSBBUEkgbWlnaHQgYmUgY2hhbmdlZC5cbiAqL1xuLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbmV4cG9ydCBjb25zdCBTdXNwZW5zZTogRkM8UHJvcHNXaXRoQ2hpbGRyZW48eyBmYWxsYmFjazogYW55IH0+PiA9IGFzeW5jICh7XG4gIGNoaWxkcmVuLFxuICBmYWxsYmFjayxcbn0pID0+IHtcbiAgaWYgKCFjaGlsZHJlbikge1xuICAgIHJldHVybiBmYWxsYmFjay50b1N0cmluZygpXG4gIH1cbiAgaWYgKCFBcnJheS5pc0FycmF5KGNoaWxkcmVuKSkge1xuICAgIGNoaWxkcmVuID0gW2NoaWxkcmVuXVxuICB9XG5cbiAgbGV0IHJlc0FycmF5OiBIdG1sRXNjYXBlZFN0cmluZ1tdIHwgUHJvbWlzZTxIdG1sRXNjYXBlZFN0cmluZ1tdPltdID0gW11cblxuICAvLyBmb3IgdXNlKCkgaG9va1xuICBjb25zdCBzdGFja05vZGUgPSB7IFtET01fU1RBU0hdOiBbMCwgW11dIH0gYXMgdW5rbm93biBhcyBOb2RlT2JqZWN0XG4gIGNvbnN0IHBvcE5vZGVTdGFjayA9ICh2YWx1ZT86IHVua25vd24pID0+IHtcbiAgICBidWlsZERhdGFTdGFjay5wb3AoKVxuICAgIHJldHVybiB2YWx1ZVxuICB9XG5cbiAgdHJ5IHtcbiAgICBzdGFja05vZGVbRE9NX1NUQVNIXVswXSA9IDBcbiAgICBidWlsZERhdGFTdGFjay5wdXNoKFtbXSwgc3RhY2tOb2RlXSlcbiAgICByZXNBcnJheSA9IGNoaWxkcmVuLm1hcCgoYykgPT5cbiAgICAgIGMgPT0gbnVsbCB8fCB0eXBlb2YgYyA9PT0gJ2Jvb2xlYW4nID8gJycgOiBjLnRvU3RyaW5nKClcbiAgICApIGFzIEh0bWxFc2NhcGVkU3RyaW5nW11cbiAgfSBjYXRjaCAoZSkge1xuICAgIGlmIChlIGluc3RhbmNlb2YgUHJvbWlzZSkge1xuICAgICAgcmVzQXJyYXkgPSBbXG4gICAgICAgIGUudGhlbigoKSA9PiB7XG4gICAgICAgICAgc3RhY2tOb2RlW0RPTV9TVEFTSF1bMF0gPSAwXG4gICAgICAgICAgYnVpbGREYXRhU3RhY2sucHVzaChbW10sIHN0YWNrTm9kZV0pXG4gICAgICAgICAgcmV0dXJuIGNoaWxkcmVuVG9TdHJpbmcoY2hpbGRyZW4gYXMgQ2hpbGRbXSkudGhlbihwb3BOb2RlU3RhY2spXG4gICAgICAgIH0pLFxuICAgICAgXSBhcyBQcm9taXNlPEh0bWxFc2NhcGVkU3RyaW5nW10+W11cbiAgICB9IGVsc2Uge1xuICAgICAgdGhyb3cgZVxuICAgIH1cbiAgfSBmaW5hbGx5IHtcbiAgICBwb3BOb2RlU3RhY2soKVxuICB9XG5cbiAgaWYgKHJlc0FycmF5LnNvbWUoKHJlcykgPT4gKHJlcyBhcyB7fSkgaW5zdGFuY2VvZiBQcm9taXNlKSkge1xuICAgIGNvbnN0IGluZGV4ID0gc3VzcGVuc2VDb3VudGVyKytcbiAgICBjb25zdCBmYWxsYmFja1N0ciA9IGF3YWl0IGZhbGxiYWNrLnRvU3RyaW5nKClcbiAgICByZXR1cm4gcmF3KGA8dGVtcGxhdGUgaWQ9XCJIOiR7aW5kZXh9XCI+PC90ZW1wbGF0ZT4ke2ZhbGxiYWNrU3RyfTwhLS0vJC0tPmAsIFtcbiAgICAgIC4uLihmYWxsYmFja1N0ci5jYWxsYmFja3MgfHwgW10pLFxuICAgICAgKHsgcGhhc2UsIGJ1ZmZlciwgY29udGV4dCB9KSA9PiB7XG4gICAgICAgIGlmIChwaGFzZSA9PT0gSHRtbEVzY2FwZWRDYWxsYmFja1BoYXNlLkJlZm9yZVN0cmVhbSkge1xuICAgICAgICAgIHJldHVyblxuICAgICAgICB9XG4gICAgICAgIHJldHVybiBQcm9taXNlLmFsbChyZXNBcnJheSkudGhlbihhc3luYyAoaHRtbEFycmF5KSA9PiB7XG4gICAgICAgICAgaHRtbEFycmF5ID0gaHRtbEFycmF5LmZsYXQoKVxuICAgICAgICAgIGNvbnN0IGNvbnRlbnQgPSBodG1sQXJyYXkuam9pbignJylcbiAgICAgICAgICBpZiAoYnVmZmVyKSB7XG4gICAgICAgICAgICBidWZmZXJbMF0gPSBidWZmZXJbMF0ucmVwbGFjZShcbiAgICAgICAgICAgICAgbmV3IFJlZ0V4cChgPHRlbXBsYXRlIGlkPVwiSDoke2luZGV4fVwiPjwvdGVtcGxhdGU+Lio/PCEtLS9cXFxcJC0tPmApLFxuICAgICAgICAgICAgICBjb250ZW50XG4gICAgICAgICAgICApXG4gICAgICAgICAgfVxuICAgICAgICAgIGxldCBodG1sID0gYnVmZmVyXG4gICAgICAgICAgICA/ICcnXG4gICAgICAgICAgICA6IGA8dGVtcGxhdGUgZGF0YS1ob25vLXRhcmdldD1cIkg6JHtpbmRleH1cIj4ke2NvbnRlbnR9PC90ZW1wbGF0ZT48c2NyaXB0PlxuKChkLGMsbikgPT4ge1xuYz1kLmN1cnJlbnRTY3JpcHQucHJldmlvdXNTaWJsaW5nXG5kPWQuZ2V0RWxlbWVudEJ5SWQoJ0g6JHtpbmRleH0nKVxuaWYoIWQpcmV0dXJuXG5kb3tuPWQubmV4dFNpYmxpbmc7bi5yZW1vdmUoKX13aGlsZShuLm5vZGVUeXBlIT04fHxuLm5vZGVWYWx1ZSE9Jy8kJylcbmQucmVwbGFjZVdpdGgoYy5jb250ZW50KVxufSkoZG9jdW1lbnQpXG48L3NjcmlwdD5gXG5cbiAgICAgICAgICBjb25zdCBjYWxsYmFja3MgPSBodG1sQXJyYXlcbiAgICAgICAgICAgIC5tYXAoKGh0bWwpID0+IChodG1sIGFzIEh0bWxFc2NhcGVkU3RyaW5nKS5jYWxsYmFja3MgfHwgW10pXG4gICAgICAgICAgICAuZmxhdCgpXG4gICAgICAgICAgaWYgKCFjYWxsYmFja3MubGVuZ3RoKSB7XG4gICAgICAgICAgICByZXR1cm4gaHRtbFxuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChwaGFzZSA9PT0gSHRtbEVzY2FwZWRDYWxsYmFja1BoYXNlLlN0cmVhbSkge1xuICAgICAgICAgICAgaHRtbCA9IGF3YWl0IHJlc29sdmVDYWxsYmFjayhodG1sLCBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UuQmVmb3JlU3RyZWFtLCB0cnVlLCBjb250ZXh0KVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHJldHVybiByYXcoaHRtbCwgY2FsbGJhY2tzKVxuICAgICAgICB9KVxuICAgICAgfSxcbiAgICBdKVxuICB9IGVsc2Uge1xuICAgIHJldHVybiByYXcocmVzQXJyYXkuam9pbignJykpXG4gIH1cbn1cbjsoU3VzcGVuc2UgYXMgSGFzUmVuZGVyVG9Eb20pW0RPTV9SRU5ERVJFUl0gPSBTdXNwZW5zZURvbVJlbmRlcmVyXG5cbmNvbnN0IHRleHRFbmNvZGVyID0gbmV3IFRleHRFbmNvZGVyKClcbi8qKlxuICogQGV4cGVyaW1lbnRhbFxuICogYHJlbmRlclRvUmVhZGFibGVTdHJlYW0oKWAgaXMgYW4gZXhwZXJpbWVudGFsIGZlYXR1cmUuXG4gKiBUaGUgQVBJIG1pZ2h0IGJlIGNoYW5nZWQuXG4gKi9cbmV4cG9ydCBjb25zdCByZW5kZXJUb1JlYWRhYmxlU3RyZWFtID0gKFxuICBzdHI6IEh0bWxFc2NhcGVkU3RyaW5nIHwgUHJvbWlzZTxIdG1sRXNjYXBlZFN0cmluZz5cbik6IFJlYWRhYmxlU3RyZWFtPFVpbnQ4QXJyYXk+ID0+IHtcbiAgY29uc3QgcmVhZGVyID0gbmV3IFJlYWRhYmxlU3RyZWFtPFVpbnQ4QXJyYXk+KHtcbiAgICBhc3luYyBzdGFydChjb250cm9sbGVyKSB7XG4gICAgICBjb25zdCB0bXAgPSBzdHIgaW5zdGFuY2VvZiBQcm9taXNlID8gYXdhaXQgc3RyIDogYXdhaXQgc3RyLnRvU3RyaW5nKClcbiAgICAgIGNvbnN0IGNvbnRleHQgPSB0eXBlb2YgdG1wID09PSAnb2JqZWN0JyA/IHRtcCA6IHt9XG4gICAgICBjb25zdCByZXNvbHZlZCA9IGF3YWl0IHJlc29sdmVDYWxsYmFjayhcbiAgICAgICAgdG1wLFxuICAgICAgICBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UuQmVmb3JlU3RyZWFtLFxuICAgICAgICB0cnVlLFxuICAgICAgICBjb250ZXh0XG4gICAgICApXG4gICAgICBjb250cm9sbGVyLmVucXVldWUodGV4dEVuY29kZXIuZW5jb2RlKHJlc29sdmVkKSlcblxuICAgICAgbGV0IHJlc29sdmVkQ291bnQgPSAwXG4gICAgICBjb25zdCBjYWxsYmFja3M6IFByb21pc2U8dm9pZD5bXSA9IFtdXG4gICAgICBjb25zdCB0aGVuID0gKHByb21pc2U6IFByb21pc2U8c3RyaW5nPikgPT4ge1xuICAgICAgICBjYWxsYmFja3MucHVzaChcbiAgICAgICAgICBwcm9taXNlXG4gICAgICAgICAgICAuY2F0Y2goKGVycikgPT4ge1xuICAgICAgICAgICAgICBjb25zb2xlLnRyYWNlKGVycilcbiAgICAgICAgICAgICAgcmV0dXJuICcnXG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLnRoZW4oYXN5bmMgKHJlcykgPT4ge1xuICAgICAgICAgICAgICByZXMgPSBhd2FpdCByZXNvbHZlQ2FsbGJhY2socmVzLCBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UuQmVmb3JlU3RyZWFtLCB0cnVlLCBjb250ZXh0KVxuICAgICAgICAgICAgICA7KHJlcyBhcyBIdG1sRXNjYXBlZFN0cmluZykuY2FsbGJhY2tzXG4gICAgICAgICAgICAgICAgPy5tYXAoKGMpID0+IGMoeyBwaGFzZTogSHRtbEVzY2FwZWRDYWxsYmFja1BoYXNlLlN0cmVhbSwgY29udGV4dCB9KSlcbiAgICAgICAgICAgICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgICAgICAgICAgIC5maWx0ZXI8UHJvbWlzZTxzdHJpbmc+PihCb29sZWFuIGFzIGFueSlcbiAgICAgICAgICAgICAgICAuZm9yRWFjaCh0aGVuKVxuICAgICAgICAgICAgICByZXNvbHZlZENvdW50KytcbiAgICAgICAgICAgICAgY29udHJvbGxlci5lbnF1ZXVlKHRleHRFbmNvZGVyLmVuY29kZShyZXMpKVxuICAgICAgICAgICAgfSlcbiAgICAgICAgKVxuICAgICAgfVxuICAgICAgOyhyZXNvbHZlZCBhcyBIdG1sRXNjYXBlZFN0cmluZykuY2FsbGJhY2tzXG4gICAgICAgID8ubWFwKChjKSA9PiBjKHsgcGhhc2U6IEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZS5TdHJlYW0sIGNvbnRleHQgfSkpXG4gICAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICAgIC5maWx0ZXI8UHJvbWlzZTxzdHJpbmc+PihCb29sZWFuIGFzIGFueSlcbiAgICAgICAgLmZvckVhY2godGhlbilcbiAgICAgIHdoaWxlIChyZXNvbHZlZENvdW50ICE9PSBjYWxsYmFja3MubGVuZ3RoKSB7XG4gICAgICAgIGF3YWl0IFByb21pc2UuYWxsKGNhbGxiYWNrcylcbiAgICAgIH1cblxuICAgICAgY29udHJvbGxlci5jbG9zZSgpXG4gICAgfSxcbiAgfSlcbiAgcmV0dXJuIHJlYWRlclxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFNBQVMsR0FBRyxRQUFRLDBCQUF5QjtBQUM3QyxTQUFTLHdCQUF3QixFQUFFLGVBQWUsUUFBUSxtQkFBa0I7QUFFNUUsU0FBUyxnQkFBZ0IsUUFBUSxrQkFBaUI7QUFDbEQsU0FBUyxZQUFZLEVBQUUsU0FBUyxRQUFRLGlCQUFnQjtBQUN4RCxTQUFTLFlBQVksbUJBQW1CLFFBQVEsc0JBQXFCO0FBQ3JFLFNBQVMsY0FBYyxRQUFRLGtCQUFpQjtBQUloRCxJQUFJLGtCQUFrQjtBQUV0Qjs7OztDQUlDLEdBQ0QsOERBQThEO0FBQzlELE9BQU8sTUFBTSxXQUFxRCxPQUFPLEVBQ3ZFLFFBQVEsRUFDUixRQUFRLEVBQ1Q7RUFDQyxJQUFJLENBQUMsVUFBVTtJQUNiLE9BQU8sU0FBUyxRQUFRO0VBQzFCO0VBQ0EsSUFBSSxDQUFDLE1BQU0sT0FBTyxDQUFDLFdBQVc7SUFDNUIsV0FBVztNQUFDO0tBQVM7RUFDdkI7RUFFQSxJQUFJLFdBQWlFLEVBQUU7RUFFdkUsaUJBQWlCO0VBQ2pCLE1BQU0sWUFBWTtJQUFFLENBQUMsVUFBVSxFQUFFO01BQUM7TUFBRyxFQUFFO0tBQUM7RUFBQztFQUN6QyxNQUFNLGVBQWUsQ0FBQztJQUNwQixlQUFlLEdBQUc7SUFDbEIsT0FBTztFQUNUO0VBRUEsSUFBSTtJQUNGLFNBQVMsQ0FBQyxVQUFVLENBQUMsRUFBRSxHQUFHO0lBQzFCLGVBQWUsSUFBSSxDQUFDO01BQUMsRUFBRTtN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