/* eslint-disable @typescript-eslint/no-explicit-any */ import { html, raw } from '../../helper/html/index.ts';
import { jsx, createContext, useContext, Fragment } from '../../jsx/index.ts';
import { renderToReadableStream } from '../../jsx/streaming.ts';
export const RequestContext = createContext(null);
const createRenderer = (c, Layout, component, options)=>(children, props)=>{
    const docType = typeof options?.docType === 'string' ? options.docType : options?.docType === false ? '' : '<!DOCTYPE html>';
    const currentLayout = component ? jsx(component, {
      ...{
        Layout,
        ...props
      }
    }, children) : children;
    const body = html`${raw(docType)}${jsx(RequestContext.Provider, {
      value: c
    }, currentLayout)}`;
    if (options?.stream) {
      if (options.stream === true) {
        c.header('Transfer-Encoding', 'chunked');
        c.header('Content-Type', 'text/html; charset=UTF-8');
      } else {
        for (const [key, value] of Object.entries(options.stream)){
          c.header(key, value);
        }
      }
      return c.body(renderToReadableStream(body));
    } else {
      return c.html(body);
    }
  };
export const jsxRenderer = (component, options)=>function jsxRenderer(c, next) {
    const Layout = c.getLayout() ?? Fragment;
    if (component) {
      c.setLayout((props)=>{
        return component({
          ...props,
          Layout
        });
      });
    }
    c.setRenderer(createRenderer(c, Layout, component, options));
    return next();
  };
