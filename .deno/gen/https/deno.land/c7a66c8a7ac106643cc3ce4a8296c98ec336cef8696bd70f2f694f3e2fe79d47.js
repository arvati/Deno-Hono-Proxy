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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4zLjExL3V0aWxzL2ZpbGVwYXRoLnRzIl0sInNvdXJjZXNDb250ZW50IjpbInR5cGUgRmlsZVBhdGhPcHRpb25zID0ge1xuICBmaWxlbmFtZTogc3RyaW5nXG4gIHJvb3Q/OiBzdHJpbmdcbiAgZGVmYXVsdERvY3VtZW50Pzogc3RyaW5nXG59XG5cbmV4cG9ydCBjb25zdCBnZXRGaWxlUGF0aCA9IChvcHRpb25zOiBGaWxlUGF0aE9wdGlvbnMpOiBzdHJpbmcgfCB1bmRlZmluZWQgPT4ge1xuICBsZXQgZmlsZW5hbWUgPSBvcHRpb25zLmZpbGVuYW1lXG4gIGNvbnN0IGRlZmF1bHREb2N1bWVudCA9IG9wdGlvbnMuZGVmYXVsdERvY3VtZW50IHx8ICdpbmRleC5odG1sJ1xuXG4gIGlmIChmaWxlbmFtZS5lbmRzV2l0aCgnLycpKSB7XG4gICAgLy8gL3RvcC8gPT4gL3RvcC9pbmRleC5odG1sXG4gICAgZmlsZW5hbWUgPSBmaWxlbmFtZS5jb25jYXQoZGVmYXVsdERvY3VtZW50KVxuICB9IGVsc2UgaWYgKCFmaWxlbmFtZS5tYXRjaCgvXFwuW2EtekEtWjAtOV0rJC8pKSB7XG4gICAgLy8gL3RvcCA9PiAvdG9wL2luZGV4Lmh0bWxcbiAgICBmaWxlbmFtZSA9IGZpbGVuYW1lLmNvbmNhdCgnLycgKyBkZWZhdWx0RG9jdW1lbnQpXG4gIH1cblxuICBjb25zdCBwYXRoID0gZ2V0RmlsZVBhdGhXaXRob3V0RGVmYXVsdERvY3VtZW50KHtcbiAgICByb290OiBvcHRpb25zLnJvb3QsXG4gICAgZmlsZW5hbWUsXG4gIH0pXG5cbiAgcmV0dXJuIHBhdGhcbn1cblxuZXhwb3J0IGNvbnN0IGdldEZpbGVQYXRoV2l0aG91dERlZmF1bHREb2N1bWVudCA9IChcbiAgb3B0aW9uczogT21pdDxGaWxlUGF0aE9wdGlvbnMsICdkZWZhdWx0RG9jdW1lbnQnPlxuKSA9PiB7XG4gIGxldCByb290ID0gb3B0aW9ucy5yb290IHx8ICcnXG4gIGxldCBmaWxlbmFtZSA9IG9wdGlvbnMuZmlsZW5hbWVcblxuICBpZiAoLyg/Ol58W1xcL1xcXFxdKVxcLlxcLig/OiR8W1xcL1xcXFxdKS8udGVzdChmaWxlbmFtZSkpIHtcbiAgICByZXR1cm5cbiAgfVxuXG4gIC8vIC9mb28uaHRtbCA9PiBmb28uaHRtbFxuICBmaWxlbmFtZSA9IGZpbGVuYW1lLnJlcGxhY2UoL15cXC4/W1xcL1xcXFxdLywgJycpXG5cbiAgLy8gZm9vXFxiYXIudHh0ID0+IGZvby9iYXIudHh0XG4gIGZpbGVuYW1lID0gZmlsZW5hbWUucmVwbGFjZSgvXFxcXC8sICcvJylcblxuICAvLyBhc3NldHMvID0+IGFzc2V0c1xuICByb290ID0gcm9vdC5yZXBsYWNlKC9cXC8kLywgJycpXG5cbiAgLy8gLi9hc3NldHMvZm9vLmh0bWwgPT4gYXNzZXRzL2Zvby5odG1sXG4gIGxldCBwYXRoID0gcm9vdCA/IHJvb3QgKyAnLycgKyBmaWxlbmFtZSA6IGZpbGVuYW1lXG4gIHBhdGggPSBwYXRoLnJlcGxhY2UoL15cXC4/XFwvLywgJycpXG5cbiAgcmV0dXJuIHBhdGhcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFNQSxPQUFPLE1BQU0sY0FBYyxDQUFDO0VBQzFCLElBQUksV0FBVyxRQUFRLFFBQVE7RUFDL0IsTUFBTSxrQkFBa0IsUUFBUSxlQUFlLElBQUk7RUFFbkQsSUFBSSxTQUFTLFFBQVEsQ0FBQyxNQUFNO0lBQzFCLDJCQUEyQjtJQUMzQixXQUFXLFNBQVMsTUFBTSxDQUFDO0VBQzdCLE9BQU8sSUFBSSxDQUFDLFNBQVMsS0FBSyxDQUFDLG9CQUFvQjtJQUM3QywwQkFBMEI7SUFDMUIsV0FBVyxTQUFTLE1BQU0sQ0FBQyxNQUFNO0VBQ25DO0VBRUEsTUFBTSxPQUFPLGtDQUFrQztJQUM3QyxNQUFNLFFBQVEsSUFBSTtJQUNsQjtFQUNGO0VBRUEsT0FBTztBQUNULEVBQUM7QUFFRCxPQUFPLE1BQU0sb0NBQW9DLENBQy9DO0VBRUEsSUFBSSxPQUFPLFFBQVEsSUFBSSxJQUFJO0VBQzNCLElBQUksV0FBVyxRQUFRLFFBQVE7RUFFL0IsSUFBSSwrQkFBK0IsSUFBSSxDQUFDLFdBQVc7SUFDakQ7RUFDRjtFQUVBLHdCQUF3QjtFQUN4QixXQUFXLFNBQVMsT0FBTyxDQUFDLGNBQWM7RUFFMUMsNkJBQTZCO0VBQzdCLFdBQVcsU0FBUyxPQUFPLENBQUMsTUFBTTtFQUVsQyxvQkFBb0I7RUFDcEIsT0FBTyxLQUFLLE9BQU8sQ0FBQyxPQUFPO0VBRTNCLHVDQUF1QztFQUN2QyxJQUFJLE9BQU8sT0FBTyxPQUFPLE1BQU0sV0FBVztFQUMxQyxPQUFPLEtBQUssT0FBTyxDQUFDLFVBQVU7RUFFOUIsT0FBTztBQUNULEVBQUMifQ==