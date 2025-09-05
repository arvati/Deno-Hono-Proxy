/**
 * `HTTPException` must be used when a fatal error such as authentication failure occurs.
 * @example
 * ```ts
 * import { HTTPException } from 'hono/http-exception'
 *
 * // ...
 *
 * app.post('/auth', async (c, next) => {
 *   // authentication
 *   if (authorized === false) {
 *     throw new HTTPException(401, { message: 'Custom error message' })
 *   }
 *   await next()
 * })
 * ```
 * @see https://hono.dev/api/exception
 */ export class HTTPException extends Error {
  res;
  status;
  constructor(status = 500, options){
    super(options?.message, {
      cause: options?.cause
    });
    this.res = options?.res;
    this.status = status;
  }
  getResponse() {
    if (this.res) {
      const newResponse = new Response(this.res.body, {
        status: this.status,
        headers: this.res.headers
      });
      return newResponse;
    }
    return new Response(this.message, {
      status: this.status
    });
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2h0dHAtZXhjZXB0aW9uLnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgU3RhdHVzQ29kZSB9IGZyb20gJy4vdXRpbHMvaHR0cC1zdGF0dXMudHMnXG5cbnR5cGUgSFRUUEV4Y2VwdGlvbk9wdGlvbnMgPSB7XG4gIHJlcz86IFJlc3BvbnNlXG4gIG1lc3NhZ2U/OiBzdHJpbmdcbiAgY2F1c2U/OiB1bmtub3duXG59XG5cbi8qKlxuICogYEhUVFBFeGNlcHRpb25gIG11c3QgYmUgdXNlZCB3aGVuIGEgZmF0YWwgZXJyb3Igc3VjaCBhcyBhdXRoZW50aWNhdGlvbiBmYWlsdXJlIG9jY3Vycy5cbiAqIEBleGFtcGxlXG4gKiBgYGB0c1xuICogaW1wb3J0IHsgSFRUUEV4Y2VwdGlvbiB9IGZyb20gJ2hvbm8vaHR0cC1leGNlcHRpb24nXG4gKlxuICogLy8gLi4uXG4gKlxuICogYXBwLnBvc3QoJy9hdXRoJywgYXN5bmMgKGMsIG5leHQpID0+IHtcbiAqICAgLy8gYXV0aGVudGljYXRpb25cbiAqICAgaWYgKGF1dGhvcml6ZWQgPT09IGZhbHNlKSB7XG4gKiAgICAgdGhyb3cgbmV3IEhUVFBFeGNlcHRpb24oNDAxLCB7IG1lc3NhZ2U6ICdDdXN0b20gZXJyb3IgbWVzc2FnZScgfSlcbiAqICAgfVxuICogICBhd2FpdCBuZXh0KClcbiAqIH0pXG4gKiBgYGBcbiAqIEBzZWUgaHR0cHM6Ly9ob25vLmRldi9hcGkvZXhjZXB0aW9uXG4gKi9cbmV4cG9ydCBjbGFzcyBIVFRQRXhjZXB0aW9uIGV4dGVuZHMgRXJyb3Ige1xuICByZWFkb25seSByZXM/OiBSZXNwb25zZVxuICByZWFkb25seSBzdGF0dXM6IFN0YXR1c0NvZGVcblxuICBjb25zdHJ1Y3RvcihzdGF0dXM6IFN0YXR1c0NvZGUgPSA1MDAsIG9wdGlvbnM/OiBIVFRQRXhjZXB0aW9uT3B0aW9ucykge1xuICAgIHN1cGVyKG9wdGlvbnM/Lm1lc3NhZ2UsIHsgY2F1c2U6IG9wdGlvbnM/LmNhdXNlIH0pXG4gICAgdGhpcy5yZXMgPSBvcHRpb25zPy5yZXNcbiAgICB0aGlzLnN0YXR1cyA9IHN0YXR1c1xuICB9XG5cbiAgZ2V0UmVzcG9uc2UoKTogUmVzcG9uc2Uge1xuICAgIGlmICh0aGlzLnJlcykge1xuICAgICAgY29uc3QgbmV3UmVzcG9uc2UgPSBuZXcgUmVzcG9uc2UodGhpcy5yZXMuYm9keSwge1xuICAgICAgICBzdGF0dXM6IHRoaXMuc3RhdHVzLFxuICAgICAgICBoZWFkZXJzOiB0aGlzLnJlcy5oZWFkZXJzLFxuICAgICAgfSlcbiAgICAgIHJldHVybiBuZXdSZXNwb25zZVxuICAgIH1cbiAgICByZXR1cm4gbmV3IFJlc3BvbnNlKHRoaXMubWVzc2FnZSwge1xuICAgICAgc3RhdHVzOiB0aGlzLnN0YXR1cyxcbiAgICB9KVxuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBUUE7Ozs7Ozs7Ozs7Ozs7Ozs7O0NBaUJDLEdBQ0QsT0FBTyxNQUFNLHNCQUFzQjtFQUN4QixJQUFjO0VBQ2QsT0FBa0I7RUFFM0IsWUFBWSxTQUFxQixHQUFHLEVBQUUsT0FBOEIsQ0FBRTtJQUNwRSxLQUFLLENBQUMsU0FBUyxTQUFTO01BQUUsT0FBTyxTQUFTO0lBQU07SUFDaEQsSUFBSSxDQUFDLEdBQUcsR0FBRyxTQUFTO0lBQ3BCLElBQUksQ0FBQyxNQUFNLEdBQUc7RUFDaEI7RUFFQSxjQUF3QjtJQUN0QixJQUFJLElBQUksQ0FBQyxHQUFHLEVBQUU7TUFDWixNQUFNLGNBQWMsSUFBSSxTQUFTLElBQUksQ0FBQyxHQUFHLENBQUMsSUFBSSxFQUFFO1FBQzlDLFFBQVEsSUFBSSxDQUFDLE1BQU07UUFDbkIsU0FBUyxJQUFJLENBQUMsR0FBRyxDQUFDLE9BQU87TUFDM0I7TUFDQSxPQUFPO0lBQ1Q7SUFDQSxPQUFPLElBQUksU0FBUyxJQUFJLENBQUMsT0FBTyxFQUFFO01BQ2hDLFFBQVEsSUFBSSxDQUFDLE1BQU07SUFDckI7RUFDRjtBQUNGIn0=