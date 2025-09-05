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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvdXRpbHMvbWltZS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJleHBvcnQgY29uc3QgZ2V0TWltZVR5cGUgPSAoZmlsZW5hbWU6IHN0cmluZywgbWltZXMgPSBiYXNlTWltZXMpOiBzdHJpbmcgfCB1bmRlZmluZWQgPT4ge1xuICBjb25zdCByZWdleHAgPSAvXFwuKFthLXpBLVowLTldKz8pJC9cbiAgY29uc3QgbWF0Y2ggPSBmaWxlbmFtZS5tYXRjaChyZWdleHApXG4gIGlmICghbWF0Y2gpIHtcbiAgICByZXR1cm5cbiAgfVxuICBsZXQgbWltZVR5cGUgPSBtaW1lc1ttYXRjaFsxXV1cbiAgaWYgKChtaW1lVHlwZSAmJiBtaW1lVHlwZS5zdGFydHNXaXRoKCd0ZXh0JykpIHx8IG1pbWVUeXBlID09PSAnYXBwbGljYXRpb24vanNvbicpIHtcbiAgICBtaW1lVHlwZSArPSAnOyBjaGFyc2V0PXV0Zi04J1xuICB9XG4gIHJldHVybiBtaW1lVHlwZVxufVxuXG5leHBvcnQgY29uc3QgZ2V0RXh0ZW5zaW9uID0gKG1pbWVUeXBlOiBzdHJpbmcpOiBzdHJpbmcgfCB1bmRlZmluZWQgPT4ge1xuICBmb3IgKGNvbnN0IGV4dCBpbiBiYXNlTWltZXMpIHtcbiAgICBpZiAoYmFzZU1pbWVzW2V4dF0gPT09IG1pbWVUeXBlKSB7XG4gICAgICByZXR1cm4gZXh0XG4gICAgfVxuICB9XG59XG5cbmNvbnN0IGJhc2VNaW1lczogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYWFjOiAnYXVkaW8vYWFjJyxcbiAgYXZpOiAndmlkZW8veC1tc3ZpZGVvJyxcbiAgYXZpZjogJ2ltYWdlL2F2aWYnLFxuICBhdjE6ICd2aWRlby9hdjEnLFxuICBiaW46ICdhcHBsaWNhdGlvbi9vY3RldC1zdHJlYW0nLFxuICBibXA6ICdpbWFnZS9ibXAnLFxuICBjc3M6ICd0ZXh0L2NzcycsXG4gIGNzdjogJ3RleHQvY3N2JyxcbiAgZW90OiAnYXBwbGljYXRpb24vdm5kLm1zLWZvbnRvYmplY3QnLFxuICBlcHViOiAnYXBwbGljYXRpb24vZXB1Yit6aXAnLFxuICBnaWY6ICdpbWFnZS9naWYnLFxuICBnejogJ2FwcGxpY2F0aW9uL2d6aXAnLFxuICBodG06ICd0ZXh0L2h0bWwnLFxuICBodG1sOiAndGV4dC9odG1sJyxcbiAgaWNvOiAnaW1hZ2UveC1pY29uJyxcbiAgaWNzOiAndGV4dC9jYWxlbmRhcicsXG4gIGpwZWc6ICdpbWFnZS9qcGVnJyxcbiAganBnOiAnaW1hZ2UvanBlZycsXG4gIGpzOiAndGV4dC9qYXZhc2NyaXB0JyxcbiAganNvbjogJ2FwcGxpY2F0aW9uL2pzb24nLFxuICBqc29ubGQ6ICdhcHBsaWNhdGlvbi9sZCtqc29uJyxcbiAgbWFwOiAnYXBwbGljYXRpb24vanNvbicsXG4gIG1pZDogJ2F1ZGlvL3gtbWlkaScsXG4gIG1pZGk6ICdhdWRpby94LW1pZGknLFxuICBtanM6ICd0ZXh0L2phdmFzY3JpcHQnLFxuICBtcDM6ICdhdWRpby9tcGVnJyxcbiAgbXA0OiAndmlkZW8vbXA0JyxcbiAgbXBlZzogJ3ZpZGVvL21wZWcnLFxuICBvZ2E6ICdhdWRpby9vZ2cnLFxuICBvZ3Y6ICd2aWRlby9vZ2cnLFxuICBvZ3g6ICdhcHBsaWNhdGlvbi9vZ2cnLFxuICBvcHVzOiAnYXVkaW8vb3B1cycsXG4gIG90ZjogJ2ZvbnQvb3RmJyxcbiAgcGRmOiAnYXBwbGljYXRpb24vcGRmJyxcbiAgcG5nOiAnaW1hZ2UvcG5nJyxcbiAgcnRmOiAnYXBwbGljYXRpb24vcnRmJyxcbiAgc3ZnOiAnaW1hZ2Uvc3ZnK3htbCcsXG4gIHRpZjogJ2ltYWdlL3RpZmYnLFxuICB0aWZmOiAnaW1hZ2UvdGlmZicsXG4gIHRzOiAndmlkZW8vbXAydCcsXG4gIHR0ZjogJ2ZvbnQvdHRmJyxcbiAgdHh0OiAndGV4dC9wbGFpbicsXG4gIHdhc206ICdhcHBsaWNhdGlvbi93YXNtJyxcbiAgd2VibTogJ3ZpZGVvL3dlYm0nLFxuICB3ZWJhOiAnYXVkaW8vd2VibScsXG4gIHdlYnA6ICdpbWFnZS93ZWJwJyxcbiAgd29mZjogJ2ZvbnQvd29mZicsXG4gIHdvZmYyOiAnZm9udC93b2ZmMicsXG4gIHhodG1sOiAnYXBwbGljYXRpb24veGh0bWwreG1sJyxcbiAgeG1sOiAnYXBwbGljYXRpb24veG1sJyxcbiAgemlwOiAnYXBwbGljYXRpb24vemlwJyxcbiAgJzNncCc6ICd2aWRlby8zZ3BwJyxcbiAgJzNnMic6ICd2aWRlby8zZ3BwMicsXG4gIGdsdGY6ICdtb2RlbC9nbHRmK2pzb24nLFxuICBnbGI6ICdtb2RlbC9nbHRmLWJpbmFyeScsXG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUEsT0FBTyxNQUFNLGNBQWMsQ0FBQyxVQUFrQixRQUFRLFNBQVM7RUFDN0QsTUFBTSxTQUFTO0VBQ2YsTUFBTSxRQUFRLFNBQVMsS0FBSyxDQUFDO0VBQzdCLElBQUksQ0FBQyxPQUFPO0lBQ1Y7RUFDRjtFQUNBLElBQUksV0FBVyxLQUFLLENBQUMsS0FBSyxDQUFDLEVBQUUsQ0FBQztFQUM5QixJQUFJLEFBQUMsWUFBWSxTQUFTLFVBQVUsQ0FBQyxXQUFZLGFBQWEsb0JBQW9CO0lBQ2hGLFlBQVk7RUFDZDtFQUNBLE9BQU87QUFDVCxFQUFDO0FBRUQsT0FBTyxNQUFNLGVBQWUsQ0FBQztFQUMzQixJQUFLLE1BQU0sT0FBTyxVQUFXO0lBQzNCLElBQUksU0FBUyxDQUFDLElBQUksS0FBSyxVQUFVO01BQy9CLE9BQU87SUFDVDtFQUNGO0FBQ0YsRUFBQztBQUVELE1BQU0sWUFBb0M7RUFDeEMsS0FBSztFQUNMLEtBQUs7RUFDTCxNQUFNO0VBQ04sS0FBSztFQUNMLEtBQUs7RUFDTCxLQUFLO0VBQ0wsS0FBSztFQUNMLEtBQUs7RUFDTCxLQUFLO0VBQ0wsTUFBTTtFQUNOLEtBQUs7RUFDTCxJQUFJO0VBQ0osS0FBSztFQUNMLE1BQU07RUFDTixLQUFLO0VBQ0wsS0FBSztFQUNMLE1BQU07RUFDTixLQUFLO0VBQ0wsSUFBSTtFQUNKLE1BQU07RUFDTixRQUFRO0VBQ1IsS0FBSztFQUNMLEtBQUs7RUFDTCxNQUFNO0VBQ04sS0FBSztFQUNMLEtBQUs7RUFDTCxLQUFLO0VBQ0wsTUFBTTtFQUNOLEtBQUs7RUFDTCxLQUFLO0VBQ0wsS0FBSztFQUNMLE1BQU07RUFDTixLQUFLO0VBQ0wsS0FBSztFQUNMLEtBQUs7RUFDTCxLQUFLO0VBQ0wsS0FBSztFQUNMLEtBQUs7RUFDTCxNQUFNO0VBQ04sSUFBSTtFQUNKLEtBQUs7RUFDTCxLQUFLO0VBQ0wsTUFBTTtFQUNOLE1BQU07RUFDTixNQUFNO0VBQ04sTUFBTTtFQUNOLE1BQU07RUFDTixPQUFPO0VBQ1AsT0FBTztFQUNQLEtBQUs7RUFDTCxLQUFLO0VBQ0wsT0FBTztFQUNQLE9BQU87RUFDUCxNQUFNO0VBQ04sS0FBSztBQUNQIn0=