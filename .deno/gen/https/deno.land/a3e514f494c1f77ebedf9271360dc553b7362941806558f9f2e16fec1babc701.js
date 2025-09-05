import { HTTPException } from '../../http-exception.ts';
import { timingSafeEqual } from '../../utils/buffer.ts';
import { decodeBase64 } from '../../utils/encode.ts';
const CREDENTIALS_REGEXP = /^ *(?:[Bb][Aa][Ss][Ii][Cc]) +([A-Za-z0-9._~+/-]+=*) *$/;
const USER_PASS_REGEXP = /^([^:]*):(.*)$/;
const utf8Decoder = new TextDecoder();
const auth = (req)=>{
  const match = CREDENTIALS_REGEXP.exec(req.header('Authorization') || '');
  if (!match) {
    return undefined;
  }
  let userPass = undefined;
  // If an invalid string is passed to atob(), it throws a `DOMException`.
  try {
    userPass = USER_PASS_REGEXP.exec(utf8Decoder.decode(decodeBase64(match[1])));
  } catch  {} // Do nothing
  if (!userPass) {
    return undefined;
  }
  return {
    username: userPass[1],
    password: userPass[2]
  };
};
export const basicAuth = (options, ...users)=>{
  if (!options) {
    throw new Error('basic auth middleware requires options for "username and password"');
  }
  if (!options.realm) {
    options.realm = 'Secure Area';
  }
  users.unshift({
    username: options.username,
    password: options.password
  });
  return async function basicAuth(ctx, next) {
    const requestUser = auth(ctx.req);
    if (requestUser) {
      for (const user of users){
        const [usernameEqual, passwordEqual] = await Promise.all([
          timingSafeEqual(user.username, requestUser.username, options.hashFunction),
          timingSafeEqual(user.password, requestUser.password, options.hashFunction)
        ]);
        if (usernameEqual && passwordEqual) {
          await next();
          return;
        }
      }
    }
    const res = new Response('Unauthorized', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="' + options.realm?.replace(/"/g, '\\"') + '"'
      }
    });
    throw new HTTPException(401, {
      res
    });
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvbWlkZGxld2FyZS9iYXNpYy1hdXRoL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IEhUVFBFeGNlcHRpb24gfSBmcm9tICcuLi8uLi9odHRwLWV4Y2VwdGlvbi50cydcbmltcG9ydCB0eXBlIHsgSG9ub1JlcXVlc3QgfSBmcm9tICcuLi8uLi9yZXF1ZXN0LnRzJ1xuaW1wb3J0IHR5cGUgeyBNaWRkbGV3YXJlSGFuZGxlciB9IGZyb20gJy4uLy4uL3R5cGVzLnRzJ1xuaW1wb3J0IHsgdGltaW5nU2FmZUVxdWFsIH0gZnJvbSAnLi4vLi4vdXRpbHMvYnVmZmVyLnRzJ1xuaW1wb3J0IHsgZGVjb2RlQmFzZTY0IH0gZnJvbSAnLi4vLi4vdXRpbHMvZW5jb2RlLnRzJ1xuXG5jb25zdCBDUkVERU5USUFMU19SRUdFWFAgPSAvXiAqKD86W0JiXVtBYV1bU3NdW0lpXVtDY10pICsoW0EtWmEtejAtOS5ffisvLV0rPSopICokL1xuY29uc3QgVVNFUl9QQVNTX1JFR0VYUCA9IC9eKFteOl0qKTooLiopJC9cbmNvbnN0IHV0ZjhEZWNvZGVyID0gbmV3IFRleHREZWNvZGVyKClcbmNvbnN0IGF1dGggPSAocmVxOiBIb25vUmVxdWVzdCkgPT4ge1xuICBjb25zdCBtYXRjaCA9IENSRURFTlRJQUxTX1JFR0VYUC5leGVjKHJlcS5oZWFkZXIoJ0F1dGhvcml6YXRpb24nKSB8fCAnJylcbiAgaWYgKCFtYXRjaCkge1xuICAgIHJldHVybiB1bmRlZmluZWRcbiAgfVxuXG4gIGxldCB1c2VyUGFzcyA9IHVuZGVmaW5lZFxuICAvLyBJZiBhbiBpbnZhbGlkIHN0cmluZyBpcyBwYXNzZWQgdG8gYXRvYigpLCBpdCB0aHJvd3MgYSBgRE9NRXhjZXB0aW9uYC5cbiAgdHJ5IHtcbiAgICB1c2VyUGFzcyA9IFVTRVJfUEFTU19SRUdFWFAuZXhlYyh1dGY4RGVjb2Rlci5kZWNvZGUoZGVjb2RlQmFzZTY0KG1hdGNoWzFdKSkpXG4gIH0gY2F0Y2gge30gLy8gRG8gbm90aGluZ1xuXG4gIGlmICghdXNlclBhc3MpIHtcbiAgICByZXR1cm4gdW5kZWZpbmVkXG4gIH1cblxuICByZXR1cm4geyB1c2VybmFtZTogdXNlclBhc3NbMV0sIHBhc3N3b3JkOiB1c2VyUGFzc1syXSB9XG59XG5cbmV4cG9ydCBjb25zdCBiYXNpY0F1dGggPSAoXG4gIG9wdGlvbnM6IHsgdXNlcm5hbWU6IHN0cmluZzsgcGFzc3dvcmQ6IHN0cmluZzsgcmVhbG0/OiBzdHJpbmc7IGhhc2hGdW5jdGlvbj86IEZ1bmN0aW9uIH0sXG4gIC4uLnVzZXJzOiB7IHVzZXJuYW1lOiBzdHJpbmc7IHBhc3N3b3JkOiBzdHJpbmcgfVtdXG4pOiBNaWRkbGV3YXJlSGFuZGxlciA9PiB7XG4gIGlmICghb3B0aW9ucykge1xuICAgIHRocm93IG5ldyBFcnJvcignYmFzaWMgYXV0aCBtaWRkbGV3YXJlIHJlcXVpcmVzIG9wdGlvbnMgZm9yIFwidXNlcm5hbWUgYW5kIHBhc3N3b3JkXCInKVxuICB9XG5cbiAgaWYgKCFvcHRpb25zLnJlYWxtKSB7XG4gICAgb3B0aW9ucy5yZWFsbSA9ICdTZWN1cmUgQXJlYSdcbiAgfVxuICB1c2Vycy51bnNoaWZ0KHsgdXNlcm5hbWU6IG9wdGlvbnMudXNlcm5hbWUsIHBhc3N3b3JkOiBvcHRpb25zLnBhc3N3b3JkIH0pXG5cbiAgcmV0dXJuIGFzeW5jIGZ1bmN0aW9uIGJhc2ljQXV0aChjdHgsIG5leHQpIHtcbiAgICBjb25zdCByZXF1ZXN0VXNlciA9IGF1dGgoY3R4LnJlcSlcbiAgICBpZiAocmVxdWVzdFVzZXIpIHtcbiAgICAgIGZvciAoY29uc3QgdXNlciBvZiB1c2Vycykge1xuICAgICAgICBjb25zdCBbdXNlcm5hbWVFcXVhbCwgcGFzc3dvcmRFcXVhbF0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICAgICAgdGltaW5nU2FmZUVxdWFsKHVzZXIudXNlcm5hbWUsIHJlcXVlc3RVc2VyLnVzZXJuYW1lLCBvcHRpb25zLmhhc2hGdW5jdGlvbiksXG4gICAgICAgICAgdGltaW5nU2FmZUVxdWFsKHVzZXIucGFzc3dvcmQsIHJlcXVlc3RVc2VyLnBhc3N3b3JkLCBvcHRpb25zLmhhc2hGdW5jdGlvbiksXG4gICAgICAgIF0pXG4gICAgICAgIGlmICh1c2VybmFtZUVxdWFsICYmIHBhc3N3b3JkRXF1YWwpIHtcbiAgICAgICAgICBhd2FpdCBuZXh0KClcbiAgICAgICAgICByZXR1cm5cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBjb25zdCByZXMgPSBuZXcgUmVzcG9uc2UoJ1VuYXV0aG9yaXplZCcsIHtcbiAgICAgIHN0YXR1czogNDAxLFxuICAgICAgaGVhZGVyczoge1xuICAgICAgICAnV1dXLUF1dGhlbnRpY2F0ZSc6ICdCYXNpYyByZWFsbT1cIicgKyBvcHRpb25zLnJlYWxtPy5yZXBsYWNlKC9cIi9nLCAnXFxcXFwiJykgKyAnXCInLFxuICAgICAgfSxcbiAgICB9KVxuICAgIHRocm93IG5ldyBIVFRQRXhjZXB0aW9uKDQwMSwgeyByZXMgfSlcbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFNBQVMsYUFBYSxRQUFRLDBCQUF5QjtBQUd2RCxTQUFTLGVBQWUsUUFBUSx3QkFBdUI7QUFDdkQsU0FBUyxZQUFZLFFBQVEsd0JBQXVCO0FBRXBELE1BQU0scUJBQXFCO0FBQzNCLE1BQU0sbUJBQW1CO0FBQ3pCLE1BQU0sY0FBYyxJQUFJO0FBQ3hCLE1BQU0sT0FBTyxDQUFDO0VBQ1osTUFBTSxRQUFRLG1CQUFtQixJQUFJLENBQUMsSUFBSSxNQUFNLENBQUMsb0JBQW9CO0VBQ3JFLElBQUksQ0FBQyxPQUFPO0lBQ1YsT0FBTztFQUNUO0VBRUEsSUFBSSxXQUFXO0VBQ2Ysd0VBQXdFO0VBQ3hFLElBQUk7SUFDRixXQUFXLGlCQUFpQixJQUFJLENBQUMsWUFBWSxNQUFNLENBQUMsYUFBYSxLQUFLLENBQUMsRUFBRTtFQUMzRSxFQUFFLE9BQU0sQ0FBQyxFQUFFLGFBQWE7RUFFeEIsSUFBSSxDQUFDLFVBQVU7SUFDYixPQUFPO0VBQ1Q7RUFFQSxPQUFPO0lBQUUsVUFBVSxRQUFRLENBQUMsRUFBRTtJQUFFLFVBQVUsUUFBUSxDQUFDLEVBQUU7RUFBQztBQUN4RDtBQUVBLE9BQU8sTUFBTSxZQUFZLENBQ3ZCLFNBQ0EsR0FBRztFQUVILElBQUksQ0FBQyxTQUFTO0lBQ1osTUFBTSxJQUFJLE1BQU07RUFDbEI7RUFFQSxJQUFJLENBQUMsUUFBUSxLQUFLLEVBQUU7SUFDbEIsUUFBUSxLQUFLLEdBQUc7RUFDbEI7RUFDQSxNQUFNLE9BQU8sQ0FBQztJQUFFLFVBQVUsUUFBUSxRQUFRO0lBQUUsVUFBVSxRQUFRLFFBQVE7RUFBQztFQUV2RSxPQUFPLGVBQWUsVUFBVSxHQUFHLEVBQUUsSUFBSTtJQUN2QyxNQUFNLGNBQWMsS0FBSyxJQUFJLEdBQUc7SUFDaEMsSUFBSSxhQUFhO01BQ2YsS0FBSyxNQUFNLFFBQVEsTUFBTztRQUN4QixNQUFNLENBQUMsZUFBZSxjQUFjLEdBQUcsTUFBTSxRQUFRLEdBQUcsQ0FBQztVQUN2RCxnQkFBZ0IsS0FBSyxRQUFRLEVBQUUsWUFBWSxRQUFRLEVBQUUsUUFBUSxZQUFZO1VBQ3pFLGdCQUFnQixLQUFLLFFBQVEsRUFBRSxZQUFZLFFBQVEsRUFBRSxRQUFRLFlBQVk7U0FDMUU7UUFDRCxJQUFJLGlCQUFpQixlQUFlO1VBQ2xDLE1BQU07VUFDTjtRQUNGO01BQ0Y7SUFDRjtJQUNBLE1BQU0sTUFBTSxJQUFJLFNBQVMsZ0JBQWdCO01BQ3ZDLFFBQVE7TUFDUixTQUFTO1FBQ1Asb0JBQW9CLGtCQUFrQixRQUFRLEtBQUssRUFBRSxRQUFRLE1BQU0sU0FBUztNQUM5RTtJQUNGO0lBQ0EsTUFBTSxJQUFJLGNBQWMsS0FBSztNQUFFO0lBQUk7RUFDckM7QUFDRixFQUFDIn0=