export const useRequestContext = ()=>{
  const c = useContext(RequestContext);
  if (!c) {
    throw new Error('RequestContext is not provided.');
  }
  return c;
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvbWlkZGxld2FyZS9qc3gtcmVuZGVyZXIvaW5kZXgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLyogZXNsaW50LWRpc2FibGUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueSAqL1xuaW1wb3J0IHR5cGUgeyBDb250ZXh0LCBQcm9wc0ZvclJlbmRlcmVyIH0gZnJvbSAnLi4vLi4vY29udGV4dC50cydcbmltcG9ydCB7IGh0bWwsIHJhdyB9IGZyb20gJy4uLy4uL2hlbHBlci9odG1sL2luZGV4LnRzJ1xuaW1wb3J0IHsganN4LCBjcmVhdGVDb250ZXh0LCB1c2VDb250ZXh0LCBGcmFnbWVudCB9IGZyb20gJy4uLy4uL2pzeC9pbmRleC50cydcbmltcG9ydCB0eXBlIHsgRkMsIFByb3BzV2l0aENoaWxkcmVuLCBKU1hOb2RlIH0gZnJvbSAnLi4vLi4vanN4L2luZGV4LnRzJ1xuaW1wb3J0IHsgcmVuZGVyVG9SZWFkYWJsZVN0cmVhbSB9IGZyb20gJy4uLy4uL2pzeC9zdHJlYW1pbmcudHMnXG5pbXBvcnQgdHlwZSB7IEVudiwgSW5wdXQsIE1pZGRsZXdhcmVIYW5kbGVyIH0gZnJvbSAnLi4vLi4vdHlwZXMudHMnXG5cbmV4cG9ydCBjb25zdCBSZXF1ZXN0Q29udGV4dCA9IGNyZWF0ZUNvbnRleHQ8Q29udGV4dCB8IG51bGw+KG51bGwpXG5cbnR5cGUgUmVuZGVyZXJPcHRpb25zID0ge1xuICBkb2NUeXBlPzogYm9vbGVhbiB8IHN0cmluZ1xuICBzdHJlYW0/OiBib29sZWFuIHwgUmVjb3JkPHN0cmluZywgc3RyaW5nPlxufVxuXG5jb25zdCBjcmVhdGVSZW5kZXJlciA9XG4gIChcbiAgICBjOiBDb250ZXh0LFxuICAgIExheW91dDogRkMsXG4gICAgY29tcG9uZW50PzogRkM8UHJvcHNGb3JSZW5kZXJlciAmIHsgTGF5b3V0OiBGQyB9PixcbiAgICBvcHRpb25zPzogUmVuZGVyZXJPcHRpb25zXG4gICkgPT5cbiAgKGNoaWxkcmVuOiBKU1hOb2RlLCBwcm9wczogUHJvcHNGb3JSZW5kZXJlcikgPT4ge1xuICAgIGNvbnN0IGRvY1R5cGUgPVxuICAgICAgdHlwZW9mIG9wdGlvbnM/LmRvY1R5cGUgPT09ICdzdHJpbmcnXG4gICAgICAgID8gb3B0aW9ucy5kb2NUeXBlXG4gICAgICAgIDogb3B0aW9ucz8uZG9jVHlwZSA9PT0gZmFsc2VcbiAgICAgICAgPyAnJ1xuICAgICAgICA6ICc8IURPQ1RZUEUgaHRtbD4nXG5cbiAgICBjb25zdCBjdXJyZW50TGF5b3V0ID0gY29tcG9uZW50XG4gICAgICA/IGpzeChcbiAgICAgICAgICBjb21wb25lbnQsXG4gICAgICAgICAge1xuICAgICAgICAgICAgLi4ueyBMYXlvdXQsIC4uLihwcm9wcyBhcyBhbnkpIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjaGlsZHJlbiBhcyBhbnlcbiAgICAgICAgKVxuICAgICAgOiBjaGlsZHJlblxuXG4gICAgY29uc3QgYm9keSA9IGh0bWxgJHtyYXcoZG9jVHlwZSl9JHtqc3goXG4gICAgICBSZXF1ZXN0Q29udGV4dC5Qcm92aWRlcixcbiAgICAgIHsgdmFsdWU6IGMgfSxcbiAgICAgIGN1cnJlbnRMYXlvdXQgYXMgYW55XG4gICAgKX1gXG5cbiAgICBpZiAob3B0aW9ucz8uc3RyZWFtKSB7XG4gICAgICBpZiAob3B0aW9ucy5zdHJlYW0gPT09IHRydWUpIHtcbiAgICAgICAgYy5oZWFkZXIoJ1RyYW5zZmVyLUVuY29kaW5nJywgJ2NodW5rZWQnKVxuICAgICAgICBjLmhlYWRlcignQ29udGVudC1UeXBlJywgJ3RleHQvaHRtbDsgY2hhcnNldD1VVEYtOCcpXG4gICAgICB9IGVsc2Uge1xuICAgICAgICBmb3IgKGNvbnN0IFtrZXksIHZhbHVlXSBvZiBPYmplY3QuZW50cmllcyhvcHRpb25zLnN0cmVhbSkpIHtcbiAgICAgICAgICBjLmhlYWRlcihrZXksIHZhbHVlKVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZXR1cm4gYy5ib2R5KHJlbmRlclRvUmVhZGFibGVTdHJlYW0oYm9keSkpXG4gICAgfSBlbHNlIHtcbiAgICAgIHJldHVybiBjLmh0bWwoYm9keSlcbiAgICB9XG4gIH1cblxuZXhwb3J0IGNvbnN0IGpzeFJlbmRlcmVyID0gKFxuICBjb21wb25lbnQ/OiBGQzxQcm9wc1dpdGhDaGlsZHJlbjxQcm9wc0ZvclJlbmRlcmVyICYgeyBMYXlvdXQ6IEZDIH0+PixcbiAgb3B0aW9ucz86IFJlbmRlcmVyT3B0aW9uc1xuKTogTWlkZGxld2FyZUhhbmRsZXIgPT5cbiAgZnVuY3Rpb24ganN4UmVuZGVyZXIoYywgbmV4dCkge1xuICAgIGNvbnN0IExheW91dCA9IChjLmdldExheW91dCgpID8/IEZyYWdtZW50KSBhcyBGQ1xuICAgIGlmIChjb21wb25lbnQpIHtcbiAgICAgIGMuc2V0TGF5b3V0KChwcm9wcykgPT4ge1xuICAgICAgICByZXR1cm4gY29tcG9uZW50KHsgLi4ucHJvcHMsIExheW91dCB9KVxuICAgICAgfSlcbiAgICB9XG4gICAgYy5zZXRSZW5kZXJlcihjcmVhdGVSZW5kZXJlcihjLCBMYXlvdXQsIGNvbXBvbmVudCwgb3B0aW9ucykgYXMgYW55KVxuICAgIHJldHVybiBuZXh0KClcbiAgfVxuXG5leHBvcnQgY29uc3QgdXNlUmVxdWVzdENvbnRleHQgPSA8XG4gIEUgZXh0ZW5kcyBFbnYgPSBhbnksXG4gIFAgZXh0ZW5kcyBzdHJpbmcgPSBhbnksXG4gIEkgZXh0ZW5kcyBJbnB1dCA9IHt9XG4+KCk6IENvbnRleHQ8RSwgUCwgST4gPT4ge1xuICBjb25zdCBjID0gdXNlQ29udGV4dChSZXF1ZXN0Q29udGV4dClcbiAgaWYgKCFjKSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdSZXF1ZXN0Q29udGV4dCBpcyBub3QgcHJvdmlkZWQuJylcbiAgfVxuICByZXR1cm4gY1xufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLHFEQUFxRCxHQUVyRCxTQUFTLElBQUksRUFBRSxHQUFHLFFBQVEsNkJBQTRCO0FBQ3RELFNBQVMsR0FBRyxFQUFFLGFBQWEsRUFBRSxVQUFVLEVBQUUsUUFBUSxRQUFRLHFCQUFvQjtBQUU3RSxTQUFTLHNCQUFzQixRQUFRLHlCQUF3QjtBQUcvRCxPQUFPLE1BQU0saUJBQWlCLGNBQThCLE1BQUs7QUFPakUsTUFBTSxpQkFDSixDQUNFLEdBQ0EsUUFDQSxXQUNBLFVBRUYsQ0FBQyxVQUFtQjtJQUNsQixNQUFNLFVBQ0osT0FBTyxTQUFTLFlBQVksV0FDeEIsUUFBUSxPQUFPLEdBQ2YsU0FBUyxZQUFZLFFBQ3JCLEtBQ0E7SUFFTixNQUFNLGdCQUFnQixZQUNsQixJQUNFLFdBQ0E7TUFDRSxHQUFHO1FBQUU7UUFBUSxHQUFJLEtBQUs7TUFBUyxDQUFDO0lBQ2xDLEdBQ0EsWUFFRjtJQUVKLE1BQU0sT0FBTyxJQUFJLENBQUMsRUFBRSxJQUFJLFNBQVMsRUFBRSxJQUNqQyxlQUFlLFFBQVEsRUFDdkI7TUFBRSxPQUFPO0lBQUUsR0FDWCxlQUNBLENBQUM7SUFFSCxJQUFJLFNBQVMsUUFBUTtNQUNuQixJQUFJLFFBQVEsTUFBTSxLQUFLLE1BQU07UUFDM0IsRUFBRSxNQUFNLENBQUMscUJBQXFCO1FBQzlCLEVBQUUsTUFBTSxDQUFDLGdCQUFnQjtNQUMzQixPQUFPO1FBQ0wsS0FBSyxNQUFNLENBQUMsS0FBSyxNQUFNLElBQUksT0FBTyxPQUFPLENBQUMsUUFBUSxNQUFNLEVBQUc7VUFDekQsRUFBRSxNQUFNLENBQUMsS0FBSztRQUNoQjtNQUNGO01BQ0EsT0FBTyxFQUFFLElBQUksQ0FBQyx1QkFBdUI7SUFDdkMsT0FBTztNQUNMLE9BQU8sRUFBRSxJQUFJLENBQUM7SUFDaEI7RUFDRjtBQUVGLE9BQU8sTUFBTSxjQUFjLENBQ3pCLFdBQ0EsVUFFQSxTQUFTLFlBQVksQ0FBQyxFQUFFLElBQUk7SUFDMUIsTUFBTSxTQUFVLEVBQUUsU0FBUyxNQUFNO0lBQ2pDLElBQUksV0FBVztNQUNiLEVBQUUsU0FBUyxDQUFDLENBQUM7UUFDWCxPQUFPLFVBQVU7VUFBRSxHQUFHLEtBQUs7VUFBRTtRQUFPO01BQ3RDO0lBQ0Y7SUFDQSxFQUFFLFdBQVcsQ0FBQyxlQUFlLEdBQUcsUUFBUSxXQUFXO0lBQ25ELE9BQU87RUFDVCxFQUFDO0FBRUgsT0FBTyxNQUFNLG9CQUFvQjtFQUsvQixNQUFNLElBQUksV0FBVztFQUNyQixJQUFJLENBQUMsR0FBRztJQUNOLE1BQU0sSUFBSSxNQUFNO0VBQ2xCO0VBQ0EsT0FBTztBQUNULEVBQUMifQ==