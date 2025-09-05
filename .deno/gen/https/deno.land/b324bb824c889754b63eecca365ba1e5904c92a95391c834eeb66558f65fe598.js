export const getFilePath = (options)=>{
  let filename = options.filename;
  const defaultDocument = options.defaultDocument || 'index.html';
  if (filename.endsWith('/')) {
    // /top/ => /top/index.html
    filename = filename.concat(defaultDocument);
  } else if (!filename.match(/\.[a-zA-Z0-9]+$/)) {
    // /top => /top/index.html
    filename = filename.concat('/' + defaultDocument);
  }
  const path = getFilePathWithoutDefaultDocument({
    root: options.root,
    filename
  });
  return path;
};
export const getFilePathWithoutDefaultDocument = (options)=>{
  let root = options.root || '';
  let filename = options.filename;
  if (/(?:^|[\/\\])\.\.(?:$|[\/\\])/.test(filename)) {
    return;
  }
  // /foo.html => foo.html
  filename = filename.replace(/^\.?[\/\\]/, '');
  // foo\bar.txt => foo/bar.txt
  filename = filename.replace(/\\/, '/');
  // assets/ => assets
  root = root.replace(/\/$/, '');
  // ./assets/foo.html => assets/foo.html
  let path = root ? root + '/' + filename : filename;
  path = path.replace(/^\.?\//, '');
  return path;
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvdXRpbHMvZmlsZXBhdGgudHMiXSwic291cmNlc0NvbnRlbnQiOlsidHlwZSBGaWxlUGF0aE9wdGlvbnMgPSB7XG4gIGZpbGVuYW1lOiBzdHJpbmdcbiAgcm9vdD86IHN0cmluZ1xuICBkZWZhdWx0RG9jdW1lbnQ/OiBzdHJpbmdcbn1cblxuZXhwb3J0IGNvbnN0IGdldEZpbGVQYXRoID0gKG9wdGlvbnM6IEZpbGVQYXRoT3B0aW9ucyk6IHN0cmluZyB8IHVuZGVmaW5lZCA9PiB7XG4gIGxldCBmaWxlbmFtZSA9IG9wdGlvbnMuZmlsZW5hbWVcbiAgY29uc3QgZGVmYXVsdERvY3VtZW50ID0gb3B0aW9ucy5kZWZhdWx0RG9jdW1lbnQgfHwgJ2luZGV4Lmh0bWwnXG5cbiAgaWYgKGZpbGVuYW1lLmVuZHNXaXRoKCcvJykpIHtcbiAgICAvLyAvdG9wLyA9PiAvdG9wL2luZGV4Lmh0bWxcbiAgICBmaWxlbmFtZSA9IGZpbGVuYW1lLmNvbmNhdChkZWZhdWx0RG9jdW1lbnQpXG4gIH0gZWxzZSBpZiAoIWZpbGVuYW1lLm1hdGNoKC9cXC5bYS16QS1aMC05XSskLykpIHtcbiAgICAvLyAvdG9wID0+IC90b3AvaW5kZXguaHRtbFxuICAgIGZpbGVuYW1lID0gZmlsZW5hbWUuY29uY2F0KCcvJyArIGRlZmF1bHREb2N1bWVudClcbiAgfVxuXG4gIGNvbnN0IHBhdGggPSBnZXRGaWxlUGF0aFdpdGhvdXREZWZhdWx0RG9jdW1lbnQoe1xuICAgIHJvb3Q6IG9wdGlvbnMucm9vdCxcbiAgICBmaWxlbmFtZSxcbiAgfSlcblxuICByZXR1cm4gcGF0aFxufVxuXG5leHBvcnQgY29uc3QgZ2V0RmlsZVBhdGhXaXRob3V0RGVmYXVsdERvY3VtZW50ID0gKFxuICBvcHRpb25zOiBPbWl0PEZpbGVQYXRoT3B0aW9ucywgJ2RlZmF1bHREb2N1bWVudCc+XG4pID0+IHtcbiAgbGV0IHJvb3QgPSBvcHRpb25zLnJvb3QgfHwgJydcbiAgbGV0IGZpbGVuYW1lID0gb3B0aW9ucy5maWxlbmFtZVxuXG4gIGlmICgvKD86XnxbXFwvXFxcXF0pXFwuXFwuKD86JHxbXFwvXFxcXF0pLy50ZXN0KGZpbGVuYW1lKSkge1xuICAgIHJldHVyblxuICB9XG5cbiAgLy8gL2Zvby5odG1sID0+IGZvby5odG1sXG4gIGZpbGVuYW1lID0gZmlsZW5hbWUucmVwbGFjZSgvXlxcLj9bXFwvXFxcXF0vLCAnJylcblxuICAvLyBmb29cXGJhci50eHQgPT4gZm9vL2Jhci50eHRcbiAgZmlsZW5hbWUgPSBmaWxlbmFtZS5yZXBsYWNlKC9cXFxcLywgJy8nKVxuXG4gIC8vIGFzc2V0cy8gPT4gYXNzZXRzXG4gIHJvb3QgPSByb290LnJlcGxhY2UoL1xcLyQvLCAnJylcblxuICAvLyAuL2Fzc2V0cy9mb28uaHRtbCA9PiBhc3NldHMvZm9vLmh0bWxcbiAgbGV0IHBhdGggPSByb290ID8gcm9vdCArICcvJyArIGZpbGVuYW1lIDogZmlsZW5hbWVcbiAgcGF0aCA9IHBhdGgucmVwbGFjZSgvXlxcLj9cXC8vLCAnJylcblxuICByZXR1cm4gcGF0aFxufVxuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQU1BLE9BQU8sTUFBTSxjQUFjLENBQUM7RUFDMUIsSUFBSSxXQUFXLFFBQVEsUUFBUTtFQUMvQixNQUFNLGtCQUFrQixRQUFRLGVBQWUsSUFBSTtFQUVuRCxJQUFJLFNBQVMsUUFBUSxDQUFDLE1BQU07SUFDMUIsMkJBQTJCO0lBQzNCLFdBQVcsU0FBUyxNQUFNLENBQUM7RUFDN0IsT0FBTyxJQUFJLENBQUMsU0FBUyxLQUFLLENBQUMsb0JBQW9CO0lBQzdDLDBCQUEwQjtJQUMxQixXQUFXLFNBQVMsTUFBTSxDQUFDLE1BQU07RUFDbkM7RUFFQSxNQUFNLE9BQU8sa0NBQWtDO0lBQzdDLE1BQU0sUUFBUSxJQUFJO0lBQ2xCO0VBQ0Y7RUFFQSxPQUFPO0FBQ1QsRUFBQztBQUVELE9BQU8sTUFBTSxvQ0FBb0MsQ0FDL0M7RUFFQSxJQUFJLE9BQU8sUUFBUSxJQUFJLElBQUk7RUFDM0IsSUFBSSxXQUFXLFFBQVEsUUFBUTtFQUUvQixJQUFJLCtCQUErQixJQUFJLENBQUMsV0FBVztJQUNqRDtFQUNGO0VBRUEsd0JBQXdCO0VBQ3hCLFdBQVcsU0FBUyxPQUFPLENBQUMsY0FBYztFQUUxQyw2QkFBNkI7RUFDN0IsV0FBVyxTQUFTLE9BQU8sQ0FBQyxNQUFNO0VBRWxDLG9CQUFvQjtFQUNwQixPQUFPLEtBQUssT0FBTyxDQUFDLE9BQU87RUFFM0IsdUNBQXVDO0VBQ3ZDLElBQUksT0FBTyxPQUFPLE9BQU8sTUFBTSxXQUFXO0VBQzFDLE9BQU8sS0FBSyxPQUFPLENBQUMsVUFBVTtFQUU5QixPQUFPO0FBQ1QsRUFBQyJ9