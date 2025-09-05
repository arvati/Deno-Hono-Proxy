import { HTTPException } from '../../http-exception.ts';
const ERROR_MESSAGE = 'Payload Too Large';
class BodyLimitError extends Error {
  constructor(message){
    super(message);
    this.name = 'BodyLimitError';
  }
}
/**
 * Body Limit Middleware
 *
 * @example
 * ```ts
 * app.post(
 *  '/hello',
 *  bodyLimit({
 *    maxSize: 100 * 1024, // 100kb
 *    onError: (c) => {
 *      return c.text('overflow :(', 413)
 *    }
 *  }),
 *  (c) => {
 *    return c.text('pass :)')
 *  }
 * )
 * ```
 */ export const bodyLimit = (options)=>{
  const onError = options.onError || (()=>{
    const res = new Response(ERROR_MESSAGE, {
      status: 413
    });
    throw new HTTPException(413, {
      res
    });
  });
  const maxSize = options.maxSize;
  return async function bodyLimit(c, next) {
    if (!c.req.raw.body) {
      // maybe GET or HEAD request
      return next();
    }
    if (c.req.raw.headers.has('content-length')) {
      // we can trust content-length header because it's already validated by server
      const contentLength = parseInt(c.req.raw.headers.get('content-length') || '0', 10);
      return contentLength > maxSize ? onError(c) : next();
    }
    // maybe chunked transfer encoding
    let size = 0;
    const rawReader = c.req.raw.body.getReader();
    const reader = new ReadableStream({
      async start (controller) {
        try {
          for(;;){
            const { done, value } = await rawReader.read();
            if (done) {
              break;
            }
            size += value.length;
            if (size > maxSize) {
              controller.error(new BodyLimitError(ERROR_MESSAGE));
              break;
            }
            controller.enqueue(value);
          }
        } finally{
          controller.close();
        }
      }
    });
    c.req.raw = new Request(c.req.raw, {
      body: reader
    });
    await next();
    if (c.error instanceof BodyLimitError) {
      c.res = await onError(c);
    }
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvYm9keS1saW1pdC9pbmRleC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IENvbnRleHQgfSBmcm9tICcuLi8uLi9jb250ZXh0LnRzJ1xuaW1wb3J0IHsgSFRUUEV4Y2VwdGlvbiB9IGZyb20gJy4uLy4uL2h0dHAtZXhjZXB0aW9uLnRzJ1xuaW1wb3J0IHR5cGUgeyBNaWRkbGV3YXJlSGFuZGxlciB9IGZyb20gJy4uLy4uL3R5cGVzLnRzJ1xuXG5jb25zdCBFUlJPUl9NRVNTQUdFID0gJ1BheWxvYWQgVG9vIExhcmdlJ1xuXG50eXBlIE9uRXJyb3IgPSAoYzogQ29udGV4dCkgPT4gUmVzcG9uc2UgfCBQcm9taXNlPFJlc3BvbnNlPlxudHlwZSBCb2R5TGltaXRPcHRpb25zID0ge1xuICBtYXhTaXplOiBudW1iZXJcbiAgb25FcnJvcj86IE9uRXJyb3Jcbn1cblxuY2xhc3MgQm9keUxpbWl0RXJyb3IgZXh0ZW5kcyBFcnJvciB7XG4gIGNvbnN0cnVjdG9yKG1lc3NhZ2U6IHN0cmluZykge1xuICAgIHN1cGVyKG1lc3NhZ2UpXG4gICAgdGhpcy5uYW1lID0gJ0JvZHlMaW1pdEVycm9yJ1xuICB9XG59XG5cbi8qKlxuICogQm9keSBMaW1pdCBNaWRkbGV3YXJlXG4gKlxuICogQGV4YW1wbGVcbiAqIGBgYHRzXG4gKiBhcHAucG9zdChcbiAqICAnL2hlbGxvJyxcbiAqICBib2R5TGltaXQoe1xuICogICAgbWF4U2l6ZTogMTAwICogMTAyNCwgLy8gMTAwa2JcbiAqICAgIG9uRXJyb3I6IChjKSA9PiB7XG4gKiAgICAgIHJldHVybiBjLnRleHQoJ292ZXJmbG93IDooJywgNDEzKVxuICogICAgfVxuICogIH0pLFxuICogIChjKSA9PiB7XG4gKiAgICByZXR1cm4gYy50ZXh0KCdwYXNzIDopJylcbiAqICB9XG4gKiApXG4gKiBgYGBcbiAqL1xuZXhwb3J0IGNvbnN0IGJvZHlMaW1pdCA9IChvcHRpb25zOiBCb2R5TGltaXRPcHRpb25zKTogTWlkZGxld2FyZUhhbmRsZXIgPT4ge1xuICBjb25zdCBvbkVycm9yOiBPbkVycm9yID1cbiAgICBvcHRpb25zLm9uRXJyb3IgfHxcbiAgICAoKCkgPT4ge1xuICAgICAgY29uc3QgcmVzID0gbmV3IFJlc3BvbnNlKEVSUk9SX01FU1NBR0UsIHtcbiAgICAgICAgc3RhdHVzOiA0MTMsXG4gICAgICB9KVxuICAgICAgdGhyb3cgbmV3IEhUVFBFeGNlcHRpb24oNDEzLCB7IHJlcyB9KVxuICAgIH0pXG4gIGNvbnN0IG1heFNpemUgPSBvcHRpb25zLm1heFNpemVcblxuICByZXR1cm4gYXN5bmMgZnVuY3Rpb24gYm9keUxpbWl0KGMsIG5leHQpIHtcbiAgICBpZiAoIWMucmVxLnJhdy5ib2R5KSB7XG4gICAgICAvLyBtYXliZSBHRVQgb3IgSEVBRCByZXF1ZXN0XG4gICAgICByZXR1cm4gbmV4dCgpXG4gICAgfVxuXG4gICAgaWYgKGMucmVxLnJhdy5oZWFkZXJzLmhhcygnY29udGVudC1sZW5ndGgnKSkge1xuICAgICAgLy8gd2UgY2FuIHRydXN0IGNvbnRlbnQtbGVuZ3RoIGhlYWRlciBiZWNhdXNlIGl0J3MgYWxyZWFkeSB2YWxpZGF0ZWQgYnkgc2VydmVyXG4gICAgICBjb25zdCBjb250ZW50TGVuZ3RoID0gcGFyc2VJbnQoYy5yZXEucmF3LmhlYWRlcnMuZ2V0KCdjb250ZW50LWxlbmd0aCcpIHx8ICcwJywgMTApXG4gICAgICByZXR1cm4gY29udGVudExlbmd0aCA+IG1heFNpemUgPyBvbkVycm9yKGMpIDogbmV4dCgpXG4gICAgfVxuXG4gICAgLy8gbWF5YmUgY2h1bmtlZCB0cmFuc2ZlciBlbmNvZGluZ1xuXG4gICAgbGV0IHNpemUgPSAwXG4gICAgY29uc3QgcmF3UmVhZGVyID0gYy5yZXEucmF3LmJvZHkuZ2V0UmVhZGVyKClcbiAgICBjb25zdCByZWFkZXIgPSBuZXcgUmVhZGFibGVTdHJlYW0oe1xuICAgICAgYXN5bmMgc3RhcnQoY29udHJvbGxlcikge1xuICAgICAgICB0cnkge1xuICAgICAgICAgIGZvciAoOzspIHtcbiAgICAgICAgICAgIGNvbnN0IHsgZG9uZSwgdmFsdWUgfSA9IGF3YWl0IHJhd1JlYWRlci5yZWFkKClcbiAgICAgICAgICAgIGlmIChkb25lKSB7XG4gICAgICAgICAgICAgIGJyZWFrXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBzaXplICs9IHZhbHVlLmxlbmd0aFxuICAgICAgICAgICAgaWYgKHNpemUgPiBtYXhTaXplKSB7XG4gICAgICAgICAgICAgIGNvbnRyb2xsZXIuZXJyb3IobmV3IEJvZHlMaW1pdEVycm9yKEVSUk9SX01FU1NBR0UpKVxuICAgICAgICAgICAgICBicmVha1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb250cm9sbGVyLmVucXVldWUodmFsdWUpXG4gICAgICAgICAgfVxuICAgICAgICB9IGZpbmFsbHkge1xuICAgICAgICAgIGNvbnRyb2xsZXIuY2xvc2UoKVxuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0pXG5cbiAgICBjLnJlcS5yYXcgPSBuZXcgUmVxdWVzdChjLnJlcS5yYXcsIHsgYm9keTogcmVhZGVyIH0pXG5cbiAgICBhd2FpdCBuZXh0KClcblxuICAgIGlmIChjLmVycm9yIGluc3RhbmNlb2YgQm9keUxpbWl0RXJyb3IpIHtcbiAgICAgIGMucmVzID0gYXdhaXQgb25FcnJvcihjKVxuICAgIH1cbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUNBLFNBQVMsYUFBYSxRQUFRLDBCQUF5QjtBQUd2RCxNQUFNLGdCQUFnQjtBQVF0QixNQUFNLHVCQUF1QjtFQUMzQixZQUFZLE9BQWUsQ0FBRTtJQUMzQixLQUFLLENBQUM7SUFDTixJQUFJLENBQUMsSUFBSSxHQUFHO0VBQ2Q7QUFDRjtBQUVBOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Q0FrQkMsR0FDRCxPQUFPLE1BQU0sWUFBWSxDQUFDO0VBQ3hCLE1BQU0sVUFDSixRQUFRLE9BQU8sSUFDZixDQUFDO0lBQ0MsTUFBTSxNQUFNLElBQUksU0FBUyxlQUFlO01BQ3RDLFFBQVE7SUFDVjtJQUNBLE1BQU0sSUFBSSxjQUFjLEtBQUs7TUFBRTtJQUFJO0VBQ3JDLENBQUM7RUFDSCxNQUFNLFVBQVUsUUFBUSxPQUFPO0VBRS9CLE9BQU8sZUFBZSxVQUFVLENBQUMsRUFBRSxJQUFJO0lBQ3JDLElBQUksQ0FBQyxFQUFFLEdBQUcsQ0FBQyxHQUFHLENBQUMsSUFBSSxFQUFFO01BQ25CLDRCQUE0QjtNQUM1QixPQUFPO0lBQ1Q7SUFFQSxJQUFJLEVBQUUsR0FBRyxDQUFDLEdBQUcsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLG1CQUFtQjtNQUMzQyw4RUFBOEU7TUFDOUUsTUFBTSxnQkFBZ0IsU0FBUyxFQUFFLEdBQUcsQ0FBQyxHQUFHLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQyxxQkFBcUIsS0FBSztNQUMvRSxPQUFPLGdCQUFnQixVQUFVLFFBQVEsS0FBSztJQUNoRDtJQUVBLGtDQUFrQztJQUVsQyxJQUFJLE9BQU87SUFDWCxNQUFNLFlBQVksRUFBRSxHQUFHLENBQUMsR0FBRyxDQUFDLElBQUksQ0FBQyxTQUFTO0lBQzFDLE1BQU0sU0FBUyxJQUFJLGVBQWU7TUFDaEMsTUFBTSxPQUFNLFVBQVU7UUFDcEIsSUFBSTtVQUNGLE9BQVM7WUFDUCxNQUFNLEVBQUUsSUFBSSxFQUFFLEtBQUssRUFBRSxHQUFHLE1BQU0sVUFBVSxJQUFJO1lBQzVDLElBQUksTUFBTTtjQUNSO1lBQ0Y7WUFDQSxRQUFRLE1BQU0sTUFBTTtZQUNwQixJQUFJLE9BQU8sU0FBUztjQUNsQixXQUFXLEtBQUssQ0FBQyxJQUFJLGVBQWU7Y0FDcEM7WUFDRjtZQUVBLFdBQVcsT0FBTyxDQUFDO1VBQ3JCO1FBQ0YsU0FBVTtVQUNSLFdBQVcsS0FBSztRQUNsQjtNQUNGO0lBQ0Y7SUFFQSxFQUFFLEdBQUcsQ0FBQyxHQUFHLEdBQUcsSUFBSSxRQUFRLEVBQUUsR0FBRyxDQUFDLEdBQUcsRUFBRTtNQUFFLE1BQU07SUFBTztJQUVsRCxNQUFNO0lBRU4sSUFBSSxFQUFFLEtBQUssWUFBWSxnQkFBZ0I7TUFDckMsRUFBRSxHQUFHLEdBQUcsTUFBTSxRQUFRO0lBQ3hCO0VBQ0Y7QUFDRixFQUFDIn0=