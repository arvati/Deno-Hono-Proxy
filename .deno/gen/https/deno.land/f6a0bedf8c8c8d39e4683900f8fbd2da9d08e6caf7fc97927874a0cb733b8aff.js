import { parseBody } from '../../utils/body.ts';
const DEFAULT_METHOD_FORM_NAME = '_method';
/**
 * Method Override Middleware
 *
 * @example
 * // with form input method
 * const app = new Hono()
 * app.use('/books/*', methodOverride({ app })) // the default `form` value is `_method`
 * app.use('/authors/*', methodOverride({ app, form: 'method' }))
 *
 * @example
 * // with custom header
 * app.use('/books/*', methodOverride({ app, header: 'X-HTTP-METHOD-OVERRIDE' }))
 *
 * @example
 * // with query parameter
 * app.use('/books/*', methodOverride({ app, query: '_method' }))
 */ export const methodOverride = (options)=>async function methodOverride(c, next) {
    if (c.req.method === 'GET') {
      return await next();
    }
    const app = options.app;
    // Method override by form
    if (!(options.header || options.query)) {
      const contentType = c.req.header('content-type');
      const methodFormName = options.form || DEFAULT_METHOD_FORM_NAME;
      const clonedRequest = c.req.raw.clone();
      const newRequest = clonedRequest.clone();
      // Content-Type is `multipart/form-data`
      if (contentType?.startsWith('multipart/form-data')) {
        const form = await clonedRequest.formData();
        const method = form.get(methodFormName);
        if (method) {
          const newForm = await newRequest.formData();
          newForm.delete(methodFormName);
          const newHeaders = new Headers(clonedRequest.headers);
          newHeaders.delete('content-type');
          newHeaders.delete('content-length');
          const request = new Request(c.req.url, {
            body: newForm,
            headers: newHeaders,
            method: method
          });
          return app.fetch(request, c.env, getExecutionCtx(c));
        }
      }
      // Content-Type is `application/x-www-form-urlencoded`
      if (contentType === 'application/x-www-form-urlencoded') {
        const params = await parseBody(clonedRequest);
        const method = params[methodFormName];
        if (method) {
          delete params[methodFormName];
          const newParams = new URLSearchParams(params);
          const request = new Request(newRequest, {
            body: newParams,
            method: method
          });
          return app.fetch(request, c.env, getExecutionCtx(c));
        }
      }
    } else if (options.header) {
      const headerName = options.header;
      const method = c.req.header(headerName);
      if (method) {
        const newHeaders = new Headers(c.req.raw.headers);
        newHeaders.delete(headerName);
        const request = new Request(c.req.raw, {
          headers: newHeaders,
          method
        });
        return app.fetch(request, c.env, getExecutionCtx(c));
      }
    } else if (options.query) {
      const queryName = options.query;
      const method = c.req.query(queryName);
      if (method) {
        const url = new URL(c.req.url);
        url.searchParams.delete(queryName);
        const request = new Request(url.toString(), {
          body: c.req.raw.body,
          headers: c.req.raw.headers,
          method
        });
        return app.fetch(request, c.env, getExecutionCtx(c));
      }
    }
    await next();
  };
