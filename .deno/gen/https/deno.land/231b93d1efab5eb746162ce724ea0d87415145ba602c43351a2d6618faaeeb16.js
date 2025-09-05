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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjYvY29tcG9zZS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBDb250ZXh0IH0gZnJvbSAnLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHR5cGUgeyBQYXJhbUluZGV4TWFwLCBQYXJhbXMgfSBmcm9tICcuL3JvdXRlci50cydcbmltcG9ydCB0eXBlIHsgRW52LCBOb3RGb3VuZEhhbmRsZXIsIEVycm9ySGFuZGxlciB9IGZyb20gJy4vdHlwZXMudHMnXG5cbmludGVyZmFjZSBDb21wb3NlQ29udGV4dCB7XG4gIGZpbmFsaXplZDogYm9vbGVhblxuICByZXM6IHVua25vd25cbn1cblxuLy8gQmFzZWQgb24gdGhlIGNvZGUgaW4gdGhlIE1JVCBsaWNlbnNlZCBga29hLWNvbXBvc2VgIHBhY2thZ2UuXG5leHBvcnQgY29uc3QgY29tcG9zZSA9IDxDIGV4dGVuZHMgQ29tcG9zZUNvbnRleHQsIEUgZXh0ZW5kcyBFbnYgPSBFbnY+KFxuICBtaWRkbGV3YXJlOiBbW0Z1bmN0aW9uLCB1bmtub3duXSwgUGFyYW1JbmRleE1hcCB8IFBhcmFtc11bXSxcbiAgb25FcnJvcj86IEVycm9ySGFuZGxlcjxFPixcbiAgb25Ob3RGb3VuZD86IE5vdEZvdW5kSGFuZGxlcjxFPlxuKSA9PiB7XG4gIHJldHVybiAoY29udGV4dDogQywgbmV4dD86IEZ1bmN0aW9uKSA9PiB7XG4gICAgbGV0IGluZGV4ID0gLTFcbiAgICByZXR1cm4gZGlzcGF0Y2goMClcblxuICAgIGFzeW5jIGZ1bmN0aW9uIGRpc3BhdGNoKGk6IG51bWJlcik6IFByb21pc2U8Qz4ge1xuICAgICAgaWYgKGkgPD0gaW5kZXgpIHtcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKCduZXh0KCkgY2FsbGVkIG11bHRpcGxlIHRpbWVzJylcbiAgICAgIH1cbiAgICAgIGluZGV4ID0gaVxuXG4gICAgICBsZXQgcmVzXG4gICAgICBsZXQgaXNFcnJvciA9IGZhbHNlXG4gICAgICBsZXQgaGFuZGxlclxuXG4gICAgICBpZiAobWlkZGxld2FyZVtpXSkge1xuICAgICAgICBoYW5kbGVyID0gbWlkZGxld2FyZVtpXVswXVswXVxuICAgICAgICBpZiAoY29udGV4dCBpbnN0YW5jZW9mIENvbnRleHQpIHtcbiAgICAgICAgICBjb250ZXh0LnJlcS5yb3V0ZUluZGV4ID0gaVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBoYW5kbGVyID0gKGkgPT09IG1pZGRsZXdhcmUubGVuZ3RoICYmIG5leHQpIHx8IHVuZGVmaW5lZFxuICAgICAgfVxuXG4gICAgICBpZiAoIWhhbmRsZXIpIHtcbiAgICAgICAgaWYgKGNvbnRleHQgaW5zdGFuY2VvZiBDb250ZXh0ICYmIGNvbnRleHQuZmluYWxpemVkID09PSBmYWxzZSAmJiBvbk5vdEZvdW5kKSB7XG4gICAgICAgICAgcmVzID0gYXdhaXQgb25Ob3RGb3VuZChjb250ZXh0KVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0cnkge1xuICAgICAgICAgIHJlcyA9IGF3YWl0IGhhbmRsZXIoY29udGV4dCwgKCkgPT4ge1xuICAgICAgICAgICAgcmV0dXJuIGRpc3BhdGNoKGkgKyAxKVxuICAgICAgICAgIH0pXG4gICAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICAgIGlmIChlcnIgaW5zdGFuY2VvZiBFcnJvciAmJiBjb250ZXh0IGluc3RhbmNlb2YgQ29udGV4dCAmJiBvbkVycm9yKSB7XG4gICAgICAgICAgICBjb250ZXh0LmVycm9yID0gZXJyXG4gICAgICAgICAgICByZXMgPSBhd2FpdCBvbkVycm9yKGVyciwgY29udGV4dClcbiAgICAgICAgICAgIGlzRXJyb3IgPSB0cnVlXG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRocm93IGVyclxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAocmVzICYmIChjb250ZXh0LmZpbmFsaXplZCA9PT0gZmFsc2UgfHwgaXNFcnJvcikpIHtcbiAgICAgICAgY29udGV4dC5yZXMgPSByZXNcbiAgICAgIH1cbiAgICAgIHJldHVybiBjb250ZXh0XG4gICAgfVxuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsU0FBUyxPQUFPLFFBQVEsZUFBYztBQVN0QywrREFBK0Q7QUFDL0QsT0FBTyxNQUFNLFVBQVUsQ0FDckIsWUFDQSxTQUNBO0VBRUEsT0FBTyxDQUFDLFNBQVk7SUFDbEIsSUFBSSxRQUFRLENBQUM7SUFDYixPQUFPLFNBQVM7SUFFaEIsZUFBZSxTQUFTLENBQVM7TUFDL0IsSUFBSSxLQUFLLE9BQU87UUFDZCxNQUFNLElBQUksTUFBTTtNQUNsQjtNQUNBLFFBQVE7TUFFUixJQUFJO01BQ0osSUFBSSxVQUFVO01BQ2QsSUFBSTtNQUVKLElBQUksVUFBVSxDQUFDLEVBQUUsRUFBRTtRQUNqQixVQUFVLFVBQVUsQ0FBQyxFQUFFLENBQUMsRUFBRSxDQUFDLEVBQUU7UUFDN0IsSUFBSSxtQkFBbUIsU0FBUztVQUM5QixRQUFRLEdBQUcsQ0FBQyxVQUFVLEdBQUc7UUFDM0I7TUFDRixPQUFPO1FBQ0wsVUFBVSxBQUFDLE1BQU0sV0FBVyxNQUFNLElBQUksUUFBUztNQUNqRDtNQUVBLElBQUksQ0FBQyxTQUFTO1FBQ1osSUFBSSxtQkFBbUIsV0FBVyxRQUFRLFNBQVMsS0FBSyxTQUFTLFlBQVk7VUFDM0UsTUFBTSxNQUFNLFdBQVc7UUFDekI7TUFDRixPQUFPO1FBQ0wsSUFBSTtVQUNGLE1BQU0sTUFBTSxRQUFRLFNBQVM7WUFDM0IsT0FBTyxTQUFTLElBQUk7VUFDdEI7UUFDRixFQUFFLE9BQU8sS0FBSztVQUNaLElBQUksZUFBZSxTQUFTLG1CQUFtQixXQUFXLFNBQVM7WUFDakUsUUFBUSxLQUFLLEdBQUc7WUFDaEIsTUFBTSxNQUFNLFFBQVEsS0FBSztZQUN6QixVQUFVO1VBQ1osT0FBTztZQUNMLE1BQU07VUFDUjtRQUNGO01BQ0Y7TUFFQSxJQUFJLE9BQU8sQ0FBQyxRQUFRLFNBQVMsS0FBSyxTQUFTLE9BQU8sR0FBRztRQUNuRCxRQUFRLEdBQUcsR0FBRztNQUNoQjtNQUNBLE9BQU87SUFDVDtFQUNGO0FBQ0YsRUFBQyJ9