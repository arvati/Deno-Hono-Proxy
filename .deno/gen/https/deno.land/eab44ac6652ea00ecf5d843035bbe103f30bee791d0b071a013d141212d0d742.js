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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvbWlkZGxld2FyZS9jc3JmL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgQ29udGV4dCB9IGZyb20gJy4uLy4uL2NvbnRleHQudHMnXG5pbXBvcnQgeyBIVFRQRXhjZXB0aW9uIH0gZnJvbSAnLi4vLi4vaHR0cC1leGNlcHRpb24udHMnXG5pbXBvcnQgdHlwZSB7IE1pZGRsZXdhcmVIYW5kbGVyIH0gZnJvbSAnLi4vLi4vdHlwZXMudHMnXG5cbnR5cGUgSXNBbGxvd2VkT3JpZ2luSGFuZGxlciA9IChvcmlnaW46IHN0cmluZywgY29udGV4dDogQ29udGV4dCkgPT4gYm9vbGVhblxuaW50ZXJmYWNlIENTUkZPcHRpb25zIHtcbiAgb3JpZ2luPzogc3RyaW5nIHwgc3RyaW5nW10gfCBJc0FsbG93ZWRPcmlnaW5IYW5kbGVyXG59XG5cbmNvbnN0IGlzU2FmZU1ldGhvZFJlID0gL14oR0VUfEhFQUQpJC9cbmNvbnN0IGlzUmVxdWVzdGVkQnlGb3JtRWxlbWVudFJlID1cbiAgL15cXGIoYXBwbGljYXRpb25cXC94LXd3dy1mb3JtLXVybGVuY29kZWR8bXVsdGlwYXJ0XFwvZm9ybS1kYXRhfHRleHRcXC9wbGFpbilcXGIvXG5cbmV4cG9ydCBjb25zdCBjc3JmID0gKG9wdGlvbnM/OiBDU1JGT3B0aW9ucyk6IE1pZGRsZXdhcmVIYW5kbGVyID0+IHtcbiAgY29uc3QgaGFuZGxlcjogSXNBbGxvd2VkT3JpZ2luSGFuZGxlciA9ICgob3B0c09yaWdpbikgPT4ge1xuICAgIGlmICghb3B0c09yaWdpbikge1xuICAgICAgcmV0dXJuIChvcmlnaW4sIGMpID0+IG9yaWdpbiA9PT0gbmV3IFVSTChjLnJlcS51cmwpLm9yaWdpblxuICAgIH0gZWxzZSBpZiAodHlwZW9mIG9wdHNPcmlnaW4gPT09ICdzdHJpbmcnKSB7XG4gICAgICByZXR1cm4gKG9yaWdpbikgPT4gb3JpZ2luID09PSBvcHRzT3JpZ2luXG4gICAgfSBlbHNlIGlmICh0eXBlb2Ygb3B0c09yaWdpbiA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgcmV0dXJuIG9wdHNPcmlnaW5cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIChvcmlnaW4pID0+IG9wdHNPcmlnaW4uaW5jbHVkZXMob3JpZ2luKVxuICAgIH1cbiAgfSkob3B0aW9ucz8ub3JpZ2luKVxuICBjb25zdCBpc0FsbG93ZWRPcmlnaW4gPSAob3JpZ2luOiBzdHJpbmcgfCB1bmRlZmluZWQsIGM6IENvbnRleHQpID0+IHtcbiAgICBpZiAob3JpZ2luID09PSB1bmRlZmluZWQpIHtcbiAgICAgIC8vIGRlbmllZCBhbHdheXMgd2hlbiBvcmlnaW4gaGVhZGVyIGlzIG5vdCBwcmVzZW50XG4gICAgICByZXR1cm4gZmFsc2VcbiAgICB9XG4gICAgcmV0dXJuIGhhbmRsZXIob3JpZ2luLCBjKVxuICB9XG5cbiAgcmV0dXJuIGFzeW5jIGZ1bmN0aW9uIGNvcnMoYywgbmV4dCkge1xuICAgIGlmIChcbiAgICAgICFpc1NhZmVNZXRob2RSZS50ZXN0KGMucmVxLm1ldGhvZCkgJiZcbiAgICAgIGlzUmVxdWVzdGVkQnlGb3JtRWxlbWVudFJlLnRlc3QoYy5yZXEuaGVhZGVyKCdjb250ZW50LXR5cGUnKSB8fCAnJykgJiZcbiAgICAgICFpc0FsbG93ZWRPcmlnaW4oYy5yZXEuaGVhZGVyKCdvcmlnaW4nKSwgYylcbiAgICApIHtcbiAgICAgIGNvbnN0IHJlcyA9IG5ldyBSZXNwb25zZSgnRm9yYmlkZGVuJywge1xuICAgICAgICBzdGF0dXM6IDQwMyxcbiAgICAgIH0pXG4gICAgICB0aHJvdyBuZXcgSFRUUEV4Y2VwdGlvbig0MDMsIHsgcmVzIH0pXG4gICAgfVxuXG4gICAgYXdhaXQgbmV4dCgpXG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFDQSxTQUFTLGFBQWEsUUFBUSwwQkFBeUI7QUFRdkQsTUFBTSxpQkFBaUI7QUFDdkIsTUFBTSw2QkFDSjtBQUVGLE9BQU8sTUFBTSxPQUFPLENBQUM7RUFDbkIsTUFBTSxVQUFrQyxDQUFDLENBQUM7SUFDeEMsSUFBSSxDQUFDLFlBQVk7TUFDZixPQUFPLENBQUMsUUFBUSxJQUFNLFdBQVcsSUFBSSxJQUFJLEVBQUUsR0FBRyxDQUFDLEdBQUcsRUFBRSxNQUFNO0lBQzVELE9BQU8sSUFBSSxPQUFPLGVBQWUsVUFBVTtNQUN6QyxPQUFPLENBQUMsU0FBVyxXQUFXO0lBQ2hDLE9BQU8sSUFBSSxPQUFPLGVBQWUsWUFBWTtNQUMzQyxPQUFPO0lBQ1QsT0FBTztNQUNMLE9BQU8sQ0FBQyxTQUFXLFdBQVcsUUFBUSxDQUFDO0lBQ3pDO0VBQ0YsQ0FBQyxFQUFFLFNBQVM7RUFDWixNQUFNLGtCQUFrQixDQUFDLFFBQTRCO0lBQ25ELElBQUksV0FBVyxXQUFXO01BQ3hCLGtEQUFrRDtNQUNsRCxPQUFPO0lBQ1Q7SUFDQSxPQUFPLFFBQVEsUUFBUTtFQUN6QjtFQUVBLE9BQU8sZUFBZSxLQUFLLENBQUMsRUFBRSxJQUFJO0lBQ2hDLElBQ0UsQ0FBQyxlQUFlLElBQUksQ0FBQyxFQUFFLEdBQUcsQ0FBQyxNQUFNLEtBQ2pDLDJCQUEyQixJQUFJLENBQUMsRUFBRSxHQUFHLENBQUMsTUFBTSxDQUFDLG1CQUFtQixPQUNoRSxDQUFDLGdCQUFnQixFQUFFLEdBQUcsQ0FBQyxNQUFNLENBQUMsV0FBVyxJQUN6QztNQUNBLE1BQU0sTUFBTSxJQUFJLFNBQVMsYUFBYTtRQUNwQyxRQUFRO01BQ1Y7TUFDQSxNQUFNLElBQUksY0FBYyxLQUFLO1FBQUU7TUFBSTtJQUNyQztJQUVBLE1BQU07RUFDUjtBQUNGLEVBQUMifQ==