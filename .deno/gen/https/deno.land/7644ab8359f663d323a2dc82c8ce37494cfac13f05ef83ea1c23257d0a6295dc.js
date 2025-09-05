import { DOM_ERROR_HANDLER } from '../constants.ts';
import { globalContexts } from '../context.ts';
import { Fragment } from './jsx-runtime.ts';
export const createContextProviderFunction = (values)=>({ value, children })=>{
    const res = Fragment({
      children: [
        {
          tag: ()=>{
            values.push(value);
          }
        },
        ...children,
        {
          tag: ()=>{
            values.pop();
          }
        }
      ]
    });
    res[DOM_ERROR_HANDLER] = (err)=>{
      values.pop();
      throw err;
    };
    return res;
  };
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvanN4L2RvbS9jb250ZXh0LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgQ2hpbGQgfSBmcm9tICcuLi9iYXNlLnRzJ1xuaW1wb3J0IHsgRE9NX0VSUk9SX0hBTkRMRVIgfSBmcm9tICcuLi9jb25zdGFudHMudHMnXG5pbXBvcnQgdHlwZSB7IENvbnRleHQgfSBmcm9tICcuLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHsgZ2xvYmFsQ29udGV4dHMgfSBmcm9tICcuLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHsgRnJhZ21lbnQgfSBmcm9tICcuL2pzeC1ydW50aW1lLnRzJ1xuXG5leHBvcnQgY29uc3QgY3JlYXRlQ29udGV4dFByb3ZpZGVyRnVuY3Rpb24gPVxuICA8VD4odmFsdWVzOiBUW10pID0+XG4gICh7IHZhbHVlLCBjaGlsZHJlbiB9OiB7IHZhbHVlOiBUOyBjaGlsZHJlbjogQ2hpbGRbXSB9KSA9PiB7XG4gICAgY29uc3QgcmVzID0gRnJhZ21lbnQoe1xuICAgICAgY2hpbGRyZW46IFtcbiAgICAgICAge1xuICAgICAgICAgIHRhZzogKCkgPT4ge1xuICAgICAgICAgICAgdmFsdWVzLnB1c2godmFsdWUpXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgLi4uKGNoaWxkcmVuIGFzIENoaWxkW10pLFxuICAgICAgICB7XG4gICAgICAgICAgdGFnOiAoKSA9PiB7XG4gICAgICAgICAgICB2YWx1ZXMucG9wKClcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9KVxuICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgOyhyZXMgYXMgYW55KVtET01fRVJST1JfSEFORExFUl0gPSAoZXJyOiB1bmtub3duKSA9PiB7XG4gICAgICB2YWx1ZXMucG9wKClcbiAgICAgIHRocm93IGVyclxuICAgIH1cbiAgICByZXR1cm4gcmVzXG4gIH1cblxuZXhwb3J0IGNvbnN0IGNyZWF0ZUNvbnRleHQgPSA8VD4oZGVmYXVsdFZhbHVlOiBUKTogQ29udGV4dDxUPiA9PiB7XG4gIGNvbnN0IHZhbHVlcyA9IFtkZWZhdWx0VmFsdWVdXG4gIGNvbnN0IGNvbnRleHQgPSB7XG4gICAgdmFsdWVzLFxuICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgUHJvdmlkZXI6IGNyZWF0ZUNvbnRleHRQcm92aWRlckZ1bmN0aW9uKHZhbHVlcykgYXMgYW55LFxuICB9XG4gIGdsb2JhbENvbnRleHRzLnB1c2goY29udGV4dClcbiAgcmV0dXJuIGNvbnRleHRcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFDQSxTQUFTLGlCQUFpQixRQUFRLGtCQUFpQjtBQUVuRCxTQUFTLGNBQWMsUUFBUSxnQkFBZTtBQUM5QyxTQUFTLFFBQVEsUUFBUSxtQkFBa0I7QUFFM0MsT0FBTyxNQUFNLGdDQUNYLENBQUksU0FDSixDQUFDLEVBQUUsS0FBSyxFQUFFLFFBQVEsRUFBbUM7SUFDbkQsTUFBTSxNQUFNLFNBQVM7TUFDbkIsVUFBVTtRQUNSO1VBQ0UsS0FBSztZQUNILE9BQU8sSUFBSSxDQUFDO1VBQ2Q7UUFDRjtXQUNJO1FBQ0o7VUFDRSxLQUFLO1lBQ0gsT0FBTyxHQUFHO1VBQ1o7UUFDRjtPQUNEO0lBQ0g7SUFFRSxHQUFXLENBQUMsa0JBQWtCLEdBQUcsQ0FBQztNQUNsQyxPQUFPLEdBQUc7TUFDVixNQUFNO0lBQ1I7SUFDQSxPQUFPO0VBQ1QsRUFBQztBQUVILE9BQU8sTUFBTSxnQkFBZ0IsQ0FBSTtFQUMvQixNQUFNLFNBQVM7SUFBQztHQUFhO0VBQzdCLE1BQU0sVUFBVTtJQUNkO0lBQ0EsOERBQThEO0lBQzlELFVBQVUsOEJBQThCO0VBQzFDO0VBQ0EsZUFBZSxJQUFJLENBQUM7RUFDcEIsT0FBTztBQUNULEVBQUMifQ==