export const getMimeType = (filename, mimes = baseMimes)=>{
  const regexp = /\.([a-zA-Z0-9]+?)$/;
  const match = filename.match(regexp);
  if (!match) {
    return;
  }
  let mimeType = mimes[match[1]];
  if (mimeType && mimeType.startsWith('text') || mimeType === 'application/json') {
    mimeType += '; charset=utf-8';
  }
  return mimeType;
};
export const getExtension = (mimeType)=>{
  for(const ext in baseMimes){
    if (baseMimes[ext] === mimeType) {
      return ext;
    }
  }
};
export { baseMimes as mimes };
const baseMimes = {
  aac: 'audio/aac',
  avi: 'video/x-msvideo',
  avif: 'image/avif',
  av1: 'video/av1',
  bin: 'application/octet-stream',
  bmp: 'image/bmp',
  css: 'text/css',
  csv: 'text/csv',
  eot: 'application/vnd.ms-fontobject',
  epub: 'application/epub+zip',
  gif: 'image/gif',
  gz: 'application/gzip',
  htm: 'text/html',
  html: 'text/html',
  ico: 'image/x-icon',
  ics: 'text/calendar',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  js: 'text/javascript',
  json: 'application/json',
  jsonld: 'application/ld+json',
  map: 'application/json',
  mid: 'audio/x-midi',
  midi: 'audio/x-midi',
  mjs: 'text/javascript',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  mpeg: 'video/mpeg',
  oga: 'audio/ogg',
  ogv: 'video/ogg',
  ogx: 'application/ogg',
  opus: 'audio/opus',
  otf: 'font/otf',
  pdf: 'application/pdf',
  png: 'image/png',
  rtf: 'application/rtf',
  svg: 'image/svg+xml',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  ts: 'video/mp2t',
  ttf: 'font/ttf',
  txt: 'text/plain',
  wasm: 'application/wasm',
  webm: 'video/webm',
  weba: 'audio/webm',
  webp: 'image/webp',
  woff: 'font/woff',
  woff2: 'font/woff2',
  xhtml: 'application/xhtml+xml',
  xml: 'application/xml',
  zip: 'application/zip',
  '3gp': 'video/3gpp',
  '3g2': 'video/3gpp2',
  gltf: 'model/gltf+json',
  glb: 'model/gltf-binary'
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL3V0aWxzL21pbWUudHMiXSwic291cmNlc0NvbnRlbnQiOlsiZXhwb3J0IGNvbnN0IGdldE1pbWVUeXBlID0gKGZpbGVuYW1lOiBzdHJpbmcsIG1pbWVzID0gYmFzZU1pbWVzKTogc3RyaW5nIHwgdW5kZWZpbmVkID0+IHtcbiAgY29uc3QgcmVnZXhwID0gL1xcLihbYS16QS1aMC05XSs/KSQvXG4gIGNvbnN0IG1hdGNoID0gZmlsZW5hbWUubWF0Y2gocmVnZXhwKVxuICBpZiAoIW1hdGNoKSB7XG4gICAgcmV0dXJuXG4gIH1cbiAgbGV0IG1pbWVUeXBlID0gbWltZXNbbWF0Y2hbMV1dXG4gIGlmICgobWltZVR5cGUgJiYgbWltZVR5cGUuc3RhcnRzV2l0aCgndGV4dCcpKSB8fCBtaW1lVHlwZSA9PT0gJ2FwcGxpY2F0aW9uL2pzb24nKSB7XG4gICAgbWltZVR5cGUgKz0gJzsgY2hhcnNldD11dGYtOCdcbiAgfVxuICByZXR1cm4gbWltZVR5cGVcbn1cblxuZXhwb3J0IGNvbnN0IGdldEV4dGVuc2lvbiA9IChtaW1lVHlwZTogc3RyaW5nKTogc3RyaW5nIHwgdW5kZWZpbmVkID0+IHtcbiAgZm9yIChjb25zdCBleHQgaW4gYmFzZU1pbWVzKSB7XG4gICAgaWYgKGJhc2VNaW1lc1tleHRdID09PSBtaW1lVHlwZSkge1xuICAgICAgcmV0dXJuIGV4dFxuICAgIH1cbiAgfVxufVxuXG5leHBvcnQgeyBiYXNlTWltZXMgYXMgbWltZXMgfVxuY29uc3QgYmFzZU1pbWVzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBhYWM6ICdhdWRpby9hYWMnLFxuICBhdmk6ICd2aWRlby94LW1zdmlkZW8nLFxuICBhdmlmOiAnaW1hZ2UvYXZpZicsXG4gIGF2MTogJ3ZpZGVvL2F2MScsXG4gIGJpbjogJ2FwcGxpY2F0aW9uL29jdGV0LXN0cmVhbScsXG4gIGJtcDogJ2ltYWdlL2JtcCcsXG4gIGNzczogJ3RleHQvY3NzJyxcbiAgY3N2OiAndGV4dC9jc3YnLFxuICBlb3Q6ICdhcHBsaWNhdGlvbi92bmQubXMtZm9udG9iamVjdCcsXG4gIGVwdWI6ICdhcHBsaWNhdGlvbi9lcHViK3ppcCcsXG4gIGdpZjogJ2ltYWdlL2dpZicsXG4gIGd6OiAnYXBwbGljYXRpb24vZ3ppcCcsXG4gIGh0bTogJ3RleHQvaHRtbCcsXG4gIGh0bWw6ICd0ZXh0L2h0bWwnLFxuICBpY286ICdpbWFnZS94LWljb24nLFxuICBpY3M6ICd0ZXh0L2NhbGVuZGFyJyxcbiAganBlZzogJ2ltYWdlL2pwZWcnLFxuICBqcGc6ICdpbWFnZS9qcGVnJyxcbiAganM6ICd0ZXh0L2phdmFzY3JpcHQnLFxuICBqc29uOiAnYXBwbGljYXRpb24vanNvbicsXG4gIGpzb25sZDogJ2FwcGxpY2F0aW9uL2xkK2pzb24nLFxuICBtYXA6ICdhcHBsaWNhdGlvbi9qc29uJyxcbiAgbWlkOiAnYXVkaW8veC1taWRpJyxcbiAgbWlkaTogJ2F1ZGlvL3gtbWlkaScsXG4gIG1qczogJ3RleHQvamF2YXNjcmlwdCcsXG4gIG1wMzogJ2F1ZGlvL21wZWcnLFxuICBtcDQ6ICd2aWRlby9tcDQnLFxuICBtcGVnOiAndmlkZW8vbXBlZycsXG4gIG9nYTogJ2F1ZGlvL29nZycsXG4gIG9ndjogJ3ZpZGVvL29nZycsXG4gIG9neDogJ2FwcGxpY2F0aW9uL29nZycsXG4gIG9wdXM6ICdhdWRpby9vcHVzJyxcbiAgb3RmOiAnZm9udC9vdGYnLFxuICBwZGY6ICdhcHBsaWNhdGlvbi9wZGYnLFxuICBwbmc6ICdpbWFnZS9wbmcnLFxuICBydGY6ICdhcHBsaWNhdGlvbi9ydGYnLFxuICBzdmc6ICdpbWFnZS9zdmcreG1sJyxcbiAgdGlmOiAnaW1hZ2UvdGlmZicsXG4gIHRpZmY6ICdpbWFnZS90aWZmJyxcbiAgdHM6ICd2aWRlby9tcDJ0JyxcbiAgdHRmOiAnZm9udC90dGYnLFxuICB0eHQ6ICd0ZXh0L3BsYWluJyxcbiAgd2FzbTogJ2FwcGxpY2F0aW9uL3dhc20nLFxuICB3ZWJtOiAndmlkZW8vd2VibScsXG4gIHdlYmE6ICdhdWRpby93ZWJtJyxcbiAgd2VicDogJ2ltYWdlL3dlYnAnLFxuICB3b2ZmOiAnZm9udC93b2ZmJyxcbiAgd29mZjI6ICdmb250L3dvZmYyJyxcbiAgeGh0bWw6ICdhcHBsaWNhdGlvbi94aHRtbCt4bWwnLFxuICB4bWw6ICdhcHBsaWNhdGlvbi94bWwnLFxuICB6aXA6ICdhcHBsaWNhdGlvbi96aXAnLFxuICAnM2dwJzogJ3ZpZGVvLzNncHAnLFxuICAnM2cyJzogJ3ZpZGVvLzNncHAyJyxcbiAgZ2x0ZjogJ21vZGVsL2dsdGYranNvbicsXG4gIGdsYjogJ21vZGVsL2dsdGYtYmluYXJ5Jyxcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxPQUFPLE1BQU0sY0FBYyxDQUFDLFVBQWtCLFFBQVEsU0FBUztFQUM3RCxNQUFNLFNBQVM7RUFDZixNQUFNLFFBQVEsU0FBUyxLQUFLLENBQUM7RUFDN0IsSUFBSSxDQUFDLE9BQU87SUFDVjtFQUNGO0VBQ0EsSUFBSSxXQUFXLEtBQUssQ0FBQyxLQUFLLENBQUMsRUFBRSxDQUFDO0VBQzlCLElBQUksQUFBQyxZQUFZLFNBQVMsVUFBVSxDQUFDLFdBQVksYUFBYSxvQkFBb0I7SUFDaEYsWUFBWTtFQUNkO0VBQ0EsT0FBTztBQUNULEVBQUM7QUFFRCxPQUFPLE1BQU0sZUFBZSxDQUFDO0VBQzNCLElBQUssTUFBTSxPQUFPLFVBQVc7SUFDM0IsSUFBSSxTQUFTLENBQUMsSUFBSSxLQUFLLFVBQVU7TUFDL0IsT0FBTztJQUNUO0VBQ0Y7QUFDRixFQUFDO0FBRUQsU0FBUyxhQUFhLEtBQUssR0FBRTtBQUM3QixNQUFNLFlBQW9DO0VBQ3hDLEtBQUs7RUFDTCxLQUFLO0VBQ0wsTUFBTTtFQUNOLEtBQUs7RUFDTCxLQUFLO0VBQ0wsS0FBSztFQUNMLEtBQUs7RUFDTCxLQUFLO0VBQ0wsS0FBSztFQUNMLE1BQU07RUFDTixLQUFLO0VBQ0wsSUFBSTtFQUNKLEtBQUs7RUFDTCxNQUFNO0VBQ04sS0FBSztFQUNMLEtBQUs7RUFDTCxNQUFNO0VBQ04sS0FBSztFQUNMLElBQUk7RUFDSixNQUFNO0VBQ04sUUFBUTtFQUNSLEtBQUs7RUFDTCxLQUFLO0VBQ0wsTUFBTTtFQUNOLEtBQUs7RUFDTCxLQUFLO0VBQ0wsS0FBSztFQUNMLE1BQU07RUFDTixLQUFLO0VBQ0wsS0FBSztFQUNMLEtBQUs7RUFDTCxNQUFNO0VBQ04sS0FBSztFQUNMLEtBQUs7RUFDTCxLQUFLO0VBQ0wsS0FBSztFQUNMLEtBQUs7RUFDTCxLQUFLO0VBQ0wsTUFBTTtFQUNOLElBQUk7RUFDSixLQUFLO0VBQ0wsS0FBSztFQUNMLE1BQU07RUFDTixNQUFNO0VBQ04sTUFBTTtFQUNOLE1BQU07RUFDTixNQUFNO0VBQ04sT0FBTztFQUNQLE9BQU87RUFDUCxLQUFLO0VBQ0wsS0FBSztFQUNMLE9BQU87RUFDUCxPQUFPO0VBQ1AsTUFBTTtFQUNOLEtBQUs7QUFDUCJ9