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
      return file ? file.readable : null;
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2FkYXB0ZXIvZGVuby9zZXJ2ZS1zdGF0aWMudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBTZXJ2ZVN0YXRpY09wdGlvbnMgfSBmcm9tICcuLi8uLi9taWRkbGV3YXJlL3NlcnZlLXN0YXRpYy9pbmRleC50cydcbmltcG9ydCB7IHNlcnZlU3RhdGljIGFzIGJhc2VTZXJ2ZVN0YXRpYyB9IGZyb20gJy4uLy4uL21pZGRsZXdhcmUvc2VydmUtc3RhdGljL2luZGV4LnRzJ1xuaW1wb3J0IHR5cGUgeyBFbnYsIE1pZGRsZXdhcmVIYW5kbGVyIH0gZnJvbSAnLi4vLi4vdHlwZXMudHMnXG5cbi8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvYmFuLXRzLWNvbW1lbnRcbi8vIEB0cy1pZ25vcmVcbmNvbnN0IHsgb3BlbiB9ID0gRGVub1xuXG5leHBvcnQgY29uc3Qgc2VydmVTdGF0aWMgPSA8RSBleHRlbmRzIEVudiA9IEVudj4oXG4gIG9wdGlvbnM6IFNlcnZlU3RhdGljT3B0aW9uczxFPlxuKTogTWlkZGxld2FyZUhhbmRsZXIgPT4ge1xuICByZXR1cm4gYXN5bmMgZnVuY3Rpb24gc2VydmVTdGF0aWMoYywgbmV4dCkge1xuICAgIGNvbnN0IGdldENvbnRlbnQgPSBhc3luYyAocGF0aDogc3RyaW5nKSA9PiB7XG4gICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgbGV0IGZpbGU6IGFueVxuICAgICAgdHJ5IHtcbiAgICAgICAgZmlsZSA9IGF3YWl0IG9wZW4ocGF0aClcbiAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgY29uc29sZS53YXJuKGAke2V9YClcbiAgICAgIH1cbiAgICAgIHJldHVybiBmaWxlID8gZmlsZS5yZWFkYWJsZSA6IG51bGxcbiAgICB9XG4gICAgY29uc3QgcGF0aFJlc29sdmUgPSAocGF0aDogc3RyaW5nKSA9PiB7XG4gICAgICByZXR1cm4gYC4vJHtwYXRofWBcbiAgICB9XG4gICAgcmV0dXJuIGJhc2VTZXJ2ZVN0YXRpYyh7XG4gICAgICAuLi5vcHRpb25zLFxuICAgICAgZ2V0Q29udGVudCxcbiAgICAgIHBhdGhSZXNvbHZlLFxuICAgIH0pKGMsIG5leHQpXG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFDQSxTQUFTLGVBQWUsZUFBZSxRQUFRLHlDQUF3QztBQUd2Riw2REFBNkQ7QUFDN0QsYUFBYTtBQUNiLE1BQU0sRUFBRSxJQUFJLEVBQUUsR0FBRztBQUVqQixPQUFPLE1BQU0sY0FBYyxDQUN6QjtFQUVBLE9BQU8sZUFBZSxZQUFZLENBQUMsRUFBRSxJQUFJO0lBQ3ZDLE1BQU0sYUFBYSxPQUFPO01BQ3hCLDhEQUE4RDtNQUM5RCxJQUFJO01BQ0osSUFBSTtRQUNGLE9BQU8sTUFBTSxLQUFLO01BQ3BCLEVBQUUsT0FBTyxHQUFHO1FBQ1YsUUFBUSxJQUFJLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQztNQUNyQjtNQUNBLE9BQU8sT0FBTyxLQUFLLFFBQVEsR0FBRztJQUNoQztJQUNBLE1BQU0sY0FBYyxDQUFDO01BQ25CLE9BQU8sQ0FBQyxFQUFFLEVBQUUsS0FBSyxDQUFDO0lBQ3BCO0lBQ0EsT0FBTyxnQkFBZ0I7TUFDckIsR0FBRyxPQUFPO01BQ1Y7TUFDQTtJQUNGLEdBQUcsR0FBRztFQUNSO0FBQ0YsRUFBQyJ9