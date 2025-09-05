import { DOM_ERROR_HANDLER } from '../constants.ts';
import { globalContexts } from '../context.ts';
import { Fragment } from './jsx-runtime.ts';
import { setInternalTagFlag } from './utils.ts';
export const createContextProviderFunction = (values)=>setInternalTagFlag(({ value, children })=>{
    if (!children) {
      return undefined;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const props = {
      children: [
        {
          tag: setInternalTagFlag(()=>{
            values.push(value);
          }),
          props: {}
        }
      ]
    };
    if (Array.isArray(children)) {
      props.children.push(...children.flat());
    } else {
      props.children.push(children);
    }
    props.children.push({
      tag: setInternalTagFlag(()=>{
        values.pop();
      }),
      props: {}
    });
    const res = Fragment(props);
    res[DOM_ERROR_HANDLER] = (err)=>{
      values.pop();
      throw err;
    };
    return res;
  });
export const createContext = (defaultValue)=>{
  const values = [
    defaultValue
  ];
  const context = {
    values,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Provider: createContextProviderFunction(values)
  };
  globalContexts.push(context);
  return context;
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2pzeC9kb20vY29udGV4dC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IENoaWxkIH0gZnJvbSAnLi4vYmFzZS50cydcbmltcG9ydCB7IERPTV9FUlJPUl9IQU5ETEVSIH0gZnJvbSAnLi4vY29uc3RhbnRzLnRzJ1xuaW1wb3J0IHR5cGUgeyBDb250ZXh0IH0gZnJvbSAnLi4vY29udGV4dC50cydcbmltcG9ydCB7IGdsb2JhbENvbnRleHRzIH0gZnJvbSAnLi4vY29udGV4dC50cydcbmltcG9ydCB7IEZyYWdtZW50IH0gZnJvbSAnLi9qc3gtcnVudGltZS50cydcbmltcG9ydCB7IHNldEludGVybmFsVGFnRmxhZyB9IGZyb20gJy4vdXRpbHMudHMnXG5cbmV4cG9ydCBjb25zdCBjcmVhdGVDb250ZXh0UHJvdmlkZXJGdW5jdGlvbiA9IDxUPih2YWx1ZXM6IFRbXSk6IEZ1bmN0aW9uID0+XG4gIHNldEludGVybmFsVGFnRmxhZygoeyB2YWx1ZSwgY2hpbGRyZW4gfTogeyB2YWx1ZTogVDsgY2hpbGRyZW46IENoaWxkW10gfSkgPT4ge1xuICAgIGlmICghY2hpbGRyZW4pIHtcbiAgICAgIHJldHVybiB1bmRlZmluZWRcbiAgICB9XG5cbiAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgIGNvbnN0IHByb3BzOiB7IGNoaWxkcmVuOiBhbnkgfSA9IHtcbiAgICAgIGNoaWxkcmVuOiBbXG4gICAgICAgIHtcbiAgICAgICAgICB0YWc6IHNldEludGVybmFsVGFnRmxhZygoKSA9PiB7XG4gICAgICAgICAgICB2YWx1ZXMucHVzaCh2YWx1ZSlcbiAgICAgICAgICB9KSxcbiAgICAgICAgICBwcm9wczoge30sXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH1cbiAgICBpZiAoQXJyYXkuaXNBcnJheShjaGlsZHJlbikpIHtcbiAgICAgIHByb3BzLmNoaWxkcmVuLnB1c2goLi4uY2hpbGRyZW4uZmxhdCgpKVxuICAgIH0gZWxzZSB7XG4gICAgICBwcm9wcy5jaGlsZHJlbi5wdXNoKGNoaWxkcmVuKVxuICAgIH1cbiAgICBwcm9wcy5jaGlsZHJlbi5wdXNoKHtcbiAgICAgIHRhZzogc2V0SW50ZXJuYWxUYWdGbGFnKCgpID0+IHtcbiAgICAgICAgdmFsdWVzLnBvcCgpXG4gICAgICB9KSxcbiAgICAgIHByb3BzOiB7fSxcbiAgICB9KVxuICAgIGNvbnN0IHJlcyA9IEZyYWdtZW50KHByb3BzKVxuICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgOyhyZXMgYXMgYW55KVtET01fRVJST1JfSEFORExFUl0gPSAoZXJyOiB1bmtub3duKSA9PiB7XG4gICAgICB2YWx1ZXMucG9wKClcbiAgICAgIHRocm93IGVyclxuICAgIH1cbiAgICByZXR1cm4gcmVzXG4gIH0pXG5cbmV4cG9ydCBjb25zdCBjcmVhdGVDb250ZXh0ID0gPFQ+KGRlZmF1bHRWYWx1ZTogVCk6IENvbnRleHQ8VD4gPT4ge1xuICBjb25zdCB2YWx1ZXMgPSBbZGVmYXVsdFZhbHVlXVxuICBjb25zdCBjb250ZXh0ID0ge1xuICAgIHZhbHVlcyxcbiAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgIFByb3ZpZGVyOiBjcmVhdGVDb250ZXh0UHJvdmlkZXJGdW5jdGlvbih2YWx1ZXMpIGFzIGFueSxcbiAgfVxuICBnbG9iYWxDb250ZXh0cy5wdXNoKGNvbnRleHQpXG4gIHJldHVybiBjb250ZXh0XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQ0EsU0FBUyxpQkFBaUIsUUFBUSxrQkFBaUI7QUFFbkQsU0FBUyxjQUFjLFFBQVEsZ0JBQWU7QUFDOUMsU0FBUyxRQUFRLFFBQVEsbUJBQWtCO0FBQzNDLFNBQVMsa0JBQWtCLFFBQVEsYUFBWTtBQUUvQyxPQUFPLE1BQU0sZ0NBQWdDLENBQUksU0FDL0MsbUJBQW1CLENBQUMsRUFBRSxLQUFLLEVBQUUsUUFBUSxFQUFtQztJQUN0RSxJQUFJLENBQUMsVUFBVTtNQUNiLE9BQU87SUFDVDtJQUVBLDhEQUE4RDtJQUM5RCxNQUFNLFFBQTJCO01BQy9CLFVBQVU7UUFDUjtVQUNFLEtBQUssbUJBQW1CO1lBQ3RCLE9BQU8sSUFBSSxDQUFDO1VBQ2Q7VUFDQSxPQUFPLENBQUM7UUFDVjtPQUNEO0lBQ0g7SUFDQSxJQUFJLE1BQU0sT0FBTyxDQUFDLFdBQVc7TUFDM0IsTUFBTSxRQUFRLENBQUMsSUFBSSxJQUFJLFNBQVMsSUFBSTtJQUN0QyxPQUFPO01BQ0wsTUFBTSxRQUFRLENBQUMsSUFBSSxDQUFDO0lBQ3RCO0lBQ0EsTUFBTSxRQUFRLENBQUMsSUFBSSxDQUFDO01BQ2xCLEtBQUssbUJBQW1CO1FBQ3RCLE9BQU8sR0FBRztNQUNaO01BQ0EsT0FBTyxDQUFDO0lBQ1Y7SUFDQSxNQUFNLE1BQU0sU0FBUztJQUVuQixHQUFXLENBQUMsa0JBQWtCLEdBQUcsQ0FBQztNQUNsQyxPQUFPLEdBQUc7TUFDVixNQUFNO0lBQ1I7SUFDQSxPQUFPO0VBQ1QsR0FBRTtBQUVKLE9BQU8sTUFBTSxnQkFBZ0IsQ0FBSTtFQUMvQixNQUFNLFNBQVM7SUFBQztHQUFhO0VBQzdCLE1BQU0sVUFBVTtJQUNkO0lBQ0EsOERBQThEO0lBQzlELFVBQVUsOEJBQThCO0VBQzFDO0VBQ0EsZUFBZSxJQUFJLENBQUM7RUFDcEIsT0FBTztBQUNULEVBQUMifQ==