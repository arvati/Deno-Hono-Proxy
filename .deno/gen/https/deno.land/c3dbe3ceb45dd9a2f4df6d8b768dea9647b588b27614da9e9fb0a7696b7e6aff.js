import { sha1 } from '../../utils/crypto.ts';
/**
 * Default headers to pass through on 304 responses. From the spec:
 * > The response must not contain a body and must include the headers that
 * > would have been sent in an equivalent 200 OK response: Cache-Control,
 * > Content-Location, Date, ETag, Expires, and Vary.
 */ const RETAINED_304_HEADERS = [
  'cache-control',
  'content-location',
  'date',
  'etag',
  'expires',
  'vary'
];
function etagMatches(etag, ifNoneMatch) {
  return ifNoneMatch != null && ifNoneMatch.split(/,\s*/).indexOf(etag) > -1;
}
export const etag = (options)=>{
  const retainedHeaders = options?.retainedHeaders ?? RETAINED_304_HEADERS;
  const weak = options?.weak ?? false;
  return async function etag(c, next) {
    const ifNoneMatch = c.req.header('If-None-Match') ?? null;
    await next();
    const res = c.res;
    let etag = res.headers.get('ETag');
    if (!etag) {
      const hash = await sha1(res.clone().body || '');
      etag = weak ? `W/"${hash}"` : `"${hash}"`;
    }
    if (etagMatches(etag, ifNoneMatch)) {
      await c.res.blob() // Force using body
      ;
      c.res = new Response(null, {
        status: 304,
        statusText: 'Not Modified',
        headers: {
          ETag: etag
        }
      });
      c.res.headers.forEach((_, key)=>{
        if (retainedHeaders.indexOf(key.toLowerCase()) === -1) {
          c.res.headers.delete(key);
        }
      });
    } else {
      c.res.headers.set('ETag', etag);
    }
  };
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvbWlkZGxld2FyZS9ldGFnL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgTWlkZGxld2FyZUhhbmRsZXIgfSBmcm9tICcuLi8uLi90eXBlcy50cydcbmltcG9ydCB7IHNoYTEgfSBmcm9tICcuLi8uLi91dGlscy9jcnlwdG8udHMnXG5cbnR5cGUgRVRhZ09wdGlvbnMgPSB7XG4gIHJldGFpbmVkSGVhZGVycz86IHN0cmluZ1tdXG4gIHdlYWs/OiBib29sZWFuXG59XG5cbi8qKlxuICogRGVmYXVsdCBoZWFkZXJzIHRvIHBhc3MgdGhyb3VnaCBvbiAzMDQgcmVzcG9uc2VzLiBGcm9tIHRoZSBzcGVjOlxuICogPiBUaGUgcmVzcG9uc2UgbXVzdCBub3QgY29udGFpbiBhIGJvZHkgYW5kIG11c3QgaW5jbHVkZSB0aGUgaGVhZGVycyB0aGF0XG4gKiA+IHdvdWxkIGhhdmUgYmVlbiBzZW50IGluIGFuIGVxdWl2YWxlbnQgMjAwIE9LIHJlc3BvbnNlOiBDYWNoZS1Db250cm9sLFxuICogPiBDb250ZW50LUxvY2F0aW9uLCBEYXRlLCBFVGFnLCBFeHBpcmVzLCBhbmQgVmFyeS5cbiAqL1xuY29uc3QgUkVUQUlORURfMzA0X0hFQURFUlMgPSBbXG4gICdjYWNoZS1jb250cm9sJyxcbiAgJ2NvbnRlbnQtbG9jYXRpb24nLFxuICAnZGF0ZScsXG4gICdldGFnJyxcbiAgJ2V4cGlyZXMnLFxuICAndmFyeScsXG5dXG5cbmZ1bmN0aW9uIGV0YWdNYXRjaGVzKGV0YWc6IHN0cmluZywgaWZOb25lTWF0Y2g6IHN0cmluZyB8IG51bGwpIHtcbiAgcmV0dXJuIGlmTm9uZU1hdGNoICE9IG51bGwgJiYgaWZOb25lTWF0Y2guc3BsaXQoLyxcXHMqLykuaW5kZXhPZihldGFnKSA+IC0xXG59XG5cbmV4cG9ydCBjb25zdCBldGFnID0gKG9wdGlvbnM/OiBFVGFnT3B0aW9ucyk6IE1pZGRsZXdhcmVIYW5kbGVyID0+IHtcbiAgY29uc3QgcmV0YWluZWRIZWFkZXJzID0gb3B0aW9ucz8ucmV0YWluZWRIZWFkZXJzID8/IFJFVEFJTkVEXzMwNF9IRUFERVJTXG4gIGNvbnN0IHdlYWsgPSBvcHRpb25zPy53ZWFrID8/IGZhbHNlXG5cbiAgcmV0dXJuIGFzeW5jIGZ1bmN0aW9uIGV0YWcoYywgbmV4dCkge1xuICAgIGNvbnN0IGlmTm9uZU1hdGNoID0gYy5yZXEuaGVhZGVyKCdJZi1Ob25lLU1hdGNoJykgPz8gbnVsbFxuXG4gICAgYXdhaXQgbmV4dCgpXG5cbiAgICBjb25zdCByZXMgPSBjLnJlcyBhcyBSZXNwb25zZVxuICAgIGxldCBldGFnID0gcmVzLmhlYWRlcnMuZ2V0KCdFVGFnJylcblxuICAgIGlmICghZXRhZykge1xuICAgICAgY29uc3QgaGFzaCA9IGF3YWl0IHNoYTEocmVzLmNsb25lKCkuYm9keSB8fCAnJylcbiAgICAgIGV0YWcgPSB3ZWFrID8gYFcvXCIke2hhc2h9XCJgIDogYFwiJHtoYXNofVwiYFxuICAgIH1cblxuICAgIGlmIChldGFnTWF0Y2hlcyhldGFnLCBpZk5vbmVNYXRjaCkpIHtcbiAgICAgIGF3YWl0IGMucmVzLmJsb2IoKSAvLyBGb3JjZSB1c2luZyBib2R5XG4gICAgICBjLnJlcyA9IG5ldyBSZXNwb25zZShudWxsLCB7XG4gICAgICAgIHN0YXR1czogMzA0LFxuICAgICAgICBzdGF0dXNUZXh0OiAnTm90IE1vZGlmaWVkJyxcbiAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgIEVUYWc6IGV0YWcsXG4gICAgICAgIH0sXG4gICAgICB9KVxuICAgICAgYy5yZXMuaGVhZGVycy5mb3JFYWNoKChfLCBrZXkpID0+IHtcbiAgICAgICAgaWYgKHJldGFpbmVkSGVhZGVycy5pbmRleE9mKGtleS50b0xvd2VyQ2FzZSgpKSA9PT0gLTEpIHtcbiAgICAgICAgICBjLnJlcy5oZWFkZXJzLmRlbGV0ZShrZXkpXG4gICAgICAgIH1cbiAgICAgIH0pXG4gICAgfSBlbHNlIHtcbiAgICAgIGMucmVzLmhlYWRlcnMuc2V0KCdFVGFnJywgZXRhZylcbiAgICB9XG4gIH1cbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFDQSxTQUFTLElBQUksUUFBUSx3QkFBdUI7QUFPNUM7Ozs7O0NBS0MsR0FDRCxNQUFNLHVCQUF1QjtFQUMzQjtFQUNBO0VBQ0E7RUFDQTtFQUNBO0VBQ0E7Q0FDRDtBQUVELFNBQVMsWUFBWSxJQUFZLEVBQUUsV0FBMEI7RUFDM0QsT0FBTyxlQUFlLFFBQVEsWUFBWSxLQUFLLENBQUMsUUFBUSxPQUFPLENBQUMsUUFBUSxDQUFDO0FBQzNFO0FBRUEsT0FBTyxNQUFNLE9BQU8sQ0FBQztFQUNuQixNQUFNLGtCQUFrQixTQUFTLG1CQUFtQjtFQUNwRCxNQUFNLE9BQU8sU0FBUyxRQUFRO0VBRTlCLE9BQU8sZUFBZSxLQUFLLENBQUMsRUFBRSxJQUFJO0lBQ2hDLE1BQU0sY0FBYyxFQUFFLEdBQUcsQ0FBQyxNQUFNLENBQUMsb0JBQW9CO0lBRXJELE1BQU07SUFFTixNQUFNLE1BQU0sRUFBRSxHQUFHO0lBQ2pCLElBQUksT0FBTyxJQUFJLE9BQU8sQ0FBQyxHQUFHLENBQUM7SUFFM0IsSUFBSSxDQUFDLE1BQU07TUFDVCxNQUFNLE9BQU8sTUFBTSxLQUFLLElBQUksS0FBSyxHQUFHLElBQUksSUFBSTtNQUM1QyxPQUFPLE9BQU8sQ0FBQyxHQUFHLEVBQUUsS0FBSyxDQUFDLENBQUMsR0FBRyxDQUFDLENBQUMsRUFBRSxLQUFLLENBQUMsQ0FBQztJQUMzQztJQUVBLElBQUksWUFBWSxNQUFNLGNBQWM7TUFDbEMsTUFBTSxFQUFFLEdBQUcsQ0FBQyxJQUFJLEdBQUcsbUJBQW1COztNQUN0QyxFQUFFLEdBQUcsR0FBRyxJQUFJLFNBQVMsTUFBTTtRQUN6QixRQUFRO1FBQ1IsWUFBWTtRQUNaLFNBQVM7VUFDUCxNQUFNO1FBQ1I7TUFDRjtNQUNBLEVBQUUsR0FBRyxDQUFDLE9BQU8sQ0FBQyxPQUFPLENBQUMsQ0FBQyxHQUFHO1FBQ3hCLElBQUksZ0JBQWdCLE9BQU8sQ0FBQyxJQUFJLFdBQVcsUUFBUSxDQUFDLEdBQUc7VUFDckQsRUFBRSxHQUFHLENBQUMsT0FBTyxDQUFDLE1BQU0sQ0FBQztRQUN2QjtNQUNGO0lBQ0YsT0FBTztNQUNMLEVBQUUsR0FBRyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsUUFBUTtJQUM1QjtFQUNGO0FBQ0YsRUFBQyJ9