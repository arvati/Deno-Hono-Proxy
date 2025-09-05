import { serveStatic as baseServeStatic } from '../../middleware/serve-static/index.ts';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const { open } = Deno;
export const serveStatic = (options)=>{
  return async function serveStatic(c, next) {
    const getContent = async (path)=>{
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let file;
      try {
        file = await open(path);
      } catch (e) {
        console.warn(`${e}`);
      }
      return file ? file.readable : undefined;
    };
    const pathResolve = (path)=>{
      return `./${path}`;
    };
    return baseServeStatic({
      ...options,
      getContent,
      pathResolve
    })(c, next);
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvYWRhcHRlci9kZW5vL3NlcnZlLXN0YXRpYy50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IFNlcnZlU3RhdGljT3B0aW9ucyB9IGZyb20gJy4uLy4uL21pZGRsZXdhcmUvc2VydmUtc3RhdGljL2luZGV4LnRzJ1xuaW1wb3J0IHsgc2VydmVTdGF0aWMgYXMgYmFzZVNlcnZlU3RhdGljIH0gZnJvbSAnLi4vLi4vbWlkZGxld2FyZS9zZXJ2ZS1zdGF0aWMvaW5kZXgudHMnXG5pbXBvcnQgdHlwZSB7IEVudiwgTWlkZGxld2FyZUhhbmRsZXIgfSBmcm9tICcuLi8uLi90eXBlcy50cydcblxuLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9iYW4tdHMtY29tbWVudFxuLy8gQHRzLWlnbm9yZVxuY29uc3QgeyBvcGVuIH0gPSBEZW5vXG5cbmV4cG9ydCBjb25zdCBzZXJ2ZVN0YXRpYyA9IDxFIGV4dGVuZHMgRW52ID0gRW52PihcbiAgb3B0aW9uczogU2VydmVTdGF0aWNPcHRpb25zPEU+XG4pOiBNaWRkbGV3YXJlSGFuZGxlciA9PiB7XG4gIHJldHVybiBhc3luYyBmdW5jdGlvbiBzZXJ2ZVN0YXRpYyhjLCBuZXh0KSB7XG4gICAgY29uc3QgZ2V0Q29udGVudCA9IGFzeW5jIChwYXRoOiBzdHJpbmcpID0+IHtcbiAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgICBsZXQgZmlsZTogYW55XG4gICAgICB0cnkge1xuICAgICAgICBmaWxlID0gYXdhaXQgb3BlbihwYXRoKVxuICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICBjb25zb2xlLndhcm4oYCR7ZX1gKVxuICAgICAgfVxuICAgICAgcmV0dXJuIGZpbGUgPyBmaWxlLnJlYWRhYmxlIDogdW5kZWZpbmVkXG4gICAgfVxuICAgIGNvbnN0IHBhdGhSZXNvbHZlID0gKHBhdGg6IHN0cmluZykgPT4ge1xuICAgICAgcmV0dXJuIGAuLyR7cGF0aH1gXG4gICAgfVxuICAgIHJldHVybiBiYXNlU2VydmVTdGF0aWMoe1xuICAgICAgLi4ub3B0aW9ucyxcbiAgICAgIGdldENvbnRlbnQsXG4gICAgICBwYXRoUmVzb2x2ZSxcbiAgICB9KShjLCBuZXh0KVxuICB9XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQ0EsU0FBUyxlQUFlLGVBQWUsUUFBUSx5Q0FBd0M7QUFHdkYsNkRBQTZEO0FBQzdELGFBQWE7QUFDYixNQUFNLEVBQUUsSUFBSSxFQUFFLEdBQUc7QUFFakIsT0FBTyxNQUFNLGNBQWMsQ0FDekI7RUFFQSxPQUFPLGVBQWUsWUFBWSxDQUFDLEVBQUUsSUFBSTtJQUN2QyxNQUFNLGFBQWEsT0FBTztNQUN4Qiw4REFBOEQ7TUFDOUQsSUFBSTtNQUNKLElBQUk7UUFDRixPQUFPLE1BQU0sS0FBSztNQUNwQixFQUFFLE9BQU8sR0FBRztRQUNWLFFBQVEsSUFBSSxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUM7TUFDckI7TUFDQSxPQUFPLE9BQU8sS0FBSyxRQUFRLEdBQUc7SUFDaEM7SUFDQSxNQUFNLGNBQWMsQ0FBQztNQUNuQixPQUFPLENBQUMsRUFBRSxFQUFFLEtBQUssQ0FBQztJQUNwQjtJQUNBLE9BQU8sZ0JBQWdCO01BQ3JCLEdBQUcsT0FBTztNQUNWO01BQ0E7SUFDRixHQUFHLEdBQUc7RUFDUjtBQUNGLEVBQUMifQ==