import { sha1 } from '../../utils/crypto.ts';
/**
 * Default headers to pass through on 304 responses. From the spec:
 * > The response must not contain a body and must include the headers that
 * > would have been sent in an equivalent 200 OK response: Cache-Control,
 * > Content-Location, Date, ETag, Expires, and Vary.
 */ export const RETAINED_304_HEADERS = [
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvZXRhZy9pbmRleC50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgdHlwZSB7IE1pZGRsZXdhcmVIYW5kbGVyIH0gZnJvbSAnLi4vLi4vdHlwZXMudHMnXG5pbXBvcnQgeyBzaGExIH0gZnJvbSAnLi4vLi4vdXRpbHMvY3J5cHRvLnRzJ1xuXG50eXBlIEVUYWdPcHRpb25zID0ge1xuICByZXRhaW5lZEhlYWRlcnM/OiBzdHJpbmdbXVxuICB3ZWFrPzogYm9vbGVhblxufVxuXG4vKipcbiAqIERlZmF1bHQgaGVhZGVycyB0byBwYXNzIHRocm91Z2ggb24gMzA0IHJlc3BvbnNlcy4gRnJvbSB0aGUgc3BlYzpcbiAqID4gVGhlIHJlc3BvbnNlIG11c3Qgbm90IGNvbnRhaW4gYSBib2R5IGFuZCBtdXN0IGluY2x1ZGUgdGhlIGhlYWRlcnMgdGhhdFxuICogPiB3b3VsZCBoYXZlIGJlZW4gc2VudCBpbiBhbiBlcXVpdmFsZW50IDIwMCBPSyByZXNwb25zZTogQ2FjaGUtQ29udHJvbCxcbiAqID4gQ29udGVudC1Mb2NhdGlvbiwgRGF0ZSwgRVRhZywgRXhwaXJlcywgYW5kIFZhcnkuXG4gKi9cbmV4cG9ydCBjb25zdCBSRVRBSU5FRF8zMDRfSEVBREVSUyA9IFtcbiAgJ2NhY2hlLWNvbnRyb2wnLFxuICAnY29udGVudC1sb2NhdGlvbicsXG4gICdkYXRlJyxcbiAgJ2V0YWcnLFxuICAnZXhwaXJlcycsXG4gICd2YXJ5Jyxcbl1cblxuZnVuY3Rpb24gZXRhZ01hdGNoZXMoZXRhZzogc3RyaW5nLCBpZk5vbmVNYXRjaDogc3RyaW5nIHwgbnVsbCkge1xuICByZXR1cm4gaWZOb25lTWF0Y2ggIT0gbnVsbCAmJiBpZk5vbmVNYXRjaC5zcGxpdCgvLFxccyovKS5pbmRleE9mKGV0YWcpID4gLTFcbn1cblxuZXhwb3J0IGNvbnN0IGV0YWcgPSAob3B0aW9ucz86IEVUYWdPcHRpb25zKTogTWlkZGxld2FyZUhhbmRsZXIgPT4ge1xuICBjb25zdCByZXRhaW5lZEhlYWRlcnMgPSBvcHRpb25zPy5yZXRhaW5lZEhlYWRlcnMgPz8gUkVUQUlORURfMzA0X0hFQURFUlNcbiAgY29uc3Qgd2VhayA9IG9wdGlvbnM/LndlYWsgPz8gZmFsc2VcblxuICByZXR1cm4gYXN5bmMgZnVuY3Rpb24gZXRhZyhjLCBuZXh0KSB7XG4gICAgY29uc3QgaWZOb25lTWF0Y2ggPSBjLnJlcS5oZWFkZXIoJ0lmLU5vbmUtTWF0Y2gnKSA/PyBudWxsXG5cbiAgICBhd2FpdCBuZXh0KClcblxuICAgIGNvbnN0IHJlcyA9IGMucmVzIGFzIFJlc3BvbnNlXG4gICAgbGV0IGV0YWcgPSByZXMuaGVhZGVycy5nZXQoJ0VUYWcnKVxuXG4gICAgaWYgKCFldGFnKSB7XG4gICAgICBjb25zdCBoYXNoID0gYXdhaXQgc2hhMShyZXMuY2xvbmUoKS5ib2R5IHx8ICcnKVxuICAgICAgZXRhZyA9IHdlYWsgPyBgVy9cIiR7aGFzaH1cImAgOiBgXCIke2hhc2h9XCJgXG4gICAgfVxuXG4gICAgaWYgKGV0YWdNYXRjaGVzKGV0YWcsIGlmTm9uZU1hdGNoKSkge1xuICAgICAgYXdhaXQgYy5yZXMuYmxvYigpIC8vIEZvcmNlIHVzaW5nIGJvZHlcbiAgICAgIGMucmVzID0gbmV3IFJlc3BvbnNlKG51bGwsIHtcbiAgICAgICAgc3RhdHVzOiAzMDQsXG4gICAgICAgIHN0YXR1c1RleHQ6ICdOb3QgTW9kaWZpZWQnLFxuICAgICAgICBoZWFkZXJzOiB7XG4gICAgICAgICAgRVRhZzogZXRhZyxcbiAgICAgICAgfSxcbiAgICAgIH0pXG4gICAgICBjLnJlcy5oZWFkZXJzLmZvckVhY2goKF8sIGtleSkgPT4ge1xuICAgICAgICBpZiAocmV0YWluZWRIZWFkZXJzLmluZGV4T2Yoa2V5LnRvTG93ZXJDYXNlKCkpID09PSAtMSkge1xuICAgICAgICAgIGMucmVzLmhlYWRlcnMuZGVsZXRlKGtleSlcbiAgICAgICAgfVxuICAgICAgfSlcbiAgICB9IGVsc2Uge1xuICAgICAgYy5yZXMuaGVhZGVycy5zZXQoJ0VUYWcnLCBldGFnKVxuICAgIH1cbiAgfVxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUNBLFNBQVMsSUFBSSxRQUFRLHdCQUF1QjtBQU81Qzs7Ozs7Q0FLQyxHQUNELE9BQU8sTUFBTSx1QkFBdUI7RUFDbEM7RUFDQTtFQUNBO0VBQ0E7RUFDQTtFQUNBO0NBQ0QsQ0FBQTtBQUVELFNBQVMsWUFBWSxJQUFZLEVBQUUsV0FBMEI7RUFDM0QsT0FBTyxlQUFlLFFBQVEsWUFBWSxLQUFLLENBQUMsUUFBUSxPQUFPLENBQUMsUUFBUSxDQUFDO0FBQzNFO0FBRUEsT0FBTyxNQUFNLE9BQU8sQ0FBQztFQUNuQixNQUFNLGtCQUFrQixTQUFTLG1CQUFtQjtFQUNwRCxNQUFNLE9BQU8sU0FBUyxRQUFRO0VBRTlCLE9BQU8sZUFBZSxLQUFLLENBQUMsRUFBRSxJQUFJO0lBQ2hDLE1BQU0sY0FBYyxFQUFFLEdBQUcsQ0FBQyxNQUFNLENBQUMsb0JBQW9CO0lBRXJELE1BQU07SUFFTixNQUFNLE1BQU0sRUFBRSxHQUFHO0lBQ2pCLElBQUksT0FBTyxJQUFJLE9BQU8sQ0FBQyxHQUFHLENBQUM7SUFFM0IsSUFBSSxDQUFDLE1BQU07TUFDVCxNQUFNLE9BQU8sTUFBTSxLQUFLLElBQUksS0FBSyxHQUFHLElBQUksSUFBSTtNQUM1QyxPQUFPLE9BQU8sQ0FBQyxHQUFHLEVBQUUsS0FBSyxDQUFDLENBQUMsR0FBRyxDQUFDLENBQUMsRUFBRSxLQUFLLENBQUMsQ0FBQztJQUMzQztJQUVBLElBQUksWUFBWSxNQUFNLGNBQWM7TUFDbEMsTUFBTSxFQUFFLEdBQUcsQ0FBQyxJQUFJLEdBQUcsbUJBQW1COztNQUN0QyxFQUFFLEdBQUcsR0FBRyxJQUFJLFNBQVMsTUFBTTtRQUN6QixRQUFRO1FBQ1IsWUFBWTtRQUNaLFNBQVM7VUFDUCxNQUFNO1FBQ1I7TUFDRjtNQUNBLEVBQUUsR0FBRyxDQUFDLE9BQU8sQ0FBQyxPQUFPLENBQUMsQ0FBQyxHQUFHO1FBQ3hCLElBQUksZ0JBQWdCLE9BQU8sQ0FBQyxJQUFJLFdBQVcsUUFBUSxDQUFDLEdBQUc7VUFDckQsRUFBRSxHQUFHLENBQUMsT0FBTyxDQUFDLE1BQU0sQ0FBQztRQUN2QjtNQUNGO0lBQ0YsT0FBTztNQUNMLEVBQUUsR0FBRyxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsUUFBUTtJQUM1QjtFQUNGO0FBQ0YsRUFBQyJ9