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
    const url = new URL(c.req.url);
    let filename = options.path ?? decodeURI(url.pathname);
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
    let content = await getContent(path);
    if (!content) {
      let pathWithOutDefaultDocument = getFilePathWithoutDefaultDocument({
        filename,
        root
      });
      if (!pathWithOutDefaultDocument) {
        return await next();
      }
      pathWithOutDefaultDocument = pathResolve(pathWithOutDefaultDocument);
      content = await getContent(pathWithOutDefaultDocument);
      if (content) {
        path = pathWithOutDefaultDocument;
      }
    }
    if (content) {
      let mimeType = undefined;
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvbWlkZGxld2FyZS9zZXJ2ZS1zdGF0aWMvaW5kZXgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBDb250ZXh0IH0gZnJvbSAnLi4vLi4vY29udGV4dC50cydcbmltcG9ydCB0eXBlIHsgRW52LCBNaWRkbGV3YXJlSGFuZGxlciB9IGZyb20gJy4uLy4uL3R5cGVzLnRzJ1xuaW1wb3J0IHsgZ2V0RmlsZVBhdGgsIGdldEZpbGVQYXRoV2l0aG91dERlZmF1bHREb2N1bWVudCB9IGZyb20gJy4uLy4uL3V0aWxzL2ZpbGVwYXRoLnRzJ1xuaW1wb3J0IHsgZ2V0TWltZVR5cGUgfSBmcm9tICcuLi8uLi91dGlscy9taW1lLnRzJ1xuXG5leHBvcnQgdHlwZSBTZXJ2ZVN0YXRpY09wdGlvbnM8RSBleHRlbmRzIEVudiA9IEVudj4gPSB7XG4gIHJvb3Q/OiBzdHJpbmdcbiAgcGF0aD86IHN0cmluZ1xuICBtaW1lcz86IFJlY29yZDxzdHJpbmcsIHN0cmluZz5cbiAgcmV3cml0ZVJlcXVlc3RQYXRoPzogKHBhdGg6IHN0cmluZykgPT4gc3RyaW5nXG4gIG9uTm90Rm91bmQ/OiAocGF0aDogc3RyaW5nLCBjOiBDb250ZXh0PEU+KSA9PiB2b2lkIHwgUHJvbWlzZTx2b2lkPlxufVxuXG5jb25zdCBERUZBVUxUX0RPQ1VNRU5UID0gJ2luZGV4Lmh0bWwnXG5jb25zdCBkZWZhdWx0UGF0aFJlc29sdmUgPSAocGF0aDogc3RyaW5nKSA9PiBwYXRoXG5cbi8qKlxuICogVGhpcyBtaWRkbGV3YXJlIGlzIG5vdCBkaXJlY3RseSB1c2VkIGJ5IHRoZSB1c2VyLiBDcmVhdGUgYSB3cmFwcGVyIHNwZWNpZnlpbmcgYGdldENvbnRlbnQoKWAgYnkgdGhlIGVudmlyb25tZW50IHN1Y2ggYXMgRGVubyBvciBCdW4uXG4gKi9cbmV4cG9ydCBjb25zdCBzZXJ2ZVN0YXRpYyA9IDxFIGV4dGVuZHMgRW52ID0gRW52PihcbiAgb3B0aW9uczogU2VydmVTdGF0aWNPcHRpb25zPEU+ICYge1xuICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gICAgZ2V0Q29udGVudDogKHBhdGg6IHN0cmluZykgPT4gYW55XG4gICAgcGF0aFJlc29sdmU/OiAocGF0aDogc3RyaW5nKSA9PiBzdHJpbmdcbiAgfVxuKTogTWlkZGxld2FyZUhhbmRsZXIgPT4ge1xuICByZXR1cm4gYXN5bmMgKGMsIG5leHQpID0+IHtcbiAgICAvLyBEbyBub3RoaW5nIGlmIFJlc3BvbnNlIGlzIGFscmVhZHkgc2V0XG4gICAgaWYgKGMuZmluYWxpemVkKSB7XG4gICAgICBhd2FpdCBuZXh0KClcbiAgICAgIHJldHVyblxuICAgIH1cbiAgICBjb25zdCB1cmwgPSBuZXcgVVJMKGMucmVxLnVybClcblxuICAgIGxldCBmaWxlbmFtZSA9IG9wdGlvbnMucGF0aCA/PyBkZWNvZGVVUkkodXJsLnBhdGhuYW1lKVxuICAgIGZpbGVuYW1lID0gb3B0aW9ucy5yZXdyaXRlUmVxdWVzdFBhdGggPyBvcHRpb25zLnJld3JpdGVSZXF1ZXN0UGF0aChmaWxlbmFtZSkgOiBmaWxlbmFtZVxuICAgIGNvbnN0IHJvb3QgPSBvcHRpb25zLnJvb3RcblxuICAgIGxldCBwYXRoID0gZ2V0RmlsZVBhdGgoe1xuICAgICAgZmlsZW5hbWUsXG4gICAgICByb290LFxuICAgICAgZGVmYXVsdERvY3VtZW50OiBERUZBVUxUX0RPQ1VNRU5ULFxuICAgIH0pXG5cbiAgICBpZiAoIXBhdGgpIHtcbiAgICAgIHJldHVybiBhd2FpdCBuZXh0KClcbiAgICB9XG5cbiAgICBjb25zdCBnZXRDb250ZW50ID0gb3B0aW9ucy5nZXRDb250ZW50XG4gICAgY29uc3QgcGF0aFJlc29sdmUgPSBvcHRpb25zLnBhdGhSZXNvbHZlID8/IGRlZmF1bHRQYXRoUmVzb2x2ZVxuXG4gICAgcGF0aCA9IHBhdGhSZXNvbHZlKHBhdGgpXG4gICAgbGV0IGNvbnRlbnQgPSBhd2FpdCBnZXRDb250ZW50KHBhdGgpXG5cbiAgICBpZiAoIWNvbnRlbnQpIHtcbiAgICAgIGxldCBwYXRoV2l0aE91dERlZmF1bHREb2N1bWVudCA9IGdldEZpbGVQYXRoV2l0aG91dERlZmF1bHREb2N1bWVudCh7XG4gICAgICAgIGZpbGVuYW1lLFxuICAgICAgICByb290LFxuICAgICAgfSlcbiAgICAgIGlmICghcGF0aFdpdGhPdXREZWZhdWx0RG9jdW1lbnQpIHtcbiAgICAgICAgcmV0dXJuIGF3YWl0IG5leHQoKVxuICAgICAgfVxuICAgICAgcGF0aFdpdGhPdXREZWZhdWx0RG9jdW1lbnQgPSBwYXRoUmVzb2x2ZShwYXRoV2l0aE91dERlZmF1bHREb2N1bWVudClcbiAgICAgIGNvbnRlbnQgPSBhd2FpdCBnZXRDb250ZW50KHBhdGhXaXRoT3V0RGVmYXVsdERvY3VtZW50KVxuICAgICAgaWYgKGNvbnRlbnQpIHtcbiAgICAgICAgcGF0aCA9IHBhdGhXaXRoT3V0RGVmYXVsdERvY3VtZW50XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGNvbnRlbnQpIHtcbiAgICAgIGxldCBtaW1lVHlwZTogc3RyaW5nIHwgdW5kZWZpbmVkID0gdW5kZWZpbmVkXG4gICAgICBpZiAob3B0aW9ucy5taW1lcykge1xuICAgICAgICBtaW1lVHlwZSA9IGdldE1pbWVUeXBlKHBhdGgsIG9wdGlvbnMubWltZXMpID8/IGdldE1pbWVUeXBlKHBhdGgpXG4gICAgICB9IGVsc2Uge1xuICAgICAgICBtaW1lVHlwZSA9IGdldE1pbWVUeXBlKHBhdGgpXG4gICAgICB9XG4gICAgICBpZiAobWltZVR5cGUpIHtcbiAgICAgICAgYy5oZWFkZXIoJ0NvbnRlbnQtVHlwZScsIG1pbWVUeXBlKVxuICAgICAgfVxuICAgICAgcmV0dXJuIGMuYm9keShjb250ZW50KVxuICAgIH1cblxuICAgIGF3YWl0IG9wdGlvbnMub25Ob3RGb3VuZD8uKHBhdGgsIGMpXG4gICAgYXdhaXQgbmV4dCgpXG4gICAgcmV0dXJuXG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFFQSxTQUFTLFdBQVcsRUFBRSxpQ0FBaUMsUUFBUSwwQkFBeUI7QUFDeEYsU0FBUyxXQUFXLFFBQVEsc0JBQXFCO0FBVWpELE1BQU0sbUJBQW1CO0FBQ3pCLE1BQU0scUJBQXFCLENBQUMsT0FBaUI7QUFFN0M7O0NBRUMsR0FDRCxPQUFPLE1BQU0sY0FBYyxDQUN6QjtFQU1BLE9BQU8sT0FBTyxHQUFHO0lBQ2Ysd0NBQXdDO0lBQ3hDLElBQUksRUFBRSxTQUFTLEVBQUU7TUFDZixNQUFNO01BQ047SUFDRjtJQUNBLE1BQU0sTUFBTSxJQUFJLElBQUksRUFBRSxHQUFHLENBQUMsR0FBRztJQUU3QixJQUFJLFdBQVcsUUFBUSxJQUFJLElBQUksVUFBVSxJQUFJLFFBQVE7SUFDckQsV0FBVyxRQUFRLGtCQUFrQixHQUFHLFFBQVEsa0JBQWtCLENBQUMsWUFBWTtJQUMvRSxNQUFNLE9BQU8sUUFBUSxJQUFJO0lBRXpCLElBQUksT0FBTyxZQUFZO01BQ3JCO01BQ0E7TUFDQSxpQkFBaUI7SUFDbkI7SUFFQSxJQUFJLENBQUMsTUFBTTtNQUNULE9BQU8sTUFBTTtJQUNmO0lBRUEsTUFBTSxhQUFhLFFBQVEsVUFBVTtJQUNyQyxNQUFNLGNBQWMsUUFBUSxXQUFXLElBQUk7SUFFM0MsT0FBTyxZQUFZO0lBQ25CLElBQUksVUFBVSxNQUFNLFdBQVc7SUFFL0IsSUFBSSxDQUFDLFNBQVM7TUFDWixJQUFJLDZCQUE2QixrQ0FBa0M7UUFDakU7UUFDQTtNQUNGO01BQ0EsSUFBSSxDQUFDLDRCQUE0QjtRQUMvQixPQUFPLE1BQU07TUFDZjtNQUNBLDZCQUE2QixZQUFZO01BQ3pDLFVBQVUsTUFBTSxXQUFXO01BQzNCLElBQUksU0FBUztRQUNYLE9BQU87TUFDVDtJQUNGO0lBRUEsSUFBSSxTQUFTO01BQ1gsSUFBSSxXQUErQjtNQUNuQyxJQUFJLFFBQVEsS0FBSyxFQUFFO1FBQ2pCLFdBQVcsWUFBWSxNQUFNLFFBQVEsS0FBSyxLQUFLLFlBQVk7TUFDN0QsT0FBTztRQUNMLFdBQVcsWUFBWTtNQUN6QjtNQUNBLElBQUksVUFBVTtRQUNaLEVBQUUsTUFBTSxDQUFDLGdCQUFnQjtNQUMzQjtNQUNBLE9BQU8sRUFBRSxJQUFJLENBQUM7SUFDaEI7SUFFQSxNQUFNLFFBQVEsVUFBVSxHQUFHLE1BQU07SUFDakMsTUFBTTtJQUNOO0VBQ0Y7QUFDRixFQUFDIn0=