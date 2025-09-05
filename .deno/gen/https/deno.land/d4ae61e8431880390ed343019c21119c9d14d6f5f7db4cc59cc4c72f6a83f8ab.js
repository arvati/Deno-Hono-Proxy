import { Context } from './context.ts';
// Based on the code in the MIT licensed `koa-compose` package.
export const compose = (middleware, onError, onNotFound)=>{
  return (context, next)=>{
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) {
        throw new Error('next() called multiple times');
      }
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        if (context instanceof Context) {
          context.req.routeIndex = i;
        }
      } else {
        handler = i === middleware.length && next || undefined;
      }
      if (!handler) {
        if (context instanceof Context && context.finalized === false && onNotFound) {
          res = await onNotFound(context);
        }
      } else {
        try {
          res = await handler(context, ()=>{
            return dispatch(i + 1);
          });
        } catch (err) {
          if (err instanceof Error && context instanceof Context && onError) {
            context.error = err;
            res = await onError(err, context);
            isError = true;
          } else {
            throw err;
          }
        }
      }
      if (res && (context.finalized === false || isError)) {
        context.res = res;
      }
      return context;
    }
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2NvbXBvc2UudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgQ29udGV4dCB9IGZyb20gJy4vY29udGV4dC50cydcbmltcG9ydCB0eXBlIHsgUGFyYW1JbmRleE1hcCwgUGFyYW1zIH0gZnJvbSAnLi9yb3V0ZXIudHMnXG5pbXBvcnQgdHlwZSB7IEVudiwgTm90Rm91bmRIYW5kbGVyLCBFcnJvckhhbmRsZXIgfSBmcm9tICcuL3R5cGVzLnRzJ1xuXG5pbnRlcmZhY2UgQ29tcG9zZUNvbnRleHQge1xuICBmaW5hbGl6ZWQ6IGJvb2xlYW5cbiAgcmVzOiB1bmtub3duXG59XG5cbi8vIEJhc2VkIG9uIHRoZSBjb2RlIGluIHRoZSBNSVQgbGljZW5zZWQgYGtvYS1jb21wb3NlYCBwYWNrYWdlLlxuZXhwb3J0IGNvbnN0IGNvbXBvc2UgPSA8QyBleHRlbmRzIENvbXBvc2VDb250ZXh0LCBFIGV4dGVuZHMgRW52ID0gRW52PihcbiAgbWlkZGxld2FyZTogW1tGdW5jdGlvbiwgdW5rbm93bl0sIFBhcmFtSW5kZXhNYXAgfCBQYXJhbXNdW10sXG4gIG9uRXJyb3I/OiBFcnJvckhhbmRsZXI8RT4sXG4gIG9uTm90Rm91bmQ/OiBOb3RGb3VuZEhhbmRsZXI8RT5cbikgPT4ge1xuICByZXR1cm4gKGNvbnRleHQ6IEMsIG5leHQ/OiBGdW5jdGlvbikgPT4ge1xuICAgIGxldCBpbmRleCA9IC0xXG4gICAgcmV0dXJuIGRpc3BhdGNoKDApXG5cbiAgICBhc3luYyBmdW5jdGlvbiBkaXNwYXRjaChpOiBudW1iZXIpOiBQcm9taXNlPEM+IHtcbiAgICAgIGlmIChpIDw9IGluZGV4KSB7XG4gICAgICAgIHRocm93IG5ldyBFcnJvcignbmV4dCgpIGNhbGxlZCBtdWx0aXBsZSB0aW1lcycpXG4gICAgICB9XG4gICAgICBpbmRleCA9IGlcblxuICAgICAgbGV0IHJlc1xuICAgICAgbGV0IGlzRXJyb3IgPSBmYWxzZVxuICAgICAgbGV0IGhhbmRsZXJcblxuICAgICAgaWYgKG1pZGRsZXdhcmVbaV0pIHtcbiAgICAgICAgaGFuZGxlciA9IG1pZGRsZXdhcmVbaV1bMF1bMF1cbiAgICAgICAgaWYgKGNvbnRleHQgaW5zdGFuY2VvZiBDb250ZXh0KSB7XG4gICAgICAgICAgY29udGV4dC5yZXEucm91dGVJbmRleCA9IGlcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaGFuZGxlciA9IChpID09PSBtaWRkbGV3YXJlLmxlbmd0aCAmJiBuZXh0KSB8fCB1bmRlZmluZWRcbiAgICAgIH1cblxuICAgICAgaWYgKCFoYW5kbGVyKSB7XG4gICAgICAgIGlmIChjb250ZXh0IGluc3RhbmNlb2YgQ29udGV4dCAmJiBjb250ZXh0LmZpbmFsaXplZCA9PT0gZmFsc2UgJiYgb25Ob3RGb3VuZCkge1xuICAgICAgICAgIHJlcyA9IGF3YWl0IG9uTm90Rm91bmQoY29udGV4dClcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICByZXMgPSBhd2FpdCBoYW5kbGVyKGNvbnRleHQsICgpID0+IHtcbiAgICAgICAgICAgIHJldHVybiBkaXNwYXRjaChpICsgMSlcbiAgICAgICAgICB9KVxuICAgICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgICBpZiAoZXJyIGluc3RhbmNlb2YgRXJyb3IgJiYgY29udGV4dCBpbnN0YW5jZW9mIENvbnRleHQgJiYgb25FcnJvcikge1xuICAgICAgICAgICAgY29udGV4dC5lcnJvciA9IGVyclxuICAgICAgICAgICAgcmVzID0gYXdhaXQgb25FcnJvcihlcnIsIGNvbnRleHQpXG4gICAgICAgICAgICBpc0Vycm9yID0gdHJ1ZVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aHJvdyBlcnJcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHJlcyAmJiAoY29udGV4dC5maW5hbGl6ZWQgPT09IGZhbHNlIHx8IGlzRXJyb3IpKSB7XG4gICAgICAgIGNvbnRleHQucmVzID0gcmVzXG4gICAgICB9XG4gICAgICByZXR1cm4gY29udGV4dFxuICAgIH1cbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFNBQVMsT0FBTyxRQUFRLGVBQWM7QUFTdEMsK0RBQStEO0FBQy9ELE9BQU8sTUFBTSxVQUFVLENBQ3JCLFlBQ0EsU0FDQTtFQUVBLE9BQU8sQ0FBQyxTQUFZO0lBQ2xCLElBQUksUUFBUSxDQUFDO0lBQ2IsT0FBTyxTQUFTO0lBRWhCLGVBQWUsU0FBUyxDQUFTO01BQy9CLElBQUksS0FBSyxPQUFPO1FBQ2QsTUFBTSxJQUFJLE1BQU07TUFDbEI7TUFDQSxRQUFRO01BRVIsSUFBSTtNQUNKLElBQUksVUFBVTtNQUNkLElBQUk7TUFFSixJQUFJLFVBQVUsQ0FBQyxFQUFFLEVBQUU7UUFDakIsVUFBVSxVQUFVLENBQUMsRUFBRSxDQUFDLEVBQUUsQ0FBQyxFQUFFO1FBQzdCLElBQUksbUJBQW1CLFNBQVM7VUFDOUIsUUFBUSxHQUFHLENBQUMsVUFBVSxHQUFHO1FBQzNCO01BQ0YsT0FBTztRQUNMLFVBQVUsQUFBQyxNQUFNLFdBQVcsTUFBTSxJQUFJLFFBQVM7TUFDakQ7TUFFQSxJQUFJLENBQUMsU0FBUztRQUNaLElBQUksbUJBQW1CLFdBQVcsUUFBUSxTQUFTLEtBQUssU0FBUyxZQUFZO1VBQzNFLE1BQU0sTUFBTSxXQUFXO1FBQ3pCO01BQ0YsT0FBTztRQUNMLElBQUk7VUFDRixNQUFNLE1BQU0sUUFBUSxTQUFTO1lBQzNCLE9BQU8sU0FBUyxJQUFJO1VBQ3RCO1FBQ0YsRUFBRSxPQUFPLEtBQUs7VUFDWixJQUFJLGVBQWUsU0FBUyxtQkFBbUIsV0FBVyxTQUFTO1lBQ2pFLFFBQVEsS0FBSyxHQUFHO1lBQ2hCLE1BQU0sTUFBTSxRQUFRLEtBQUs7WUFDekIsVUFBVTtVQUNaLE9BQU87WUFDTCxNQUFNO1VBQ1I7UUFDRjtNQUNGO01BRUEsSUFBSSxPQUFPLENBQUMsUUFBUSxTQUFTLEtBQUssU0FBUyxPQUFPLEdBQUc7UUFDbkQsUUFBUSxHQUFHLEdBQUc7TUFDaEI7TUFDQSxPQUFPO0lBQ1Q7RUFDRjtBQUNGLEVBQUMifQ==