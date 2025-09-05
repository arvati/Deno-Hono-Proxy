import { getCookie } from '../../helper/cookie/index.ts';
import { HTTPException } from '../../http-exception.ts';
import { Jwt } from '../../utils/jwt/index.ts';
import '../../context.ts';
export const jwt = (options)=>{
  if (!options || !options.secret) {
    throw new Error('JWT auth middleware requires options for "secret');
  }
  if (!crypto.subtle || !crypto.subtle.importKey) {
    throw new Error('`crypto.subtle.importKey` is undefined. JWT auth middleware requires it.');
  }
  return async function jwt(ctx, next) {
    const credentials = ctx.req.raw.headers.get('Authorization');
    let token;
    if (credentials) {
      const parts = credentials.split(/\s+/);
      if (parts.length !== 2) {
        const errDescription = 'invalid credentials structure';
        throw new HTTPException(401, {
          message: errDescription,
          res: unauthorizedResponse({
            ctx,
            error: 'invalid_request',
            errDescription
          })
        });
      } else {
        token = parts[1];
      }
    } else if (options.cookie) {
      token = getCookie(ctx)[options.cookie];
    }
    if (!token) {
      const errDescription = 'no authorization included in request';
      throw new HTTPException(401, {
        message: errDescription,
        res: unauthorizedResponse({
          ctx,
          error: 'invalid_request',
          errDescription
        })
      });
    }
    let payload;
    let cause;
    try {
      payload = await Jwt.verify(token, options.secret, options.alg);
    } catch (e) {
      cause = e;
    }
    if (!payload) {
      throw new HTTPException(401, {
        message: 'Unauthorized',
        res: unauthorizedResponse({
          ctx,
          error: 'invalid_token',
          statusText: 'Unauthorized',
          errDescription: 'token verification failure'
        }),
        cause
      });
    }
    ctx.set('jwtPayload', payload);
    await next();
  };
};
function unauthorizedResponse(opts) {
  return new Response('Unauthorized', {
    status: 401,
    statusText: opts.statusText,
    headers: {
      'WWW-Authenticate': `Bearer realm="${opts.ctx.req.url}",error="${opts.error}",error_description="${opts.errDescription}"`
    }
  });
}
export const verify = Jwt.verify;
export const decode = Jwt.decode;
export const sign = Jwt.sign;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvand0L2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgQ29udGV4dCB9IGZyb20gJy4uLy4uL2NvbnRleHQudHMnXG5pbXBvcnQgeyBnZXRDb29raWUgfSBmcm9tICcuLi8uLi9oZWxwZXIvY29va2llL2luZGV4LnRzJ1xuaW1wb3J0IHsgSFRUUEV4Y2VwdGlvbiB9IGZyb20gJy4uLy4uL2h0dHAtZXhjZXB0aW9uLnRzJ1xuaW1wb3J0IHR5cGUgeyBNaWRkbGV3YXJlSGFuZGxlciB9IGZyb20gJy4uLy4uL3R5cGVzLnRzJ1xuaW1wb3J0IHsgSnd0IH0gZnJvbSAnLi4vLi4vdXRpbHMvand0L2luZGV4LnRzJ1xuaW1wb3J0ICcuLi8uLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHR5cGUgeyBTaWduYXR1cmVBbGdvcml0aG0gfSBmcm9tICcuLi8uLi91dGlscy9qd3QvandhLnRzJ1xuXG5kZWNsYXJlIG1vZHVsZSAnLi4vLi4vY29udGV4dC50cycge1xuICBpbnRlcmZhY2UgQ29udGV4dFZhcmlhYmxlTWFwIHtcbiAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgIGp3dFBheWxvYWQ6IGFueVxuICB9XG59XG5cbmV4cG9ydCBjb25zdCBqd3QgPSAob3B0aW9uczoge1xuICBzZWNyZXQ6IHN0cmluZ1xuICBjb29raWU/OiBzdHJpbmdcbiAgYWxnPzogU2lnbmF0dXJlQWxnb3JpdGhtXG59KTogTWlkZGxld2FyZUhhbmRsZXIgPT4ge1xuICBpZiAoIW9wdGlvbnMgfHwgIW9wdGlvbnMuc2VjcmV0KSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdKV1QgYXV0aCBtaWRkbGV3YXJlIHJlcXVpcmVzIG9wdGlvbnMgZm9yIFwic2VjcmV0JylcbiAgfVxuXG4gIGlmICghY3J5cHRvLnN1YnRsZSB8fCAhY3J5cHRvLnN1YnRsZS5pbXBvcnRLZXkpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ2BjcnlwdG8uc3VidGxlLmltcG9ydEtleWAgaXMgdW5kZWZpbmVkLiBKV1QgYXV0aCBtaWRkbGV3YXJlIHJlcXVpcmVzIGl0LicpXG4gIH1cblxuICByZXR1cm4gYXN5bmMgZnVuY3Rpb24gand0KGN0eCwgbmV4dCkge1xuICAgIGNvbnN0IGNyZWRlbnRpYWxzID0gY3R4LnJlcS5yYXcuaGVhZGVycy5nZXQoJ0F1dGhvcml6YXRpb24nKVxuICAgIGxldCB0b2tlblxuICAgIGlmIChjcmVkZW50aWFscykge1xuICAgICAgY29uc3QgcGFydHMgPSBjcmVkZW50aWFscy5zcGxpdCgvXFxzKy8pXG4gICAgICBpZiAocGFydHMubGVuZ3RoICE9PSAyKSB7XG4gICAgICAgIGNvbnN0IGVyckRlc2NyaXB0aW9uID0gJ2ludmFsaWQgY3JlZGVudGlhbHMgc3RydWN0dXJlJ1xuICAgICAgICB0aHJvdyBuZXcgSFRUUEV4Y2VwdGlvbig0MDEsIHtcbiAgICAgICAgICBtZXNzYWdlOiBlcnJEZXNjcmlwdGlvbixcbiAgICAgICAgICByZXM6IHVuYXV0aG9yaXplZFJlc3BvbnNlKHtcbiAgICAgICAgICAgIGN0eCxcbiAgICAgICAgICAgIGVycm9yOiAnaW52YWxpZF9yZXF1ZXN0JyxcbiAgICAgICAgICAgIGVyckRlc2NyaXB0aW9uLFxuICAgICAgICAgIH0pLFxuICAgICAgICB9KVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdG9rZW4gPSBwYXJ0c1sxXVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAob3B0aW9ucy5jb29raWUpIHtcbiAgICAgIHRva2VuID0gZ2V0Q29va2llKGN0eClbb3B0aW9ucy5jb29raWVdXG4gICAgfVxuXG4gICAgaWYgKCF0b2tlbikge1xuICAgICAgY29uc3QgZXJyRGVzY3JpcHRpb24gPSAnbm8gYXV0aG9yaXphdGlvbiBpbmNsdWRlZCBpbiByZXF1ZXN0J1xuICAgICAgdGhyb3cgbmV3IEhUVFBFeGNlcHRpb24oNDAxLCB7XG4gICAgICAgIG1lc3NhZ2U6IGVyckRlc2NyaXB0aW9uLFxuICAgICAgICByZXM6IHVuYXV0aG9yaXplZFJlc3BvbnNlKHtcbiAgICAgICAgICBjdHgsXG4gICAgICAgICAgZXJyb3I6ICdpbnZhbGlkX3JlcXVlc3QnLFxuICAgICAgICAgIGVyckRlc2NyaXB0aW9uLFxuICAgICAgICB9KSxcbiAgICAgIH0pXG4gICAgfVxuXG4gICAgbGV0IHBheWxvYWRcbiAgICBsZXQgY2F1c2VcbiAgICB0cnkge1xuICAgICAgcGF5bG9hZCA9IGF3YWl0IEp3dC52ZXJpZnkodG9rZW4sIG9wdGlvbnMuc2VjcmV0LCBvcHRpb25zLmFsZylcbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICBjYXVzZSA9IGVcbiAgICB9XG4gICAgaWYgKCFwYXlsb2FkKSB7XG4gICAgICB0aHJvdyBuZXcgSFRUUEV4Y2VwdGlvbig0MDEsIHtcbiAgICAgICAgbWVzc2FnZTogJ1VuYXV0aG9yaXplZCcsXG4gICAgICAgIHJlczogdW5hdXRob3JpemVkUmVzcG9uc2Uoe1xuICAgICAgICAgIGN0eCxcbiAgICAgICAgICBlcnJvcjogJ2ludmFsaWRfdG9rZW4nLFxuICAgICAgICAgIHN0YXR1c1RleHQ6ICdVbmF1dGhvcml6ZWQnLFxuICAgICAgICAgIGVyckRlc2NyaXB0aW9uOiAndG9rZW4gdmVyaWZpY2F0aW9uIGZhaWx1cmUnLFxuICAgICAgICB9KSxcbiAgICAgICAgY2F1c2UsXG4gICAgICB9KVxuICAgIH1cblxuICAgIGN0eC5zZXQoJ2p3dFBheWxvYWQnLCBwYXlsb2FkKVxuXG4gICAgYXdhaXQgbmV4dCgpXG4gIH1cbn1cblxuZnVuY3Rpb24gdW5hdXRob3JpemVkUmVzcG9uc2Uob3B0czoge1xuICBjdHg6IENvbnRleHRcbiAgZXJyb3I6IHN0cmluZ1xuICBlcnJEZXNjcmlwdGlvbjogc3RyaW5nXG4gIHN0YXR1c1RleHQ/OiBzdHJpbmdcbn0pIHtcbiAgcmV0dXJuIG5ldyBSZXNwb25zZSgnVW5hdXRob3JpemVkJywge1xuICAgIHN0YXR1czogNDAxLFxuICAgIHN0YXR1c1RleHQ6IG9wdHMuc3RhdHVzVGV4dCxcbiAgICBoZWFkZXJzOiB7XG4gICAgICAnV1dXLUF1dGhlbnRpY2F0ZSc6IGBCZWFyZXIgcmVhbG09XCIke29wdHMuY3R4LnJlcS51cmx9XCIsZXJyb3I9XCIke29wdHMuZXJyb3J9XCIsZXJyb3JfZGVzY3JpcHRpb249XCIke29wdHMuZXJyRGVzY3JpcHRpb259XCJgLFxuICAgIH0sXG4gIH0pXG59XG5cbmV4cG9ydCBjb25zdCB2ZXJpZnkgPSBKd3QudmVyaWZ5XG5leHBvcnQgY29uc3QgZGVjb2RlID0gSnd0LmRlY29kZVxuZXhwb3J0IGNvbnN0IHNpZ24gPSBKd3Quc2lnblxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUNBLFNBQVMsU0FBUyxRQUFRLCtCQUE4QjtBQUN4RCxTQUFTLGFBQWEsUUFBUSwwQkFBeUI7QUFFdkQsU0FBUyxHQUFHLFFBQVEsMkJBQTBCO0FBQzlDLE9BQU8sbUJBQWtCO0FBVXpCLE9BQU8sTUFBTSxNQUFNLENBQUM7RUFLbEIsSUFBSSxDQUFDLFdBQVcsQ0FBQyxRQUFRLE1BQU0sRUFBRTtJQUMvQixNQUFNLElBQUksTUFBTTtFQUNsQjtFQUVBLElBQUksQ0FBQyxPQUFPLE1BQU0sSUFBSSxDQUFDLE9BQU8sTUFBTSxDQUFDLFNBQVMsRUFBRTtJQUM5QyxNQUFNLElBQUksTUFBTTtFQUNsQjtFQUVBLE9BQU8sZUFBZSxJQUFJLEdBQUcsRUFBRSxJQUFJO0lBQ2pDLE1BQU0sY0FBYyxJQUFJLEdBQUcsQ0FBQyxHQUFHLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQztJQUM1QyxJQUFJO0lBQ0osSUFBSSxhQUFhO01BQ2YsTUFBTSxRQUFRLFlBQVksS0FBSyxDQUFDO01BQ2hDLElBQUksTUFBTSxNQUFNLEtBQUssR0FBRztRQUN0QixNQUFNLGlCQUFpQjtRQUN2QixNQUFNLElBQUksY0FBYyxLQUFLO1VBQzNCLFNBQVM7VUFDVCxLQUFLLHFCQUFxQjtZQUN4QjtZQUNBLE9BQU87WUFDUDtVQUNGO1FBQ0Y7TUFDRixPQUFPO1FBQ0wsUUFBUSxLQUFLLENBQUMsRUFBRTtNQUNsQjtJQUNGLE9BQU8sSUFBSSxRQUFRLE1BQU0sRUFBRTtNQUN6QixRQUFRLFVBQVUsSUFBSSxDQUFDLFFBQVEsTUFBTSxDQUFDO0lBQ3hDO0lBRUEsSUFBSSxDQUFDLE9BQU87TUFDVixNQUFNLGlCQUFpQjtNQUN2QixNQUFNLElBQUksY0FBYyxLQUFLO1FBQzNCLFNBQVM7UUFDVCxLQUFLLHFCQUFxQjtVQUN4QjtVQUNBLE9BQU87VUFDUDtRQUNGO01BQ0Y7SUFDRjtJQUVBLElBQUk7SUFDSixJQUFJO0lBQ0osSUFBSTtNQUNGLFVBQVUsTUFBTSxJQUFJLE1BQU0sQ0FBQyxPQUFPLFFBQVEsTUFBTSxFQUFFLFFBQVEsR0FBRztJQUMvRCxFQUFFLE9BQU8sR0FBRztNQUNWLFFBQVE7SUFDVjtJQUNBLElBQUksQ0FBQyxTQUFTO01BQ1osTUFBTSxJQUFJLGNBQWMsS0FBSztRQUMzQixTQUFTO1FBQ1QsS0FBSyxxQkFBcUI7VUFDeEI7VUFDQSxPQUFPO1VBQ1AsWUFBWTtVQUNaLGdCQUFnQjtRQUNsQjtRQUNBO01BQ0Y7SUFDRjtJQUVBLElBQUksR0FBRyxDQUFDLGNBQWM7SUFFdEIsTUFBTTtFQUNSO0FBQ0YsRUFBQztBQUVELFNBQVMscUJBQXFCLElBSzdCO0VBQ0MsT0FBTyxJQUFJLFNBQVMsZ0JBQWdCO0lBQ2xDLFFBQVE7SUFDUixZQUFZLEtBQUssVUFBVTtJQUMzQixTQUFTO01BQ1Asb0JBQW9CLENBQUMsY0FBYyxFQUFFLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsU0FBUyxFQUFFLEtBQUssS0FBSyxDQUFDLHFCQUFxQixFQUFFLEtBQUssY0FBYyxDQUFDLENBQUMsQ0FBQztJQUMzSDtFQUNGO0FBQ0Y7QUFFQSxPQUFPLE1BQU0sU0FBUyxJQUFJLE1BQU0sQ0FBQTtBQUNoQyxPQUFPLE1BQU0sU0FBUyxJQUFJLE1BQU0sQ0FBQTtBQUNoQyxPQUFPLE1BQU0sT0FBTyxJQUFJLElBQUksQ0FBQSJ9