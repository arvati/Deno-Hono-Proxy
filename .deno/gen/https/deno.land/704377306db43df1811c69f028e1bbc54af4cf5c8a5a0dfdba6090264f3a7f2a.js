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
  const usernamePasswordInOptions = 'username' in options && 'password' in options;
  const verifyUserInOptions = 'verifyUser' in options;
  if (!(usernamePasswordInOptions || verifyUserInOptions)) {
    throw new Error('basic auth middleware requires options for "username and password" or "verifyUser"');
  }
  if (!options.realm) {
    options.realm = 'Secure Area';
  }
  if (usernamePasswordInOptions) {
    users.unshift({
      username: options.username,
      password: options.password
    });
  }
  return async function basicAuth(ctx, next) {
    const requestUser = auth(ctx.req);
    if (requestUser) {
      if (verifyUserInOptions) {
        if (await options.verifyUser(requestUser.username, requestUser.password, ctx)) {
          await next();
          return;
        }
      } else {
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvYmFzaWMtYXV0aC9pbmRleC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IENvbnRleHQgfSBmcm9tICcuLi8uLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHsgSFRUUEV4Y2VwdGlvbiB9IGZyb20gJy4uLy4uL2h0dHAtZXhjZXB0aW9uLnRzJ1xuaW1wb3J0IHR5cGUgeyBIb25vUmVxdWVzdCB9IGZyb20gJy4uLy4uL3JlcXVlc3QudHMnXG5pbXBvcnQgdHlwZSB7IE1pZGRsZXdhcmVIYW5kbGVyIH0gZnJvbSAnLi4vLi4vdHlwZXMudHMnXG5pbXBvcnQgeyB0aW1pbmdTYWZlRXF1YWwgfSBmcm9tICcuLi8uLi91dGlscy9idWZmZXIudHMnXG5pbXBvcnQgeyBkZWNvZGVCYXNlNjQgfSBmcm9tICcuLi8uLi91dGlscy9lbmNvZGUudHMnXG5cbmNvbnN0IENSRURFTlRJQUxTX1JFR0VYUCA9IC9eICooPzpbQmJdW0FhXVtTc11bSWldW0NjXSkgKyhbQS1aYS16MC05Ll9+Ky8tXSs9KikgKiQvXG5jb25zdCBVU0VSX1BBU1NfUkVHRVhQID0gL14oW146XSopOiguKikkL1xuY29uc3QgdXRmOERlY29kZXIgPSBuZXcgVGV4dERlY29kZXIoKVxuY29uc3QgYXV0aCA9IChyZXE6IEhvbm9SZXF1ZXN0KSA9PiB7XG4gIGNvbnN0IG1hdGNoID0gQ1JFREVOVElBTFNfUkVHRVhQLmV4ZWMocmVxLmhlYWRlcignQXV0aG9yaXphdGlvbicpIHx8ICcnKVxuICBpZiAoIW1hdGNoKSB7XG4gICAgcmV0dXJuIHVuZGVmaW5lZFxuICB9XG5cbiAgbGV0IHVzZXJQYXNzID0gdW5kZWZpbmVkXG4gIC8vIElmIGFuIGludmFsaWQgc3RyaW5nIGlzIHBhc3NlZCB0byBhdG9iKCksIGl0IHRocm93cyBhIGBET01FeGNlcHRpb25gLlxuICB0cnkge1xuICAgIHVzZXJQYXNzID0gVVNFUl9QQVNTX1JFR0VYUC5leGVjKHV0ZjhEZWNvZGVyLmRlY29kZShkZWNvZGVCYXNlNjQobWF0Y2hbMV0pKSlcbiAgfSBjYXRjaCB7fSAvLyBEbyBub3RoaW5nXG5cbiAgaWYgKCF1c2VyUGFzcykge1xuICAgIHJldHVybiB1bmRlZmluZWRcbiAgfVxuXG4gIHJldHVybiB7IHVzZXJuYW1lOiB1c2VyUGFzc1sxXSwgcGFzc3dvcmQ6IHVzZXJQYXNzWzJdIH1cbn1cblxudHlwZSBCYXNpY0F1dGhPcHRpb25zID1cbiAgfCB7XG4gICAgICB1c2VybmFtZTogc3RyaW5nXG4gICAgICBwYXNzd29yZDogc3RyaW5nXG4gICAgICByZWFsbT86IHN0cmluZ1xuICAgICAgaGFzaEZ1bmN0aW9uPzogRnVuY3Rpb25cbiAgICB9XG4gIHwge1xuICAgICAgdmVyaWZ5VXNlcjogKHVzZXJuYW1lOiBzdHJpbmcsIHBhc3N3b3JkOiBzdHJpbmcsIGM6IENvbnRleHQpID0+IGJvb2xlYW4gfCBQcm9taXNlPGJvb2xlYW4+XG4gICAgICByZWFsbT86IHN0cmluZ1xuICAgICAgaGFzaEZ1bmN0aW9uPzogRnVuY3Rpb25cbiAgICB9XG5cbmV4cG9ydCBjb25zdCBiYXNpY0F1dGggPSAoXG4gIG9wdGlvbnM6IEJhc2ljQXV0aE9wdGlvbnMsXG4gIC4uLnVzZXJzOiB7IHVzZXJuYW1lOiBzdHJpbmc7IHBhc3N3b3JkOiBzdHJpbmcgfVtdXG4pOiBNaWRkbGV3YXJlSGFuZGxlciA9PiB7XG4gIGNvbnN0IHVzZXJuYW1lUGFzc3dvcmRJbk9wdGlvbnMgPSAndXNlcm5hbWUnIGluIG9wdGlvbnMgJiYgJ3Bhc3N3b3JkJyBpbiBvcHRpb25zXG4gIGNvbnN0IHZlcmlmeVVzZXJJbk9wdGlvbnMgPSAndmVyaWZ5VXNlcicgaW4gb3B0aW9uc1xuXG4gIGlmICghKHVzZXJuYW1lUGFzc3dvcmRJbk9wdGlvbnMgfHwgdmVyaWZ5VXNlckluT3B0aW9ucykpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoXG4gICAgICAnYmFzaWMgYXV0aCBtaWRkbGV3YXJlIHJlcXVpcmVzIG9wdGlvbnMgZm9yIFwidXNlcm5hbWUgYW5kIHBhc3N3b3JkXCIgb3IgXCJ2ZXJpZnlVc2VyXCInXG4gICAgKVxuICB9XG5cbiAgaWYgKCFvcHRpb25zLnJlYWxtKSB7XG4gICAgb3B0aW9ucy5yZWFsbSA9ICdTZWN1cmUgQXJlYSdcbiAgfVxuXG4gIGlmICh1c2VybmFtZVBhc3N3b3JkSW5PcHRpb25zKSB7XG4gICAgdXNlcnMudW5zaGlmdCh7IHVzZXJuYW1lOiBvcHRpb25zLnVzZXJuYW1lLCBwYXNzd29yZDogb3B0aW9ucy5wYXNzd29yZCB9KVxuICB9XG5cbiAgcmV0dXJuIGFzeW5jIGZ1bmN0aW9uIGJhc2ljQXV0aChjdHgsIG5leHQpIHtcbiAgICBjb25zdCByZXF1ZXN0VXNlciA9IGF1dGgoY3R4LnJlcSlcbiAgICBpZiAocmVxdWVzdFVzZXIpIHtcbiAgICAgIGlmICh2ZXJpZnlVc2VySW5PcHRpb25zKSB7XG4gICAgICAgIGlmIChhd2FpdCBvcHRpb25zLnZlcmlmeVVzZXIocmVxdWVzdFVzZXIudXNlcm5hbWUsIHJlcXVlc3RVc2VyLnBhc3N3b3JkLCBjdHgpKSB7XG4gICAgICAgICAgYXdhaXQgbmV4dCgpXG4gICAgICAgICAgcmV0dXJuXG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGZvciAoY29uc3QgdXNlciBvZiB1c2Vycykge1xuICAgICAgICAgIGNvbnN0IFt1c2VybmFtZUVxdWFsLCBwYXNzd29yZEVxdWFsXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgICAgICAgIHRpbWluZ1NhZmVFcXVhbCh1c2VyLnVzZXJuYW1lLCByZXF1ZXN0VXNlci51c2VybmFtZSwgb3B0aW9ucy5oYXNoRnVuY3Rpb24pLFxuICAgICAgICAgICAgdGltaW5nU2FmZUVxdWFsKHVzZXIucGFzc3dvcmQsIHJlcXVlc3RVc2VyLnBhc3N3b3JkLCBvcHRpb25zLmhhc2hGdW5jdGlvbiksXG4gICAgICAgICAgXSlcbiAgICAgICAgICBpZiAodXNlcm5hbWVFcXVhbCAmJiBwYXNzd29yZEVxdWFsKSB7XG4gICAgICAgICAgICBhd2FpdCBuZXh0KClcbiAgICAgICAgICAgIHJldHVyblxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBjb25zdCByZXMgPSBuZXcgUmVzcG9uc2UoJ1VuYXV0aG9yaXplZCcsIHtcbiAgICAgIHN0YXR1czogNDAxLFxuICAgICAgaGVhZGVyczoge1xuICAgICAgICAnV1dXLUF1dGhlbnRpY2F0ZSc6ICdCYXNpYyByZWFsbT1cIicgKyBvcHRpb25zLnJlYWxtPy5yZXBsYWNlKC9cIi9nLCAnXFxcXFwiJykgKyAnXCInLFxuICAgICAgfSxcbiAgICB9KVxuICAgIHRocm93IG5ldyBIVFRQRXhjZXB0aW9uKDQwMSwgeyByZXMgfSlcbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUNBLFNBQVMsYUFBYSxRQUFRLDBCQUF5QjtBQUd2RCxTQUFTLGVBQWUsUUFBUSx3QkFBdUI7QUFDdkQsU0FBUyxZQUFZLFFBQVEsd0JBQXVCO0FBRXBELE1BQU0scUJBQXFCO0FBQzNCLE1BQU0sbUJBQW1CO0FBQ3pCLE1BQU0sY0FBYyxJQUFJO0FBQ3hCLE1BQU0sT0FBTyxDQUFDO0VBQ1osTUFBTSxRQUFRLG1CQUFtQixJQUFJLENBQUMsSUFBSSxNQUFNLENBQUMsb0JBQW9CO0VBQ3JFLElBQUksQ0FBQyxPQUFPO0lBQ1YsT0FBTztFQUNUO0VBRUEsSUFBSSxXQUFXO0VBQ2Ysd0VBQXdFO0VBQ3hFLElBQUk7SUFDRixXQUFXLGlCQUFpQixJQUFJLENBQUMsWUFBWSxNQUFNLENBQUMsYUFBYSxLQUFLLENBQUMsRUFBRTtFQUMzRSxFQUFFLE9BQU0sQ0FBQyxFQUFFLGFBQWE7RUFFeEIsSUFBSSxDQUFDLFVBQVU7SUFDYixPQUFPO0VBQ1Q7RUFFQSxPQUFPO0lBQUUsVUFBVSxRQUFRLENBQUMsRUFBRTtJQUFFLFVBQVUsUUFBUSxDQUFDLEVBQUU7RUFBQztBQUN4RDtBQWVBLE9BQU8sTUFBTSxZQUFZLENBQ3ZCLFNBQ0EsR0FBRztFQUVILE1BQU0sNEJBQTRCLGNBQWMsV0FBVyxjQUFjO0VBQ3pFLE1BQU0sc0JBQXNCLGdCQUFnQjtFQUU1QyxJQUFJLENBQUMsQ0FBQyw2QkFBNkIsbUJBQW1CLEdBQUc7SUFDdkQsTUFBTSxJQUFJLE1BQ1I7RUFFSjtFQUVBLElBQUksQ0FBQyxRQUFRLEtBQUssRUFBRTtJQUNsQixRQUFRLEtBQUssR0FBRztFQUNsQjtFQUVBLElBQUksMkJBQTJCO0lBQzdCLE1BQU0sT0FBTyxDQUFDO01BQUUsVUFBVSxRQUFRLFFBQVE7TUFBRSxVQUFVLFFBQVEsUUFBUTtJQUFDO0VBQ3pFO0VBRUEsT0FBTyxlQUFlLFVBQVUsR0FBRyxFQUFFLElBQUk7SUFDdkMsTUFBTSxjQUFjLEtBQUssSUFBSSxHQUFHO0lBQ2hDLElBQUksYUFBYTtNQUNmLElBQUkscUJBQXFCO1FBQ3ZCLElBQUksTUFBTSxRQUFRLFVBQVUsQ0FBQyxZQUFZLFFBQVEsRUFBRSxZQUFZLFFBQVEsRUFBRSxNQUFNO1VBQzdFLE1BQU07VUFDTjtRQUNGO01BQ0YsT0FBTztRQUNMLEtBQUssTUFBTSxRQUFRLE1BQU87VUFDeEIsTUFBTSxDQUFDLGVBQWUsY0FBYyxHQUFHLE1BQU0sUUFBUSxHQUFHLENBQUM7WUFDdkQsZ0JBQWdCLEtBQUssUUFBUSxFQUFFLFlBQVksUUFBUSxFQUFFLFFBQVEsWUFBWTtZQUN6RSxnQkFBZ0IsS0FBSyxRQUFRLEVBQUUsWUFBWSxRQUFRLEVBQUUsUUFBUSxZQUFZO1dBQzFFO1VBQ0QsSUFBSSxpQkFBaUIsZUFBZTtZQUNsQyxNQUFNO1lBQ047VUFDRjtRQUNGO01BQ0Y7SUFDRjtJQUNBLE1BQU0sTUFBTSxJQUFJLFNBQVMsZ0JBQWdCO01BQ3ZDLFFBQVE7TUFDUixTQUFTO1FBQ1Asb0JBQW9CLGtCQUFrQixRQUFRLEtBQUssRUFBRSxRQUFRLE1BQU0sU0FBUztNQUM5RTtJQUNGO0lBQ0EsTUFBTSxJQUFJLGNBQWMsS0FBSztNQUFFO0lBQUk7RUFDckM7QUFDRixFQUFDIn0=