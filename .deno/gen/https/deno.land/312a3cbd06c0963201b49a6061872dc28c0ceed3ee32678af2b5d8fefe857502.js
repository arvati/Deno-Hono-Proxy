import { getFilePath, getFilePathWithoutDefaultDocument } from '../../utils/filepath.ts';
import { getMimeType } from '../../utils/mime.ts';
const DEFAULT_DOCUMENT = 'index.html';
const defaultPathResolve = (path)=>path;
/**
 * This middleware is not directly used by the user. Create a wrapper specifying `getContent()` by the environment such as Deno or Bun.
 */ export const serveStatic = (options)=>{
  return async (c, next)=>{
    // Do nothing if Response is already set
    if (c.finalized) {
      await next();
      return;
    }
    let filename = options.path ?? decodeURI(c.req.path);
    filename = options.rewriteRequestPath ? options.rewriteRequestPath(filename) : filename;
    const root = options.root;
    let path = getFilePath({
      filename,
      root,
      defaultDocument: DEFAULT_DOCUMENT
    });
    if (!path) {
      return await next();
    }
    const getContent = options.getContent;
    const pathResolve = options.pathResolve ?? defaultPathResolve;
    path = pathResolve(path);
    let content = await getContent(path, c);
    if (!content) {
      let pathWithOutDefaultDocument = getFilePathWithoutDefaultDocument({
        filename,
        root
      });
      if (!pathWithOutDefaultDocument) {
        return await next();
      }
      pathWithOutDefaultDocument = pathResolve(pathWithOutDefaultDocument);
      content = await getContent(pathWithOutDefaultDocument, c);
      if (content) {
        path = pathWithOutDefaultDocument;
      }
    }
    if (content instanceof Response) {
      return c.newResponse(content.body, content);
    }
    if (content) {
      let mimeType;
      if (options.mimes) {
        mimeType = getMimeType(path, options.mimes) ?? getMimeType(path);
      } else {
        mimeType = getMimeType(path);
      }
      if (mimeType) {
        c.header('Content-Type', mimeType);
      }
      return c.body(content);
    }
    await options.onNotFound?.(path, c);
    await next();
    return;
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvc2VydmUtc3RhdGljL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgQ29udGV4dCwgRGF0YSB9IGZyb20gJy4uLy4uL2NvbnRleHQudHMnXG5pbXBvcnQgdHlwZSB7IEVudiwgTWlkZGxld2FyZUhhbmRsZXIgfSBmcm9tICcuLi8uLi90eXBlcy50cydcbmltcG9ydCB7IGdldEZpbGVQYXRoLCBnZXRGaWxlUGF0aFdpdGhvdXREZWZhdWx0RG9jdW1lbnQgfSBmcm9tICcuLi8uLi91dGlscy9maWxlcGF0aC50cydcbmltcG9ydCB7IGdldE1pbWVUeXBlIH0gZnJvbSAnLi4vLi4vdXRpbHMvbWltZS50cydcblxuZXhwb3J0IHR5cGUgU2VydmVTdGF0aWNPcHRpb25zPEUgZXh0ZW5kcyBFbnYgPSBFbnY+ID0ge1xuICByb290Pzogc3RyaW5nXG4gIHBhdGg/OiBzdHJpbmdcbiAgbWltZXM/OiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+XG4gIHJld3JpdGVSZXF1ZXN0UGF0aD86IChwYXRoOiBzdHJpbmcpID0+IHN0cmluZ1xuICBvbk5vdEZvdW5kPzogKHBhdGg6IHN0cmluZywgYzogQ29udGV4dDxFPikgPT4gdm9pZCB8IFByb21pc2U8dm9pZD5cbn1cblxuY29uc3QgREVGQVVMVF9ET0NVTUVOVCA9ICdpbmRleC5odG1sJ1xuY29uc3QgZGVmYXVsdFBhdGhSZXNvbHZlID0gKHBhdGg6IHN0cmluZykgPT4gcGF0aFxuXG4vKipcbiAqIFRoaXMgbWlkZGxld2FyZSBpcyBub3QgZGlyZWN0bHkgdXNlZCBieSB0aGUgdXNlci4gQ3JlYXRlIGEgd3JhcHBlciBzcGVjaWZ5aW5nIGBnZXRDb250ZW50KClgIGJ5IHRoZSBlbnZpcm9ubWVudCBzdWNoIGFzIERlbm8gb3IgQnVuLlxuICovXG5leHBvcnQgY29uc3Qgc2VydmVTdGF0aWMgPSA8RSBleHRlbmRzIEVudiA9IEVudj4oXG4gIG9wdGlvbnM6IFNlcnZlU3RhdGljT3B0aW9uczxFPiAmIHtcbiAgICBnZXRDb250ZW50OiAocGF0aDogc3RyaW5nLCBjOiBDb250ZXh0PEU+KSA9PiBQcm9taXNlPERhdGEgfCBSZXNwb25zZSB8IG51bGw+XG4gICAgcGF0aFJlc29sdmU/OiAocGF0aDogc3RyaW5nKSA9PiBzdHJpbmdcbiAgfVxuKTogTWlkZGxld2FyZUhhbmRsZXIgPT4ge1xuICByZXR1cm4gYXN5bmMgKGMsIG5leHQpID0+IHtcbiAgICAvLyBEbyBub3RoaW5nIGlmIFJlc3BvbnNlIGlzIGFscmVhZHkgc2V0XG4gICAgaWYgKGMuZmluYWxpemVkKSB7XG4gICAgICBhd2FpdCBuZXh0KClcbiAgICAgIHJldHVyblxuICAgIH1cblxuICAgIGxldCBmaWxlbmFtZSA9IG9wdGlvbnMucGF0aCA/PyBkZWNvZGVVUkkoYy5yZXEucGF0aClcbiAgICBmaWxlbmFtZSA9IG9wdGlvbnMucmV3cml0ZVJlcXVlc3RQYXRoID8gb3B0aW9ucy5yZXdyaXRlUmVxdWVzdFBhdGgoZmlsZW5hbWUpIDogZmlsZW5hbWVcbiAgICBjb25zdCByb290ID0gb3B0aW9ucy5yb290XG5cbiAgICBsZXQgcGF0aCA9IGdldEZpbGVQYXRoKHtcbiAgICAgIGZpbGVuYW1lLFxuICAgICAgcm9vdCxcbiAgICAgIGRlZmF1bHREb2N1bWVudDogREVGQVVMVF9ET0NVTUVOVCxcbiAgICB9KVxuXG4gICAgaWYgKCFwYXRoKSB7XG4gICAgICByZXR1cm4gYXdhaXQgbmV4dCgpXG4gICAgfVxuXG4gICAgY29uc3QgZ2V0Q29udGVudCA9IG9wdGlvbnMuZ2V0Q29udGVudFxuICAgIGNvbnN0IHBhdGhSZXNvbHZlID0gb3B0aW9ucy5wYXRoUmVzb2x2ZSA/PyBkZWZhdWx0UGF0aFJlc29sdmVcblxuICAgIHBhdGggPSBwYXRoUmVzb2x2ZShwYXRoKVxuICAgIGxldCBjb250ZW50ID0gYXdhaXQgZ2V0Q29udGVudChwYXRoLCBjKVxuXG4gICAgaWYgKCFjb250ZW50KSB7XG4gICAgICBsZXQgcGF0aFdpdGhPdXREZWZhdWx0RG9jdW1lbnQgPSBnZXRGaWxlUGF0aFdpdGhvdXREZWZhdWx0RG9jdW1lbnQoe1xuICAgICAgICBmaWxlbmFtZSxcbiAgICAgICAgcm9vdCxcbiAgICAgIH0pXG4gICAgICBpZiAoIXBhdGhXaXRoT3V0RGVmYXVsdERvY3VtZW50KSB7XG4gICAgICAgIHJldHVybiBhd2FpdCBuZXh0KClcbiAgICAgIH1cbiAgICAgIHBhdGhXaXRoT3V0RGVmYXVsdERvY3VtZW50ID0gcGF0aFJlc29sdmUocGF0aFdpdGhPdXREZWZhdWx0RG9jdW1lbnQpXG4gICAgICBjb250ZW50ID0gYXdhaXQgZ2V0Q29udGVudChwYXRoV2l0aE91dERlZmF1bHREb2N1bWVudCwgYylcbiAgICAgIGlmIChjb250ZW50KSB7XG4gICAgICAgIHBhdGggPSBwYXRoV2l0aE91dERlZmF1bHREb2N1bWVudFxuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChjb250ZW50IGluc3RhbmNlb2YgUmVzcG9uc2UpIHtcbiAgICAgIHJldHVybiBjLm5ld1Jlc3BvbnNlKGNvbnRlbnQuYm9keSwgY29udGVudClcbiAgICB9XG5cbiAgICBpZiAoY29udGVudCkge1xuICAgICAgbGV0IG1pbWVUeXBlOiBzdHJpbmcgfCB1bmRlZmluZWRcbiAgICAgIGlmIChvcHRpb25zLm1pbWVzKSB7XG4gICAgICAgIG1pbWVUeXBlID0gZ2V0TWltZVR5cGUocGF0aCwgb3B0aW9ucy5taW1lcykgPz8gZ2V0TWltZVR5cGUocGF0aClcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG1pbWVUeXBlID0gZ2V0TWltZVR5cGUocGF0aClcbiAgICAgIH1cbiAgICAgIGlmIChtaW1lVHlwZSkge1xuICAgICAgICBjLmhlYWRlcignQ29udGVudC1UeXBlJywgbWltZVR5cGUpXG4gICAgICB9XG4gICAgICByZXR1cm4gYy5ib2R5KGNvbnRlbnQpXG4gICAgfVxuXG4gICAgYXdhaXQgb3B0aW9ucy5vbk5vdEZvdW5kPy4ocGF0aCwgYylcbiAgICBhd2FpdCBuZXh0KClcbiAgICByZXR1cm5cbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUVBLFNBQVMsV0FBVyxFQUFFLGlDQUFpQyxRQUFRLDBCQUF5QjtBQUN4RixTQUFTLFdBQVcsUUFBUSxzQkFBcUI7QUFVakQsTUFBTSxtQkFBbUI7QUFDekIsTUFBTSxxQkFBcUIsQ0FBQyxPQUFpQjtBQUU3Qzs7Q0FFQyxHQUNELE9BQU8sTUFBTSxjQUFjLENBQ3pCO0VBS0EsT0FBTyxPQUFPLEdBQUc7SUFDZix3Q0FBd0M7SUFDeEMsSUFBSSxFQUFFLFNBQVMsRUFBRTtNQUNmLE1BQU07TUFDTjtJQUNGO0lBRUEsSUFBSSxXQUFXLFFBQVEsSUFBSSxJQUFJLFVBQVUsRUFBRSxHQUFHLENBQUMsSUFBSTtJQUNuRCxXQUFXLFFBQVEsa0JBQWtCLEdBQUcsUUFBUSxrQkFBa0IsQ0FBQyxZQUFZO0lBQy9FLE1BQU0sT0FBTyxRQUFRLElBQUk7SUFFekIsSUFBSSxPQUFPLFlBQVk7TUFDckI7TUFDQTtNQUNBLGlCQUFpQjtJQUNuQjtJQUVBLElBQUksQ0FBQyxNQUFNO01BQ1QsT0FBTyxNQUFNO0lBQ2Y7SUFFQSxNQUFNLGFBQWEsUUFBUSxVQUFVO0lBQ3JDLE1BQU0sY0FBYyxRQUFRLFdBQVcsSUFBSTtJQUUzQyxPQUFPLFlBQVk7SUFDbkIsSUFBSSxVQUFVLE1BQU0sV0FBVyxNQUFNO0lBRXJDLElBQUksQ0FBQyxTQUFTO01BQ1osSUFBSSw2QkFBNkIsa0NBQWtDO1FBQ2pFO1FBQ0E7TUFDRjtNQUNBLElBQUksQ0FBQyw0QkFBNEI7UUFDL0IsT0FBTyxNQUFNO01BQ2Y7TUFDQSw2QkFBNkIsWUFBWTtNQUN6QyxVQUFVLE1BQU0sV0FBVyw0QkFBNEI7TUFDdkQsSUFBSSxTQUFTO1FBQ1gsT0FBTztNQUNUO0lBQ0Y7SUFFQSxJQUFJLG1CQUFtQixVQUFVO01BQy9CLE9BQU8sRUFBRSxXQUFXLENBQUMsUUFBUSxJQUFJLEVBQUU7SUFDckM7SUFFQSxJQUFJLFNBQVM7TUFDWCxJQUFJO01BQ0osSUFBSSxRQUFRLEtBQUssRUFBRTtRQUNqQixXQUFXLFlBQVksTUFBTSxRQUFRLEtBQUssS0FBSyxZQUFZO01BQzdELE9BQU87UUFDTCxXQUFXLFlBQVk7TUFDekI7TUFDQSxJQUFJLFVBQVU7UUFDWixFQUFFLE1BQU0sQ0FBQyxnQkFBZ0I7TUFDM0I7TUFDQSxPQUFPLEVBQUUsSUFBSSxDQUFDO0lBQ2hCO0lBRUEsTUFBTSxRQUFRLFVBQVUsR0FBRyxNQUFNO0lBQ2pDLE1BQU07SUFDTjtFQUNGO0FBQ0YsRUFBQyJ9