const getExecutionCtx = (c)=>{
  let executionCtx;
  try {
    executionCtx = c.executionCtx;
  } catch  {
  // Do nothing
  }
  return executionCtx;
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL21pZGRsZXdhcmUvbWV0aG9kLW92ZXJyaWRlL2luZGV4LnRzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgQ29udGV4dCB9IGZyb20gJy4uLy4uL2NvbnRleHQudHMnXG5pbXBvcnQgdHlwZSB7IEhvbm8gfSBmcm9tICcuLi8uLi9ob25vLnRzJ1xuaW1wb3J0IHR5cGUgeyBNaWRkbGV3YXJlSGFuZGxlciB9IGZyb20gJy4uLy4uL3R5cGVzLnRzJ1xuaW1wb3J0IHsgcGFyc2VCb2R5IH0gZnJvbSAnLi4vLi4vdXRpbHMvYm9keS50cydcblxudHlwZSBNZXRob2RPdmVycmlkZU9wdGlvbnMgPSB7XG4gIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tZXhwbGljaXQtYW55XG4gIGFwcDogSG9ubzxhbnksIGFueSwgYW55PlxufSAmIChcbiAgfCB7XG4gICAgICAvLyBEZWZhdWx0IGlzICdmb3JtJyBhbmQgdGhlIHZhbHVlIGlzIGBfbWV0aG9kYFxuICAgICAgZm9ybT86IHN0cmluZ1xuICAgICAgaGVhZGVyPzogbmV2ZXJcbiAgICAgIHF1ZXJ5PzogbmV2ZXJcbiAgICB9XG4gIHwge1xuICAgICAgZm9ybT86IG5ldmVyXG4gICAgICBoZWFkZXI6IHN0cmluZ1xuICAgICAgcXVlcnk/OiBuZXZlclxuICAgIH1cbiAgfCB7XG4gICAgICBmb3JtPzogbmV2ZXJcbiAgICAgIGhlYWRlcj86IG5ldmVyXG4gICAgICBxdWVyeTogc3RyaW5nXG4gICAgfVxuKVxuXG5jb25zdCBERUZBVUxUX01FVEhPRF9GT1JNX05BTUUgPSAnX21ldGhvZCdcblxuLyoqXG4gKiBNZXRob2QgT3ZlcnJpZGUgTWlkZGxld2FyZVxuICpcbiAqIEBleGFtcGxlXG4gKiAvLyB3aXRoIGZvcm0gaW5wdXQgbWV0aG9kXG4gKiBjb25zdCBhcHAgPSBuZXcgSG9ubygpXG4gKiBhcHAudXNlKCcvYm9va3MvKicsIG1ldGhvZE92ZXJyaWRlKHsgYXBwIH0pKSAvLyB0aGUgZGVmYXVsdCBgZm9ybWAgdmFsdWUgaXMgYF9tZXRob2RgXG4gKiBhcHAudXNlKCcvYXV0aG9ycy8qJywgbWV0aG9kT3ZlcnJpZGUoeyBhcHAsIGZvcm06ICdtZXRob2QnIH0pKVxuICpcbiAqIEBleGFtcGxlXG4gKiAvLyB3aXRoIGN1c3RvbSBoZWFkZXJcbiAqIGFwcC51c2UoJy9ib29rcy8qJywgbWV0aG9kT3ZlcnJpZGUoeyBhcHAsIGhlYWRlcjogJ1gtSFRUUC1NRVRIT0QtT1ZFUlJJREUnIH0pKVxuICpcbiAqIEBleGFtcGxlXG4gKiAvLyB3aXRoIHF1ZXJ5IHBhcmFtZXRlclxuICogYXBwLnVzZSgnL2Jvb2tzLyonLCBtZXRob2RPdmVycmlkZSh7IGFwcCwgcXVlcnk6ICdfbWV0aG9kJyB9KSlcbiAqL1xuZXhwb3J0IGNvbnN0IG1ldGhvZE92ZXJyaWRlID0gKG9wdGlvbnM6IE1ldGhvZE92ZXJyaWRlT3B0aW9ucyk6IE1pZGRsZXdhcmVIYW5kbGVyID0+XG4gIGFzeW5jIGZ1bmN0aW9uIG1ldGhvZE92ZXJyaWRlKGMsIG5leHQpIHtcbiAgICBpZiAoYy5yZXEubWV0aG9kID09PSAnR0VUJykge1xuICAgICAgcmV0dXJuIGF3YWl0IG5leHQoKVxuICAgIH1cblxuICAgIGNvbnN0IGFwcCA9IG9wdGlvbnMuYXBwXG4gICAgLy8gTWV0aG9kIG92ZXJyaWRlIGJ5IGZvcm1cbiAgICBpZiAoIShvcHRpb25zLmhlYWRlciB8fCBvcHRpb25zLnF1ZXJ5KSkge1xuICAgICAgY29uc3QgY29udGVudFR5cGUgPSBjLnJlcS5oZWFkZXIoJ2NvbnRlbnQtdHlwZScpXG4gICAgICBjb25zdCBtZXRob2RGb3JtTmFtZSA9IG9wdGlvbnMuZm9ybSB8fCBERUZBVUxUX01FVEhPRF9GT1JNX05BTUVcbiAgICAgIGNvbnN0IGNsb25lZFJlcXVlc3QgPSBjLnJlcS5yYXcuY2xvbmUoKVxuICAgICAgY29uc3QgbmV3UmVxdWVzdCA9IGNsb25lZFJlcXVlc3QuY2xvbmUoKVxuICAgICAgLy8gQ29udGVudC1UeXBlIGlzIGBtdWx0aXBhcnQvZm9ybS1kYXRhYFxuICAgICAgaWYgKGNvbnRlbnRUeXBlPy5zdGFydHNXaXRoKCdtdWx0aXBhcnQvZm9ybS1kYXRhJykpIHtcbiAgICAgICAgY29uc3QgZm9ybSA9IGF3YWl0IGNsb25lZFJlcXVlc3QuZm9ybURhdGEoKVxuICAgICAgICBjb25zdCBtZXRob2QgPSBmb3JtLmdldChtZXRob2RGb3JtTmFtZSlcbiAgICAgICAgaWYgKG1ldGhvZCkge1xuICAgICAgICAgIGNvbnN0IG5ld0Zvcm0gPSBhd2FpdCBuZXdSZXF1ZXN0LmZvcm1EYXRhKClcbiAgICAgICAgICBuZXdGb3JtLmRlbGV0ZShtZXRob2RGb3JtTmFtZSlcbiAgICAgICAgICBjb25zdCBuZXdIZWFkZXJzID0gbmV3IEhlYWRlcnMoY2xvbmVkUmVxdWVzdC5oZWFkZXJzKVxuICAgICAgICAgIG5ld0hlYWRlcnMuZGVsZXRlKCdjb250ZW50LXR5cGUnKVxuICAgICAgICAgIG5ld0hlYWRlcnMuZGVsZXRlKCdjb250ZW50LWxlbmd0aCcpXG4gICAgICAgICAgY29uc3QgcmVxdWVzdCA9IG5ldyBSZXF1ZXN0KGMucmVxLnVybCwge1xuICAgICAgICAgICAgYm9keTogbmV3Rm9ybSxcbiAgICAgICAgICAgIGhlYWRlcnM6IG5ld0hlYWRlcnMsXG4gICAgICAgICAgICBtZXRob2Q6IG1ldGhvZCBhcyBzdHJpbmcsXG4gICAgICAgICAgfSlcbiAgICAgICAgICByZXR1cm4gYXBwLmZldGNoKHJlcXVlc3QsIGMuZW52LCBnZXRFeGVjdXRpb25DdHgoYykpXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIC8vIENvbnRlbnQtVHlwZSBpcyBgYXBwbGljYXRpb24veC13d3ctZm9ybS11cmxlbmNvZGVkYFxuICAgICAgaWYgKGNvbnRlbnRUeXBlID09PSAnYXBwbGljYXRpb24veC13d3ctZm9ybS11cmxlbmNvZGVkJykge1xuICAgICAgICBjb25zdCBwYXJhbXMgPSBhd2FpdCBwYXJzZUJvZHk8UmVjb3JkPHN0cmluZywgc3RyaW5nPj4oY2xvbmVkUmVxdWVzdClcbiAgICAgICAgY29uc3QgbWV0aG9kID0gcGFyYW1zW21ldGhvZEZvcm1OYW1lXVxuICAgICAgICBpZiAobWV0aG9kKSB7XG4gICAgICAgICAgZGVsZXRlIHBhcmFtc1ttZXRob2RGb3JtTmFtZV1cbiAgICAgICAgICBjb25zdCBuZXdQYXJhbXMgPSBuZXcgVVJMU2VhcmNoUGFyYW1zKHBhcmFtcylcbiAgICAgICAgICBjb25zdCByZXF1ZXN0ID0gbmV3IFJlcXVlc3QobmV3UmVxdWVzdCwge1xuICAgICAgICAgICAgYm9keTogbmV3UGFyYW1zLFxuICAgICAgICAgICAgbWV0aG9kOiBtZXRob2QgYXMgc3RyaW5nLFxuICAgICAgICAgIH0pXG4gICAgICAgICAgcmV0dXJuIGFwcC5mZXRjaChyZXF1ZXN0LCBjLmVudiwgZ2V0RXhlY3V0aW9uQ3R4KGMpKVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIC8vIE1ldGhvZCBvdmVycmlkZSBieSBoZWFkZXJcbiAgICBlbHNlIGlmIChvcHRpb25zLmhlYWRlcikge1xuICAgICAgY29uc3QgaGVhZGVyTmFtZSA9IG9wdGlvbnMuaGVhZGVyXG4gICAgICBjb25zdCBtZXRob2QgPSBjLnJlcS5oZWFkZXIoaGVhZGVyTmFtZSlcbiAgICAgIGlmIChtZXRob2QpIHtcbiAgICAgICAgY29uc3QgbmV3SGVhZGVycyA9IG5ldyBIZWFkZXJzKGMucmVxLnJhdy5oZWFkZXJzKVxuICAgICAgICBuZXdIZWFkZXJzLmRlbGV0ZShoZWFkZXJOYW1lKVxuICAgICAgICBjb25zdCByZXF1ZXN0ID0gbmV3IFJlcXVlc3QoYy5yZXEucmF3LCB7XG4gICAgICAgICAgaGVhZGVyczogbmV3SGVhZGVycyxcbiAgICAgICAgICBtZXRob2QsXG4gICAgICAgIH0pXG4gICAgICAgIHJldHVybiBhcHAuZmV0Y2gocmVxdWVzdCwgYy5lbnYsIGdldEV4ZWN1dGlvbkN0eChjKSlcbiAgICAgIH1cbiAgICB9XG4gICAgLy8gTWV0aG9kIG92ZXJyaWRlIGJ5IHF1ZXJ5XG4gICAgZWxzZSBpZiAob3B0aW9ucy5xdWVyeSkge1xuICAgICAgY29uc3QgcXVlcnlOYW1lID0gb3B0aW9ucy5xdWVyeVxuICAgICAgY29uc3QgbWV0aG9kID0gYy5yZXEucXVlcnkocXVlcnlOYW1lKVxuICAgICAgaWYgKG1ldGhvZCkge1xuICAgICAgICBjb25zdCB1cmwgPSBuZXcgVVJMKGMucmVxLnVybClcbiAgICAgICAgdXJsLnNlYXJjaFBhcmFtcy5kZWxldGUocXVlcnlOYW1lKVxuICAgICAgICBjb25zdCByZXF1ZXN0ID0gbmV3IFJlcXVlc3QodXJsLnRvU3RyaW5nKCksIHtcbiAgICAgICAgICBib2R5OiBjLnJlcS5yYXcuYm9keSxcbiAgICAgICAgICBoZWFkZXJzOiBjLnJlcS5yYXcuaGVhZGVycyxcbiAgICAgICAgICBtZXRob2QsXG4gICAgICAgIH0pXG4gICAgICAgIHJldHVybiBhcHAuZmV0Y2gocmVxdWVzdCwgYy5lbnYsIGdldEV4ZWN1dGlvbkN0eChjKSlcbiAgICAgIH1cbiAgICB9XG4gICAgYXdhaXQgbmV4dCgpXG4gIH1cblxuY29uc3QgZ2V0RXhlY3V0aW9uQ3R4ID0gKGM6IENvbnRleHQpID0+IHtcbiAgbGV0IGV4ZWN1dGlvbkN0eDogRXhlY3V0aW9uQ29udGV4dCB8IHVuZGVmaW5lZFxuICB0cnkge1xuICAgIGV4ZWN1dGlvbkN0eCA9IGMuZXhlY3V0aW9uQ3R4XG4gIH0gY2F0Y2gge1xuICAgIC8vIERvIG5vdGhpbmdcbiAgfVxuICByZXR1cm4gZXhlY3V0aW9uQ3R4XG59XG4iXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBR0EsU0FBUyxTQUFTLFFBQVEsc0JBQXFCO0FBd0IvQyxNQUFNLDJCQUEyQjtBQUVqQzs7Ozs7Ozs7Ozs7Ozs7OztDQWdCQyxHQUNELE9BQU8sTUFBTSxpQkFBaUIsQ0FBQyxVQUM3QixlQUFlLGVBQWUsQ0FBQyxFQUFFLElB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