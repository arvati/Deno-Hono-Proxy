import { getCookie } from '../../helper/cookie/index.ts';
import { HTTPException } from '../../http-exception.ts';
import { Jwt } from '../../utils/jwt/index.ts';
import '../../context.ts';
export const jwt = (options)=>{
  if (!options) {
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
        throw new HTTPException(401, {
          res: unauthorizedResponse({
            ctx,
            error: 'invalid_request',
            errDescription: 'invalid credentials structure'
          })
        });
      } else {
        token = parts[1];
      }
    } else if (options.cookie) {
      token = getCookie(ctx)[options.cookie];
    }
    if (!token) {
      throw new HTTPException(401, {
        res: unauthorizedResponse({
          ctx,
          error: 'invalid_request',
          errDescription: 'no authorization included in request'
        })
      });
    }
    let payload;
    let msg = '';
    try {
      payload = await Jwt.verify(token, options.secret, options.alg);
    } catch (e) {
      msg = `${e}`;
    }
    if (!payload) {
      throw new HTTPException(401, {
        res: unauthorizedResponse({
          ctx,
          error: 'invalid_token',
          statusText: msg,
          errDescription: 'token verification failure'
        })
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvbWlkZGxld2FyZS9qd3QvaW5kZXgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBDb250ZXh0IH0gZnJvbSAnLi4vLi4vY29udGV4dC50cydcbmltcG9ydCB7IGdldENvb2tpZSB9IGZyb20gJy4uLy4uL2hlbHBlci9jb29raWUvaW5kZXgudHMnXG5pbXBvcnQgeyBIVFRQRXhjZXB0aW9uIH0gZnJvbSAnLi4vLi4vaHR0cC1leGNlcHRpb24udHMnXG5pbXBvcnQgdHlwZSB7IE1pZGRsZXdhcmVIYW5kbGVyIH0gZnJvbSAnLi4vLi4vdHlwZXMudHMnXG5pbXBvcnQgeyBKd3QgfSBmcm9tICcuLi8uLi91dGlscy9qd3QvaW5kZXgudHMnXG5pbXBvcnQgdHlwZSB7IEFsZ29yaXRobVR5cGVzIH0gZnJvbSAnLi4vLi4vdXRpbHMvand0L3R5cGVzLnRzJ1xuaW1wb3J0ICcuLi8uLi9jb250ZXh0LnRzJ1xuXG5kZWNsYXJlIG1vZHVsZSAnLi4vLi4vY29udGV4dC50cycge1xuICBpbnRlcmZhY2UgQ29udGV4dFZhcmlhYmxlTWFwIHtcbiAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgIGp3dFBheWxvYWQ6IGFueVxuICB9XG59XG5cbmV4cG9ydCBjb25zdCBqd3QgPSAob3B0aW9uczoge1xuICBzZWNyZXQ6IHN0cmluZ1xuICBjb29raWU/OiBzdHJpbmdcbiAgYWxnPzogc3RyaW5nXG59KTogTWlkZGxld2FyZUhhbmRsZXIgPT4ge1xuICBpZiAoIW9wdGlvbnMpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ0pXVCBhdXRoIG1pZGRsZXdhcmUgcmVxdWlyZXMgb3B0aW9ucyBmb3IgXCJzZWNyZXQnKVxuICB9XG5cbiAgaWYgKCFjcnlwdG8uc3VidGxlIHx8ICFjcnlwdG8uc3VidGxlLmltcG9ydEtleSkge1xuICAgIHRocm93IG5ldyBFcnJvcignYGNyeXB0by5zdWJ0bGUuaW1wb3J0S2V5YCBpcyB1bmRlZmluZWQuIEpXVCBhdXRoIG1pZGRsZXdhcmUgcmVxdWlyZXMgaXQuJylcbiAgfVxuXG4gIHJldHVybiBhc3luYyBmdW5jdGlvbiBqd3QoY3R4LCBuZXh0KSB7XG4gICAgY29uc3QgY3JlZGVudGlhbHMgPSBjdHgucmVxLnJhdy5oZWFkZXJzLmdldCgnQXV0aG9yaXphdGlvbicpXG4gICAgbGV0IHRva2VuXG4gICAgaWYgKGNyZWRlbnRpYWxzKSB7XG4gICAgICBjb25zdCBwYXJ0cyA9IGNyZWRlbnRpYWxzLnNwbGl0KC9cXHMrLylcbiAgICAgIGlmIChwYXJ0cy5sZW5ndGggIT09IDIpIHtcbiAgICAgICAgdGhyb3cgbmV3IEhUVFBFeGNlcHRpb24oNDAxLCB7XG4gICAgICAgICAgcmVzOiB1bmF1dGhvcml6ZWRSZXNwb25zZSh7XG4gICAgICAgICAgICBjdHgsXG4gICAgICAgICAgICBlcnJvcjogJ2ludmFsaWRfcmVxdWVzdCcsXG4gICAgICAgICAgICBlcnJEZXNjcmlwdGlvbjogJ2ludmFsaWQgY3JlZGVudGlhbHMgc3RydWN0dXJlJyxcbiAgICAgICAgICB9KSxcbiAgICAgICAgfSlcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRva2VuID0gcGFydHNbMV1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKG9wdGlvbnMuY29va2llKSB7XG4gICAgICB0b2tlbiA9IGdldENvb2tpZShjdHgpW29wdGlvbnMuY29va2llXVxuICAgIH1cblxuICAgIGlmICghdG9rZW4pIHtcbiAgICAgIHRocm93IG5ldyBIVFRQRXhjZXB0aW9uKDQwMSwge1xuICAgICAgICByZXM6IHVuYXV0aG9yaXplZFJlc3BvbnNlKHtcbiAgICAgICAgICBjdHgsXG4gICAgICAgICAgZXJyb3I6ICdpbnZhbGlkX3JlcXVlc3QnLFxuICAgICAgICAgIGVyckRlc2NyaXB0aW9uOiAnbm8gYXV0aG9yaXphdGlvbiBpbmNsdWRlZCBpbiByZXF1ZXN0JyxcbiAgICAgICAgfSksXG4gICAgICB9KVxuICAgIH1cblxuICAgIGxldCBwYXlsb2FkXG4gICAgbGV0IG1zZyA9ICcnXG4gICAgdHJ5IHtcbiAgICAgIHBheWxvYWQgPSBhd2FpdCBKd3QudmVyaWZ5KHRva2VuLCBvcHRpb25zLnNlY3JldCwgb3B0aW9ucy5hbGcgYXMgQWxnb3JpdGhtVHlwZXMpXG4gICAgfSBjYXRjaCAoZSkge1xuICAgICAgbXNnID0gYCR7ZX1gXG4gICAgfVxuICAgIGlmICghcGF5bG9hZCkge1xuICAgICAgdGhyb3cgbmV3IEhUVFBFeGNlcHRpb24oNDAxLCB7XG4gICAgICAgIHJlczogdW5hdXRob3JpemVkUmVzcG9uc2Uoe1xuICAgICAgICAgIGN0eCxcbiAgICAgICAgICBlcnJvcjogJ2ludmFsaWRfdG9rZW4nLFxuICAgICAgICAgIHN0YXR1c1RleHQ6IG1zZyxcbiAgICAgICAgICBlcnJEZXNjcmlwdGlvbjogJ3Rva2VuIHZlcmlmaWNhdGlvbiBmYWlsdXJlJyxcbiAgICAgICAgfSksXG4gICAgICB9KVxuICAgIH1cblxuICAgIGN0eC5zZXQoJ2p3dFBheWxvYWQnLCBwYXlsb2FkKVxuXG4gICAgYXdhaXQgbmV4dCgpXG4gIH1cbn1cblxuZnVuY3Rpb24gdW5hdXRob3JpemVkUmVzcG9uc2Uob3B0czoge1xuICBjdHg6IENvbnRleHRcbiAgZXJyb3I6IHN0cmluZ1xuICBlcnJEZXNjcmlwdGlvbjogc3RyaW5nXG4gIHN0YXR1c1RleHQ/OiBzdHJpbmdcbn0pIHtcbiAgcmV0dXJuIG5ldyBSZXNwb25zZSgnVW5hdXRob3JpemVkJywge1xuICAgIHN0YXR1czogNDAxLFxuICAgIHN0YXR1c1RleHQ6IG9wdHMuc3RhdHVzVGV4dCxcbiAgICBoZWFkZXJzOiB7XG4gICAgICAnV1dXLUF1dGhlbnRpY2F0ZSc6IGBCZWFyZXIgcmVhbG09XCIke29wdHMuY3R4LnJlcS51cmx9XCIsZXJyb3I9XCIke29wdHMuZXJyb3J9XCIsZXJyb3JfZGVzY3JpcHRpb249XCIke29wdHMuZXJyRGVzY3JpcHRpb259XCJgLFxuICAgIH0sXG4gIH0pXG59XG5cbmV4cG9ydCBjb25zdCB2ZXJpZnkgPSBKd3QudmVyaWZ5XG5leHBvcnQgY29uc3QgZGVjb2RlID0gSnd0LmRlY29kZVxuZXhwb3J0IGNvbnN0IHNpZ24gPSBKd3Quc2lnblxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUNBLFNBQVMsU0FBUyxRQUFRLCtCQUE4QjtBQUN4RCxTQUFTLGFBQWEsUUFBUSwwQkFBeUI7QUFFdkQsU0FBUyxHQUFHLFFBQVEsMkJBQTBCO0FBRTlDLE9BQU8sbUJBQWtCO0FBU3pCLE9BQU8sTUFBTSxNQUFNLENBQUM7RUFLbEIsSUFBSSxDQUFDLFNBQVM7SUFDWixNQUFNLElBQUksTUFBTTtFQUNsQjtFQUVBLElBQUksQ0FBQyxPQUFPLE1BQU0sSUFBSSxDQUFDLE9BQU8sTUFBTSxDQUFDLFNBQVMsRUFBRTtJQUM5QyxNQUFNLElBQUksTUFBTTtFQUNsQjtFQUVBLE9BQU8sZUFBZSxJQUFJLEdBQUcsRUFBRSxJQUFJO0lBQ2pDLE1BQU0sY0FBYyxJQUFJLEdBQUcsQ0FBQyxHQUFHLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQztJQUM1QyxJQUFJO0lBQ0osSUFBSSxhQUFhO01BQ2YsTUFBTSxRQUFRLFlBQVksS0FBSyxDQUFDO01BQ2hDLElBQUksTUFBTSxNQUFNLEtBQUssR0FBRztRQUN0QixNQUFNLElBQUksY0FBYyxLQUFLO1VBQzNCLEtBQUsscUJBQXFCO1lBQ3hCO1lBQ0EsT0FBTztZQUNQLGdCQUFnQjtVQUNsQjtRQUNGO01BQ0YsT0FBTztRQUNMLFFBQVEsS0FBSyxDQUFDLEVBQUU7TUFDbEI7SUFDRixPQUFPLElBQUksUUFBUSxNQUFNLEVBQUU7TUFDekIsUUFBUSxVQUFVLElBQUksQ0FBQyxRQUFRLE1BQU0sQ0FBQztJQUN4QztJQUVBLElBQUksQ0FBQyxPQUFPO01BQ1YsTUFBTSxJQUFJLGNBQWMsS0FBSztRQUMzQixLQUFLLHFCQUFxQjtVQUN4QjtVQUNBLE9BQU87VUFDUCxnQkFBZ0I7UUFDbEI7TUFDRjtJQUNGO0lBRUEsSUFBSTtJQUNKLElBQUksTUFBTTtJQUNWLElBQUk7TUFDRixVQUFVLE1BQU0sSUFBSSxNQUFNLENBQUMsT0FBTyxRQUFRLE1BQU0sRUFBRSxRQUFRLEdBQUc7SUFDL0QsRUFBRSxPQUFPLEdBQUc7TUFDVixNQUFNLENBQUMsRUFBRSxFQUFFLENBQUM7SUFDZDtJQUNBLElBQUksQ0FBQyxTQUFTO01BQ1osTUFBTSxJQUFJLGNBQWMsS0FBSztRQUMzQixLQUFLLHFCQUFxQjtVQUN4QjtVQUNBLE9BQU87VUFDUCxZQUFZO1VBQ1osZ0JBQWdCO1FBQ2xCO01BQ0Y7SUFDRjtJQUVBLElBQUksR0FBRyxDQUFDLGNBQWM7SUFFdEIsTUFBTTtFQUNSO0FBQ0YsRUFBQztBQUVELFNBQVMscUJBQXFCLElBSzdCO0VBQ0MsT0FBTyxJQUFJLFNBQVMsZ0JBQWdCO0lBQ2xDLFFBQVE7SUFDUixZQUFZLEtBQUssVUFBVTtJQUMzQixTQUFTO01BQ1Asb0JBQW9CLENBQUMsY0FBYyxFQUFFLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQyxHQUFHLENBQUMsU0FBUyxFQUFFLEtBQUssS0FBSyxDQUFDLHFCQUFxQixFQUFFLEtBQUssY0FBYyxDQUFDLENBQUMsQ0FBQztJQUMzSDtFQUNGO0FBQ0Y7QUFFQSxPQUFPLE1BQU0sU0FBUyxJQUFJLE1BQU0sQ0FBQTtBQUNoQyxPQUFPLE1BQU0sU0FBUyxJQUFJLE1BQU0sQ0FBQTtBQUNoQyxPQUFPLE1BQU0sT0FBTyxJQUFJLElBQUksQ0FBQSJ9