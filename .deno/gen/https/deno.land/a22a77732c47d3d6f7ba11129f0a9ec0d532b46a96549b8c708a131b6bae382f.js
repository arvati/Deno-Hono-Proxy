import { HTTPException } from '../../http-exception.ts';
import { timingSafeEqual } from '../../utils/buffer.ts';
const TOKEN_STRINGS = '[A-Za-z0-9._~+/-]+=*';
const PREFIX = 'Bearer';
export const bearerAuth = (options)=>{
  if (!options.token) {
    throw new Error('bearer auth middleware requires options for "token"');
  }
  if (!options.realm) {
    options.realm = '';
  }
  if (!options.prefix) {
    options.prefix = PREFIX;
  }
  const realm = options.realm?.replace(/"/g, '\\"');
  return async (c, next)=>{
    const headerToken = c.req.headers.get('Authorization');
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
        const equal = await timingSafeEqual(options.token, match[1], options.hashFunction);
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2My4xLjYvbWlkZGxld2FyZS9iZWFyZXItYXV0aC9pbmRleC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBIVFRQRXhjZXB0aW9uIH0gZnJvbSAnLi4vLi4vaHR0cC1leGNlcHRpb24udHMnXG5pbXBvcnQgdHlwZSB7IE1pZGRsZXdhcmVIYW5kbGVyIH0gZnJvbSAnLi4vLi4vdHlwZXMudHMnXG5pbXBvcnQgeyB0aW1pbmdTYWZlRXF1YWwgfSBmcm9tICcuLi8uLi91dGlscy9idWZmZXIudHMnXG5cbmNvbnN0IFRPS0VOX1NUUklOR1MgPSAnW0EtWmEtejAtOS5ffisvLV0rPSonXG5jb25zdCBQUkVGSVggPSAnQmVhcmVyJ1xuXG5leHBvcnQgY29uc3QgYmVhcmVyQXV0aCA9IChvcHRpb25zOiB7XG4gIHRva2VuOiBzdHJpbmdcbiAgcmVhbG0/OiBzdHJpbmdcbiAgcHJlZml4Pzogc3RyaW5nXG4gIGhhc2hGdW5jdGlvbj86IEZ1bmN0aW9uXG59KTogTWlkZGxld2FyZUhhbmRsZXIgPT4ge1xuICBpZiAoIW9wdGlvbnMudG9rZW4pIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ2JlYXJlciBhdXRoIG1pZGRsZXdhcmUgcmVxdWlyZXMgb3B0aW9ucyBmb3IgXCJ0b2tlblwiJylcbiAgfVxuICBpZiAoIW9wdGlvbnMucmVhbG0pIHtcbiAgICBvcHRpb25zLnJlYWxtID0gJydcbiAgfVxuICBpZiAoIW9wdGlvbnMucHJlZml4KSB7XG4gICAgb3B0aW9ucy5wcmVmaXggPSBQUkVGSVhcbiAgfVxuXG4gIGNvbnN0IHJlYWxtID0gb3B0aW9ucy5yZWFsbT8ucmVwbGFjZSgvXCIvZywgJ1xcXFxcIicpXG5cbiAgcmV0dXJuIGFzeW5jIChjLCBuZXh0KSA9PiB7XG4gICAgY29uc3QgaGVhZGVyVG9rZW4gPSBjLnJlcS5oZWFkZXJzLmdldCgnQXV0aG9yaXphdGlvbicpXG5cbiAgICBpZiAoIWhlYWRlclRva2VuKSB7XG4gICAgICAvLyBObyBBdXRob3JpemF0aW9uIGhlYWRlclxuICAgICAgY29uc3QgcmVzID0gbmV3IFJlc3BvbnNlKCdVbmF1dGhvcml6ZWQnLCB7XG4gICAgICAgIHN0YXR1czogNDAxLFxuICAgICAgICBoZWFkZXJzOiB7XG4gICAgICAgICAgJ1dXVy1BdXRoZW50aWNhdGUnOiBgJHtvcHRpb25zLnByZWZpeH0gcmVhbG09XCJgICsgcmVhbG0gKyAnXCInLFxuICAgICAgICB9LFxuICAgICAgfSlcbiAgICAgIHRocm93IG5ldyBIVFRQRXhjZXB0aW9uKDQwMSwgeyByZXMgfSlcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgcmVnZXhwID0gbmV3IFJlZ0V4cCgnXicgKyBvcHRpb25zLnByZWZpeCArICcgKygnICsgVE9LRU5fU1RSSU5HUyArICcpICokJylcbiAgICAgIGNvbnN0IG1hdGNoID0gcmVnZXhwLmV4ZWMoaGVhZGVyVG9rZW4pXG4gICAgICBpZiAoIW1hdGNoKSB7XG4gICAgICAgIC8vIEludmFsaWQgUmVxdWVzdFxuICAgICAgICBjb25zdCByZXMgPSBuZXcgUmVzcG9uc2UoJ0JhZCBSZXF1ZXN0Jywge1xuICAgICAgICAgIHN0YXR1czogNDAwLFxuICAgICAgICAgIGhlYWRlcnM6IHtcbiAgICAgICAgICAgICdXV1ctQXV0aGVudGljYXRlJzogYCR7b3B0aW9ucy5wcmVmaXh9IGVycm9yPVwiaW52YWxpZF9yZXF1ZXN0XCJgLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0pXG4gICAgICAgIHRocm93IG5ldyBIVFRQRXhjZXB0aW9uKDQwMCwgeyByZXMgfSlcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGVxdWFsID0gYXdhaXQgdGltaW5nU2FmZUVxdWFsKG9wdGlvbnMudG9rZW4sIG1hdGNoWzFdLCBvcHRpb25zLmhhc2hGdW5jdGlvbilcbiAgICAgICAgaWYgKCFlcXVhbCkge1xuICAgICAgICAgIC8vIEludmFsaWQgVG9rZW5cbiAgICAgICAgICBjb25zdCByZXMgPSBuZXcgUmVzcG9uc2UoJ1VuYXV0aG9yaXplZCcsIHtcbiAgICAgICAgICAgIHN0YXR1czogNDAxLFxuICAgICAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgICAgICAnV1dXLUF1dGhlbnRpY2F0ZSc6IGAke29wdGlvbnMucHJlZml4fSBlcnJvcj1cImludmFsaWRfdG9rZW5cImAsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIH0pXG4gICAgICAgICAgdGhyb3cgbmV3IEhUVFBFeGNlcHRpb24oNDAxLCB7IHJlcyB9KVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGF3YWl0IG5leHQoKVxuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsU0FBUyxhQUFhLFFBQVEsMEJBQXlCO0FBRXZELFNBQVMsZUFBZSxRQUFRLHdCQUF1QjtBQUV2RCxNQUFNLGdCQUFnQjtBQUN0QixNQUFNLFNBQVM7QUFFZixPQUFPLE1BQU0sYUFBYSxDQUFDO0VBTXpCLElBQUksQ0FBQyxRQUFRLEtBQUssRUFBRTtJQUNsQixNQUFNLElBQUksTUFBTTtFQUNsQjtFQUNBLElBQUksQ0FBQyxRQUFRLEtBQUssRUFBRTtJQUNsQixRQUFRLEtBQUssR0FBRztFQUNsQjtFQUNBLElBQUksQ0FBQyxRQUFRLE1BQU0sRUFBRTtJQUNuQixRQUFRLE1BQU0sR0FBRztFQUNuQjtFQUVBLE1BQU0sUUFBUSxRQUFRLEtBQUssRUFBRSxRQUFRLE1BQU07RUFFM0MsT0FBTyxPQUFPLEdBQUc7SUFDZixNQUFNLGNBQWMsRUFBRSxHQUFHLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQztJQUV0QyxJQUFJLENBQUMsYUFBYTtNQUNoQiwwQkFBMEI7TUFDMUIsTUFBTSxNQUFNLElBQUksU0FBUyxnQkFBZ0I7UUFDdkMsUUFBUTtRQUNSLFNBQVM7VUFDUCxvQkFBb0IsQ0FBQyxFQUFFLFFBQVEsTUFBTSxDQUFDLFFBQVEsQ0FBQyxHQUFHLFFBQVE7UUFDNUQ7TUFDRjtNQUNBLE1BQU0sSUFBSSxjQUFjLEtBQUs7UUFBRTtNQUFJO0lBQ3JDLE9BQU87TUFDTCxNQUFNLFNBQVMsSUFBSSxPQUFPLE1BQU0sUUFBUSxNQUFNLEdBQUcsUUFBUSxnQkFBZ0I7TUFDekUsTUFBTSxRQUFRLE9BQU8sSUFBSSxDQUFDO01BQzFCLElBQUksQ0FBQyxPQUFPO1FBQ1Ysa0JBQWtCO1FBQ2xCLE1BQU0sTUFBTSxJQUFJLFNBQVMsZUFBZTtVQUN0QyxRQUFRO1VBQ1IsU0FBUztZQUNQLG9CQUFvQixDQUFDLEVBQUUsUUFBUSxNQUFNLENBQUMsd0JBQXdCLENBQUM7VUFDakU7UUFDRjtRQUNBLE1BQU0sSUFBSSxjQUFjLEtBQUs7VUFBRTtRQUFJO01BQ3JDLE9BQU87UUFDTCxNQUFNLFFBQVEsTUFBTSxnQkFBZ0IsUUFBUSxLQUFLLEVBQUUsS0FBSyxDQUFDLEVBQUUsRUFBRSxRQUFRLFlBQVk7UUFDakYsSUFBSSxDQUFDLE9BQU87VUFDVixnQkFBZ0I7VUFDaEIsTUFBTSxNQUFNLElBQUksU0FBUyxnQkFBZ0I7WUFDdkMsUUFBUTtZQUNSLFNBQVM7Y0FDUCxvQkFBb0IsQ0FBQyxFQUFFLFFBQVEsTUFBTSxDQUFDLHNCQUFzQixDQUFDO1lBQy9EO1VBQ0Y7VUFDQSxNQUFNLElBQUksY0FBYyxLQUFLO1lBQUU7VUFBSTtRQUNyQztNQUNGO0lBQ0Y7SUFDQSxNQUFNO0VBQ1I7QUFDRixFQUFDIn0=