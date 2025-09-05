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
  return async function bearerAuth(c, next) {
    const headerToken = c.req.header('Authorization');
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
        if (typeof options.token === 'string') {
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvbWlkZGxld2FyZS9iZWFyZXItYXV0aC9pbmRleC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBIVFRQRXhjZXB0aW9uIH0gZnJvbSAnLi4vLi4vaHR0cC1leGNlcHRpb24udHMnXG5pbXBvcnQgdHlwZSB7IE1pZGRsZXdhcmVIYW5kbGVyIH0gZnJvbSAnLi4vLi4vdHlwZXMudHMnXG5pbXBvcnQgeyB0aW1pbmdTYWZlRXF1YWwgfSBmcm9tICcuLi8uLi91dGlscy9idWZmZXIudHMnXG5cbmNvbnN0IFRPS0VOX1NUUklOR1MgPSAnW0EtWmEtejAtOS5ffisvLV0rPSonXG5jb25zdCBQUkVGSVggPSAnQmVhcmVyJ1xuXG5leHBvcnQgY29uc3QgYmVhcmVyQXV0aCA9IChvcHRpb25zOiB7XG4gIHRva2VuOiBzdHJpbmcgfCBzdHJpbmdbXVxuICByZWFsbT86IHN0cmluZ1xuICBwcmVmaXg/OiBzdHJpbmdcbiAgaGFzaEZ1bmN0aW9uPzogRnVuY3Rpb25cbn0pOiBNaWRkbGV3YXJlSGFuZGxlciA9PiB7XG4gIGlmICghb3B0aW9ucy50b2tlbikge1xuICAgIHRocm93IG5ldyBFcnJvcignYmVhcmVyIGF1dGggbWlkZGxld2FyZSByZXF1aXJlcyBvcHRpb25zIGZvciBcInRva2VuXCInKVxuICB9XG4gIGlmICghb3B0aW9ucy5yZWFsbSkge1xuICAgIG9wdGlvbnMucmVhbG0gPSAnJ1xuICB9XG4gIGlmICghb3B0aW9ucy5wcmVmaXgpIHtcbiAgICBvcHRpb25zLnByZWZpeCA9IFBSRUZJWFxuICB9XG5cbiAgY29uc3QgcmVhbG0gPSBvcHRpb25zLnJlYWxtPy5yZXBsYWNlKC9cIi9nLCAnXFxcXFwiJylcblxuICByZXR1cm4gYXN5bmMgZnVuY3Rpb24gYmVhcmVyQXV0aChjLCBuZXh0KSB7XG4gICAgY29uc3QgaGVhZGVyVG9rZW4gPSBjLnJlcS5oZWFkZXIoJ0F1dGhvcml6YXRpb24nKVxuXG4gICAgaWYgKCFoZWFkZXJUb2tlbikge1xuICAgICAgLy8gTm8gQXV0aG9yaXphdGlvbiBoZWFkZXJcbiAgICAgIGNvbnN0IHJlcyA9IG5ldyBSZXNwb25zZSgnVW5hdXRob3JpemVkJywge1xuICAgICAgICBzdGF0dXM6IDQwMSxcbiAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgICdXV1ctQXV0aGVudGljYXRlJzogYCR7b3B0aW9ucy5wcmVmaXh9IHJlYWxtPVwiYCArIHJlYWxtICsgJ1wiJyxcbiAgICAgICAgfSxcbiAgICAgIH0pXG4gICAgICB0aHJvdyBuZXcgSFRUUEV4Y2VwdGlvbig0MDEsIHsgcmVzIH0pXG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHJlZ2V4cCA9IG5ldyBSZWdFeHAoJ14nICsgb3B0aW9ucy5wcmVmaXggKyAnICsoJyArIFRPS0VOX1NUUklOR1MgKyAnKSAqJCcpXG4gICAgICBjb25zdCBtYXRjaCA9IHJlZ2V4cC5leGVjKGhlYWRlclRva2VuKVxuICAgICAgaWYgKCFtYXRjaCkge1xuICAgICAgICAvLyBJbnZhbGlkIFJlcXVlc3RcbiAgICAgICAgY29uc3QgcmVzID0gbmV3IFJlc3BvbnNlKCdCYWQgUmVxdWVzdCcsIHtcbiAgICAgICAgICBzdGF0dXM6IDQwMCxcbiAgICAgICAgICBoZWFkZXJzOiB7XG4gICAgICAgICAgICAnV1dXLUF1dGhlbnRpY2F0ZSc6IGAke29wdGlvbnMucHJlZml4fSBlcnJvcj1cImludmFsaWRfcmVxdWVzdFwiYCxcbiAgICAgICAgICB9LFxuICAgICAgICB9KVxuICAgICAgICB0aHJvdyBuZXcgSFRUUEV4Y2VwdGlvbig0MDAsIHsgcmVzIH0pXG4gICAgICB9IGVsc2Uge1xuICAgICAgICBsZXQgZXF1YWwgPSBmYWxzZVxuICAgICAgICBpZiAodHlwZW9mIG9wdGlvbnMudG9rZW4gPT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgZXF1YWwgPSBhd2FpdCB0aW1pbmdTYWZlRXF1YWwob3B0aW9ucy50b2tlbiwgbWF0Y2hbMV0sIG9wdGlvbnMuaGFzaEZ1bmN0aW9uKVxuICAgICAgICB9IGVsc2UgaWYgKEFycmF5LmlzQXJyYXkob3B0aW9ucy50b2tlbikgJiYgb3B0aW9ucy50b2tlbi5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgZm9yIChjb25zdCB0b2tlbiBvZiBvcHRpb25zLnRva2VuKSB7XG4gICAgICAgICAgICBpZiAoYXdhaXQgdGltaW5nU2FmZUVxdWFsKHRva2VuLCBtYXRjaFsxXSwgb3B0aW9ucy5oYXNoRnVuY3Rpb24pKSB7XG4gICAgICAgICAgICAgIGVxdWFsID0gdHJ1ZVxuICAgICAgICAgICAgICBicmVha1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAoIWVxdWFsKSB7XG4gICAgICAgICAgLy8gSW52YWxpZCBUb2tlblxuICAgICAgICAgIGNvbnN0IHJlcyA9IG5ldyBSZXNwb25zZSgnVW5hdXRob3JpemVkJywge1xuICAgICAgICAgICAgc3RhdHVzOiA0MDEsXG4gICAgICAgICAgICBoZWFkZXJzOiB7XG4gICAgICAgICAgICAgICdXV1ctQXV0aGVudGljYXRlJzogYCR7b3B0aW9ucy5wcmVmaXh9IGVycm9yPVwiaW52YWxpZF90b2tlblwiYCxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSlcbiAgICAgICAgICB0aHJvdyBuZXcgSFRUUEV4Y2VwdGlvbig0MDEsIHsgcmVzIH0pXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgYXdhaXQgbmV4dCgpXG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxTQUFTLGFBQWEsUUFBUSwwQkFBeUI7QUFFdkQsU0FBUyxlQUFlLFFBQVEsd0JBQXVCO0FBRXZELE1BQU0sZ0JBQWdCO0FBQ3RCLE1BQU0sU0FBUztBQUVmLE9BQU8sTUFBTSxhQUFhLENBQUM7RUFNekIsSUFBSSxDQUFDLFFBQVEsS0FBSyxFQUFFO0lBQ2xCLE1BQU0sSUFBSSxNQUFNO0VBQ2xCO0VBQ0EsSUFBSSxDQUFDLFFBQVEsS0FBSyxFQUFFO0lBQ2xCLFFBQVEsS0FBSyxHQUFHO0VBQ2xCO0VBQ0EsSUFBSSxDQUFDLFFBQVEsTUFBTSxFQUFFO0lBQ25CLFFBQVEsTUFBTSxHQUFHO0VBQ25CO0VBRUEsTUFBTSxRQUFRLFFBQVEsS0FBSyxFQUFFLFFBQVEsTUFBTTtFQUUzQyxPQUFPLGVBQWUsV0FBVyxDQUFDLEVBQUUsSUFBSTtJQUN0QyxNQUFNLGNBQWMsRUFBRSxHQUFHLENBQUMsTUFBTSxDQUFDO0lBRWpDLElBQUksQ0FBQyxhQUFhO01BQ2hCLDBCQUEwQjtNQUMxQixNQUFNLE1BQU0sSUFBSSxTQUFTLGdCQUFnQjtRQUN2QyxRQUFRO1FBQ1IsU0FBUztVQUNQLG9CQUFvQixDQUFDLEVBQUUsUUFBUSxNQUFNLENBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUTtRQUM1RDtNQUNGO01BQ0EsTUFBTSxJQUFJLGNBQWMsS0FBSztRQUFFO01BQUk7SUFDckMsT0FBTztNQUNMLE1BQU0sU0FBUyxJQUFJLE9BQU8sTUFBTSxRQUFRLE1BQU0sR0FBRyxRQUFRLGdCQUFnQjtNQUN6RSxNQUFNLFFBQVEsT0FBTyxJQUFJLENBQUM7TUFDMUIsSUFBSSxDQUFDLE9BQU87UUFDVixrQkFBa0I7UUFDbEIsTUFBTSxNQUFNLElBQUksU0FBUyxlQUFlO1VBQ3RDLFFBQVE7VUFDUixTQUFTO1lBQ1Asb0JBQW9CLENBQUMsRUFBRSxRQUFRLE1BQU0sQ0FBQyx3QkFBd0IsQ0FBQztVQUNqRTtRQUNGO1FBQ0EsTUFBTSxJQUFJLGNBQWMsS0FBSztVQUFFO1FBQUk7TUFDckMsT0FBTztRQUNMLElBQUksUUFBUTtRQUNaLElBQUksT0FBTyxRQUFRLEtBQUssS0FBSyxVQUFVO1VBQ3JDLFFBQVEsTUFBTSxnQkFBZ0IsUUFBUSxLQUFLLEVBQUUsS0FBSyxDQUFDLEVBQUUsRUFBRSxRQUFRLFlBQVk7UUFDN0UsT0FBTyxJQUFJLE1BQU0sT0FBTyxDQUFDLFFBQVEsS0FBSyxLQUFLLFFBQVEsS0FBSyxDQUFDLE1BQU0sR0FBRyxHQUFHO1VBQ25FLEtBQUssTUFBTSxTQUFTLFFBQVEsS0FBSyxDQUFFO1lBQ2pDLElBQUksTUFBTSxnQkFBZ0IsT0FBTyxLQUFLLENBQUMsRUFBRSxFQUFFLFFBQVEsWUFBWSxHQUFHO2NBQ2hFLFFBQVE7Y0FDUjtZQUNGO1VBQ0Y7UUFDRjtRQUNBLElBQUksQ0FBQyxPQUFPO1VBQ1YsZ0JBQWdCO1VBQ2hCLE1BQU0sTUFBTSxJQUFJLFNBQVMsZ0JBQWdCO1lBQ3ZDLFFBQVE7WUFDUixTQUFTO2NBQ1Asb0JBQW9CLENBQUMsRUFBRSxRQUFRLE1BQU0sQ0FBQyxzQkFBc0IsQ0FBQztZQUMvRDtVQUNGO1VBQ0EsTUFBTSxJQUFJLGNBQWMsS0FBSztZQUFFO1VBQUk7UUFDckM7TUFDRjtJQUNGO0lBQ0EsTUFBTTtFQUNSO0FBQ0YsRUFBQyJ9