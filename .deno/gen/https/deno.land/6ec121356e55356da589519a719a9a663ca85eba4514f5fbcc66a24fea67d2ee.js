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
      return this.res;
    }
    return new Response(this.message, {
      status: this.status
    });
  }
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjYvaHR0cC1leGNlcHRpb24udHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBTdGF0dXNDb2RlIH0gZnJvbSAnLi91dGlscy9odHRwLXN0YXR1cy50cydcblxudHlwZSBIVFRQRXhjZXB0aW9uT3B0aW9ucyA9IHtcbiAgcmVzPzogUmVzcG9uc2VcbiAgbWVzc2FnZT86IHN0cmluZ1xuICBjYXVzZT86IHVua25vd25cbn1cblxuLyoqXG4gKiBgSFRUUEV4Y2VwdGlvbmAgbXVzdCBiZSB1c2VkIHdoZW4gYSBmYXRhbCBlcnJvciBzdWNoIGFzIGF1dGhlbnRpY2F0aW9uIGZhaWx1cmUgb2NjdXJzLlxuICogQGV4YW1wbGVcbiAqIGBgYHRzXG4gKiBpbXBvcnQgeyBIVFRQRXhjZXB0aW9uIH0gZnJvbSAnaG9uby9odHRwLWV4Y2VwdGlvbidcbiAqXG4gKiAvLyAuLi5cbiAqXG4gKiBhcHAucG9zdCgnL2F1dGgnLCBhc3luYyAoYywgbmV4dCkgPT4ge1xuICogICAvLyBhdXRoZW50aWNhdGlvblxuICogICBpZiAoYXV0aG9yaXplZCA9PT0gZmFsc2UpIHtcbiAqICAgICB0aHJvdyBuZXcgSFRUUEV4Y2VwdGlvbig0MDEsIHsgbWVzc2FnZTogJ0N1c3RvbSBlcnJvciBtZXNzYWdlJyB9KVxuICogICB9XG4gKiAgIGF3YWl0IG5leHQoKVxuICogfSlcbiAqIGBgYFxuICogQHNlZSBodHRwczovL2hvbm8uZGV2L2FwaS9leGNlcHRpb25cbiAqL1xuZXhwb3J0IGNsYXNzIEhUVFBFeGNlcHRpb24gZXh0ZW5kcyBFcnJvciB7XG4gIHJlYWRvbmx5IHJlcz86IFJlc3BvbnNlXG4gIHJlYWRvbmx5IHN0YXR1czogU3RhdHVzQ29kZVxuXG4gIGNvbnN0cnVjdG9yKHN0YXR1czogU3RhdHVzQ29kZSA9IDUwMCwgb3B0aW9ucz86IEhUVFBFeGNlcHRpb25PcHRpb25zKSB7XG4gICAgc3VwZXIob3B0aW9ucz8ubWVzc2FnZSwgeyBjYXVzZTogb3B0aW9ucz8uY2F1c2UgfSlcbiAgICB0aGlzLnJlcyA9IG9wdGlvbnM/LnJlc1xuICAgIHRoaXMuc3RhdHVzID0gc3RhdHVzXG4gIH1cblxuICBnZXRSZXNwb25zZSgpOiBSZXNwb25zZSB7XG4gICAgaWYgKHRoaXMucmVzKSB7XG4gICAgICByZXR1cm4gdGhpcy5yZXNcbiAgICB9XG4gICAgcmV0dXJuIG5ldyBSZXNwb25zZSh0aGlzLm1lc3NhZ2UsIHtcbiAgICAgIHN0YXR1czogdGhpcy5zdGF0dXMsXG4gICAgfSlcbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQVFBOzs7Ozs7Ozs7Ozs7Ozs7OztDQWlCQyxHQUNELE9BQU8sTUFBTSxzQkFBc0I7RUFDeEIsSUFBYztFQUNkLE9BQWtCO0VBRTNCLFlBQVksU0FBcUIsR0FBRyxFQUFFLE9BQThCLENBQUU7SUFDcEUsS0FBSyxDQUFDLFNBQVMsU0FBUztNQUFFLE9BQU8sU0FBUztJQUFNO0lBQ2hELElBQUksQ0FBQyxHQUFHLEdBQUcsU0FBUztJQUNwQixJQUFJLENBQUMsTUFBTSxHQUFHO0VBQ2hCO0VBRUEsY0FBd0I7SUFDdEIsSUFBSSxJQUFJLENBQUMsR0FBRyxFQUFFO01BQ1osT0FBTyxJQUFJLENBQUMsR0FBRztJQUNqQjtJQUNBLE9BQU8sSUFBSSxTQUFTLElBQUksQ0FBQyxPQUFPLEVBQUU7TUFDaEMsUUFBUSxJQUFJLENBQUMsTUFBTTtJQUNyQjtFQUNGO0FBQ0YifQ==