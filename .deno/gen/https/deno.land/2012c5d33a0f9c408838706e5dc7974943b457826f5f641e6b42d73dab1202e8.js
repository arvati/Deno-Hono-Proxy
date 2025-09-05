import { HTTPException } from '../../http-exception.ts';
const isSafeMethodRe = /^(GET|HEAD)$/;
const isRequestedByFormElementRe = /^\b(application\/x-www-form-urlencoded|multipart\/form-data|text\/plain)\b/;
export const csrf = (options)=>{
  const handler = ((optsOrigin)=>{
    if (!optsOrigin) {
      return (origin, c)=>origin === new URL(c.req.url).origin;
    } else if (typeof optsOrigin === 'string') {
      return (origin)=>origin === optsOrigin;
    } else if (typeof optsOrigin === 'function') {
      return optsOrigin;
    } else {
      return (origin)=>optsOrigin.includes(origin);
    }
  })(options?.origin);
  const isAllowedOrigin = (origin, c)=>{
    if (origin === undefined) {
      // denied always when origin header is not present
      return false;
    }
    return handler(origin, c);
  };
  return async function cors(c, next) {
    if (!isSafeMethodRe.test(c.req.method) && isRequestedByFormElementRe.test(c.req.header('content-type') || '') && !isAllowedOrigin(c.req.header('origin'), c)) {
      const res = new Response('Forbidden', {
        status: 403
      });
      throw new HTTPException(403, {
        res
      });
    }
    await next();
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvY3NyZi9pbmRleC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IENvbnRleHQgfSBmcm9tICcuLi8uLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHsgSFRUUEV4Y2VwdGlvbiB9IGZyb20gJy4uLy4uL2h0dHAtZXhjZXB0aW9uLnRzJ1xuaW1wb3J0IHR5cGUgeyBNaWRkbGV3YXJlSGFuZGxlciB9IGZyb20gJy4uLy4uL3R5cGVzLnRzJ1xuXG50eXBlIElzQWxsb3dlZE9yaWdpbkhhbmRsZXIgPSAob3JpZ2luOiBzdHJpbmcsIGNvbnRleHQ6IENvbnRleHQpID0+IGJvb2xlYW5cbmludGVyZmFjZSBDU1JGT3B0aW9ucyB7XG4gIG9yaWdpbj86IHN0cmluZyB8IHN0cmluZ1tdIHwgSXNBbGxvd2VkT3JpZ2luSGFuZGxlclxufVxuXG5jb25zdCBpc1NhZmVNZXRob2RSZSA9IC9eKEdFVHxIRUFEKSQvXG5jb25zdCBpc1JlcXVlc3RlZEJ5Rm9ybUVsZW1lbnRSZSA9XG4gIC9eXFxiKGFwcGxpY2F0aW9uXFwveC13d3ctZm9ybS11cmxlbmNvZGVkfG11bHRpcGFydFxcL2Zvcm0tZGF0YXx0ZXh0XFwvcGxhaW4pXFxiL1xuXG5leHBvcnQgY29uc3QgY3NyZiA9IChvcHRpb25zPzogQ1NSRk9wdGlvbnMpOiBNaWRkbGV3YXJlSGFuZGxlciA9PiB7XG4gIGNvbnN0IGhhbmRsZXI6IElzQWxsb3dlZE9yaWdpbkhhbmRsZXIgPSAoKG9wdHNPcmlnaW4pID0+IHtcbiAgICBpZiAoIW9wdHNPcmlnaW4pIHtcbiAgICAgIHJldHVybiAob3JpZ2luLCBjKSA9PiBvcmlnaW4gPT09IG5ldyBVUkwoYy5yZXEudXJsKS5vcmlnaW5cbiAgICB9IGVsc2UgaWYgKHR5cGVvZiBvcHRzT3JpZ2luID09PSAnc3RyaW5nJykge1xuICAgICAgcmV0dXJuIChvcmlnaW4pID0+IG9yaWdpbiA9PT0gb3B0c09yaWdpblxuICAgIH0gZWxzZSBpZiAodHlwZW9mIG9wdHNPcmlnaW4gPT09ICdmdW5jdGlvbicpIHtcbiAgICAgIHJldHVybiBvcHRzT3JpZ2luXG4gICAgfSBlbHNlIHtcbiAgICAgIHJldHVybiAob3JpZ2luKSA9PiBvcHRzT3JpZ2luLmluY2x1ZGVzKG9yaWdpbilcbiAgICB9XG4gIH0pKG9wdGlvbnM/Lm9yaWdpbilcbiAgY29uc3QgaXNBbGxvd2VkT3JpZ2luID0gKG9yaWdpbjogc3RyaW5nIHwgdW5kZWZpbmVkLCBjOiBDb250ZXh0KSA9PiB7XG4gICAgaWYgKG9yaWdpbiA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAvLyBkZW5pZWQgYWx3YXlzIHdoZW4gb3JpZ2luIGhlYWRlciBpcyBub3QgcHJlc2VudFxuICAgICAgcmV0dXJuIGZhbHNlXG4gICAgfVxuICAgIHJldHVybiBoYW5kbGVyKG9yaWdpbiwgYylcbiAgfVxuXG4gIHJldHVybiBhc3luYyBmdW5jdGlvbiBjb3JzKGMsIG5leHQpIHtcbiAgICBpZiAoXG4gICAgICAhaXNTYWZlTWV0aG9kUmUudGVzdChjLnJlcS5tZXRob2QpICYmXG4gICAgICBpc1JlcXVlc3RlZEJ5Rm9ybUVsZW1lbnRSZS50ZXN0KGMucmVxLmhlYWRlcignY29udGVudC10eXBlJykgfHwgJycpICYmXG4gICAgICAhaXNBbGxvd2VkT3JpZ2luKGMucmVxLmhlYWRlcignb3JpZ2luJyksIGMpXG4gICAgKSB7XG4gICAgICBjb25zdCByZXMgPSBuZXcgUmVzcG9uc2UoJ0ZvcmJpZGRlbicsIHtcbiAgICAgICAgc3RhdHVzOiA0MDMsXG4gICAgICB9KVxuICAgICAgdGhyb3cgbmV3IEhUVFBFeGNlcHRpb24oNDAzLCB7IHJlcyB9KVxuICAgIH1cblxuICAgIGF3YWl0IG5leHQoKVxuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQ0EsU0FBUyxhQUFhLFFBQVEsMEJBQXlCO0FBUXZELE1BQU0saUJBQWlCO0FBQ3ZCLE1BQU0sNkJBQ0o7QUFFRixPQUFPLE1BQU0sT0FBTyxDQUFDO0VBQ25CLE1BQU0sVUFBa0MsQ0FBQyxDQUFDO0lBQ3hDLElBQUksQ0FBQyxZQUFZO01BQ2YsT0FBTyxDQUFDLFFBQVEsSUFBTSxXQUFXLElBQUksSUFBSSxFQUFFLEdBQUcsQ0FBQyxHQUFHLEVBQUUsTUFBTTtJQUM1RCxPQUFPLElBQUksT0FBTyxlQUFlLFVBQVU7TUFDekMsT0FBTyxDQUFDLFNBQVcsV0FBVztJQUNoQyxPQUFPLElBQUksT0FBTyxlQUFlLFlBQVk7TUFDM0MsT0FBTztJQUNULE9BQU87TUFDTCxPQUFPLENBQUMsU0FBVyxXQUFXLFFBQVEsQ0FBQztJQUN6QztFQUNGLENBQUMsRUFBRSxTQUFTO0VBQ1osTUFBTSxrQkFBa0IsQ0FBQyxRQUE0QjtJQUNuRCxJQUFJLFdBQVcsV0FBVztNQUN4QixrREFBa0Q7TUFDbEQsT0FBTztJQUNUO0lBQ0EsT0FBTyxRQUFRLFFBQVE7RUFDekI7RUFFQSxPQUFPLGVBQWUsS0FBSyxDQUFDLEVBQUUsSUFBSTtJQUNoQyxJQUNFLENBQUMsZUFBZSxJQUFJLENBQUMsRUFBRSxHQUFHLENBQUMsTUFBTSxLQUNqQywyQkFBMkIsSUFBSSxDQUFDLEVBQUUsR0FBRyxDQUFDLE1BQU0sQ0FBQyxtQkFBbUIsT0FDaEUsQ0FBQyxnQkFBZ0IsRUFBRSxHQUFHLENBQUMsTUFBTSxDQUFDLFdBQVcsSUFDekM7TUFDQSxNQUFNLE1BQU0sSUFBSSxTQUFTLGFBQWE7UUFDcEMsUUFBUTtNQUNWO01BQ0EsTUFBTSxJQUFJLGNBQWMsS0FBSztRQUFFO01BQUk7SUFDckM7SUFFQSxNQUFNO0VBQ1I7QUFDRixFQUFDIn0=