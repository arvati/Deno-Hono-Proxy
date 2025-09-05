import { Context } from './context.ts';
// Based on the code in the MIT licensed `koa-compose` package.
export const compose = (middleware, onError, onNotFound)=>{
  const middlewareLength = middleware.length;
  return (context, next)=>{
    let index = -1;
    return dispatch(0);
    function dispatch(i) {
      if (i <= index) {
        throw new Error('next() called multiple times');
      }
      let handler = middleware[i];
      index = i;
      if (i === middlewareLength && next) handler = next;
      let res;
      let isError = false;
      if (!handler) {
        if (context instanceof Context && context.finalized === false && onNotFound) {
          res = onNotFound(context);
        }
      } else {
        try {
          res = handler(context, ()=>{
            const dispatchRes = dispatch(i + 1);
            return dispatchRes instanceof Promise ? dispatchRes : Promise.resolve(dispatchRes);
          });
        } catch (err) {
          if (err instanceof Error && context instanceof Context && onError) {
            context.error = err;
            res = onError(err, context);
            isError = true;
          } else {
            throw err;
          }
        }
      }
      if (!(res instanceof Promise)) {
        if (res !== undefined && 'response' in res) {
          res = res['response'];
        }
        if (res && (context.finalized === false || isError)) {
          context.res = res;
        }
        return context;
      } else {
        return res.then((res)=>{
          if (res !== undefined && 'response' in res) {
            res = res['response'];
          }
          if (res && context.finalized === false) {
            context.res = res;
          }
          return context;
        }).catch((err)=>{
          if (err instanceof Error && context instanceof Context && onError) {
            context.error = err;
            context.res = onError(err, context);
            return context;
          }
          throw err;
        });
      }
    }
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2My4xLjYvY29tcG9zZS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBDb250ZXh0IH0gZnJvbSAnLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHR5cGUgeyBFbnYsIE5vdEZvdW5kSGFuZGxlciwgRXJyb3JIYW5kbGVyIH0gZnJvbSAnLi90eXBlcy50cydcblxuaW50ZXJmYWNlIENvbXBvc2VDb250ZXh0IHtcbiAgZmluYWxpemVkOiBib29sZWFuXG4gIHJlczogdW5rbm93blxufVxuXG4vLyBCYXNlZCBvbiB0aGUgY29kZSBpbiB0aGUgTUlUIGxpY2Vuc2VkIGBrb2EtY29tcG9zZWAgcGFja2FnZS5cbmV4cG9ydCBjb25zdCBjb21wb3NlID0gPEMgZXh0ZW5kcyBDb21wb3NlQ29udGV4dCwgRSBleHRlbmRzIEVudiA9IEVudj4oXG4gIG1pZGRsZXdhcmU6IEZ1bmN0aW9uW10sXG4gIG9uRXJyb3I/OiBFcnJvckhhbmRsZXI8RT4sXG4gIG9uTm90Rm91bmQ/OiBOb3RGb3VuZEhhbmRsZXI8RT5cbikgPT4ge1xuICBjb25zdCBtaWRkbGV3YXJlTGVuZ3RoID0gbWlkZGxld2FyZS5sZW5ndGhcbiAgcmV0dXJuIChjb250ZXh0OiBDLCBuZXh0PzogRnVuY3Rpb24pID0+IHtcbiAgICBsZXQgaW5kZXggPSAtMVxuICAgIHJldHVybiBkaXNwYXRjaCgwKVxuXG4gICAgZnVuY3Rpb24gZGlzcGF0Y2goaTogbnVtYmVyKTogQyB8IFByb21pc2U8Qz4ge1xuICAgICAgaWYgKGkgPD0gaW5kZXgpIHtcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKCduZXh0KCkgY2FsbGVkIG11bHRpcGxlIHRpbWVzJylcbiAgICAgIH1cbiAgICAgIGxldCBoYW5kbGVyID0gbWlkZGxld2FyZVtpXVxuICAgICAgaW5kZXggPSBpXG4gICAgICBpZiAoaSA9PT0gbWlkZGxld2FyZUxlbmd0aCAmJiBuZXh0KSBoYW5kbGVyID0gbmV4dFxuXG4gICAgICBsZXQgcmVzXG4gICAgICBsZXQgaXNFcnJvciA9IGZhbHNlXG5cbiAgICAgIGlmICghaGFuZGxlcikge1xuICAgICAgICBpZiAoY29udGV4dCBpbnN0YW5jZW9mIENvbnRleHQgJiYgY29udGV4dC5maW5hbGl6ZWQgPT09IGZhbHNlICYmIG9uTm90Rm91bmQpIHtcbiAgICAgICAgICByZXMgPSBvbk5vdEZvdW5kKGNvbnRleHQpXG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgcmVzID0gaGFuZGxlcihjb250ZXh0LCAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBkaXNwYXRjaFJlcyA9IGRpc3BhdGNoKGkgKyAxKVxuICAgICAgICAgICAgcmV0dXJuIGRpc3BhdGNoUmVzIGluc3RhbmNlb2YgUHJvbWlzZSA/IGRpc3BhdGNoUmVzIDogUHJvbWlzZS5yZXNvbHZlKGRpc3BhdGNoUmVzKVxuICAgICAgICAgIH0pXG4gICAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICAgIGlmIChlcnIgaW5zdGFuY2VvZiBFcnJvciAmJiBjb250ZXh0IGluc3RhbmNlb2YgQ29udGV4dCAmJiBvbkVycm9yKSB7XG4gICAgICAgICAgICBjb250ZXh0LmVycm9yID0gZXJyXG4gICAgICAgICAgICByZXMgPSBvbkVycm9yKGVyciwgY29udGV4dClcbiAgICAgICAgICAgIGlzRXJyb3IgPSB0cnVlXG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRocm93IGVyclxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoIShyZXMgaW5zdGFuY2VvZiBQcm9taXNlKSkge1xuICAgICAgICBpZiAocmVzICE9PSB1bmRlZmluZWQgJiYgJ3Jlc3BvbnNlJyBpbiByZXMpIHtcbiAgICAgICAgICByZXMgPSByZXNbJ3Jlc3BvbnNlJ11cbiAgICAgICAgfVxuICAgICAgICBpZiAocmVzICYmIChjb250ZXh0LmZpbmFsaXplZCA9PT0gZmFsc2UgfHwgaXNFcnJvcikpIHtcbiAgICAgICAgICBjb250ZXh0LnJlcyA9IHJlc1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBjb250ZXh0XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gcmVzXG4gICAgICAgICAgLnRoZW4oKHJlcykgPT4ge1xuICAgICAgICAgICAgaWYgKHJlcyAhPT0gdW5kZWZpbmVkICYmICdyZXNwb25zZScgaW4gcmVzKSB7XG4gICAgICAgICAgICAgIHJlcyA9IHJlc1sncmVzcG9uc2UnXVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHJlcyAmJiBjb250ZXh0LmZpbmFsaXplZCA9PT0gZmFsc2UpIHtcbiAgICAgICAgICAgICAgY29udGV4dC5yZXMgPSByZXNcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiBjb250ZXh0XG4gICAgICAgICAgfSlcbiAgICAgICAgICAuY2F0Y2goKGVycikgPT4ge1xuICAgICAgICAgICAgaWYgKGVyciBpbnN0YW5jZW9mIEVycm9yICYmIGNvbnRleHQgaW5zdGFuY2VvZiBDb250ZXh0ICYmIG9uRXJyb3IpIHtcbiAgICAgICAgICAgICAgY29udGV4dC5lcnJvciA9IGVyclxuICAgICAgICAgICAgICBjb250ZXh0LnJlcyA9IG9uRXJyb3IoZXJyLCBjb250ZXh0KVxuICAgICAgICAgICAgICByZXR1cm4gY29udGV4dFxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdGhyb3cgZXJyXG4gICAgICAgICAgfSlcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxTQUFTLE9BQU8sUUFBUSxlQUFjO0FBUXRDLCtEQUErRDtBQUMvRCxPQUFPLE1BQU0sVUFBVSxDQUNyQixZQUNBLFNBQ0E7RUFFQSxNQUFNLG1CQUFtQixXQUFXLE1BQU07RUFDMUMsT0FBTyxDQUFDLFNBQVk7SUFDbEIsSUFBSSxRQUFRLENBQUM7SUFDYixPQUFPLFNBQVM7SUFFaEIsU0FBUyxTQUFTLENBQVM7TUFDekIsSUFBSSxLQUFLLE9BQU87UUFDZCxNQUFNLElBQUksTUFBTTtNQUNsQjtNQUNBLElBQUksVUFBVSxVQUFVLENBQUMsRUFBRTtNQUMzQixRQUFRO01BQ1IsSUFBSSxNQUFNLG9CQUFvQixNQUFNLFVBQVU7TUFFOUMsSUFBSTtNQUNKLElBQUksVUFBVTtNQUVkLElBQUksQ0FBQyxTQUFTO1FBQ1osSUFBSSxtQkFBbUIsV0FBVyxRQUFRLFNBQVMsS0FBSyxTQUFTLFlBQVk7VUFDM0UsTUFBTSxXQUFXO1FBQ25CO01BQ0YsT0FBTztRQUNMLElBQUk7VUFDRixNQUFNLFFBQVEsU0FBUztZQUNyQixNQUFNLGNBQWMsU0FBUyxJQUFJO1lBQ2pDLE9BQU8sdUJBQXVCLFVBQVUsY0FBYyxRQUFRLE9BQU8sQ0FBQztVQUN4RTtRQUNGLEVBQUUsT0FBTyxLQUFLO1VBQ1osSUFBSSxlQUFlLFNBQVMsbUJBQW1CLFdBQVcsU0FBUztZQUNqRSxRQUFRLEtBQUssR0FBRztZQUNoQixNQUFNLFFBQVEsS0FBSztZQUNuQixVQUFVO1VBQ1osT0FBTztZQUNMLE1BQU07VUFDUjtRQUNGO01BQ0Y7TUFFQSxJQUFJLENBQUMsQ0FBQyxlQUFlLE9BQU8sR0FBRztRQUM3QixJQUFJLFFBQVEsYUFBYSxjQUFjLEtBQUs7VUFDMUMsTUFBTSxHQUFHLENBQUMsV0FBVztRQUN2QjtRQUNBLElBQUksT0FBTyxDQUFDLFFBQVEsU0FBUyxLQUFLLFNBQVMsT0FBTyxHQUFHO1VBQ25ELFFBQVEsR0FBRyxHQUFHO1FBQ2hCO1FBQ0EsT0FBTztNQUNULE9BQU87UUFDTCxPQUFPLElBQ0osSUFBSSxDQUFDLENBQUM7VUFDTCxJQUFJLFFBQVEsYUFBYSxjQUFjLEtBQUs7WUFDMUMsTUFBTSxHQUFHLENBQUMsV0FBVztVQUN2QjtVQUNBLElBQUksT0FBTyxRQUFRLFNBQVMsS0FBSyxPQUFPO1lBQ3RDLFFBQVEsR0FBRyxHQUFHO1VBQ2hCO1VBQ0EsT0FBTztRQUNULEdBQ0MsS0FBSyxDQUFDLENBQUM7VUFDTixJQUFJLGVBQWUsU0FBUyxtQkFBbUIsV0FBVyxTQUFTO1lBQ2pFLFFBQVEsS0FBSyxHQUFHO1lBQ2hCLFFBQVEsR0FBRyxHQUFHLFFBQVEsS0FBSztZQUMzQixPQUFPO1VBQ1Q7VUFDQSxNQUFNO1FBQ1I7TUFDSjtJQUNGO0VBQ0Y7QUFDRixFQUFDIn0=