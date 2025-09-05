import { escapeToBuffer, stringBufferToString, raw } from '../../utils/html.ts';
export { raw };
export const html = (strings, ...values)=>{
  const buffer = [
    ''
  ];
  for(let i = 0, len = strings.length - 1; i < len; i++){
    buffer[0] += strings[i];
    const children = values[i] instanceof Array ? values[i].flat(Infinity) : [
      values[i]
    ];
    for(let i = 0, len = children.length; i < len; i++){
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const child = children[i];
      if (typeof child === 'string') {
        escapeToBuffer(child, buffer);
      } else if (typeof child === 'number') {
        buffer[0] += child;
      } else if (typeof child === 'boolean' || child === null || child === undefined) {
        continue;
      } else if (typeof child === 'object' && child.isEscaped) {
        if (child.callbacks) {
          buffer.unshift('', child);
        } else {
          const tmp = child.toString();
          if (tmp instanceof Promise) {
            buffer.unshift('', tmp);
          } else {
            buffer[0] += tmp;
          }
        }
      } else if (child instanceof Promise) {
        buffer.unshift('', child);
      } else {
        escapeToBuffer(child.toString(), buffer);
      }
    }
  }
  buffer[0] += strings[strings.length - 1];
  return buffer.length === 1 ? raw(buffer[0]) : stringBufferToString(buffer);
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvaGVscGVyL2h0bWwvaW5kZXgudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgZXNjYXBlVG9CdWZmZXIsIHN0cmluZ0J1ZmZlclRvU3RyaW5nLCByYXcgfSBmcm9tICcuLi8uLi91dGlscy9odG1sLnRzJ1xuaW1wb3J0IHR5cGUgeyBTdHJpbmdCdWZmZXIsIEh0bWxFc2NhcGVkLCBIdG1sRXNjYXBlZFN0cmluZyB9IGZyb20gJy4uLy4uL3V0aWxzL2h0bWwudHMnXG5cbmV4cG9ydCB7IHJhdyB9XG5cbmV4cG9ydCBjb25zdCBodG1sID0gKFxuICBzdHJpbmdzOiBUZW1wbGF0ZVN0cmluZ3NBcnJheSxcbiAgLi4udmFsdWVzOiB1bmtub3duW11cbik6IEh0bWxFc2NhcGVkU3RyaW5nIHwgUHJvbWlzZTxIdG1sRXNjYXBlZFN0cmluZz4gPT4ge1xuICBjb25zdCBidWZmZXI6IFN0cmluZ0J1ZmZlciA9IFsnJ11cblxuICBmb3IgKGxldCBpID0gMCwgbGVuID0gc3RyaW5ncy5sZW5ndGggLSAxOyBpIDwgbGVuOyBpKyspIHtcbiAgICBidWZmZXJbMF0gKz0gc3RyaW5nc1tpXVxuXG4gICAgY29uc3QgY2hpbGRyZW4gPVxuICAgICAgdmFsdWVzW2ldIGluc3RhbmNlb2YgQXJyYXkgPyAodmFsdWVzW2ldIGFzIEFycmF5PHVua25vd24+KS5mbGF0KEluZmluaXR5KSA6IFt2YWx1ZXNbaV1dXG4gICAgZm9yIChsZXQgaSA9IDAsIGxlbiA9IGNoaWxkcmVuLmxlbmd0aDsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICAvLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L25vLWV4cGxpY2l0LWFueVxuICAgICAgY29uc3QgY2hpbGQgPSBjaGlsZHJlbltpXSBhcyBhbnlcbiAgICAgIGlmICh0eXBlb2YgY2hpbGQgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgIGVzY2FwZVRvQnVmZmVyKGNoaWxkLCBidWZmZXIpXG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBjaGlsZCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgOyhidWZmZXJbMF0gYXMgc3RyaW5nKSArPSBjaGlsZFxuICAgICAgfSBlbHNlIGlmICh0eXBlb2YgY2hpbGQgPT09ICdib29sZWFuJyB8fCBjaGlsZCA9PT0gbnVsbCB8fCBjaGlsZCA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIGNvbnRpbnVlXG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBjaGlsZCA9PT0gJ29iamVjdCcgJiYgKGNoaWxkIGFzIEh0bWxFc2NhcGVkKS5pc0VzY2FwZWQpIHtcbiAgICAgICAgaWYgKChjaGlsZCBhcyBIdG1sRXNjYXBlZFN0cmluZykuY2FsbGJhY2tzKSB7XG4gICAgICAgICAgYnVmZmVyLnVuc2hpZnQoJycsIGNoaWxkKVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IHRtcCA9IGNoaWxkLnRvU3RyaW5nKClcbiAgICAgICAgICBpZiAodG1wIGluc3RhbmNlb2YgUHJvbWlzZSkge1xuICAgICAgICAgICAgYnVmZmVyLnVuc2hpZnQoJycsIHRtcClcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgYnVmZmVyWzBdICs9IHRtcFxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjaGlsZCBpbnN0YW5jZW9mIFByb21pc2UpIHtcbiAgICAgICAgYnVmZmVyLnVuc2hpZnQoJycsIGNoaWxkKVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZXNjYXBlVG9CdWZmZXIoY2hpbGQudG9TdHJpbmcoKSwgYnVmZmVyKVxuICAgICAgfVxuICAgIH1cbiAgfVxuICBidWZmZXJbMF0gKz0gc3RyaW5nc1tzdHJpbmdzLmxlbmd0aCAtIDFdXG5cbiAgcmV0dXJuIGJ1ZmZlci5sZW5ndGggPT09IDEgPyByYXcoYnVmZmVyWzBdKSA6IHN0cmluZ0J1ZmZlclRvU3RyaW5nKGJ1ZmZlcilcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxTQUFTLGNBQWMsRUFBRSxvQkFBb0IsRUFBRSxHQUFHLFFBQVEsc0JBQXFCO0FBRy9FLFNBQVMsR0FBRyxHQUFFO0FBRWQsT0FBTyxNQUFNLE9BQU8sQ0FDbEIsU0FDQSxHQUFHO0VBRUgsTUFBTSxTQUF1QjtJQUFDO0dBQUc7RUFFakMsSUFBSyxJQUFJLElBQUksR0FBRyxNQUFNLFFBQVEsTUFBTSxHQUFHLEdBQUcsSUFBSSxLQUFLLElBQUs7SUFDdEQsTUFBTSxDQUFDLEVBQUUsSUFBSSxPQUFPLENBQUMsRUFBRTtJQUV2QixNQUFNLFdBQ0osTUFBTSxDQUFDLEVBQUUsWUFBWSxRQUFRLEFBQUMsTUFBTSxDQUFDLEVBQUUsQ0FBb0IsSUFBSSxDQUFDLFlBQVk7TUFBQyxNQUFNLENBQUMsRUFBRTtLQUFDO0lBQ3pGLElBQUssSUFBSSxJQUFJLEdBQUcsTUFBTSxTQUFTLE1BQU0sRUFBRSxJQUFJLEtBQUssSUFBSztNQUNuRCw4REFBOEQ7TUFDOUQsTUFBTSxRQUFRLFFBQVEsQ0FBQyxFQUFFO01BQ3pCLElBQUksT0FBTyxVQUFVLFVBQVU7UUFDN0IsZUFBZSxPQUFPO01BQ3hCLE9BQU8sSUFBSSxPQUFPLFVBQVUsVUFBVTtRQUNsQyxNQUFNLENBQUMsRUFBRSxJQUFlO01BQzVCLE9BQU8sSUFBSSxPQUFPLFVBQVUsYUFBYSxVQUFVLFFBQVEsVUFBVSxXQUFXO1FBQzlFO01BQ0YsT0FBTyxJQUFJLE9BQU8sVUFBVSxZQUFZLEFBQUMsTUFBc0IsU0FBUyxFQUFFO1FBQ3hFLElBQUksQUFBQyxNQUE0QixTQUFTLEVBQUU7VUFDMUMsT0FBTyxPQUFPLENBQUMsSUFBSTtRQUNyQixPQUFPO1VBQ0wsTUFBTSxNQUFNLE1BQU0sUUFBUTtVQUMxQixJQUFJLGVBQWUsU0FBUztZQUMxQixPQUFPLE9BQU8sQ0FBQyxJQUFJO1VBQ3JCLE9BQU87WUFDTCxNQUFNLENBQUMsRUFBRSxJQUFJO1VBQ2Y7UUFDRjtNQUNGLE9BQU8sSUFBSSxpQkFBaUIsU0FBUztRQUNuQyxPQUFPLE9BQU8sQ0FBQyxJQUFJO01BQ3JCLE9BQU87UUFDTCxlQUFlLE1BQU0sUUFBUSxJQUFJO01BQ25DO0lBQ0Y7RUFDRjtFQUNBLE1BQU0sQ0FBQyxFQUFFLElBQUksT0FBTyxDQUFDLFFBQVEsTUFBTSxHQUFHLEVBQUU7RUFFeEMsT0FBTyxPQUFPLE1BQU0sS0FBSyxJQUFJLElBQUksTUFBTSxDQUFDLEVBQUUsSUFBSSxxQkFBcUI7QUFDckUsRUFBQyJ9