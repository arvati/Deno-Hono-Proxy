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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL2hlbHBlci9odG1sL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGVzY2FwZVRvQnVmZmVyLCBzdHJpbmdCdWZmZXJUb1N0cmluZywgcmF3IH0gZnJvbSAnLi4vLi4vdXRpbHMvaHRtbC50cydcbmltcG9ydCB0eXBlIHsgU3RyaW5nQnVmZmVyLCBIdG1sRXNjYXBlZCwgSHRtbEVzY2FwZWRTdHJpbmcgfSBmcm9tICcuLi8uLi91dGlscy9odG1sLnRzJ1xuXG5leHBvcnQgeyByYXcgfVxuXG5leHBvcnQgY29uc3QgaHRtbCA9IChcbiAgc3RyaW5nczogVGVtcGxhdGVTdHJpbmdzQXJyYXksXG4gIC4uLnZhbHVlczogdW5rbm93bltdXG4pOiBIdG1sRXNjYXBlZFN0cmluZyB8IFByb21pc2U8SHRtbEVzY2FwZWRTdHJpbmc+ID0+IHtcbiAgY29uc3QgYnVmZmVyOiBTdHJpbmdCdWZmZXIgPSBbJyddXG5cbiAgZm9yIChsZXQgaSA9IDAsIGxlbiA9IHN0cmluZ3MubGVuZ3RoIC0gMTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgYnVmZmVyWzBdICs9IHN0cmluZ3NbaV1cblxuICAgIGNvbnN0IGNoaWxkcmVuID1cbiAgICAgIHZhbHVlc1tpXSBpbnN0YW5jZW9mIEFycmF5ID8gKHZhbHVlc1tpXSBhcyBBcnJheTx1bmtub3duPikuZmxhdChJbmZpbml0eSkgOiBbdmFsdWVzW2ldXVxuICAgIGZvciAobGV0IGkgPSAwLCBsZW4gPSBjaGlsZHJlbi5sZW5ndGg7IGkgPCBsZW47IGkrKykge1xuICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1leHBsaWNpdC1hbnlcbiAgICAgIGNvbnN0IGNoaWxkID0gY2hpbGRyZW5baV0gYXMgYW55XG4gICAgICBpZiAodHlwZW9mIGNoaWxkID09PSAnc3RyaW5nJykge1xuICAgICAgICBlc2NhcGVUb0J1ZmZlcihjaGlsZCwgYnVmZmVyKVxuICAgICAgfSBlbHNlIGlmICh0eXBlb2YgY2hpbGQgPT09ICdudW1iZXInKSB7XG4gICAgICAgIDsoYnVmZmVyWzBdIGFzIHN0cmluZykgKz0gY2hpbGRcbiAgICAgIH0gZWxzZSBpZiAodHlwZW9mIGNoaWxkID09PSAnYm9vbGVhbicgfHwgY2hpbGQgPT09IG51bGwgfHwgY2hpbGQgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICBjb250aW51ZVxuICAgICAgfSBlbHNlIGlmICh0eXBlb2YgY2hpbGQgPT09ICdvYmplY3QnICYmIChjaGlsZCBhcyBIdG1sRXNjYXBlZCkuaXNFc2NhcGVkKSB7XG4gICAgICAgIGlmICgoY2hpbGQgYXMgSHRtbEVzY2FwZWRTdHJpbmcpLmNhbGxiYWNrcykge1xuICAgICAgICAgIGJ1ZmZlci51bnNoaWZ0KCcnLCBjaGlsZClcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjb25zdCB0bXAgPSBjaGlsZC50b1N0cmluZygpXG4gICAgICAgICAgaWYgKHRtcCBpbnN0YW5jZW9mIFByb21pc2UpIHtcbiAgICAgICAgICAgIGJ1ZmZlci51bnNoaWZ0KCcnLCB0bXApXG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGJ1ZmZlclswXSArPSB0bXBcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoY2hpbGQgaW5zdGFuY2VvZiBQcm9taXNlKSB7XG4gICAgICAgIGJ1ZmZlci51bnNoaWZ0KCcnLCBjaGlsZClcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGVzY2FwZVRvQnVmZmVyKGNoaWxkLnRvU3RyaW5nKCksIGJ1ZmZlcilcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgYnVmZmVyWzBdICs9IHN0cmluZ3Nbc3RyaW5ncy5sZW5ndGggLSAxXVxuXG4gIHJldHVybiBidWZmZXIubGVuZ3RoID09PSAxID8gcmF3KGJ1ZmZlclswXSkgOiBzdHJpbmdCdWZmZXJUb1N0cmluZyhidWZmZXIpXG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsU0FBUyxjQUFjLEVBQUUsb0JBQW9CLEVBQUUsR0FBRyxRQUFRLHNCQUFxQjtBQUcvRSxTQUFTLEdBQUcsR0FBRTtBQUVkLE9BQU8sTUFBTSxPQUFPLENBQ2xCLFNBQ0EsR0FBRztFQUVILE1BQU0sU0FBdUI7SUFBQztHQUFHO0VBRWpDLElBQUssSUFBSSxJQUFJLEdBQUcsTUFBTSxRQUFRLE1BQU0sR0FBRyxHQUFHLElBQUksS0FBSyxJQUFLO0lBQ3RELE1BQU0sQ0FBQyxFQUFFLElBQUksT0FBTyxDQUFDLEVBQUU7SUFFdkIsTUFBTSxXQUNKLE1BQU0sQ0FBQyxFQUFFLFlBQVksUUFBUSxBQUFDLE1BQU0sQ0FBQyxFQUFFLENBQW9CLElBQUksQ0FBQyxZQUFZO01BQUMsTUFBTSxDQUFDLEVBQUU7S0FBQztJQUN6RixJQUFLLElBQUksSUFBSSxHQUFHLE1BQU0sU0FBUyxNQUFNLEVBQUUsSUFBSSxLQUFLLElBQUs7TUFDbkQsOERBQThEO01BQzlELE1BQU0sUUFBUSxRQUFRLENBQUMsRUFBRTtNQUN6QixJQUFJLE9BQU8sVUFBVSxVQUFVO1FBQzdCLGVBQWUsT0FBTztNQUN4QixPQUFPLElBQUksT0FBTyxVQUFVLFVBQVU7UUFDbEMsTUFBTSxDQUFDLEVBQUUsSUFBZTtNQUM1QixPQUFPLElBQUksT0FBTyxVQUFVLGFBQWEsVUFBVSxRQUFRLFVBQVUsV0FBVztRQUM5RTtNQUNGLE9BQU8sSUFBSSxPQUFPLFVBQVUsWUFBWSxBQUFDLE1BQXNCLFNBQVMsRUFBRTtRQUN4RSxJQUFJLEFBQUMsTUFBNEIsU0FBUyxFQUFFO1VBQzFDLE9BQU8sT0FBTyxDQUFDLElBQUk7UUFDckIsT0FBTztVQUNMLE1BQU0sTUFBTSxNQUFNLFFBQVE7VUFDMUIsSUFBSSxlQUFlLFNBQVM7WUFDMUIsT0FBTyxPQUFPLENBQUMsSUFBSTtVQUNyQixPQUFPO1lBQ0wsTUFBTSxDQUFDLEVBQUUsSUFBSTtVQUNmO1FBQ0Y7TUFDRixPQUFPLElBQUksaUJBQWlCLFNBQVM7UUFDbkMsT0FBTyxPQUFPLENBQUMsSUFBSTtNQUNyQixPQUFPO1FBQ0wsZUFBZSxNQUFNLFFBQVEsSUFBSTtNQUNuQztJQUNGO0VBQ0Y7RUFDQSxNQUFNLENBQUMsRUFBRSxJQUFJLE9BQU8sQ0FBQyxRQUFRLE1BQU0sR0FBRyxFQUFFO0VBRXhDLE9BQU8sT0FBTyxNQUFNLEtBQUssSUFBSSxJQUFJLE1BQU0sQ0FBQyxFQUFFLElBQUkscUJBQXFCO0FBQ3JFLEVBQUMifQ==