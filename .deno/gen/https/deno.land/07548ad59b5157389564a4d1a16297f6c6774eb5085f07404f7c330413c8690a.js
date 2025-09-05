import { raw } from '../helper/html/index.ts';
import { HtmlEscapedCallbackPhase, resolveCallback } from '../utils/html.ts';
import { DOM_RENDERER } from './constants.ts';
import { ErrorBoundary as ErrorBoundaryDomRenderer } from './dom/components.ts';
let errorBoundaryCounter = 0;
export const childrenToString = async (children)=>{
  try {
    return children.flat().map((c)=>c == null || typeof c === 'boolean' ? '' : c.toString());
  } catch (e) {
    if (e instanceof Promise) {
      await e;
      return childrenToString(children);
    } else {
      throw e;
    }
  }
};
/**
 * @experimental
 * `ErrorBoundary` is an experimental feature.
 * The API might be changed.
 */ export const ErrorBoundary = async ({ children, fallback, fallbackRender, onError })=>{
  if (!children) {
    return raw('');
  }
  if (!Array.isArray(children)) {
    children = [
      children
    ];
  }
  let fallbackStr;
  const fallbackRes = (error)=>{
    onError?.(error);
    return (fallbackStr || fallbackRender?.(error) || '').toString();
  };
  let resArray = [];
  try {
    resArray = children.map((c)=>c == null || typeof c === 'boolean' ? '' : c.toString());
  } catch (e) {
    fallbackStr = await fallback?.toString();
    if (e instanceof Promise) {
      resArray = [
        e.then(()=>childrenToString(children)).catch((e)=>fallbackRes(e))
      ];
    } else {
      resArray = [
        fallbackRes(e)
      ];
    }
  }
  if (resArray.some((res)=>res instanceof Promise)) {
    fallbackStr ||= await fallback?.toString();
    const index = errorBoundaryCounter++;
    const replaceRe = RegExp(`(<template id="E:${index}"></template>.*?)(.*?)(<!--E:${index}-->)`);
    const caught = false;
    const catchCallback = ({ error, buffer })=>{
      if (caught) {
        return '';
      }
      const fallbackResString = fallbackRes(error);
      if (buffer) {
        buffer[0] = buffer[0].replace(replaceRe, fallbackResString);
      }
      return buffer ? '' : `<template data-hono-target="E:${index}">${fallbackResString}</template><script>
((d,c,n) => {
c=d.currentScript.previousSibling
d=d.getElementById('E:${index}')
if(!d)return
do{n=d.nextSibling;n.remove()}while(n.nodeType!=8||n.nodeValue!='E:${index}')
d.replaceWith(c.content)
})(document)
</script>`;
    };
    return raw(`<template id="E:${index}"></template><!--E:${index}-->`, [
      ({ phase, buffer, context })=>{
        if (phase === HtmlEscapedCallbackPhase.BeforeStream) {
          return;
        }
        return Promise.all(resArray).then(async (htmlArray)=>{
          htmlArray = htmlArray.flat();
          const content = htmlArray.join('');
          let html = buffer ? '' : `<template data-hono-target="E:${index}">${content}</template><script>
((d,c) => {
c=d.currentScript.previousSibling
d=d.getElementById('E:${index}')
if(!d)return
d.parentElement.insertBefore(c.content,d.nextSibling)
})(document)
</script>`;
          if (htmlArray.every((html)=>!html.callbacks?.length)) {
            if (buffer) {
              buffer[0] = buffer[0].replace(replaceRe, content);
            }
            return html;
          }
          if (buffer) {
            buffer[0] = buffer[0].replace(replaceRe, (_all, pre, _, post)=>`${pre}${content}${post}`);
          }
          const callbacks = htmlArray.map((html)=>html.callbacks || []).flat();
          if (phase === HtmlEscapedCallbackPhase.Stream) {
            html = await resolveCallback(html, HtmlEscapedCallbackPhase.BeforeStream, true, context);
          }
          let resolvedCount = 0;
          const promises = callbacks.map((c)=>(...args)=>c(...args)?.then((content)=>{
                resolvedCount++;
                if (buffer) {
                  if (resolvedCount === callbacks.length) {
                    buffer[0] = buffer[0].replace(replaceRe, (_all, _pre, content)=>content);
                  }
                  buffer[0] += content;
                  return raw('', content.callbacks);
                }
                return raw(content + (resolvedCount !== callbacks.length ? '' : `<script>
((d,c,n) => {
d=d.getElementById('E:${index}')
if(!d)return
n=d.nextSibling
while(n.nodeType!=8||n.nodeValue!='E:${index}'){n=n.nextSibling}
n.remove()
d.remove()
})(document)
</script>`), content.callbacks);
              }).catch((error)=>catchCallback({
                  error,
                  buffer
                })));
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          return raw(html, promises);
        }).catch((error)=>catchCallback({
            error,
            buffer
          }));
      }
    ]);
  } else {
    return raw(resArray.join(''));
  }
};
ErrorBoundary[DOM_RENDERER] = ErrorBoundaryDomRenderer;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2pzeC9jb21wb25lbnRzLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IHJhdyB9IGZyb20gJy4uL2hlbHBlci9odG1sL2luZGV4LnRzJ1xuaW1wb3J0IHR5cGUgeyBIdG1sRXNjYXBlZFN0cmluZywgSHRtbEVzY2FwZWRDYWxsYmFjayB9IGZyb20gJy4uL3V0aWxzL2h0bWwudHMnXG5pbXBvcnQgeyBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UsIHJlc29sdmVDYWxsYmFjayB9IGZyb20gJy4uL3V0aWxzL2h0bWwudHMnXG5pbXBvcnQgeyBET01fUkVOREVSRVIgfSBmcm9tICcuL2NvbnN0YW50cy50cydcbmltcG9ydCB7IEVycm9yQm91bmRhcnkgYXMgRXJyb3JCb3VuZGFyeURvbVJlbmRlcmVyIH0gZnJvbSAnLi9kb20vY29tcG9uZW50cy50cydcbmltcG9ydCB0eXBlIHsgSGFzUmVuZGVyVG9Eb20gfSBmcm9tICcuL2RvbS9yZW5kZXIudHMnXG5pbXBvcnQgdHlwZSB7IEZDLCBQcm9wc1dpdGhDaGlsZHJlbiwgQ2hpbGQgfSBmcm9tICcuL2luZGV4LnRzJ1xuXG5sZXQgZXJyb3JCb3VuZGFyeUNvdW50ZXIgPSAwXG5cbmV4cG9ydCBjb25zdCBjaGlsZHJlblRvU3RyaW5nID0gYXN5bmMgKGNoaWxkcmVuOiBDaGlsZFtdKTogUHJvbWlzZTxIdG1sRXNjYXBlZFN0cmluZ1tdPiA9PiB7XG4gIHRyeSB7XG4gICAgcmV0dXJuIGNoaWxkcmVuXG4gICAgICAuZmxhdCgpXG4gICAgICAubWFwKChjKSA9PiAoYyA9PSBudWxsIHx8IHR5cGVvZiBjID09PSAnYm9vbGVhbicgPyAnJyA6IGMudG9TdHJpbmcoKSkpIGFzIEh0bWxFc2NhcGVkU3RyaW5nW11cbiAgfSBjYXRjaCAoZSkge1xuICAgIGlmIChlIGluc3RhbmNlb2YgUHJvbWlzZSkge1xuICAgICAgYXdhaXQgZVxuICAgICAgcmV0dXJuIGNoaWxkcmVuVG9TdHJpbmcoY2hpbGRyZW4pXG4gICAgfSBlbHNlIHtcbiAgICAgIHRocm93IGVcbiAgICB9XG4gIH1cbn1cblxuZXhwb3J0IHR5cGUgRXJyb3JIYW5kbGVyID0gKGVycm9yOiBFcnJvcikgPT4gdm9pZFxuZXhwb3J0IHR5cGUgRmFsbGJhY2tSZW5kZXIgPSAoZXJyb3I6IEVycm9yKSA9PiBDaGlsZFxuXG4vKipcbiAqIEBleHBlcmltZW50YWxcbiAqIGBFcnJvckJvdW5kYXJ5YCBpcyBhbiBleHBlcmltZW50YWwgZmVhdHVyZS5cbiAqIFRoZSBBUEkgbWlnaHQgYmUgY2hhbmdlZC5cbiAqL1xuZXhwb3J0IGNvbnN0IEVycm9yQm91bmRhcnk6IEZDPFxuICBQcm9wc1dpdGhDaGlsZHJlbjx7XG4gICAgZmFsbGJhY2s/OiBDaGlsZFxuICAgIGZhbGxiYWNrUmVuZGVyPzogRmFsbGJhY2tSZW5kZXJcbiAgICBvbkVycm9yPzogRXJyb3JIYW5kbGVyXG4gIH0+XG4+ID0gYXN5bmMgKHsgY2hpbGRyZW4sIGZhbGxiYWNrLCBmYWxsYmFja1JlbmRlciwgb25FcnJvciB9KSA9PiB7XG4gIGlmICghY2hpbGRyZW4pIHtcbiAgICByZXR1cm4gcmF3KCcnKVxuICB9XG5cbiAgaWYgKCFBcnJheS5pc0FycmF5KGNoaWxkcmVuKSkge1xuICAgIGNoaWxkcmVuID0gW2NoaWxkcmVuXVxuICB9XG5cbiAgbGV0IGZhbGxiYWNrU3RyOiBzdHJpbmcgfCB1bmRlZmluZWRcbiAgY29uc3QgZmFsbGJhY2tSZXMgPSAoZXJyb3I6IEVycm9yKTogSHRtbEVzY2FwZWRTdHJpbmcgPT4ge1xuICAgIG9uRXJyb3I/LihlcnJvcilcbiAgICByZXR1cm4gKGZhbGxiYWNrU3RyIHx8IGZhbGxiYWNrUmVuZGVyPy4oZXJyb3IpIHx8ICcnKS50b1N0cmluZygpIGFzIEh0bWxFc2NhcGVkU3RyaW5nXG4gIH1cbiAgbGV0IHJlc0FycmF5OiBIdG1sRXNjYXBlZFN0cmluZ1tdIHwgUHJvbWlzZTxIdG1sRXNjYXBlZFN0cmluZ1tdPltdID0gW11cbiAgdHJ5IHtcbiAgICByZXNBcnJheSA9IGNoaWxkcmVuLm1hcCgoYykgPT5cbiAgICAgIGMgPT0gbnVsbCB8fCB0eXBlb2YgYyA9PT0gJ2Jvb2xlYW4nID8gJycgOiBjLnRvU3RyaW5nKClcbiAgICApIGFzIEh0bWxFc2NhcGVkU3RyaW5nW11cbiAgfSBjYXRjaCAoZSkge1xuICAgIGZhbGxiYWNrU3RyID0gYXdhaXQgZmFsbGJhY2s/LnRvU3RyaW5nKClcbiAgICBpZiAoZSBpbnN0YW5jZW9mIFByb21pc2UpIHtcbiAgICAgIHJlc0FycmF5ID0gW1xuICAgICAgICBlLnRoZW4oKCkgPT4gY2hpbGRyZW5Ub1N0cmluZyhjaGlsZHJlbiBhcyBDaGlsZFtdKSkuY2F0Y2goKGUpID0+IGZhbGxiYWNrUmVzKGUpKSxcbiAgICAgIF0gYXMgUHJvbWlzZTxIdG1sRXNjYXBlZFN0cmluZ1tdPltdXG4gICAgfSBlbHNlIHtcbiAgICAgIHJlc0FycmF5ID0gW2ZhbGxiYWNrUmVzKGUgYXMgRXJyb3IpXVxuICAgIH1cbiAgfVxuXG4gIGlmIChyZXNBcnJheS5zb21lKChyZXMpID0+IChyZXMgYXMge30pIGluc3RhbmNlb2YgUHJvbWlzZSkpIHtcbiAgICBmYWxsYmFja1N0ciB8fD0gYXdhaXQgZmFsbGJhY2s/LnRvU3RyaW5nKClcbiAgICBjb25zdCBpbmRleCA9IGVycm9yQm91bmRhcnlDb3VudGVyKytcbiAgICBjb25zdCByZXBsYWNlUmUgPSBSZWdFeHAoYCg8dGVtcGxhdGUgaWQ9XCJFOiR7aW5kZXh9XCI+PC90ZW1wbGF0ZT4uKj8pKC4qPykoPCEtLUU6JHtpbmRleH0tLT4pYClcbiAgICBjb25zdCBjYXVnaHQgPSBmYWxzZVxuICAgIGNvbnN0IGNhdGNoQ2FsbGJhY2sgPSAoeyBlcnJvciwgYnVmZmVyIH06IHsgZXJyb3I6IEVycm9yOyBidWZmZXI/OiBbc3RyaW5nXSB9KSA9PiB7XG4gICAgICBpZiAoY2F1Z2h0KSB7XG4gICAgICAgIHJldHVybiAnJ1xuICAgICAgfVxuXG4gICAgICBjb25zdCBmYWxsYmFja1Jlc1N0cmluZyA9IGZhbGxiYWNrUmVzKGVycm9yKVxuICAgICAgaWYgKGJ1ZmZlcikge1xuICAgICAgICBidWZmZXJbMF0gPSBidWZmZXJbMF0ucmVwbGFjZShyZXBsYWNlUmUsIGZhbGxiYWNrUmVzU3RyaW5nKVxuICAgICAgfVxuICAgICAgcmV0dXJuIGJ1ZmZlclxuICAgICAgICA/ICcnXG4gICAgICAgIDogYDx0ZW1wbGF0ZSBkYXRhLWhvbm8tdGFyZ2V0PVwiRToke2luZGV4fVwiPiR7ZmFsbGJhY2tSZXNTdHJpbmd9PC90ZW1wbGF0ZT48c2NyaXB0PlxuKChkLGMsbikgPT4ge1xuYz1kLmN1cnJlbnRTY3JpcHQucHJldmlvdXNTaWJsaW5nXG5kPWQuZ2V0RWxlbWVudEJ5SWQoJ0U6JHtpbmRleH0nKVxuaWYoIWQpcmV0dXJuXG5kb3tuPWQubmV4dFNpYmxpbmc7bi5yZW1vdmUoKX13aGlsZShuLm5vZGVUeXBlIT04fHxuLm5vZGVWYWx1ZSE9J0U6JHtpbmRleH0nKVxuZC5yZXBsYWNlV2l0aChjLmNvbnRlbnQpXG59KShkb2N1bWVudClcbjwvc2NyaXB0PmBcbiAgICB9XG4gICAgcmV0dXJuIHJhdyhgPHRlbXBsYXRlIGlkPVwiRToke2luZGV4fVwiPjwvdGVtcGxhdGU+PCEtLUU6JHtpbmRleH0tLT5gLCBbXG4gICAgICAoeyBwaGFzZSwgYnVmZmVyLCBjb250ZXh0IH0pID0+IHtcbiAgICAgICAgaWYgKHBoYXNlID09PSBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UuQmVmb3JlU3RyZWFtKSB7XG4gICAgICAgICAgcmV0dXJuXG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIFByb21pc2UuYWxsKHJlc0FycmF5KVxuICAgICAgICAgIC50aGVuKGFzeW5jIChodG1sQXJyYXkpID0+IHtcbiAgICAgICAgICAgIGh0bWxBcnJheSA9IGh0bWxBcnJheS5mbGF0KClcbiAgICAgICAgICAgIGNvbnN0IGNvbnRlbnQgPSBodG1sQXJyYXkuam9pbignJylcbiAgICAgICAgICAgIGxldCBodG1sID0gYnVmZmVyXG4gICAgICAgICAgICAgID8gJydcbiAgICAgICAgICAgICAgOiBgPHRlbXBsYXRlIGRhdGEtaG9uby10YXJnZXQ9XCJFOiR7aW5kZXh9XCI+JHtjb250ZW50fTwvdGVtcGxhdGU+PHNjcmlwdD5cbigoZCxjKSA9PiB7XG5jPWQuY3VycmVudFNjcmlwdC5wcmV2aW91c1NpYmxpbmdcbmQ9ZC5nZXRFbGVtZW50QnlJZCgnRToke2luZGV4fScpXG5pZighZClyZXR1cm5cbmQucGFyZW50RWxlbWVudC5pbnNlcnRCZWZvcmUoYy5jb250ZW50LGQubmV4dFNpYmxpbmcpXG59KShkb2N1bWVudClcbjwvc2NyaXB0PmBcblxuICAgICAgICAgICAgaWYgKGh0bWxBcnJheS5ldmVyeSgoaHRtbCkgPT4gIShodG1sIGFzIEh0bWxFc2NhcGVkU3RyaW5nKS5jYWxsYmFja3M/Lmxlbmd0aCkpIHtcbiAgICAgICAgICAgICAgaWYgKGJ1ZmZlcikge1xuICAgICAgICAgICAgICAgIGJ1ZmZlclswXSA9IGJ1ZmZlclswXS5yZXBsYWNlKHJlcGxhY2VSZSwgY29udGVudClcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICByZXR1cm4gaHRtbFxuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAoYnVmZmVyKSB7XG4gICAgICAgICAgICAgIGJ1ZmZlclswXSA9IGJ1ZmZlclswXS5yZXBsYWNlKFxuICAgICAgICAgICAgICAgIHJlcGxhY2VSZSxcbiAgICAgICAgICAgICAgICAoX2FsbCwgcHJlLCBfLCBwb3N0KSA9PiBgJHtwcmV9JHtjb250ZW50fSR7cG9zdH1gXG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgY2FsbGJhY2tzID0gaHRtbEFycmF5XG4gICAgICAgICAgICAgIC5tYXAoKGh0bWwpID0+IChodG1sIGFzIEh0bWxFc2NhcGVkU3RyaW5nKS5jYWxsYmFja3MgfHwgW10pXG4gICAgICAgICAgICAgIC5mbGF0KClcblxuICAgICAgICAgICAgaWYgKHBoYXNlID09PSBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UuU3RyZWFtKSB7XG4gICAgICAgICAgICAgIGh0bWwgPSBhd2FpdCByZXNvbHZlQ2FsbGJhY2soXG4gICAgICAgICAgICAgICAgaHRtbCxcbiAgICAgICAgICAgICAgICBIdG1sRXNjYXBlZENhbGxiYWNrUGhhc2UuQmVmb3JlU3RyZWFtLFxuICAgICAgICAgICAgICAgIHRydWUsXG4gICAgICAgICAgICAgICAgY29udGV4dFxuICAgICAgICAgICAgICApXG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGxldCByZXNvbHZlZENvdW50ID0gMFxuICAgICAgICAgICAgY29uc3QgcHJvbWlzZXMgPSBjYWxsYmFja3MubWFwPEh0bWxFc2NhcGVkQ2FsbGJhY2s+KFxuICAgICAgICAgICAgICAoYykgPT5cbiAgICAgICAgICAgICAgICAoLi4uYXJncykgPT5cbiAgICAgICAgICAgICAgICAgIGMoLi4uYXJncylcbiAgICAgICAgICAgICAgICAgICAgPy50aGVuKChjb250ZW50KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgcmVzb2x2ZWRDb3VudCsrXG5cbiAgICAgICAgICAgICAgICAgICAgICBpZiAoYnVmZmVyKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAocmVzb2x2ZWRDb3VudCA9PT0gY2FsbGJhY2tzLmxlbmd0aCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICBidWZmZXJbMF0gPSBidWZmZXJbMF0ucmVwbGFjZShyZXBsYWNlUmUsIChfYWxsLCBfcHJlLCBjb250ZW50KSA9PiBjb250ZW50KVxuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgYnVmZmVyWzBdICs9IGNvbnRlbnRcbiAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiByYXcoJycsIChjb250ZW50IGFzIEh0bWxFc2NhcGVkU3RyaW5nKS5jYWxsYmFja3MpXG4gICAgICAgICAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHJhdyhcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnRlbnQgK1xuICAgICAgICAgICAgICAgICAgICAgICAgICAocmVzb2x2ZWRDb3VudCAhPT0gY2FsbGJhY2tzLmxlbmd0aFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgID8gJydcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICA6IGA8c2NyaXB0PlxuKChkLGMsbikgPT4ge1xuZD1kLmdldEVsZW1lbnRCeUlkKCdFOiR7aW5kZXh9JylcbmlmKCFkKXJldHVyblxubj1kLm5leHRTaWJsaW5nXG53aGlsZShuLm5vZGVUeXBlIT04fHxuLm5vZGVWYWx1ZSE9J0U6JHtpbmRleH0nKXtuPW4ubmV4dFNpYmxpbmd9XG5uLnJlbW92ZSgpXG5kLnJlbW92ZSgpXG59KShkb2N1bWVudClcbjwvc2NyaXB0PmApLFxuICAgICAgICAgICAgICAgICAgICAgICAgKGNvbnRlbnQgYXMgSHRtbEVzY2FwZWRTdHJpbmcpLmNhbGxiYWNrc1xuICAgICAgICAgICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgICAgICAgICAgLmNhdGNoKChlcnJvcikgPT4gY2F0Y2hDYWxsYmFjayh7IGVycm9yLCBidWZmZXIgfSkpXG4gICAgICAgICAgICApXG5cbiAgICAgICAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICAgICAgICByZXR1cm4gcmF3KGh0bWwsIHByb21pc2VzIGFzIGFueSlcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5jYXRjaCgoZXJyb3IpID0+IGNhdGNoQ2FsbGJhY2soeyBlcnJvciwgYnVmZmVyIH0pKVxuICAgICAgfSxcbiAgICBdKVxuICB9IGVsc2Uge1xuICAgIHJldHVybiByYXcocmVzQXJyYXkuam9pbignJykpXG4gIH1cbn1cbjsoRXJyb3JCb3VuZGFyeSBhcyBIYXNSZW5kZXJUb0RvbSlbRE9NX1JFTkRFUkVSXSA9IEVycm9yQm91bmRhcnlEb21SZW5kZXJlclxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFNBQVMsR0FBRyxRQUFRLDBCQUF5QjtBQUU3QyxTQUFTLHdCQUF3QixFQUFFLGVBQWUsUUFBUSxtQkFBa0I7QUFDNUUsU0FBUyxZQUFZLFFBQVEsaUJBQWdCO0FBQzdDLFNBQVMsaUJBQWlCLHdCQUF3QixRQUFRLHNCQUFxQjtBQUkvRSxJQUFJLHVCQUF1QjtBQUUzQixPQUFPLE1BQU0sbUJBQW1CLE9BQU87RUFDckMsSUFBSTtJQUNGLE9BQU8sU0FDSixJQUFJLEdBQ0osR0FBRyxDQUFDLENBQUMsSUFBTyxLQUFLLFFBQVEsT0FBTyxNQUFNLFlBQVksS0FBSyxFQUFFLFFBQVE7RUFDdEUsRUFBRSxPQUFPLEdBQUc7SUFDVixJQUFJLGFBQWEsU0FBUztNQUN4QixNQUFNO01BQ04sT0FBTyxpQkFBaUI7SUFDMUIsT0FBTztNQUNMLE1BQU07SUFDUjtFQUNGO0FBQ0YsRUFBQztBQUtEOzs7O0NBSUMsR0FDRCxPQUFPLE1BQU0sZ0JBTVQsT0FBTyxFQUFFLFFBQVEsRUFBRSxRQUFRLEVBQUUsY0FBYyxFQUFFLE9BQU8sRUFBRTtFQUN4RCxJQUFJLENBQUMsVUFBVTtJQUNiLE9BQU8sSUFBSTtFQUNiO0VBRUEsSUFBSSxDQUFDLE1BQU0sT0FBTyxDQUFDLFdBQVc7SUFDNUIsV0FBVztNQUFDO0tBQVM7RUFDdkI7RUFFQSxJQUFJO0VBQ0osTUFBTSxjQUFjLENBQUM7SUFDbkIsVUFBVTtJQUNWLE9BQU8sQ0FBQyxlQUFlLGlCQUFpQixVQUFVLEVBQUUsRUFBRSxRQUFRO0VBQ2hFO0VBQ0EsSUFBSSxXQUFpRSxFQUFFO0VBQ3ZFLElBQUk7SUFDRixXQUFXLFNBQVMsR0FBRyxDQUFDLENBQUMsSUFDdkIsS0FBSyxRQUFRLE9BQU8sTUFBTSxZQUFZLEtBQUssRUFBRSxRQUFRO0VBRXpELEVBQUUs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