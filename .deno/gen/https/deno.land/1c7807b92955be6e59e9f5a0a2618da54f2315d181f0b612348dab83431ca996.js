import { HTTPException } from '../../http-exception.ts';
import { timingSafeEqual } from '../../utils/buffer.ts';
const TOKEN_STRINGS = '[A-Za-z0-9._~+/-]+=*';
const PREFIX = 'Bearer';
const HEADER = 'Authorization';
export const bearerAuth = (options)=>{
  if (!('token' in options || 'verifyToken' in options)) {
    throw new Error('bearer auth middleware requires options for "token"');
  }
  if (!options.realm) {
    options.realm = '';
  }
  if (!options.prefix) {
    options.prefix = PREFIX;
  }
  const realm = options.realm?.replace(/"/g, '\\"');
  return async function bearerAuth(c, next) {
    const headerToken = c.req.header(options.headerName || HEADER);
    if (!headerToken) {
      // No Authorization header
      const res = new Response('Unauthorized', {
        status: 401,
        headers: {
          'WWW-Authenticate': `${options.prefix} realm="` + realm + '"'
        }
      });
      throw new HTTPException(401, {
        res
      });
    } else {
      const regexp = new RegExp('^' + options.prefix + ' +(' + TOKEN_STRINGS + ') *$');
      const match = regexp.exec(headerToken);
      if (!match) {
        // Invalid Request
        const res = new Response('Bad Request', {
          status: 400,
          headers: {
            'WWW-Authenticate': `${options.prefix} error="invalid_request"`
          }
        });
        throw new HTTPException(400, {
          res
        });
      } else {
        let equal = false;
        if ('verifyToken' in options) {
          equal = await options.verifyToken(match[1], c);
        } else if (typeof options.token === 'string') {
          equal = await timingSafeEqual(options.token, match[1], options.hashFunction);
        } else if (Array.isArray(options.token) && options.token.length > 0) {
          for (const token of options.token){
            if (await timingSafeEqual(token, match[1], options.hashFunction)) {
              equal = true;
              break;
            }
          }
        }
        if (!equal) {
          // Invalid Token
          const res = new Response('Unauthorized', {
            status: 401,
            headers: {
              'WWW-Authenticate': `${options.prefix} error="invalid_token"`
            }
          });
          throw new HTTPException(401, {
            res
          });
        }
      }
    }
    await next();
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvYmVhcmVyLWF1dGgvaW5kZXgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBDb250ZXh0IH0gZnJvbSAnLi4vLi4vY29udGV4dC50cydcbmltcG9ydCB7IEhUVFBFeGNlcHRpb24gfSBmcm9tICcuLi8uLi9odHRwLWV4Y2VwdGlvbi50cydcbmltcG9ydCB0eXBlIHsgTWlkZGxld2FyZUhhbmRsZXIgfSBmcm9tICcuLi8uLi90eXBlcy50cydcbmltcG9ydCB7IHRpbWluZ1NhZmVFcXVhbCB9IGZyb20gJy4uLy4uL3V0aWxzL2J1ZmZlci50cydcblxuY29uc3QgVE9LRU5fU1RSSU5HUyA9ICdbQS1aYS16MC05Ll9+Ky8tXSs9KidcbmNvbnN0IFBSRUZJWCA9ICdCZWFyZXInXG5jb25zdCBIRUFERVIgPSAnQXV0aG9yaXphdGlvbidcblxudHlwZSBCZWFyZXJBdXRoT3B0aW9ucyA9XG4gIHwge1xuICAgICAgdG9rZW46IHN0cmluZyB8IHN0cmluZ1tdXG4gICAgICByZWFsbT86IHN0cmluZ1xuICAgICAgcHJlZml4Pzogc3RyaW5nXG4gICAgICBoZWFkZXJOYW1lPzogc3RyaW5nXG4gICAgICBoYXNoRnVuY3Rpb24/OiBGdW5jdGlvblxuICAgIH1cbiAgfCB7XG4gICAgICByZWFsbT86IHN0cmluZ1xuICAgICAgcHJlZml4Pzogc3RyaW5nXG4gICAgICBoZWFkZXJOYW1lPzogc3RyaW5nXG4gICAgICB2ZXJpZnlUb2tlbjogKHRva2VuOiBzdHJpbmcsIGM6IENvbnRleHQpID0+IGJvb2xlYW4gfCBQcm9taXNlPGJvb2xlYW4+XG4gICAgICBoYXNoRnVuY3Rpb24/OiBGdW5jdGlvblxuICAgIH1cblxuZXhwb3J0IGNvbnN0IGJlYXJlckF1dGggPSAob3B0aW9uczogQmVhcmVyQXV0aE9wdGlvbnMpOiBNaWRkbGV3YXJlSGFuZGxlciA9PiB7XG4gIGlmICghKCd0b2tlbicgaW4gb3B0aW9ucyB8fCAndmVyaWZ5VG9rZW4nIGluIG9wdGlvbnMpKSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdiZWFyZXIgYXV0aCBtaWRkbGV3YXJlIHJlcXVpcmVzIG9wdGlvbnMgZm9yIFwidG9rZW5cIicpXG4gIH1cbiAgaWYgKCFvcHRpb25zLnJlYWxtKSB7XG4gICAgb3B0aW9ucy5yZWFsbSA9ICcnXG4gIH1cbiAgaWYgKCFvcHRpb25zLnByZWZpeCkge1xuICAgIG9wdGlvbnMucHJlZml4ID0gUFJFRklYXG4gIH1cblxuICBjb25zdCByZWFsbSA9IG9wdGlvbnMucmVhbG0/LnJlcGxhY2UoL1wiL2csICdcXFxcXCInKVxuXG4gIHJldHVybiBhc3luYyBmdW5jdGlvbiBiZWFyZXJBdXRoKGMsIG5leHQpIHtcbiAgICBjb25zdCBoZWFkZXJUb2tlbiA9IGMucmVxLmhlYWRlcihvcHRpb25zLmhlYWRlck5hbWUgfHwgSEVBREVSKVxuXG4gICAgaWYgKCFoZWFkZXJUb2tlbikge1xuICAgICAgLy8gTm8gQXV0aG9yaXphdGlvbiBoZWFkZXJcbiAgICAgIGNvbnN0IHJlcyA9IG5ldyBSZXNwb25zZSgnVW5hdXRob3JpemVkJywge1xuICAgICAgICBzdGF0dXM6IDQwMSxcbiAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgICdXV1ctQXV0aGVudGljYXRlJzogYCR7b3B0aW9ucy5wcmVmaXh9IHJlYWxtPVwiYCArIHJlYWxtICsgJ1wiJyxcbiAgICAgICAgfSxcbiAgICAgIH0pXG4gICAgICB0aHJvdyBuZXcgSFRUUEV4Y2VwdGlvbig0MDEsIHsgcmVzIH0pXG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHJlZ2V4cCA9IG5ldyBSZWdFeHAoJ14nICsgb3B0aW9ucy5wcmVmaXggKyAnICsoJyArIFRPS0VOX1NUUklOR1MgKyAnKSAqJCcpXG4gICAgICBjb25zdCBtYXRjaCA9IHJlZ2V4cC5leGVjKGhlYWRlclRva2VuKVxuICAgICAgaWYgKCFtYXRjaCkge1xuICAgICAgICAvLyBJbnZhbGlkIFJlcXVlc3RcbiAgICAgICAgY29uc3QgcmVzID0gbmV3IFJlc3BvbnNlKCdCYWQgUmVxdWVzdCcsIHtcbiAgICAgICAgICBzdGF0dXM6IDQwMCxcbiAgICAgICAgICBoZWFkZXJzOiB7XG4gICAgICAgICAgICAnV1dXLUF1dGhlbnRpY2F0ZSc6IGAke29wdGlvbnMucHJlZml4fSBlcnJvcj1cImludmFsaWRfcmVxdWVzdFwiYCxcbiAgICAgICAgICB9LFxuICAgICAgICB9KVxuICAgICAgICB0aHJvdyBuZXcgSFRUUEV4Y2VwdGlvbig0MDAsIHsgcmVzIH0pXG4gICAgICB9IGVsc2Uge1xuICAgICAgICBsZXQgZXF1YWwgPSBmYWxzZVxuICAgICAgICBpZiAoJ3ZlcmlmeVRva2VuJyBpbiBvcHRpb25zKSB7XG4gICAgICAgICAgZXF1YWwgPSBhd2FpdCBvcHRpb25zLnZlcmlmeVRva2VuKG1hdGNoWzFdLCBjKVxuICAgICAgICB9IGVsc2UgaWYgKHR5cGVvZiBvcHRpb25zLnRva2VuID09PSAnc3RyaW5nJykge1xuICAgICAgICAgIGVxdWFsID0gYXdhaXQgdGltaW5nU2FmZUVxdWFsKG9wdGlvbnMudG9rZW4sIG1hdGNoWzFdLCBvcHRpb25zLmhhc2hGdW5jdGlvbilcbiAgICAgICAgfSBlbHNlIGlmIChBcnJheS5pc0FycmF5KG9wdGlvbnMudG9rZW4pICYmIG9wdGlvbnMudG9rZW4ubGVuZ3RoID4gMCkge1xuICAgICAgICAgIGZvciAoY29uc3QgdG9rZW4gb2Ygb3B0aW9ucy50b2tlbikge1xuICAgICAgICAgICAgaWYgKGF3YWl0IHRpbWluZ1NhZmVFcXVhbCh0b2tlbiwgbWF0Y2hbMV0sIG9wdGlvbnMuaGFzaEZ1bmN0aW9uKSkge1xuICAgICAgICAgICAgICBlcXVhbCA9IHRydWVcbiAgICAgICAgICAgICAgYnJlYWtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCFlcXVhbCkge1xuICAgICAgICAgIC8vIEludmFsaWQgVG9rZW5cbiAgICAgICAgICBjb25zdCByZXMgPSBuZXcgUmVzcG9uc2UoJ1VuYXV0aG9yaXplZCcsIHtcbiAgICAgICAgICAgIHN0YXR1czogNDAxLFxuICAgICAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgICAgICAnV1dXLUF1dGhlbnRpY2F0ZSc6IGAke29wdGlvbnMucHJlZml4fSBlcnJvcj1cImludmFsaWRfdG9rZW5cImAsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIH0pXG4gICAgICAgICAgdGhyb3cgbmV3IEhUVFBFeGNlcHRpb24oNDAxLCB7IHJlcyB9KVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGF3YWl0IG5leHQoKVxuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQ0EsU0FBUyxhQUFhLFFBQVEsMEJBQXlCO0FBRXZELFNBQVMsZUFBZSxRQUFRLHdCQUF1QjtBQUV2RCxNQUFNLGdCQUFnQjtBQUN0QixNQUFNLFNBQVM7QUFDZixNQUFNLFNBQVM7QUFrQmYsT0FBTyxNQUFNLGFBQWEsQ0FBQztFQUN6QixJQUFJLENBQUMsQ0FBQyxXQUFXLFdBQVcsaUJBQWlCLE9BQU8sR0FBRztJQUNyRCxNQUFNLElBQUksTUFBTTtFQUNsQjtFQUNBLElBQUksQ0FBQyxRQUFRLEtBQUssRUFBRTtJQUNsQixRQUFRLEtBQUssR0FBRztFQUNsQjtFQUNBLElBQUksQ0FBQyxRQUFRLE1BQU0sRUFBRTtJQUNuQixRQUFRLE1BQU0sR0FBRztFQUNuQjtFQUVBLE1BQU0sUUFBUSxRQUFRLEtBQUssRUFBRSxRQUFRLE1BQU07RUFFM0MsT0FBTyxlQUFlLFdBQVcsQ0FBQyxFQUFFLElBQUk7SUFDdEMsTUFBTSxjQUFjLEVBQUUsR0FBRyxDQUFDLE1BQU0sQ0FBQyxRQUFRLFVBQVUsSUFBSTtJQUV2RCxJQUFJLENBQUMsYUFBYTtNQUNoQiwwQkFBMEI7TUFDMUIsTUFBTSxNQUFNLElBQUksU0FBUyxnQkFBZ0I7UUFDdkMsUUFBUTtRQUNSLFNBQVM7VUFDUCxvQkFBb0IsQ0FBQyxFQUFFLFFBQVEsTUFBTSxDQUFDLFFBQVEsQ0FBQyxHQUFHLFFBQVE7UUFDNUQ7TUFDRjtNQUNBLE1BQU0sSUFBSSxjQUFjLEtBQUs7UUFBRTtNQUFJO0lBQ3JDLE9BQU87TUFDTCxNQUFNLFNBQVMsSUFBSSxPQUFPLE1BQU0sUUFBUSxNQUFNLEdBQUcsUUFBUSxnQkFBZ0I7TUFDekUsTUFBTSxRQUFRLE9BQU8sSUFBSSxDQUFDO01BQzFCLElBQUksQ0FBQyxPQUFPO1FBQ1Ysa0JBQWtCO1FBQ2xCLE1BQU0sTUFBTSxJQUFJLFNBQVMsZUFBZTtVQUN0QyxRQUFRO1VBQ1IsU0FBUztZQUNQLG9CQUFvQixDQUFDLEVBQUUsUUFBUSxNQUFNLENBQUMsd0JBQXdCLENBQUM7VUFDakU7UUFDRjtRQUNBLE1BQU0sSUFBSSxjQUFjLEtBQUs7VUFBRTtRQUFJO01BQ3JDLE9BQU87UUFDTCxJQUFJLFFBQVE7UUFDWixJQUFJLGlCQUFpQixTQUFTO1VBQzVCLFFBQVEsTUFBTSxRQUFRLFdBQVcsQ0FBQyxLQUFLLENBQUMsRUFBRSxFQUFFO1FBQzlDLE9BQU8sSUFBSSxPQUFPLFFBQVEsS0FBSyxLQUFLLFVBQVU7VUFDNUMsUUFBUSxNQUFNLGdCQUFnQixRQUFRLEtBQUssRUFBRSxLQUFLLENBQUMsRUFBRSxFQUFFLFFBQVEsWUFBWTtRQUM3RSxPQUFPLElBQUksTUFBTSxPQUFPLENBQUMsUUFBUSxLQUFLLEtBQUssUUFBUSxLQUFLLENBQUMsTUFBTSxHQUFHLEdBQUc7VUFDbkUsS0FBSyxNQUFNLFNBQVMsUUFBUSxLQUFLLENBQUU7WUFDakMsSUFBSSxNQUFNLGdCQUFnQixPQUFPLEtBQUssQ0FBQyxFQUFFLEVBQUUsUUFBUSxZQUFZLEdBQUc7Y0FDaEUsUUFBUTtjQUNSO1lBQ0Y7VUFDRjtRQUNGO1FBQ0EsSUFBSSxDQUFDLE9BQU87VUFDVixnQkFBZ0I7VUFDaEIsTUFBTSxNQUFNLElBQUksU0FBUyxnQkFBZ0I7WUFDdkMsUUFBUTtZQUNSLFNBQVM7Y0FDUCxvQkFBb0IsQ0FBQyxFQUFFLFFBQVEsTUFBTSxDQUFDLHNCQUFzQixDQUFDO1lBQy9EO1VBQ0Y7VUFDQSxNQUFNLElBQUksY0FBYyxLQUFLO1lBQUU7VUFBSTtRQUNyQztNQUNGO0lBQ0Y7SUFDQSxNQUFNO0VBQ1I7QUFDRixFQUFDIn0=