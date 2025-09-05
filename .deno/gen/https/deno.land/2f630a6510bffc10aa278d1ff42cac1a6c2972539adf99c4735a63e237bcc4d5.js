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
 */ export const renderToReadableStream = (str, onError = console.trace)=>{
  const reader = new ReadableStream({
    async start (controller) {
      try {
        const tmp = str instanceof Promise ? await str : await str.toString();
        const context = typeof tmp === 'object' ? tmp : {};
        const resolved = await resolveCallback(tmp, HtmlEscapedCallbackPhase.BeforeStream, true, context);
        controller.enqueue(textEncoder.encode(resolved));
        let resolvedCount = 0;
        const callbacks = [];
        const then = (promise)=>{
          callbacks.push(promise.catch((err)=>{
            console.log(err);
            onError(err);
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
      } catch (e) {
        // maybe the connection was closed
        onError(e);
      }
      controller.close();
    }
  });
  return reader;
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2pzeC9zdHJlYW1pbmcudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgcmF3IH0gZnJvbSAnLi4vaGVscGVyL2h0bWwvaW5kZXgudHMnXG5pbXBvcnQgeyBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UsIHJlc29sdmVDYWxsYmFjayB9IGZyb20gJy4uL3V0aWxzL2h0bWwudHMnXG5pbXBvcnQgdHlwZSB7IEh0bWxFc2NhcGVkU3RyaW5nIH0gZnJvbSAnLi4vdXRpbHMvaHRtbC50cydcbmltcG9ydCB7IGNoaWxkcmVuVG9TdHJpbmcgfSBmcm9tICcuL2NvbXBvbmVudHMudHMnXG5pbXBvcnQgeyBET01fUkVOREVSRVIsIERPTV9TVEFTSCB9IGZyb20gJy4vY29uc3RhbnRzLnRzJ1xuaW1wb3J0IHsgU3VzcGVuc2UgYXMgU3VzcGVuc2VEb21SZW5kZXJlciB9IGZyb20gJy4vZG9tL2NvbXBvbmVudHMudHMnXG5pbXBvcnQgeyBidWlsZERhdGFTdGFjayB9IGZyb20gJy4vZG9tL3JlbmRlci50cydcbmltcG9ydCB0eXBlIHsgSGFzUmVuZGVyVG9Eb20sIE5vZGVPYmplY3QgfSBmcm9tICcuL2RvbS9yZW5kZXIudHMnXG5pbXBvcnQgdHlwZSB7IEZDLCBQcm9wc1dpdGhDaGlsZHJlbiwgQ2hpbGQgfSBmcm9tICcuL2luZGV4LnRzJ1xuXG5sZXQgc3VzcGVuc2VDb3VudGVyID0gMFxuXG4vKipcbiAqIEBleHBlcmltZW50YWxcbiAqIGBTdXNwZW5zZWAgaXMgYW4gZXhwZXJpbWVudGFsIGZlYXR1cmUuXG4gKiBUaGUgQVBJIG1pZ2h0IGJlIGNoYW5nZWQuXG4gKi9cbi8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG5leHBvcnQgY29uc3QgU3VzcGVuc2U6IEZDPFByb3BzV2l0aENoaWxkcmVuPHsgZmFsbGJhY2s6IGFueSB9Pj4gPSBhc3luYyAoe1xuICBjaGlsZHJlbixcbiAgZmFsbGJhY2ssXG59KSA9PiB7XG4gIGlmICghY2hpbGRyZW4pIHtcbiAgICByZXR1cm4gZmFsbGJhY2sudG9TdHJpbmcoKVxuICB9XG4gIGlmICghQXJyYXkuaXNBcnJheShjaGlsZHJlbikpIHtcbiAgICBjaGlsZHJlbiA9IFtjaGlsZHJlbl1cbiAgfVxuXG4gIGxldCByZXNBcnJheTogSHRtbEVzY2FwZWRTdHJpbmdbXSB8IFByb21pc2U8SHRtbEVzY2FwZWRTdHJpbmdbXT5bXSA9IFtdXG5cbiAgLy8gZm9yIHVzZSgpIGhvb2tcbiAgY29uc3Qgc3RhY2tOb2RlID0geyBbRE9NX1NUQVNIXTogWzAsIFtdXSB9IGFzIHVua25vd24gYXMgTm9kZU9iamVjdFxuICBjb25zdCBwb3BOb2RlU3RhY2sgPSAodmFsdWU/OiB1bmtub3duKSA9PiB7XG4gICAgYnVpbGREYXRhU3RhY2sucG9wKClcbiAgICByZXR1cm4gdmFsdWVcbiAgfVxuXG4gIHRyeSB7XG4gICAgc3RhY2tOb2RlW0RPTV9TVEFTSF1bMF0gPSAwXG4gICAgYnVpbGREYXRhU3RhY2sucHVzaChbW10sIHN0YWNrTm9kZV0pXG4gICAgcmVzQXJyYXkgPSBjaGlsZHJlbi5tYXAoKGMpID0+XG4gICAgICBjID09IG51bGwgfHwgdHlwZW9mIGMgPT09ICdib29sZWFuJyA/ICcnIDogYy50b1N0cmluZygpXG4gICAgKSBhcyBIdG1sRXNjYXBlZFN0cmluZ1tdXG4gIH0gY2F0Y2ggKGUpIHtcbiAgICBpZiAoZSBpbnN0YW5jZW9mIFByb21pc2UpIHtcbiAgICAgIHJlc0FycmF5ID0gW1xuICAgICAgICBlLnRoZW4oKCkgPT4ge1xuICAgICAgICAgIHN0YWNrTm9kZVtET01fU1RBU0hdWzBdID0gMFxuICAgICAgICAgIGJ1aWxkRGF0YVN0YWNrLnB1c2goW1tdLCBzdGFja05vZGVdKVxuICAgICAgICAgIHJldHVybiBjaGlsZHJlblRvU3RyaW5nKGNoaWxkcmVuIGFzIENoaWxkW10pLnRoZW4ocG9wTm9kZVN0YWNrKVxuICAgICAgICB9KSxcbiAgICAgIF0gYXMgUHJvbWlzZTxIdG1sRXNjYXBlZFN0cmluZ1tdPltdXG4gICAgfSBlbHNlIHtcbiAgICAgIHRocm93IGVcbiAgICB9XG4gIH0gZmluYWxseSB7XG4gICAgcG9wTm9kZVN0YWNrKClcbiAgfVxuXG4gIGlmIChyZXNBcnJheS5zb21lKChyZXMpID0+IChyZXMgYXMge30pIGluc3RhbmNlb2YgUHJvbWlzZSkpIHtcbiAgICBjb25zdCBpbmRleCA9IHN1c3BlbnNlQ291bnRlcisrXG4gICAgY29uc3QgZmFsbGJhY2tTdHIgPSBhd2FpdCBmYWxsYmFjay50b1N0cmluZygpXG4gICAgcmV0dXJuIHJhdyhgPHRlbXBsYXRlIGlkPVwiSDoke2luZGV4fVwiPjwvdGVtcGxhdGU+JHtmYWxsYmFja1N0cn08IS0tLyQtLT5gLCBbXG4gICAgICAuLi4oZmFsbGJhY2tTdHIuY2FsbGJhY2tzIHx8IFtdKSxcbiAgICAgICh7IHBoYXNlLCBidWZmZXIsIGNvbnRleHQgfSkgPT4ge1xuICAgICAgICBpZiAocGhhc2UgPT09IEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZS5CZWZvcmVTdHJlYW0pIHtcbiAgICAgICAgICByZXR1cm5cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gUHJvbWlzZS5hbGwocmVzQXJyYXkpLnRoZW4oYXN5bmMgKGh0bWxBcnJheSkgPT4ge1xuICAgICAgICAgIGh0bWxBcnJheSA9IGh0bWxBcnJheS5mbGF0KClcbiAgICAgICAgICBjb25zdCBjb250ZW50ID0gaHRtbEFycmF5LmpvaW4oJycpXG4gICAgICAgICAgaWYgKGJ1ZmZlcikge1xuICAgICAgICAgICAgYnVmZmVyWzBdID0gYnVmZmVyWzBdLnJlcGxhY2UoXG4gICAgICAgICAgICAgIG5ldyBSZWdFeHAoYDx0ZW1wbGF0ZSBpZD1cIkg6JHtpbmRleH1cIj48L3RlbXBsYXRlPi4qPzwhLS0vXFxcXCQtLT5gKSxcbiAgICAgICAgICAgICAgY29udGVudFxuICAgICAgICAgICAgKVxuICAgICAgICAgIH1cbiAgICAgICAgICBsZXQgaHRtbCA9IGJ1ZmZlclxuICAgICAgICAgICAgPyAnJ1xuICAgICAgICAgICAgOiBgPHRlbXBsYXRlIGRhdGEtaG9uby10YXJnZXQ9XCJIOiR7aW5kZXh9XCI+JHtjb250ZW50fTwvdGVtcGxhdGU+PHNjcmlwdD5cbigoZCxjLG4pID0+IHtcbmM9ZC5jdXJyZW50U2NyaXB0LnByZXZpb3VzU2libGluZ1xuZD1kLmdldEVsZW1lbnRCeUlkKCdIOiR7aW5kZXh9JylcbmlmKCFkKXJldHVyblxuZG97bj1kLm5leHRTaWJsaW5nO24ucmVtb3ZlKCl9d2hpbGUobi5ub2RlVHlwZSE9OHx8bi5ub2RlVmFsdWUhPScvJCcpXG5kLnJlcGxhY2VXaXRoKGMuY29udGVudClcbn0pKGRvY3VtZW50KVxuPC9zY3JpcHQ+YFxuXG4gICAgICAgICAgY29uc3QgY2FsbGJhY2tzID0gaHRtbEFycmF5XG4gICAgICAgICAgICAubWFwKChodG1sKSA9PiAoaHRtbCBhcyBIdG1sRXNjYXBlZFN0cmluZykuY2FsbGJhY2tzIHx8IFtdKVxuICAgICAgICAgICAgLmZsYXQoKVxuICAgICAgICAgIGlmICghY2FsbGJhY2tzLmxlbmd0aCkge1xuICAgICAgICAgICAgcmV0dXJuIGh0bWxcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAocGhhc2UgPT09IEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZS5TdHJlYW0pIHtcbiAgICAgICAgICAgIGh0bWwgPSBhd2FpdCByZXNvbHZlQ2FsbGJhY2soaHRtbCwgSHRtbEVzY2FwZWRDYWxsYmFja1BoYXNlLkJlZm9yZVN0cmVhbSwgdHJ1ZSwgY29udGV4dClcbiAgICAgICAgICB9XG5cbiAgICAgICAgICByZXR1cm4gcmF3KGh0bWwsIGNhbGxiYWNrcylcbiAgICAgICAgfSlcbiAgICAgIH0sXG4gICAgXSlcbiAgfSBlbHNlIHtcbiAgICByZXR1cm4gcmF3KHJlc0FycmF5LmpvaW4oJycpKVxuICB9XG59XG47KFN1c3BlbnNlIGFzIEhhc1JlbmRlclRvRG9tKVtET01fUkVOREVSRVJdID0gU3VzcGVuc2VEb21SZW5kZXJlclxuXG5jb25zdCB0ZXh0RW5jb2RlciA9IG5ldyBUZXh0RW5jb2RlcigpXG4vKipcbiAqIEBleHBlcmltZW50YWxcbiAqIGByZW5kZXJUb1JlYWRhYmxlU3RyZWFtKClgIGlzIGFuIGV4cGVyaW1lbnRhbCBmZWF0dXJlLlxuICogVGhlIEFQSSBtaWdodCBiZSBjaGFuZ2VkLlxuICovXG5leHBvcnQgY29uc3QgcmVuZGVyVG9SZWFkYWJsZVN0cmVhbSA9IChcbiAgc3RyOiBIdG1sRXNjYXBlZFN0cmluZyB8IFByb21pc2U8SHRtbEVzY2FwZWRTdHJpbmc+LFxuICBvbkVycm9yOiAoZTogdW5rbm93bikgPT4gdm9pZCA9IGNvbnNvbGUudHJhY2Vcbik6IFJlYWRhYmxlU3RyZWFtPFVpbnQ4QXJyYXk+ID0+IHtcbiAgY29uc3QgcmVhZGVyID0gbmV3IFJlYWRhYmxlU3RyZWFtPFVpbnQ4QXJyYXk+KHtcbiAgICBhc3luYyBzdGFydChjb250cm9sbGVyKSB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCB0bXAgPSBzdHIgaW5zdGFuY2VvZiBQcm9taXNlID8gYXdhaXQgc3RyIDogYXdhaXQgc3RyLnRvU3RyaW5nKClcbiAgICAgICAgY29uc3QgY29udGV4dCA9IHR5cGVvZiB0bXAgPT09ICdvYmplY3QnID8gdG1wIDoge31cbiAgICAgICAgY29uc3QgcmVzb2x2ZWQgPSBhd2FpdCByZXNvbHZlQ2FsbGJhY2soXG4gICAgICAgICAgdG1wLFxuICAgICAgICAgIEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZS5CZWZvcmVTdHJlYW0sXG4gICAgICAgICAgdHJ1ZSxcbiAgICAgICAgICBjb250ZXh0XG4gICAgICAgIClcbiAgICAgICAgY29udHJvbGxlci5lbnF1ZXVlKHRleHRFbmNvZGVyLmVuY29kZShyZXNvbHZlZCkpXG5cbiAgICAgICAgbGV0IHJlc29sdmVkQ291bnQgPSAwXG4gICAgICAgIGNvbnN0IGNhbGxiYWNrczogUHJvbWlzZTx2b2lkPltdID0gW11cbiAgICAgICAgY29uc3QgdGhlbiA9IChwcm9taXNlOiBQcm9taXNlPHN0cmluZz4pID0+IHtcbiAgICAgICAgICBjYWxsYmFja3MucHVzaChcbiAgICAgICAgICAgIHByb21pc2VcbiAgICAgICAgICAgICAgLmNhdGNoKChlcnIpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmxvZyhlcnIpXG4gICAgICAgICAgICAgICAgb25FcnJvcihlcnIpXG4gICAgICAgICAgICAgICAgcmV0dXJuICcnXG4gICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAgIC50aGVuKGFzeW5jIChyZXMpID0+IHtcbiAgICAgICAgICAgICAgICByZXMgPSBhd2FpdCByZXNvbHZlQ2FsbGJhY2soXG4gICAgICAgICAgICAgICAgICByZXMsXG4gICAgICAgICAgICAgICAgICBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UuQmVmb3JlU3RyZWFtLFxuICAgICAgICAgICAgICAgICAgdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIGNvbnRleHRcbiAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgOyhyZXMgYXMgSHRtbEVzY2FwZWRTdHJpbmcpLmNhbGxiYWNrc1xuICAgICAgICAgICAgICAgICAgPy5tYXAoKGMpID0+IGMoeyBwaGFzZTogSHRtbEVzY2FwZWRDYWxsYmFja1BoYXNlLlN0cmVhbSwgY29udGV4dCB9KSlcbiAgICAgICAgICAgICAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICAgICAgICAgICAgICAuZmlsdGVyPFByb21pc2U8c3RyaW5nPj4oQm9vbGVhbiBhcyBhbnkpXG4gICAgICAgICAgICAgICAgICAuZm9yRWFjaCh0aGVuKVxuICAgICAgICAgICAgICAgIHJlc29sdmVkQ291bnQrK1xuICAgICAgICAgICAgICAgIGNvbnRyb2xsZXIuZW5xdWV1ZSh0ZXh0RW5jb2Rlci5lbmNvZGUocmVzKSlcbiAgICAgICAgICAgICAgfSlcbiAgICAgICAgICApXG4gICAgICAgIH1cbiAgICAgICAgOyhyZXNvbHZlZCBhcyBIdG1sRXNjYXBlZFN0cmluZykuY2FsbGJhY2tzXG4gICAgICAgICAgPy5tYXAoKGMpID0+IGMoeyBwaGFzZTogSHRtbEVzY2FwZWRDYWxsYmFja1BoYXNlLlN0cmVhbSwgY29udGV4dCB9KSlcbiAgICAgICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgICAgIC5maWx0ZXI8UHJvbWlzZTxzdHJpbmc+PihCb29sZWFuIGFzIGFueSlcbiAgICAgICAgICAuZm9yRWFjaCh0aGVuKVxuICAgICAgICB3aGlsZSAocmVzb2x2ZWRDb3VudCAhPT0gY2FsbGJhY2tzLmxlbmd0aCkge1xuICAgICAgICAgIGF3YWl0IFByb21pc2UuYWxsKGNhbGxiYWNrcylcbiAgICAgICAgfVxuICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAvLyBtYXliZSB0aGUgY29ubmVjdGlvbiB3YXMgY2xvc2VkXG4gICAgICAgIG9uRXJyb3IoZSlcbiAgICAgIH1cblxuICAgICAgY29udHJvbGxlci5jbG9zZSgpXG4gICAgfSxcbiAgfSlcbiAgcmV0dXJuIHJlYWRlclxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFNBQVMsR0FBRyxRQUFRLDBCQUF5QjtBQUM3QyxTQUFTLHdCQUF3QixFQUFFLGVBQWUsUUFBUSxtQkFBa0I7QUFFNUUsU0FBUyxnQkFBZ0IsUUFBUSxrQkFBaUI7QUFDbEQsU0FBUyxZQUFZLEVBQUUsU0FBUyxRQUFRLGlCQUFnQjtBQUN4RCxTQUFTLFlBQVksbUJBQW1CLFFBQVEsc0JBQXFCO0FBQ3JFLFNBQVMsY0FBYyxRQUFRLGtCQUFpQjtBQUloRCxJQUFJLGtCQUFrQjtBQUV0Qjs7OztDQUlDLEdBQ0QsOERBQThEO0FBQzlELE9BQU8sTUFBTSxXQUFxRCxPQUFPLEVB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