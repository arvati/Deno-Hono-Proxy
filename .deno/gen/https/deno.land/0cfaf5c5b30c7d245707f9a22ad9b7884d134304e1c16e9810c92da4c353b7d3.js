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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvanN4L2NvbXBvbmVudHMudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgcmF3IH0gZnJvbSAnLi4vaGVscGVyL2h0bWwvaW5kZXgudHMnXG5pbXBvcnQgdHlwZSB7IEh0bWxFc2NhcGVkU3RyaW5nLCBIdG1sRXNjYXBlZENhbGxiYWNrIH0gZnJvbSAnLi4vdXRpbHMvaHRtbC50cydcbmltcG9ydCB7IEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZSwgcmVzb2x2ZUNhbGxiYWNrIH0gZnJvbSAnLi4vdXRpbHMvaHRtbC50cydcbmltcG9ydCB7IERPTV9SRU5ERVJFUiB9IGZyb20gJy4vY29uc3RhbnRzLnRzJ1xuaW1wb3J0IHsgRXJyb3JCb3VuZGFyeSBhcyBFcnJvckJvdW5kYXJ5RG9tUmVuZGVyZXIgfSBmcm9tICcuL2RvbS9jb21wb25lbnRzLnRzJ1xuaW1wb3J0IHR5cGUgeyBIYXNSZW5kZXJUb0RvbSB9IGZyb20gJy4vZG9tL3JlbmRlci50cydcbmltcG9ydCB0eXBlIHsgRkMsIFByb3BzV2l0aENoaWxkcmVuLCBDaGlsZCB9IGZyb20gJy4vaW5kZXgudHMnXG5cbmxldCBlcnJvckJvdW5kYXJ5Q291bnRlciA9IDBcblxuZXhwb3J0IGNvbnN0IGNoaWxkcmVuVG9TdHJpbmcgPSBhc3luYyAoY2hpbGRyZW46IENoaWxkW10pOiBQcm9taXNlPEh0bWxFc2NhcGVkU3RyaW5nW10+ID0+IHtcbiAgdHJ5IHtcbiAgICByZXR1cm4gY2hpbGRyZW5cbiAgICAgIC5mbGF0KClcbiAgICAgIC5tYXAoKGMpID0+IChjID09IG51bGwgfHwgdHlwZW9mIGMgPT09ICdib29sZWFuJyA/ICcnIDogYy50b1N0cmluZygpKSkgYXMgSHRtbEVzY2FwZWRTdHJpbmdbXVxuICB9IGNhdGNoIChlKSB7XG4gICAgaWYgKGUgaW5zdGFuY2VvZiBQcm9taXNlKSB7XG4gICAgICBhd2FpdCBlXG4gICAgICByZXR1cm4gY2hpbGRyZW5Ub1N0cmluZyhjaGlsZHJlbilcbiAgICB9IGVsc2Uge1xuICAgICAgdGhyb3cgZVxuICAgIH1cbiAgfVxufVxuXG5leHBvcnQgdHlwZSBFcnJvckhhbmRsZXIgPSAoZXJyb3I6IEVycm9yKSA9PiB2b2lkXG5leHBvcnQgdHlwZSBGYWxsYmFja1JlbmRlciA9IChlcnJvcjogRXJyb3IpID0+IENoaWxkXG5cbi8qKlxuICogQGV4cGVyaW1lbnRhbFxuICogYEVycm9yQm91bmRhcnlgIGlzIGFuIGV4cGVyaW1lbnRhbCBmZWF0dXJlLlxuICogVGhlIEFQSSBtaWdodCBiZSBjaGFuZ2VkLlxuICovXG5leHBvcnQgY29uc3QgRXJyb3JCb3VuZGFyeTogRkM8XG4gIFByb3BzV2l0aENoaWxkcmVuPHtcbiAgICBmYWxsYmFjaz86IENoaWxkXG4gICAgZmFsbGJhY2tSZW5kZXI/OiBGYWxsYmFja1JlbmRlclxuICAgIG9uRXJyb3I/OiBFcnJvckhhbmRsZXJcbiAgfT5cbj4gPSBhc3luYyAoeyBjaGlsZHJlbiwgZmFsbGJhY2ssIGZhbGxiYWNrUmVuZGVyLCBvbkVycm9yIH0pID0+IHtcbiAgaWYgKCFjaGlsZHJlbikge1xuICAgIHJldHVybiByYXcoJycpXG4gIH1cblxuICBpZiAoIUFycmF5LmlzQXJyYXkoY2hpbGRyZW4pKSB7XG4gICAgY2hpbGRyZW4gPSBbY2hpbGRyZW5dXG4gIH1cblxuICBsZXQgZmFsbGJhY2tTdHI6IHN0cmluZyB8IHVuZGVmaW5lZFxuICBjb25zdCBmYWxsYmFja1JlcyA9IChlcnJvcjogRXJyb3IpOiBIdG1sRXNjYXBlZFN0cmluZyA9PiB7XG4gICAgb25FcnJvcj8uKGVycm9yKVxuICAgIHJldHVybiAoZmFsbGJhY2tTdHIgfHwgZmFsbGJhY2tSZW5kZXI/LihlcnJvcikgfHwgJycpLnRvU3RyaW5nKCkgYXMgSHRtbEVzY2FwZWRTdHJpbmdcbiAgfVxuICBsZXQgcmVzQXJyYXk6IEh0bWxFc2NhcGVkU3RyaW5nW10gfCBQcm9taXNlPEh0bWxFc2NhcGVkU3RyaW5nW10+W10gPSBbXVxuICB0cnkge1xuICAgIHJlc0FycmF5ID0gY2hpbGRyZW4ubWFwKChjKSA9PlxuICAgICAgYyA9PSBudWxsIHx8IHR5cGVvZiBjID09PSAnYm9vbGVhbicgPyAnJyA6IGMudG9TdHJpbmcoKVxuICAgICkgYXMgSHRtbEVzY2FwZWRTdHJpbmdbXVxuICB9IGNhdGNoIChlKSB7XG4gICAgZmFsbGJhY2tTdHIgPSBhd2FpdCBmYWxsYmFjaz8udG9TdHJpbmcoKVxuICAgIGlmIChlIGluc3RhbmNlb2YgUHJvbWlzZSkge1xuICAgICAgcmVzQXJyYXkgPSBbXG4gICAgICAgIGUudGhlbigoKSA9PiBjaGlsZHJlblRvU3RyaW5nKGNoaWxkcmVuIGFzIENoaWxkW10pKS5jYXRjaCgoZSkgPT4gZmFsbGJhY2tSZXMoZSkpLFxuICAgICAgXSBhcyBQcm9taXNlPEh0bWxFc2NhcGVkU3RyaW5nW10+W11cbiAgICB9IGVsc2Uge1xuICAgICAgcmVzQXJyYXkgPSBbZmFsbGJhY2tSZXMoZSBhcyBFcnJvcildXG4gICAgfVxuICB9XG5cbiAgaWYgKHJlc0FycmF5LnNvbWUoKHJlcykgPT4gKHJlcyBhcyB7fSkgaW5zdGFuY2VvZiBQcm9taXNlKSkge1xuICAgIGZhbGxiYWNrU3RyIHx8PSBhd2FpdCBmYWxsYmFjaz8udG9TdHJpbmcoKVxuICAgIGNvbnN0IGluZGV4ID0gZXJyb3JCb3VuZGFyeUNvdW50ZXIrK1xuICAgIGNvbnN0IHJlcGxhY2VSZSA9IFJlZ0V4cChgKDx0ZW1wbGF0ZSBpZD1cIkU6JHtpbmRleH1cIj48L3RlbXBsYXRlPi4qPykoLio/KSg8IS0tRToke2luZGV4fS0tPilgKVxuICAgIGNvbnN0IGNhdWdodCA9IGZhbHNlXG4gICAgY29uc3QgY2F0Y2hDYWxsYmFjayA9ICh7IGVycm9yLCBidWZmZXIgfTogeyBlcnJvcjogRXJyb3I7IGJ1ZmZlcj86IFtzdHJpbmddIH0pID0+IHtcbiAgICAgIGlmIChjYXVnaHQpIHtcbiAgICAgICAgcmV0dXJuICcnXG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGZhbGxiYWNrUmVzU3RyaW5nID0gZmFsbGJhY2tSZXMoZXJyb3IpXG4gICAgICBpZiAoYnVmZmVyKSB7XG4gICAgICAgIGJ1ZmZlclswXSA9IGJ1ZmZlclswXS5yZXBsYWNlKHJlcGxhY2VSZSwgZmFsbGJhY2tSZXNTdHJpbmcpXG4gICAgICB9XG4gICAgICByZXR1cm4gYnVmZmVyXG4gICAgICAgID8gJydcbiAgICAgICAgOiBgPHRlbXBsYXRlIGRhdGEtaG9uby10YXJnZXQ9XCJFOiR7aW5kZXh9XCI+JHtmYWxsYmFja1Jlc1N0cmluZ308L3RlbXBsYXRlPjxzY3JpcHQ+XG4oKGQsYyxuKSA9PiB7XG5jPWQuY3VycmVudFNjcmlwdC5wcmV2aW91c1NpYmxpbmdcbmQ9ZC5nZXRFbGVtZW50QnlJZCgnRToke2luZGV4fScpXG5pZighZClyZXR1cm5cbmRve249ZC5uZXh0U2libGluZztuLnJlbW92ZSgpfXdoaWxlKG4ubm9kZVR5cGUhPTh8fG4ubm9kZVZhbHVlIT0nRToke2luZGV4fScpXG5kLnJlcGxhY2VXaXRoKGMuY29udGVudClcbn0pKGRvY3VtZW50KVxuPC9zY3JpcHQ+YFxuICAgIH1cbiAgICByZXR1cm4gcmF3KGA8dGVtcGxhdGUgaWQ9XCJFOiR7aW5kZXh9XCI+PC90ZW1wbGF0ZT48IS0tRToke2luZGV4fS0tPmAsIFtcbiAgICAgICh7IHBoYXNlLCBidWZmZXIsIGNvbnRleHQgfSkgPT4ge1xuICAgICAgICBpZiAocGhhc2UgPT09IEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZS5CZWZvcmVTdHJlYW0pIHtcbiAgICAgICAgICByZXR1cm5cbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gUHJvbWlzZS5hbGwocmVzQXJyYXkpXG4gICAgICAgICAgLnRoZW4oYXN5bmMgKGh0bWxBcnJheSkgPT4ge1xuICAgICAgICAgICAgaHRtbEFycmF5ID0gaHRtbEFycmF5LmZsYXQoKVxuICAgICAgICAgICAgY29uc3QgY29udGVudCA9IGh0bWxBcnJheS5qb2luKCcnKVxuICAgICAgICAgICAgbGV0IGh0bWwgPSBidWZmZXJcbiAgICAgICAgICAgICAgPyAnJ1xuICAgICAgICAgICAgICA6IGA8dGVtcGxhdGUgZGF0YS1ob25vLXRhcmdldD1cIkU6JHtpbmRleH1cIj4ke2NvbnRlbnR9PC90ZW1wbGF0ZT48c2NyaXB0PlxuKChkLGMpID0+IHtcbmM9ZC5jdXJyZW50U2NyaXB0LnByZXZpb3VzU2libGluZ1xuZD1kLmdldEVsZW1lbnRCeUlkKCdFOiR7aW5kZXh9JylcbmlmKCFkKXJldHVyblxuZC5wYXJlbnRFbGVtZW50Lmluc2VydEJlZm9yZShjLmNvbnRlbnQsZC5uZXh0U2libGluZylcbn0pKGRvY3VtZW50KVxuPC9zY3JpcHQ+YFxuXG4gICAgICAgICAgICBpZiAoaHRtbEFycmF5LmV2ZXJ5KChodG1sKSA9PiAhKGh0bWwgYXMgSHRtbEVzY2FwZWRTdHJpbmcpLmNhbGxiYWNrcz8ubGVuZ3RoKSkge1xuICAgICAgICAgICAgICBpZiAoYnVmZmVyKSB7XG4gICAgICAgICAgICAgICAgYnVmZmVyWzBdID0gYnVmZmVyWzBdLnJlcGxhY2UocmVwbGFjZVJlLCBjb250ZW50KVxuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIHJldHVybiBodG1sXG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChidWZmZXIpIHtcbiAgICAgICAgICAgICAgYnVmZmVyWzBdID0gYnVmZmVyWzBdLnJlcGxhY2UoXG4gICAgICAgICAgICAgICAgcmVwbGFjZVJlLFxuICAgICAgICAgICAgICAgIChfYWxsLCBwcmUsIF8sIHBvc3QpID0+IGAke3ByZX0ke2NvbnRlbnR9JHtwb3N0fWBcbiAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCBjYWxsYmFja3MgPSBodG1sQXJyYXlcbiAgICAgICAgICAgICAgLm1hcCgoaHRtbCkgPT4gKGh0bWwgYXMgSHRtbEVzY2FwZWRTdHJpbmcpLmNhbGxiYWNrcyB8fCBbXSlcbiAgICAgICAgICAgICAgLmZsYXQoKVxuXG4gICAgICAgICAgICBpZiAocGhhc2UgPT09IEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZS5TdHJlYW0pIHtcbiAgICAgICAgICAgICAgaHRtbCA9IGF3YWl0IHJlc29sdmVDYWxsYmFjayhcbiAgICAgICAgICAgICAgICBodG1sLFxuICAgICAgICAgICAgICAgIEh0bWxFc2NhcGVkQ2FsbGJhY2tQaGFzZS5CZWZvcmVTdHJlYW0sXG4gICAgICAgICAgICAgICAgdHJ1ZSxcbiAgICAgICAgICAgICAgICBjb250ZXh0XG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgbGV0IHJlc29sdmVkQ291bnQgPSAwXG4gICAgICAgICAgICBjb25zdCBwcm9taXNlcyA9IGNhbGxiYWNrcy5tYXA8SHRtbEVzY2FwZWRDYWxsYmFjaz4oXG4gICAgICAgICAgICAgIChjKSA9PlxuICAgICAgICAgICAgICAgICguLi5hcmdzKSA9PlxuICAgICAgICAgICAgICAgICAgYyguLi5hcmdzKVxuICAgICAgICAgICAgICAgICAgICA/LnRoZW4oKGNvbnRlbnQpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgICByZXNvbHZlZENvdW50KytcblxuICAgICAgICAgICAgICAgICAgICAgIGlmIChidWZmZXIpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGlmIChyZXNvbHZlZENvdW50ID09PSBjYWxsYmFja3MubGVuZ3RoKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgIGJ1ZmZlclswXSA9IGJ1ZmZlclswXS5yZXBsYWNlKHJlcGxhY2VSZSwgKF9hbGwsIF9wcmUsIGNvbnRlbnQpID0+IGNvbnRlbnQpXG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgICBidWZmZXJbMF0gKz0gY29udGVudFxuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIHJhdygnJywgKGNvbnRlbnQgYXMgSHRtbEVzY2FwZWRTdHJpbmcpLmNhbGxiYWNrcylcbiAgICAgICAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gcmF3KFxuICAgICAgICAgICAgICAgICAgICAgICAgY29udGVudCArXG4gICAgICAgICAgICAgICAgICAgICAgICAgIChyZXNvbHZlZENvdW50ICE9PSBjYWxsYmFja3MubGVuZ3RoXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgPyAnJ1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIDogYDxzY3JpcHQ+XG4oKGQsYyxuKSA9PiB7XG5kPWQuZ2V0RWxlbWVudEJ5SWQoJ0U6JHtpbmRleH0nKVxuaWYoIWQpcmV0dXJuXG5uPWQubmV4dFNpYmxpbmdcbndoaWxlKG4ubm9kZVR5cGUhPTh8fG4ubm9kZVZhbHVlIT0nRToke2luZGV4fScpe249bi5uZXh0U2libGluZ31cbm4ucmVtb3ZlKClcbmQucmVtb3ZlKClcbn0pKGRvY3VtZW50KVxuPC9zY3JpcHQ+YCksXG4gICAgICAgICAgICAgICAgICAgICAgICAoY29udGVudCBhcyBIdG1sRXNjYXBlZFN0cmluZykuY2FsbGJhY2tzXG4gICAgICAgICAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgICAgICAgICAuY2F0Y2goKGVycm9yKSA9PiBjYXRjaENhbGxiYWNrKHsgZXJyb3IsIGJ1ZmZlciB9KSlcbiAgICAgICAgICAgIClcblxuICAgICAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICAgICAgICAgIHJldHVybiByYXcoaHRtbCwgcHJvbWlzZXMgYXMgYW55KVxuICAgICAgICAgIH0pXG4gICAgICAgICAgLmNhdGNoKChlcnJvcikgPT4gY2F0Y2hDYWxsYmFjayh7IGVycm9yLCBidWZmZXIgfSkpXG4gICAgICB9LFxuICAgIF0pXG4gIH0gZWxzZSB7XG4gICAgcmV0dXJuIHJhdyhyZXNBcnJheS5qb2luKCcnKSlcbiAgfVxufVxuOyhFcnJvckJvdW5kYXJ5IGFzIEhhc1JlbmRlclRvRG9tKVtET01fUkVOREVSRVJdID0gRXJyb3JCb3VuZGFyeURvbVJlbmRlcmVyXG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsU0FBUyxHQUFHLFFBQVEsMEJBQXlCO0FBRTdDLFNBQVMsd0JBQXdCLEVBQUUsZUFBZSxRQUFRLG1CQUFrQjtBQUM1RSxTQUFTLFlBQVksUUFBUSxpQkFBZ0I7QUFDN0MsU0FBUyxpQkFBaUIsd0JBQXdCLFFBQVEsc0JBQXFCO0FBSS9FLElBQUksdUJBQXVCO0FBRTNCLE9BQU8sTUFBTSxtQkFBbUIsT0FBTztFQUNyQyxJQUFJO0lBQ0YsT0FBTyxTQUNKLElBQUksR0FDSixHQUFHLENBQUMsQ0FBQyxJQUFPLEtBQUssUUFBUSxPQUFPLE1BQU0sWUFBWSxLQUFLLEVBQUUsUUFBUTtFQUN0RSxFQUFFLE9BQU8sR0FBRztJQUNWLElBQUksYUFBYSxTQUFTO01BQ3hCLE1BQU07TUFDTixPQUFPLGlCQUFpQjtJQUMxQixPQUFPO01BQ0wsTUFBTTtJQUNSO0VBQ0Y7QUFDRixFQUFDO0FBS0Q7Ozs7Q0FJQyxHQUNELE9BQU8sTUFBTSxnQkFNVCxPQUFPLEVBQUUsUUFBUSxFQUFFLFFBQVEsRUFBRSxjQUFjLEVBQUUsT0FBTyxFQUFFO0VBQ3hELElBQUksQ0FBQyxVQUFVO0lBQ2IsT0FBTyxJQUFJO0VBQ2I7RUFFQSxJQUFJLENBQUMsTUFBTSxPQUFPLENBQUMsV0FBVztJQUM1QixXQUFXO01BQUM7S0FBUztFQUN2QjtFQUVBLElBQUk7RUFDSixNQUFNLGNBQWMsQ0FBQztJQUNuQixVQUFVO0lBQ1YsT0FBTyxDQUFDLGVBQWUsaUJBQWlCLFVBQVUsRUFBRSxFQUFFLFFBQVE7RUFDaEU7RUFDQSxJQUFJLFdBQWlFLEVBQUU7RUFDdkUsSUFBSTtJQUNGLFdBQVcsU0FBUyxHQUFHLENBQUMsQ0FBQyxJQUN2QixLQUFLLFFBQVEsT0FBTyxNQUFNLFlBQVksS0FBSyxFQUFFLFFBQVE7RUFFekQsRUFBRSxPQUFPLEdBQUc7SUFDVixjQUFjLE1BQU0sVUFBVTtJQUM5QixJQUFJLGFBQWEsU0FBUztNQUN4QixXQUFXO1FBQ1QsRUFBRSxJQUFJLENBQUMsSUFBTSxpQkFBaUIsV0FBc0IsS0FBSyxDQUFDLENBQUMsSUFBTSxZQUFZO09BQzlFO0lBQ0gsT0FBTztNQUNMLFdBQVc7UUFBQyxZQUFZO09BQVk7SUFDdEM7RUFDRjtFQUVBLElBQUksU0FBUyxJQUFJLENBQUMsQ0FBQyxNQUFRLEFBQUMsZUFBc0IsVUFBVTtJQUMxRCxnQkFBZ0IsTUFBTSxVQUFVO0lBQ2hDLE1BQU0sUUFBUTtJQUNkLE1BQU0sWUFBWSxPQUFPLENBQUMsaUJBQWlCLEVBQUUsTUFBTSw2QkFBNkIsRUFBRSxNQUFNLElBQUksQ0FBQztJQUM3RixNQUFNLFNBQVM7SUFDZixNQUFNLGdCQUFnQixDQUFDLEVBQUUsS0FBSyxFQUFFLE1BQU0sRUFBdUM7TUFDM0UsSUFBSSxRQUFRO1FBQ1YsT0FBTztNQUNUO01BRUEsTUFBTSxvQkFBb0IsWUFBWTtNQUN0QyxJQUFJLFFBQVE7UUFDVixNQUFNLENBQUMsRUFBRSxHQUFHLE1BQU0sQ0FBQyxFQUFFLENBQUMsT0FBTyxDQUFDLFdBQVc7TUFDM0M7TUFDQSxPQUFPLFNBQ0gsS0FDQSxDQUFDLDhCQUE4QixFQUFFLE1BQU0sRUFBRSxFQUFFLGtCQUFrQjs7O3NCQUdqRCxFQUFFLE1BQU07O21FQUVxQyxFQUFFLE1BQU07OztTQUdsRSxDQUFDO0lBQ047SUFDQSxPQUFPLElBQUksQ0FBQyxnQkFBZ0IsRUFBRSxNQUFNLG1CQUFtQixFQUFFLE1BQU0sR0FBRyxDQUFDLEVBQUU7TUFDbkUsQ0FBQyxFQUFFLEtBQUssRUFBRSxNQUFNLEVBQUUsT0FBTyxFQUFFO1FBQ3pCLElBQUksVUFBVSx5QkFBeUIsWUFBWSxFQUFFO1VBQ25EO1FBQ0Y7UUFDQSxPQUFPLFFBQVEsR0FBRyxDQUFDLFVBQ2hCLElBQUksQ0FBQyxPQUFPO1VBQ1gsWUFBWSxVQUFVLElBQUk7VUFDMUIsTUFBTSxVQUFVLFVBQVUsSUFBSSxDQUFDO1VBQy9CLElBQUksT0FBTyxTQUNQLEtBQ0EsQ0FBQyw4QkFBOEIsRUFBRSxNQUFNLEVBQUUsRUFBRSxRQUFROzs7c0JBRzdDLEVBQUUsTUFBTTs7OztTQUlyQixDQUFDO1VBRUUsSUFBSSxVQUFVLEtBQUssQ0FBQyxDQUFDLE9BQVMsQ0FBQyxBQUFDLEtBQTJCLFNBQVMsRUFBRSxTQUFTO1lBQzdFLElBQUksUUFBUTtjQUNWLE1BQU0sQ0FBQyxFQUFFLEdBQUcsTUFBTSxDQUFDLEVBQUUsQ0FBQyxPQUFPLENBQUMsV0FBVztZQUMzQztZQUNBLE9BQU87VUFDVDtVQUVBLElBQUksUUFBUTtZQUNWLE1BQU0sQ0FBQyxFQUFFLEdBQUcsTUFBTSxDQUFDLEVBQUUsQ0FBQyxPQUFPLENBQzNCLFdBQ0EsQ0FBQyxNQUFNLEtBQUssR0FBRyxPQUFTLENBQUMsRUFBRSxJQUFJLEVBQUUsUUFBUSxFQUFFLEtBQUssQ0FBQztVQUVyRDtVQUVBLE1BQU0sWUFBWSxVQUNmLEdBQUcsQ0FBQyxDQUFDLE9BQVMsQUFBQyxLQUEyQixTQUFTLElBQUksRUFBRSxFQUN6RCxJQUFJO1VBRVAsSUFBSSxVQUFVLHlCQUF5QixNQUFNLEVBQUU7WUFDN0MsT0FBTyxNQUFNLGdCQUNYLE1BQ0EseUJBQXlCLFlBQVksRUFDckMsTUFDQTtVQUVKO1VBRUEsSUFBSSxnQkFBZ0I7VUFDcEIsTUFBTSxXQUFXLFVBQVUsR0FBRyxDQUM1QixDQUFDLElBQ0MsQ0FBQyxHQUFHLE9BQ0YsS0FBSyxPQUNELEtBQUssQ0FBQztnQkFDTjtnQkFFQSxJQUFJLFFBQVE7a0JBQ1YsSUFBSSxrQkFBa0IsVUFBVSxNQUFNLEVBQUU7b0JBQ3RDLE1BQU0sQ0FBQyxFQUFFLEdBQUcsTUFBTSxDQUFDLEVBQUUsQ0FBQyxPQUFPLENBQUMsV0FBVyxDQUFDLE1BQU0sTUFBTSxVQUFZO2tCQUNwRTtrQkFDQSxNQUFNLENBQUMsRUFBRSxJQUFJO2tCQUNiLE9BQU8sSUFBSSxJQUFJLEFBQUMsUUFBOEIsU0FBUztnQkFDekQ7Z0JBRUEsT0FBTyxJQUNMLFVBQ0UsQ0FBQyxrQkFBa0IsVUFBVSxNQUFNLEdBQy9CLEtBQ0EsQ0FBQzs7c0JBRVQsRUFBRSxNQUFNOzs7cUNBR08sRUFBRSxNQUFNOzs7O1NBSXBDLENBQUMsR0FDYyxBQUFDLFFBQThCLFNBQVM7Y0FFNUMsR0FDQyxNQUFNLENBQUMsUUFBVSxjQUFjO2tCQUFFO2tCQUFPO2dCQUFPO1VBR3hELDhEQUE4RDtVQUM5RCxPQUFPLElBQUksTUFBTTtRQUNuQixHQUNDLEtBQUssQ0FBQyxDQUFDLFFBQVUsY0FBYztZQUFFO1lBQU87VUFBTztNQUNwRDtLQUNEO0VBQ0gsT0FBTztJQUNMLE9BQU8sSUFBSSxTQUFTLElBQUksQ0FBQztFQUMzQjtBQUNGLEVBQ0M7QUFBQyxhQUFnQyxDQUFDLGFBQWEsR0FBRyJ9