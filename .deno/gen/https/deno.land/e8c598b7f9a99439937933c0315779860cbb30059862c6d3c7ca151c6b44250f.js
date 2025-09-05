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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvbWlkZGxld2FyZS9ib2R5LWxpbWl0L2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgQ29udGV4dCB9IGZyb20gJy4uLy4uL2NvbnRleHQudHMnXG5pbXBvcnQgeyBIVFRQRXhjZXB0aW9uIH0gZnJvbSAnLi4vLi4vaHR0cC1leGNlcHRpb24udHMnXG5pbXBvcnQgdHlwZSB7IE1pZGRsZXdhcmVIYW5kbGVyIH0gZnJvbSAnLi4vLi4vdHlwZXMudHMnXG5cbmNvbnN0IEVSUk9SX01FU1NBR0UgPSAnUGF5bG9hZCBUb28gTGFyZ2UnXG5cbnR5cGUgT25FcnJvciA9IChjOiBDb250ZXh0KSA9PiBSZXNwb25zZSB8IFByb21pc2U8UmVzcG9uc2U+XG50eXBlIEJvZHlMaW1pdE9wdGlvbnMgPSB7XG4gIG1heFNpemU6IG51bWJlclxuICBvbkVycm9yPzogT25FcnJvclxufVxuXG5jbGFzcyBCb2R5TGltaXRFcnJvciBleHRlbmRzIEVycm9yIHtcbiAgY29uc3RydWN0b3IobWVzc2FnZTogc3RyaW5nKSB7XG4gICAgc3VwZXIobWVzc2FnZSlcbiAgICB0aGlzLm5hbWUgPSAnQm9keUxpbWl0RXJyb3InXG4gIH1cbn1cblxuLyoqXG4gKiBCb2R5IExpbWl0IE1pZGRsZXdhcmVcbiAqXG4gKiBAZXhhbXBsZVxuICogYGBgdHNcbiAqIGFwcC5wb3N0KFxuICogICcvaGVsbG8nLFxuICogIGJvZHlMaW1pdCh7XG4gKiAgICBtYXhTaXplOiAxMDAgKiAxMDI0LCAvLyAxMDBrYlxuICogICAgb25FcnJvcjogKGMpID0+IHtcbiAqICAgICAgcmV0dXJuIGMudGV4dCgnb3ZlcmZsb3cgOignLCA0MTMpXG4gKiAgICB9XG4gKiAgfSksXG4gKiAgKGMpID0+IHtcbiAqICAgIHJldHVybiBjLnRleHQoJ3Bhc3MgOiknKVxuICogIH1cbiAqIClcbiAqIGBgYFxuICovXG5leHBvcnQgY29uc3QgYm9keUxpbWl0ID0gKG9wdGlvbnM6IEJvZHlMaW1pdE9wdGlvbnMpOiBNaWRkbGV3YXJlSGFuZGxlciA9PiB7XG4gIGNvbnN0IG9uRXJyb3I6IE9uRXJyb3IgPVxuICAgIG9wdGlvbnMub25FcnJvciB8fFxuICAgICgoKSA9PiB7XG4gICAgICBjb25zdCByZXMgPSBuZXcgUmVzcG9uc2UoRVJST1JfTUVTU0FHRSwge1xuICAgICAgICBzdGF0dXM6IDQxMyxcbiAgICAgIH0pXG4gICAgICB0aHJvdyBuZXcgSFRUUEV4Y2VwdGlvbig0MTMsIHsgcmVzIH0pXG4gICAgfSlcbiAgY29uc3QgbWF4U2l6ZSA9IG9wdGlvbnMubWF4U2l6ZVxuXG4gIHJldHVybiBhc3luYyBmdW5jdGlvbiBib2R5TGltaXQoYywgbmV4dCkge1xuICAgIGlmICghYy5yZXEucmF3LmJvZHkpIHtcbiAgICAgIC8vIG1heWJlIEdFVCBvciBIRUFEIHJlcXVlc3RcbiAgICAgIHJldHVybiBuZXh0KClcbiAgICB9XG5cbiAgICBpZiAoYy5yZXEucmF3LmhlYWRlcnMuaGFzKCdjb250ZW50LWxlbmd0aCcpKSB7XG4gICAgICAvLyB3ZSBjYW4gdHJ1c3QgY29udGVudC1sZW5ndGggaGVhZGVyIGJlY2F1c2UgaXQncyBhbHJlYWR5IHZhbGlkYXRlZCBieSBzZXJ2ZXJcbiAgICAgIGNvbnN0IGNvbnRlbnRMZW5ndGggPSBwYXJzZUludChjLnJlcS5yYXcuaGVhZGVycy5nZXQoJ2NvbnRlbnQtbGVuZ3RoJykgfHwgJzAnLCAxMClcbiAgICAgIHJldHVybiBjb250ZW50TGVuZ3RoID4gbWF4U2l6ZSA/IG9uRXJyb3IoYykgOiBuZXh0KClcbiAgICB9XG5cbiAgICAvLyBtYXliZSBjaHVua2VkIHRyYW5zZmVyIGVuY29kaW5nXG5cbiAgICBsZXQgc2l6ZSA9IDBcbiAgICBjb25zdCByYXdSZWFkZXIgPSBjLnJlcS5yYXcuYm9keS5nZXRSZWFkZXIoKVxuICAgIGNvbnN0IHJlYWRlciA9IG5ldyBSZWFkYWJsZVN0cmVhbSh7XG4gICAgICBhc3luYyBzdGFydChjb250cm9sbGVyKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgZm9yICg7Oykge1xuICAgICAgICAgICAgY29uc3QgeyBkb25lLCB2YWx1ZSB9ID0gYXdhaXQgcmF3UmVhZGVyLnJlYWQoKVxuICAgICAgICAgICAgaWYgKGRvbmUpIHtcbiAgICAgICAgICAgICAgYnJlYWtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHNpemUgKz0gdmFsdWUubGVuZ3RoXG4gICAgICAgICAgICBpZiAoc2l6ZSA+IG1heFNpemUpIHtcbiAgICAgICAgICAgICAgY29udHJvbGxlci5lcnJvcihuZXcgQm9keUxpbWl0RXJyb3IoRVJST1JfTUVTU0FHRSkpXG4gICAgICAgICAgICAgIGJyZWFrXG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGNvbnRyb2xsZXIuZW5xdWV1ZSh2YWx1ZSlcbiAgICAgICAgICB9XG4gICAgICAgIH0gZmluYWxseSB7XG4gICAgICAgICAgY29udHJvbGxlci5jbG9zZSgpXG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSlcblxuICAgIGMucmVxLnJhdyA9IG5ldyBSZXF1ZXN0KGMucmVxLnJhdywgeyBib2R5OiByZWFkZXIgfSlcblxuICAgIGF3YWl0IG5leHQoKVxuXG4gICAgaWYgKGMuZXJyb3IgaW5zdGFuY2VvZiBCb2R5TGltaXRFcnJvcikge1xuICAgICAgYy5yZXMgPSBhd2FpdCBvbkVycm9yKGMpXG4gICAgfVxuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQ0EsU0FBUyxhQUFhLFFBQVEsMEJBQXlCO0FBR3ZELE1BQU0sZ0JBQWdCO0FBUXRCLE1BQU0sdUJBQXVCO0VBQzNCLFlBQVksT0FBZSxDQUFFO0lBQzNCLEtBQUssQ0FBQztJQUNOLElBQUksQ0FBQyxJQUFJLEdBQUc7RUFDZDtBQUNGO0FBRUE7Ozs7Ozs7Ozs7Ozs7Ozs7OztDQWtCQyxHQUNELE9BQU8sTUFBTSxZQUFZLENBQUM7RUFDeEIsTUFBTSxVQUNKLFFBQVEsT0FBTyxJQUNmLENBQUM7SUFDQyxNQUFNLE1BQU0sSUFBSSxTQUFTLGVBQWU7TUFDdEMsUUFBUTtJQUNWO0lBQ0EsTUFBTSxJQUFJLGNBQWMsS0FBSztNQUFFO0lBQUk7RUFDckMsQ0FBQztFQUNILE1BQU0sVUFBVSxRQUFRLE9BQU87RUFFL0IsT0FBTyxlQUFlLFVBQVUsQ0FBQyxFQUFFLElBQUk7SUFDckMsSUFBSSxDQUFDLEVBQUUsR0FBRyxDQUFDLEdBQUcsQ0FBQyxJQUFJLEVBQUU7TUFDbkIsNEJBQTRCO01BQzVCLE9BQU87SUFDVDtJQUVBLElBQUksRUFBRSxHQUFHLENBQUMsR0FBRyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsbUJBQW1CO01BQzNDLDhFQUE4RTtNQUM5RSxNQUFNLGdCQUFnQixTQUFTLEVBQUUsR0FBRyxDQUFDLEdBQUcsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLHFCQUFxQixLQUFLO01BQy9FLE9BQU8sZ0JBQWdCLFVBQVUsUUFBUSxLQUFLO0lBQ2hEO0lBRUEsa0NBQWtDO0lBRWxDLElBQUksT0FBTztJQUNYLE1BQU0sWUFBWSxFQUFFLEdBQUcsQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLFNBQVM7SUFDMUMsTUFBTSxTQUFTLElBQUksZUFBZTtNQUNoQyxNQUFNLE9BQU0sVUFBVTtRQUNwQixJQUFJO1VBQ0YsT0FBUztZQUNQLE1BQU0sRUFBRSxJQUFJLEVBQUUsS0FBSyxFQUFFLEdBQUcsTUFBTSxVQUFVLElBQUk7WUFDNUMsSUFBSSxNQUFNO2NBQ1I7WUFDRjtZQUNBLFFBQVEsTUFBTSxNQUFNO1lBQ3BCLElBQUksT0FBTyxTQUFTO2NBQ2xCLFdBQVcsS0FBSyxDQUFDLElBQUksZUFBZTtjQUNwQztZQUNGO1lBRUEsV0FBVyxPQUFPLENBQUM7VUFDckI7UUFDRixTQUFVO1VBQ1IsV0FBVyxLQUFLO1FBQ2xCO01BQ0Y7SUFDRjtJQUVBLEVBQUUsR0FBRyxDQUFDLEdBQUcsR0FBRyxJQUFJLFFBQVEsRUFBRSxHQUFHLENBQUMsR0FBRyxFQUFFO01BQUUsTUFBTTtJQUFPO0lBRWxELE1BQU07SUFFTixJQUFJLEVBQUUsS0FBSyxZQUFZLGdCQUFnQjtNQUNyQyxFQUFFLEdBQUcsR0FBRyxNQUFNLFFBQVE7SUFDeEI7RUFDRjtBQUNGLEVBQUMifQ==