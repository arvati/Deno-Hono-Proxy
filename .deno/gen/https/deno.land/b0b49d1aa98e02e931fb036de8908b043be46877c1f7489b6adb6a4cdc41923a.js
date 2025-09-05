export const cors = (options)=>{
  const defaults = {
    origin: '*',
    allowMethods: [
      'GET',
      'HEAD',
      'PUT',
      'POST',
      'DELETE',
      'PATCH'
    ],
    allowHeaders: [],
    exposeHeaders: []
  };
  const opts = {
    ...defaults,
    ...options
  };
  const findAllowOrigin = ((optsOrigin)=>{
    if (typeof optsOrigin === 'string') {
      return ()=>optsOrigin;
    } else if (typeof optsOrigin === 'function') {
      return optsOrigin;
    } else {
      return (origin)=>optsOrigin.includes(origin) ? origin : optsOrigin[0];
    }
  })(opts.origin);
  return async function cors(c, next) {
    function set(key, value) {
      c.res.headers.set(key, value);
    }
    const allowOrigin = findAllowOrigin(c.req.header('origin') || '');
    if (allowOrigin) {
      set('Access-Control-Allow-Origin', allowOrigin);
    }
    // Suppose the server sends a response with an Access-Control-Allow-Origin value with an explicit origin (rather than the "*" wildcard).
    // https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Access-Control-Allow-Origin
    if (opts.origin !== '*') {
      set('Vary', 'Origin');
    }
    if (opts.credentials) {
      set('Access-Control-Allow-Credentials', 'true');
    }
    if (opts.exposeHeaders?.length) {
      set('Access-Control-Expose-Headers', opts.exposeHeaders.join(','));
    }
    if (c.req.method === 'OPTIONS') {
      if (opts.maxAge != null) {
        set('Access-Control-Max-Age', opts.maxAge.toString());
      }
      if (opts.allowMethods?.length) {
        set('Access-Control-Allow-Methods', opts.allowMethods.join(','));
      }
      let headers = opts.allowHeaders;
      if (!headers?.length) {
        const requestHeaders = c.req.header('Access-Control-Request-Headers');
        if (requestHeaders) {
          headers = requestHeaders.split(/\s*,\s*/);
        }
      }
      if (headers?.length) {
        set('Access-Control-Allow-Headers', headers.join(','));
        c.res.headers.append('Vary', 'Access-Control-Request-Headers');
      }
      c.res.headers.delete('Content-Length');
      c.res.headers.delete('Content-Type');
      return new Response(null, {
        headers: c.res.headers,
        status: 204,
        statusText: c.res.statusText
      });
    }
    await next();
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvbWlkZGxld2FyZS9jb3JzL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgTWlkZGxld2FyZUhhbmRsZXIgfSBmcm9tICcuLi8uLi90eXBlcy50cydcblxudHlwZSBDT1JTT3B0aW9ucyA9IHtcbiAgb3JpZ2luOiBzdHJpbmcgfCBzdHJpbmdbXSB8ICgob3JpZ2luOiBzdHJpbmcpID0+IHN0cmluZyB8IHVuZGVmaW5lZCB8IG51bGwpXG4gIGFsbG93TWV0aG9kcz86IHN0cmluZ1tdXG4gIGFsbG93SGVhZGVycz86IHN0cmluZ1tdXG4gIG1heEFnZT86IG51bWJlclxuICBjcmVkZW50aWFscz86IGJvb2xlYW5cbiAgZXhwb3NlSGVhZGVycz86IHN0cmluZ1tdXG59XG5cbmV4cG9ydCBjb25zdCBjb3JzID0gKG9wdGlvbnM/OiBDT1JTT3B0aW9ucyk6IE1pZGRsZXdhcmVIYW5kbGVyID0+IHtcbiAgY29uc3QgZGVmYXVsdHM6IENPUlNPcHRpb25zID0ge1xuICAgIG9yaWdpbjogJyonLFxuICAgIGFsbG93TWV0aG9kczogWydHRVQnLCAnSEVBRCcsICdQVVQnLCAnUE9TVCcsICdERUxFVEUnLCAnUEFUQ0gnXSxcbiAgICBhbGxvd0hlYWRlcnM6IFtdLFxuICAgIGV4cG9zZUhlYWRlcnM6IFtdLFxuICB9XG4gIGNvbnN0IG9wdHMgPSB7XG4gICAgLi4uZGVmYXVsdHMsXG4gICAgLi4ub3B0aW9ucyxcbiAgfVxuXG4gIGNvbnN0IGZpbmRBbGxvd09yaWdpbiA9ICgob3B0c09yaWdpbikgPT4ge1xuICAgIGlmICh0eXBlb2Ygb3B0c09yaWdpbiA9PT0gJ3N0cmluZycpIHtcbiAgICAgIHJldHVybiAoKSA9PiBvcHRzT3JpZ2luXG4gICAgfSBlbHNlIGlmICh0eXBlb2Ygb3B0c09yaWdpbiA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgcmV0dXJuIG9wdHNPcmlnaW5cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIChvcmlnaW46IHN0cmluZykgPT4gKG9wdHNPcmlnaW4uaW5jbHVkZXMob3JpZ2luKSA/IG9yaWdpbiA6IG9wdHNPcmlnaW5bMF0pXG4gICAgfVxuICB9KShvcHRzLm9yaWdpbilcblxuICByZXR1cm4gYXN5bmMgZnVuY3Rpb24gY29ycyhjLCBuZXh0KSB7XG4gICAgZnVuY3Rpb24gc2V0KGtleTogc3RyaW5nLCB2YWx1ZTogc3RyaW5nKSB7XG4gICAgICBjLnJlcy5oZWFkZXJzLnNldChrZXksIHZhbHVlKVxuICAgIH1cblxuICAgIGNvbnN0IGFsbG93T3JpZ2luID0gZmluZEFsbG93T3JpZ2luKGMucmVxLmhlYWRlcignb3JpZ2luJykgfHwgJycpXG4gICAgaWYgKGFsbG93T3JpZ2luKSB7XG4gICAgICBzZXQoJ0FjY2Vzcy1Db250cm9sLUFsbG93LU9yaWdpbicsIGFsbG93T3JpZ2luKVxuICAgIH1cblxuICAgIC8vIFN1cHBvc2UgdGhlIHNlcnZlciBzZW5kcyBhIHJlc3BvbnNlIHdpdGggYW4gQWNjZXNzLUNvbnRyb2wtQWxsb3ctT3JpZ2luIHZhbHVlIHdpdGggYW4gZXhwbGljaXQgb3JpZ2luIChyYXRoZXIgdGhhbiB0aGUgXCIqXCIgd2lsZGNhcmQpLlxuICAgIC8vIGh0dHBzOi8vZGV2ZWxvcGVyLm1vemlsbGEub3JnL2VuLVVTL2RvY3MvV2ViL0hUVFAvSGVhZGVycy9BY2Nlc3MtQ29udHJvbC1BbGxvdy1PcmlnaW5cbiAgICBpZiAob3B0cy5vcmlnaW4gIT09ICcqJykge1xuICAgICAgc2V0KCdWYXJ5JywgJ09yaWdpbicpXG4gICAgfVxuXG4gICAgaWYgKG9wdHMuY3JlZGVudGlhbHMpIHtcbiAgICAgIHNldCgnQWNjZXNzLUNvbnRyb2wtQWxsb3ctQ3JlZGVudGlhbHMnLCAndHJ1ZScpXG4gICAgfVxuXG4gICAgaWYgKG9wdHMuZXhwb3NlSGVhZGVycz8ubGVuZ3RoKSB7XG4gICAgICBzZXQoJ0FjY2Vzcy1Db250cm9sLUV4cG9zZS1IZWFkZXJzJywgb3B0cy5leHBvc2VIZWFkZXJzLmpvaW4oJywnKSlcbiAgICB9XG5cbiAgICBpZiAoYy5yZXEubWV0aG9kID09PSAnT1BUSU9OUycpIHtcbiAgICAgIGlmIChvcHRzLm1heEFnZSAhPSBudWxsKSB7XG4gICAgICAgIHNldCgnQWNjZXNzLUNvbnRyb2wtTWF4LUFnZScsIG9wdHMubWF4QWdlLnRvU3RyaW5nKCkpXG4gICAgICB9XG5cbiAgICAgIGlmIChvcHRzLmFsbG93TWV0aG9kcz8ubGVuZ3RoKSB7XG4gICAgICAgIHNldCgnQWNjZXNzLUNvbnRyb2wtQWxsb3ctTWV0aG9kcycsIG9wdHMuYWxsb3dNZXRob2RzLmpvaW4oJywnKSlcbiAgICAgIH1cblxuICAgICAgbGV0IGhlYWRlcnMgPSBvcHRzLmFsbG93SGVhZGVyc1xuICAgICAgaWYgKCFoZWFkZXJzPy5sZW5ndGgpIHtcbiAgICAgICAgY29uc3QgcmVxdWVzdEhlYWRlcnMgPSBjLnJlcS5oZWFkZXIoJ0FjY2Vzcy1Db250cm9sLVJlcXVlc3QtSGVhZGVycycpXG4gICAgICAgIGlmIChyZXF1ZXN0SGVhZGVycykge1xuICAgICAgICAgIGhlYWRlcnMgPSByZXF1ZXN0SGVhZGVycy5zcGxpdCgvXFxzKixcXHMqLylcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKGhlYWRlcnM/Lmxlbmd0aCkge1xuICAgICAgICBzZXQoJ0FjY2Vzcy1Db250cm9sLUFsbG93LUhlYWRlcnMnLCBoZWFkZXJzLmpvaW4oJywnKSlcbiAgICAgICAgYy5yZXMuaGVhZGVycy5hcHBlbmQoJ1ZhcnknLCAnQWNjZXNzLUNvbnRyb2wtUmVxdWVzdC1IZWFkZXJzJylcbiAgICAgIH1cblxuICAgICAgYy5yZXMuaGVhZGVycy5kZWxldGUoJ0NvbnRlbnQtTGVuZ3RoJylcbiAgICAgIGMucmVzLmhlYWRlcnMuZGVsZXRlKCdDb250ZW50LVR5cGUnKVxuXG4gICAgICByZXR1cm4gbmV3IFJlc3BvbnNlKG51bGwsIHtcbiAgICAgICAgaGVhZGVyczogYy5yZXMuaGVhZGVycyxcbiAgICAgICAgc3RhdHVzOiAyMDQsXG4gICAgICAgIHN0YXR1c1RleHQ6IGMucmVzLnN0YXR1c1RleHQsXG4gICAgICB9KVxuICAgIH1cbiAgICBhd2FpdCBuZXh0KClcbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQVdBLE9BQU8sTUFBTSxPQUFPLENBQUM7RUFDbkIsTUFBTSxXQUF3QjtJQUM1QixRQUFRO0lBQ1IsY0FBYztNQUFDO01BQU87TUFBUTtNQUFPO01BQVE7TUFBVTtLQUFRO0lBQy9ELGNBQWMsRUFBRTtJQUNoQixlQUFlLEVBQUU7RUFDbkI7RUFDQSxNQUFNLE9BQU87SUFDWCxHQUFHLFFBQVE7SUFDWCxHQUFHLE9BQU87RUFDWjtFQUVBLE1BQU0sa0JBQWtCLENBQUMsQ0FBQztJQUN4QixJQUFJLE9BQU8sZUFBZSxVQUFVO01BQ2xDLE9BQU8sSUFBTTtJQUNmLE9BQU8sSUFBSSxPQUFPLGVBQWUsWUFBWTtNQUMzQyxPQUFPO0lBQ1QsT0FBTztNQUNMLE9BQU8sQ0FBQyxTQUFvQixXQUFXLFFBQVEsQ0FBQyxVQUFVLFNBQVMsVUFBVSxDQUFDLEVBQUU7SUFDbEY7RUFDRixDQUFDLEVBQUUsS0FBSyxNQUFNO0VBRWQsT0FBTyxlQUFlLEtBQUssQ0FBQyxFQUFFLElBQUk7SUFDaEMsU0FBUyxJQUFJLEdBQVcsRUFBRSxLQUFhO01BQ3JDLEVBQUUsR0FBRyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsS0FBSztJQUN6QjtJQUVBLE1BQU0sY0FBYyxnQkFBZ0IsRUFBRSxHQUFHLENBQUMsTUFBTSxDQUFDLGFBQWE7SUFDOUQsSUFBSSxhQUFhO01BQ2YsSUFBSSwrQkFBK0I7SUFDckM7SUFFQSx3SUFBd0k7SUFDeEksd0ZBQXdGO0lBQ3hGLElBQUksS0FBSyxNQUFNLEtBQUssS0FBSztNQUN2QixJQUFJLFFBQVE7SUFDZDtJQUVBLElBQUksS0FBSyxXQUFXLEVBQUU7TUFDcEIsSUFBSSxvQ0FBb0M7SUFDMUM7SUFFQSxJQUFJLEtBQUssYUFBYSxFQUFFLFFBQVE7TUFDOUIsSUFBSSxpQ0FBaUMsS0FBSyxhQUFhLENBQUMsSUFBSSxDQUFDO0lBQy9EO0lBRUEsSUFBSSxFQUFFLEdBQUcsQ0FBQyxNQUFNLEtBQUssV0FBVztNQUM5QixJQUFJLEtBQUssTUFBTSxJQUFJLE1BQU07UUFDdkIsSUFBSSwwQkFBMEIsS0FBSyxNQUFNLENBQUMsUUFBUTtNQUNwRDtNQUVBLElBQUksS0FBSyxZQUFZLEVBQUUsUUFBUTtRQUM3QixJQUFJLGdDQUFnQyxLQUFLLFlBQVksQ0FBQyxJQUFJLENBQUM7TUFDN0Q7TUFFQSxJQUFJLFVBQVUsS0FBSyxZQUFZO01BQy9CLElBQUksQ0FBQyxTQUFTLFFBQVE7UUFDcEIsTUFBTSxpQkFBaUIsRUFBRSxHQUFHLENBQUMsTUFBTSxDQUFDO1FBQ3BDLElBQUksZ0JBQWdCO1VBQ2xCLFVBQVUsZUFBZSxLQUFLLENBQUM7UUFDakM7TUFDRjtNQUNBLElBQUksU0FBUyxRQUFRO1FBQ25CLElBQUksZ0NBQWdDLFFBQVEsSUFBSSxDQUFDO1FBQ2pELEVBQUUsR0FBRyxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUMsUUFBUTtNQUMvQjtNQUVBLEVBQUUsR0FBRyxDQUFDLE9BQU8sQ0FBQyxNQUFNLENBQUM7TUFDckIsRUFBRSxHQUFHLENBQUMsT0FBTyxDQUFDLE1BQU0sQ0FBQztNQUVyQixPQUFPLElBQUksU0FBUyxNQUFNO1FBQ3hCLFNBQVMsRUFBRSxHQUFHLENBQUMsT0FBTztRQUN0QixRQUFRO1FBQ1IsWUFBWSxFQUFFLEdBQUcsQ0FBQyxVQUFVO01BQzlCO0lBQ0Y7SUFDQSxNQUFNO0VBQ1I7QUFDRixFQUFDIn0=