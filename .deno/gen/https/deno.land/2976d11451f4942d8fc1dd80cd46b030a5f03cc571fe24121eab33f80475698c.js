import '../../context.ts';
const getTime = ()=>{
  try {
    return performance.now();
  } catch  {}
  return Date.now();
};
export const timing = (config)=>{
  const options = {
    ...{
      total: true,
      enabled: true,
      totalDescription: 'Total Response Time',
      autoEnd: true,
      crossOrigin: false
    },
    ...config
  };
  return async function timing(c, next) {
    const headers = [];
    const timers = new Map();
    c.set('metric', {
      headers,
      timers
    });
    if (options.total) {
      startTime(c, 'total', options.totalDescription);
    }
    await next();
    if (options.total) {
      endTime(c, 'total');
    }
    if (options.autoEnd) {
      timers.forEach((_, key)=>endTime(c, key));
    }
    const enabled = typeof options.enabled === 'function' ? options.enabled(c) : options.enabled;
    if (enabled) {
      c.res.headers.append('Server-Timing', headers.join(','));
      const crossOrigin = typeof options.crossOrigin === 'function' ? options.crossOrigin(c) : options.crossOrigin;
      if (crossOrigin) {
        c.res.headers.append('Timing-Allow-Origin', typeof crossOrigin === 'string' ? crossOrigin : '*');
      }
    }
  };
};
export const setMetric = (c, name, valueDescription, description, precision)=>{
  const metrics = c.get('metric');
  if (!metrics) {
    console.warn('Metrics not initialized! Please add the `timing()` middleware to this route!');
    return;
  }
  if (typeof valueDescription === 'number') {
    const dur = valueDescription.toFixed(precision || 1);
    const metric = description ? `${name};dur=${dur};desc="${description}"` : `${name};dur=${dur}`;
    metrics.headers.push(metric);
  } else {
    // Value-less metric
    const metric = valueDescription ? `${name};desc="${valueDescription}"` : `${name}`;
    metrics.headers.push(metric);
  }
};
export const startTime = (c, name, description)=>{
  const metrics = c.get('metric');
  if (!metrics) {
    console.warn('Metrics not initialized! Please add the `timing()` middleware to this route!');
    return;
  }
  metrics.timers.set(name, {
    description,
    start: getTime()
  });
};
export const endTime = (c, name, precision)=>{
  const metrics = c.get('metric');
  if (!metrics) {
    console.warn('Metrics not initialized! Please add the `timing()` middleware to this route!');
    return;
  }
  const timer = metrics.timers.get(name);
  if (!timer) {
    console.warn(`Timer "${name}" does not exist!`);
    return;
  }
  const { description, start } = timer;
  const duration = getTime() - start;
  setMetric(c, name, duration, description, precision);
  metrics.timers.delete(name);
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvdGltaW5nL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgQ29udGV4dCB9IGZyb20gJy4uLy4uL2NvbnRleHQudHMnXG5pbXBvcnQgdHlwZSB7IE1pZGRsZXdhcmVIYW5kbGVyIH0gZnJvbSAnLi4vLi4vdHlwZXMudHMnXG5pbXBvcnQgJy4uLy4uL2NvbnRleHQudHMnXG5cbmRlY2xhcmUgbW9kdWxlICcuLi8uLi9jb250ZXh0LnRzJyB7XG4gIGludGVyZmFjZSBDb250ZXh0VmFyaWFibGVNYXAge1xuICAgIG1ldHJpYz86IHtcbiAgICAgIGhlYWRlcnM6IHN0cmluZ1tdXG4gICAgICB0aW1lcnM6IE1hcDxzdHJpbmcsIFRpbWVyPlxuICAgIH1cbiAgfVxufVxuXG5pbnRlcmZhY2UgVGltZXIge1xuICBkZXNjcmlwdGlvbj86IHN0cmluZ1xuICBzdGFydDogbnVtYmVyXG59XG5cbmludGVyZmFjZSBUaW1pbmdPcHRpb25zIHtcbiAgdG90YWw/OiBib29sZWFuXG4gIGVuYWJsZWQ/OiBib29sZWFuIHwgKChjOiBDb250ZXh0KSA9PiBib29sZWFuKVxuICB0b3RhbERlc2NyaXB0aW9uPzogc3RyaW5nXG4gIGF1dG9FbmQ/OiBib29sZWFuXG4gIGNyb3NzT3JpZ2luPzogYm9vbGVhbiB8IHN0cmluZyB8ICgoYzogQ29udGV4dCkgPT4gYm9vbGVhbiB8IHN0cmluZylcbn1cblxuY29uc3QgZ2V0VGltZSA9ICgpOiBudW1iZXIgPT4ge1xuICB0cnkge1xuICAgIHJldHVybiBwZXJmb3JtYW5jZS5ub3coKVxuICB9IGNhdGNoIHt9XG4gIHJldHVybiBEYXRlLm5vdygpXG59XG5cbmV4cG9ydCBjb25zdCB0aW1pbmcgPSAoY29uZmlnPzogVGltaW5nT3B0aW9ucyk6IE1pZGRsZXdhcmVIYW5kbGVyID0+IHtcbiAgY29uc3Qgb3B0aW9uczogVGltaW5nT3B0aW9ucyA9IHtcbiAgICAuLi57XG4gICAgICB0b3RhbDogdHJ1ZSxcbiAgICAgIGVuYWJsZWQ6IHRydWUsXG4gICAgICB0b3RhbERlc2NyaXB0aW9uOiAnVG90YWwgUmVzcG9uc2UgVGltZScsXG4gICAgICBhdXRvRW5kOiB0cnVlLFxuICAgICAgY3Jvc3NPcmlnaW46IGZhbHNlLFxuICAgIH0sXG4gICAgLi4uY29uZmlnLFxuICB9XG4gIHJldHVybiBhc3luYyBmdW5jdGlvbiB0aW1pbmcoYywgbmV4dCkge1xuICAgIGNvbnN0IGhlYWRlcnM6IHN0cmluZ1tdID0gW11cbiAgICBjb25zdCB0aW1lcnMgPSBuZXcgTWFwPHN0cmluZywgVGltZXI+KClcbiAgICBjLnNldCgnbWV0cmljJywgeyBoZWFkZXJzLCB0aW1lcnMgfSlcblxuICAgIGlmIChvcHRpb25zLnRvdGFsKSB7XG4gICAgICBzdGFydFRpbWUoYywgJ3RvdGFsJywgb3B0aW9ucy50b3RhbERlc2NyaXB0aW9uKVxuICAgIH1cbiAgICBhd2FpdCBuZXh0KClcblxuICAgIGlmIChvcHRpb25zLnRvdGFsKSB7XG4gICAgICBlbmRUaW1lKGMsICd0b3RhbCcpXG4gICAgfVxuXG4gICAgaWYgKG9wdGlvbnMuYXV0b0VuZCkge1xuICAgICAgdGltZXJzLmZvckVhY2goKF8sIGtleSkgPT4gZW5kVGltZShjLCBrZXkpKVxuICAgIH1cblxuICAgIGNvbnN0IGVuYWJsZWQgPSB0eXBlb2Ygb3B0aW9ucy5lbmFibGVkID09PSAnZnVuY3Rpb24nID8gb3B0aW9ucy5lbmFibGVkKGMpIDogb3B0aW9ucy5lbmFibGVkXG5cbiAgICBpZiAoZW5hYmxlZCkge1xuICAgICAgYy5yZXMuaGVhZGVycy5hcHBlbmQoJ1NlcnZlci1UaW1pbmcnLCBoZWFkZXJzLmpvaW4oJywnKSlcblxuICAgICAgY29uc3QgY3Jvc3NPcmlnaW4gPVxuICAgICAgICB0eXBlb2Ygb3B0aW9ucy5jcm9zc09yaWdpbiA9PT0gJ2Z1bmN0aW9uJyA/IG9wdGlvbnMuY3Jvc3NPcmlnaW4oYykgOiBvcHRpb25zLmNyb3NzT3JpZ2luXG5cbiAgICAgIGlmIChjcm9zc09yaWdpbikge1xuICAgICAgICBjLnJlcy5oZWFkZXJzLmFwcGVuZChcbiAgICAgICAgICAnVGltaW5nLUFsbG93LU9yaWdpbicsXG4gICAgICAgICAgdHlwZW9mIGNyb3NzT3JpZ2luID09PSAnc3RyaW5nJyA/IGNyb3NzT3JpZ2luIDogJyonXG4gICAgICAgIClcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cblxuaW50ZXJmYWNlIFNldE1ldHJpYyB7XG4gIChjOiBDb250ZXh0LCBuYW1lOiBzdHJpbmcsIHZhbHVlOiBudW1iZXIsIGRlc2NyaXB0aW9uPzogc3RyaW5nLCBwcmVjaXNpb24/OiBudW1iZXIpOiB2b2lkXG5cbiAgKGM6IENvbnRleHQsIG5hbWU6IHN0cmluZywgZGVzY3JpcHRpb24/OiBzdHJpbmcpOiB2b2lkXG59XG5cbmV4cG9ydCBjb25zdCBzZXRNZXRyaWM6IFNldE1ldHJpYyA9IChcbiAgYzogQ29udGV4dCxcbiAgbmFtZTogc3RyaW5nLFxuICB2YWx1ZURlc2NyaXB0aW9uOiBudW1iZXIgfCBzdHJpbmcgfCB1bmRlZmluZWQsXG4gIGRlc2NyaXB0aW9uPzogc3RyaW5nLFxuICBwcmVjaXNpb24/OiBudW1iZXJcbikgPT4ge1xuICBjb25zdCBtZXRyaWNzID0gYy5nZXQoJ21ldHJpYycpXG4gIGlmICghbWV0cmljcykge1xuICAgIGNvbnNvbGUud2FybignTWV0cmljcyBub3QgaW5pdGlhbGl6ZWQhIFBsZWFzZSBhZGQgdGhlIGB0aW1pbmcoKWAgbWlkZGxld2FyZSB0byB0aGlzIHJvdXRlIScpXG4gICAgcmV0dXJuXG4gIH1cbiAgaWYgKHR5cGVvZiB2YWx1ZURlc2NyaXB0aW9uID09PSAnbnVtYmVyJykge1xuICAgIGNvbnN0IGR1ciA9IHZhbHVlRGVzY3JpcHRpb24udG9GaXhlZChwcmVjaXNpb24gfHwgMSlcblxuICAgIGNvbnN0IG1ldHJpYyA9IGRlc2NyaXB0aW9uID8gYCR7bmFtZX07ZHVyPSR7ZHVyfTtkZXNjPVwiJHtkZXNjcmlwdGlvbn1cImAgOiBgJHtuYW1lfTtkdXI9JHtkdXJ9YFxuXG4gICAgbWV0cmljcy5oZWFkZXJzLnB1c2gobWV0cmljKVxuICB9IGVsc2Uge1xuICAgIC8vIFZhbHVlLWxlc3MgbWV0cmljXG4gICAgY29uc3QgbWV0cmljID0gdmFsdWVEZXNjcmlwdGlvbiA/IGAke25hbWV9O2Rlc2M9XCIke3ZhbHVlRGVzY3JpcHRpb259XCJgIDogYCR7bmFtZX1gXG5cbiAgICBtZXRyaWNzLmhlYWRlcnMucHVzaChtZXRyaWMpXG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IHN0YXJ0VGltZSA9IChjOiBDb250ZXh0LCBuYW1lOiBzdHJpbmcsIGRlc2NyaXB0aW9uPzogc3RyaW5nKSA9PiB7XG4gIGNvbnN0IG1ldHJpY3MgPSBjLmdldCgnbWV0cmljJylcbiAgaWYgKCFtZXRyaWNzKSB7XG4gICAgY29uc29sZS53YXJuKCdNZXRyaWNzIG5vdCBpbml0aWFsaXplZCEgUGxlYXNlIGFkZCB0aGUgYHRpbWluZygpYCBtaWRkbGV3YXJlIHRvIHRoaXMgcm91dGUhJylcbiAgICByZXR1cm5cbiAgfVxuICBtZXRyaWNzLnRpbWVycy5zZXQobmFtZSwgeyBkZXNjcmlwdGlvbiwgc3RhcnQ6IGdldFRpbWUoKSB9KVxufVxuXG5leHBvcnQgY29uc3QgZW5kVGltZSA9IChjOiBDb250ZXh0LCBuYW1lOiBzdHJpbmcsIHByZWNpc2lvbj86IG51bWJlcikgPT4ge1xuICBjb25zdCBtZXRyaWNzID0gYy5nZXQoJ21ldHJpYycpXG4gIGlmICghbWV0cmljcykge1xuICAgIGNvbnNvbGUud2FybignTWV0cmljcyBub3QgaW5pdGlhbGl6ZWQhIFBsZWFzZSBhZGQgdGhlIGB0aW1pbmcoKWAgbWlkZGxld2FyZSB0byB0aGlzIHJvdXRlIScpXG4gICAgcmV0dXJuXG4gIH1cbiAgY29uc3QgdGltZXIgPSBtZXRyaWNzLnRpbWVycy5nZXQobmFtZSlcbiAgaWYgKCF0aW1lcikge1xuICAgIGNvbnNvbGUud2FybihgVGltZXIgXCIke25hbWV9XCIgZG9lcyBub3QgZXhpc3QhYClcbiAgICByZXR1cm5cbiAgfVxuICBjb25zdCB7IGRlc2NyaXB0aW9uLCBzdGFydCB9ID0gdGltZXJcblxuICBjb25zdCBkdXJhdGlvbiA9IGdldFRpbWUoKSAtIHN0YXJ0XG5cbiAgc2V0TWV0cmljKGMsIG5hbWUsIGR1cmF0aW9uLCBkZXNjcmlwdGlvbiwgcHJlY2lzaW9uKVxuICBtZXRyaWNzLnRpbWVycy5kZWxldGUobmFtZSlcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFFQSxPQUFPLG1CQUFrQjtBQXdCekIsTUFBTSxVQUFVO0VBQ2QsSUFBSTtJQUNGLE9BQU8sWUFBWSxHQUFHO0VBQ3hCLEVBQUUsT0FBTSxDQUFDO0VBQ1QsT0FBTyxLQUFLLEdBQUc7QUFDakI7QUFFQSxPQUFPLE1BQU0sU0FBUyxDQUFDO0VBQ3JCLE1BQU0sVUFBeUI7SUFDN0IsR0FBRztNQUNELE9BQU87TUFDUCxTQUFTO01BQ1Qsa0JBQWtCO01BQ2xCLFNBQVM7TUFDVCxhQUFhO0lBQ2YsQ0FBQztJQUNELEdBQUcsTUFBTTtFQUNYO0VBQ0EsT0FBTyxlQUFlLE9BQU8sQ0FBQyxFQUFFLElBQUk7SUFDbEMsTUFBTSxVQUFvQixFQUFFO0lBQzVCLE1BQU0sU0FBUyxJQUFJO0lBQ25CLEVBQUUsR0FBRyxDQUFDLFVBQVU7TUFBRTtNQUFTO0lBQU87SUFFbEMsSUFBSSxRQUFRLEtBQUssRUFBRTtNQUNqQixVQUFVLEdBQUcsU0FBUyxRQUFRLGdCQUFnQjtJQUNoRDtJQUNBLE1BQU07SUFFTixJQUFJLFFBQVEsS0FBSyxFQUFFO01BQ2pCLFFBQVEsR0FBRztJQUNiO0lBRUEsSUFBSSxRQUFRLE9BQU8sRUFBRTtNQUNuQixPQUFPLE9BQU8sQ0FBQyxDQUFDLEdBQUcsTUFBUSxRQUFRLEdBQUc7SUFDeEM7SUFFQSxNQUFNLFVBQVUsT0FBTyxRQUFRLE9BQU8sS0FBSyxhQUFhLFFBQVEsT0FBTyxDQUFDLEtBQUssUUFBUSxPQUFPO0lBRTVGLElBQUksU0FBUztNQUNYLEVBQUUsR0FBRyxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsaUJBQWlCLFFBQVEsSUFBSSxDQUFDO01BRW5ELE1BQU0sY0FDSixPQUFPLFFBQVEsV0FBVyxLQUFLLGFBQWEsUUFBUSxXQUFXLENBQUMsS0FBSyxRQUFRLFdBQVc7TUFFMUYsSUFBSSxhQUFhO1FBQ2YsRUFBRSxHQUFHLENBQUMsT0FBTyxDQUFDLE1BQU0sQ0FDbEIsdUJBQ0EsT0FBTyxnQkFBZ0IsV0FBVyxjQUFjO01BRXBEO0lBQ0Y7RUFDRjtBQUNGLEVBQUM7QUFRRCxPQUFPLE1BQU0sWUFBdUIsQ0FDbEMsR0FDQSxNQUNBLGtCQUNBLGFBQ0E7RUFFQSxNQUFNLFVBQVUsRUFBRSxHQUFHLENBQUM7RUFDdEIsSUFBSSxDQUFDLFNBQVM7SUFDWixRQUFRLElBQUksQ0FBQztJQUNiO0VBQ0Y7RUFDQSxJQUFJLE9BQU8scUJBQXFCLFVBQVU7SUFDeEMsTUFBTSxNQUFNLGlCQUFpQixPQUFPLENBQUMsYUFBYTtJQUVsRCxNQUFNLFNBQVMsY0FBYyxDQUFDLEVBQUUsS0FBSyxLQUFLLEVBQUUsSUFBSSxPQUFPLEVBQUUsWUFBWSxDQUFDLENBQUMsR0FBRyxDQUFDLEVBQUUsS0FBSyxLQUFLLEVBQUUsSUFBSSxDQUFDO0lBRTlGLFFBQVEsT0FBTyxDQUFDLElBQUksQ0FBQztFQUN2QixPQUFPO0lBQ0wsb0JBQW9CO0lBQ3BCLE1BQU0sU0FBUyxtQkFBbUIsQ0FBQyxFQUFFLEtBQUssT0FBTyxFQUFFLGlCQUFpQixDQUFDLENBQUMsR0FBRyxDQUFDLEVBQUUsS0FBSyxDQUFDO0lBRWxGLFFBQVEsT0FBTyxDQUFDLElBQUksQ0FBQztFQUN2QjtBQUNGLEVBQUM7QUFFRCxPQUFPLE1BQU0sWUFBWSxDQUFDLEdBQVksTUFBYztFQUNsRCxNQUFNLFVBQVUsRUFBRSxHQUFHLENBQUM7RUFDdEIsSUFBSSxDQUFDLFNBQVM7SUFDWixRQUFRLElBQUksQ0FBQztJQUNiO0VBQ0Y7RUFDQSxRQUFRLE1BQU0sQ0FBQyxHQUFHLENBQUMsTUFBTTtJQUFFO0lBQWEsT0FBTztFQUFVO0FBQzNELEVBQUM7QUFFRCxPQUFPLE1BQU0sVUFBVSxDQUFDLEdBQVksTUFBYztFQUNoRCxNQUFNLFVBQVUsRUFBRSxHQUFHLENBQUM7RUFDdEIsSUFBSSxDQUFDLFNBQVM7SUFDWixRQUFRLElBQUksQ0FBQztJQUNiO0VBQ0Y7RUFDQSxNQUFNLFFBQVEsUUFBUSxNQUFNLENBQUMsR0FBRyxDQUFDO0VBQ2pDLElBQUksQ0FBQyxPQUFPO0lBQ1YsUUFBUSxJQUFJLENBQUMsQ0FBQyxPQUFPLEVBQUUsS0FBSyxpQkFBaUIsQ0FBQztJQUM5QztFQUNGO0VBQ0EsTUFBTSxFQUFFLFdBQVcsRUFBRSxLQUFLLEVBQUUsR0FBRztFQUUvQixNQUFNLFdBQVcsWUFBWTtFQUU3QixVQUFVLEdBQUcsTUFBTSxVQUFVLGFBQWE7RUFDMUMsUUFBUSxNQUFNLENBQUMsTUFBTSxDQUFDO0FBQ3hCLEVBQUMifQ==