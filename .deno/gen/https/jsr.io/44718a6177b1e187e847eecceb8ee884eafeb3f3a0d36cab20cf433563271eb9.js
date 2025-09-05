// Copyright 2018-2024 the Deno authors. All rights reserved. MIT license.
const RE_KeyValue = /^\s*(?:export\s+)?(?<key>[a-zA-Z_]+[a-zA-Z0-9_]*?)\s*=[\ \t]*('\n?(?<notInterpolated>(.|\n)*?)\n?'|"\n?(?<interpolated>(.|\n)*?)\n?"|(?<unquoted>[^\n#]*)) *#*.*$/gm;
const RE_ExpandValue = /(\${(?<inBrackets>.+?)(\:-(?<inBracketsDefault>.+))?}|(?<!\\)\$(?<notInBrackets>\w+)(\:-(?<notInBracketsDefault>.+))?)/g;
function expandCharacters(str) {
  const charactersMap = {
    "\\n": "\n",
    "\\r": "\r",
    "\\t": "\t"
  };
  return str.replace(/\\([nrt])/g, ($1)=>charactersMap[$1] || "");
}
function expand(str, variablesMap) {
  if (RE_ExpandValue.test(str)) {
    return expand(str.replace(RE_ExpandValue, function(...params) {
      const { inBrackets, inBracketsDefault, notInBrackets, notInBracketsDefault } = params[params.length - 1];
      const expandValue = inBrackets || notInBrackets;
      const defaultValue = inBracketsDefault || notInBracketsDefault;
      let value = variablesMap[expandValue];
      if (value === undefined) {
        value = Deno.env.get(expandValue);
      }
      return value === undefined ? expand(defaultValue, variablesMap) : value;
    }), variablesMap);
  } else {
    return str;
  }
}
/**
 * Parse `.env` file output in an object.
 *
 * @example
 * ```ts
 * import { parse } from "@std/dotenv/parse";
 *
 * const env = parse("GREETING=hello world");
 * env.GREETING; // "hello world"
 * ```
 */ export function parse(rawDotenv) {
  const env = {};
  let match;
  const keysForExpandCheck = [];
  while((match = RE_KeyValue.exec(rawDotenv)) !== null){
    const { key, interpolated, notInterpolated, unquoted } = match?.groups;
    if (unquoted) {
      keysForExpandCheck.push(key);
    }
    env[key] = typeof notInterpolated === "string" ? notInterpolated : typeof interpolated === "string" ? expandCharacters(interpolated) : unquoted.trim();
  }
  //https://github.com/motdotla/dotenv-expand/blob/ed5fea5bf517a09fd743ce2c63150e88c8a5f6d1/lib/main.js#L23
  const variablesMap = {
    ...env
  };
  keysForExpandCheck.forEach((key)=>{
    env[key] = expand(env[key], variablesMap);
  });
  return env;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BzdGQvZG90ZW52LzAuMjE3LjAvcGFyc2UudHMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gQ29weXJpZ2h0IDIwMTgtMjAyNCB0aGUgRGVubyBhdXRob3JzLiBBbGwgcmlnaHRzIHJlc2VydmVkLiBNSVQgbGljZW5zZS5cblxudHlwZSBMaW5lUGFyc2VSZXN1bHQgPSB7XG4gIGtleTogc3RyaW5nO1xuICB1bnF1b3RlZDogc3RyaW5nO1xuICBpbnRlcnBvbGF0ZWQ6IHN0cmluZztcbiAgbm90SW50ZXJwb2xhdGVkOiBzdHJpbmc7XG59O1xuXG50eXBlIENoYXJhY3RlcnNNYXAgPSB7IFtrZXk6IHN0cmluZ106IHN0cmluZyB9O1xuXG5jb25zdCBSRV9LZXlWYWx1ZSA9XG4gIC9eXFxzKig/OmV4cG9ydFxccyspPyg/PGtleT5bYS16QS1aX10rW2EtekEtWjAtOV9dKj8pXFxzKj1bXFwgXFx0XSooJ1xcbj8oPzxub3RJbnRlcnBvbGF0ZWQ+KC58XFxuKSo/KVxcbj8nfFwiXFxuPyg/PGludGVycG9sYXRlZD4oLnxcXG4pKj8pXFxuP1wifCg/PHVucXVvdGVkPlteXFxuI10qKSkgKiMqLiokL2dtO1xuXG5jb25zdCBSRV9FeHBhbmRWYWx1ZSA9XG4gIC8oXFwkeyg/PGluQnJhY2tldHM+Lis/KShcXDotKD88aW5CcmFja2V0c0RlZmF1bHQ+LispKT99fCg/PCFcXFxcKVxcJCg/PG5vdEluQnJhY2tldHM+XFx3KykoXFw6LSg/PG5vdEluQnJhY2tldHNEZWZhdWx0Pi4rKSk/KS9nO1xuXG5mdW5jdGlvbiBleHBhbmRDaGFyYWN0ZXJzKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgY29uc3QgY2hhcmFjdGVyc01hcDogQ2hhcmFjdGVyc01hcCA9IHtcbiAgICBcIlxcXFxuXCI6IFwiXFxuXCIsXG4gICAgXCJcXFxcclwiOiBcIlxcclwiLFxuICAgIFwiXFxcXHRcIjogXCJcXHRcIixcbiAgfTtcblxuICByZXR1cm4gc3RyLnJlcGxhY2UoXG4gICAgL1xcXFwoW25ydF0pL2csXG4gICAgKCQxOiBrZXlvZiBDaGFyYWN0ZXJzTWFwKTogc3RyaW5nID0+IGNoYXJhY3RlcnNNYXBbJDFdIHx8IFwiXCIsXG4gICk7XG59XG5cbmZ1bmN0aW9uIGV4cGFuZChzdHI6IHN0cmluZywgdmFyaWFibGVzTWFwOiB7IFtrZXk6IHN0cmluZ106IHN0cmluZyB9KTogc3RyaW5nIHtcbiAgaWYgKFJFX0V4cGFuZFZhbHVlLnRlc3Qoc3RyKSkge1xuICAgIHJldHVybiBleHBhbmQoXG4gICAgICBzdHIucmVwbGFjZShSRV9FeHBhbmRWYWx1ZSwgZnVuY3Rpb24gKC4uLnBhcmFtcykge1xuICAgICAgICBjb25zdCB7XG4gICAgICAgICAgaW5CcmFja2V0cyxcbiAgICAgICAgICBpbkJyYWNrZXRzRGVmYXVsdCxcbiAgICAgICAgICBub3RJbkJyYWNrZXRzLFxuICAgICAgICAgIG5vdEluQnJhY2tldHNEZWZhdWx0LFxuICAgICAgICB9ID0gcGFyYW1zW3BhcmFtcy5sZW5ndGggLSAxXTtcbiAgICAgICAgY29uc3QgZXhwYW5kVmFsdWUgPSBpbkJyYWNrZXRzIHx8IG5vdEluQnJhY2tldHM7XG4gICAgICAgIGNvbnN0IGRlZmF1bHRWYWx1ZSA9IGluQnJhY2tldHNEZWZhdWx0IHx8IG5vdEluQnJhY2tldHNEZWZhdWx0O1xuXG4gICAgICAgIGxldCB2YWx1ZTogc3RyaW5nIHwgdW5kZWZpbmVkID0gdmFyaWFibGVzTWFwW2V4cGFuZFZhbHVlXTtcbiAgICAgICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICB2YWx1ZSA9IERlbm8uZW52LmdldChleHBhbmRWYWx1ZSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHZhbHVlID09PSB1bmRlZmluZWQgPyBleHBhbmQoZGVmYXVsdFZhbHVlLCB2YXJpYWJsZXNNYXApIDogdmFsdWU7XG4gICAgICB9KSxcbiAgICAgIHZhcmlhYmxlc01hcCxcbiAgICApO1xuICB9IGVsc2Uge1xuICAgIHJldHVybiBzdHI7XG4gIH1cbn1cblxuLyoqXG4gKiBQYXJzZSBgLmVudmAgZmlsZSBvdXRwdXQgaW4gYW4gb2JqZWN0LlxuICpcbiAqIEBleGFtcGxlXG4gKiBgYGB0c1xuICogaW1wb3J0IHsgcGFyc2UgfSBmcm9tIFwiQHN0ZC9kb3RlbnYvcGFyc2VcIjtcbiAqXG4gKiBjb25zdCBlbnYgPSBwYXJzZShcIkdSRUVUSU5HPWhlbGxvIHdvcmxkXCIpO1xuICogZW52LkdSRUVUSU5HOyAvLyBcImhlbGxvIHdvcmxkXCJcbiAqIGBgYFxuICovXG5leHBvcnQgZnVuY3Rpb24gcGFyc2UocmF3RG90ZW52OiBzdHJpbmcpOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+IHtcbiAgY29uc3QgZW52OiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge307XG5cbiAgbGV0IG1hdGNoO1xuICBjb25zdCBrZXlzRm9yRXhwYW5kQ2hlY2sgPSBbXTtcblxuICB3aGlsZSAoKG1hdGNoID0gUkVfS2V5VmFsdWUuZXhlYyhyYXdEb3RlbnYpKSAhPT0gbnVsbCkge1xuICAgIGNvbnN0IHsga2V5LCBpbnRlcnBvbGF0ZWQsIG5vdEludGVycG9sYXRlZCwgdW5xdW90ZWQgfSA9IG1hdGNoXG4gICAgICA/Lmdyb3VwcyBhcyBMaW5lUGFyc2VSZXN1bHQ7XG5cbiAgICBpZiAodW5xdW90ZWQpIHtcbiAgICAgIGtleXNGb3JFeHBhbmRDaGVjay5wdXNoKGtleSk7XG4gICAgfVxuXG4gICAgZW52W2tleV0gPSB0eXBlb2Ygbm90SW50ZXJwb2xhdGVkID09PSBcInN0cmluZ1wiXG4gICAgICA/IG5vdEludGVycG9sYXRlZFxuICAgICAgOiB0eXBlb2YgaW50ZXJwb2xhdGVkID09PSBcInN0cmluZ1wiXG4gICAgICA/IGV4cGFuZENoYXJhY3RlcnMoaW50ZXJwb2xhdGVkKVxuICAgICAgOiB1bnF1b3RlZC50cmltKCk7XG4gIH1cblxuICAvL2h0dHBzOi8vZ2l0aHViLmNvbS9tb3Rkb3RsYS9kb3RlbnYtZXhwYW5kL2Jsb2IvZWQ1ZmVhNWJmNTE3YTA5ZmQ3NDNjZTJjNjMxNTBlODhjOGE1ZjZkMS9saWIvbWFpbi5qcyNMMjNcbiAgY29uc3QgdmFyaWFibGVzTWFwID0geyAuLi5lbnYgfTtcbiAga2V5c0ZvckV4cGFuZENoZWNrLmZvckVhY2goKGtleSkgPT4ge1xuICAgIGVudltrZXldID0gZXhwYW5kKGVudltrZXldISwgdmFyaWFibGVzTWFwKTtcbiAgfSk7XG5cbiAgcmV0dXJuIGVudjtcbn1cbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSwwRUFBMEU7QUFXMUUsTUFBTSxjQUNKO0FBRUYsTUFBTSxpQkFDSjtBQUVGLFNBQVMsaUJBQWlCLEdBQVc7RUFDbkMsTUFBTSxnQkFBK0I7SUFDbkMsT0FBTztJQUNQLE9BQU87SUFDUCxPQUFPO0VBQ1Q7RUFFQSxPQUFPLElBQUksT0FBTyxDQUNoQixjQUNBLENBQUMsS0FBb0MsYUFBYSxDQUFDLEdBQUcsSUFBSTtBQUU5RDtBQUVBLFNBQVMsT0FBTyxHQUFXLEVBQUUsWUFBdUM7RUFDbEUsSUFBSSxlQUFlLElBQUksQ0FBQyxNQUFNO0lBQzVCLE9BQU8sT0FDTCxJQUFJLE9BQU8sQ0FBQyxnQkFBZ0IsU0FBVSxHQUFHLE1BQU07TUFDN0MsTUFBTSxFQUNKLFVBQVUsRUFDVixpQkFBaUIsRUFDakIsYUFBYSxFQUNiLG9CQUFvQixFQUNyQixHQUFHLE1BQU0sQ0FBQyxPQUFPLE1BQU0sR0FBRyxFQUFFO01BQzdCLE1BQU0sY0FBYyxjQUFjO01BQ2xDLE1BQU0sZUFBZSxxQkFBcUI7TUFFMUMsSUFBSSxRQUE0QixZQUFZLENBQUMsWUFBWTtNQUN6RCxJQUFJLFVBQVUsV0FBVztRQUN2QixRQUFRLEtBQUssR0FBRyxDQUFDLEdBQUcsQ0FBQztNQUN2QjtNQUNBLE9BQU8sVUFBVSxZQUFZLE9BQU8sY0FBYyxnQkFBZ0I7SUFDcEUsSUFDQTtFQUVKLE9BQU87SUFDTCxPQUFPO0VBQ1Q7QUFDRjtBQUVBOzs7Ozs7Ozs7O0NBVUMsR0FDRCxPQUFPLFNBQVMsTUFBTSxTQUFpQjtFQUNyQyxNQUFNLE1BQThCLENBQUM7RUFFckMsSUFBSTtFQUNKLE1BQU0scUJBQXFCLEVBQUU7RUFFN0IsTUFBTyxDQUFDLFFBQVEsWUFBWSxJQUFJLENBQUMsVUFBVSxNQUFNLEtBQU07SUFDckQsTUFBTSxFQUFFLEdBQUcsRUFBRSxZQUFZLEVBQUUsZUFBZSxFQUFFLFFBQVEsRUFBRSxHQUFHLE9BQ3JEO0lBRUosSUFBSSxVQUFVO01BQ1osbUJBQW1CLElBQUksQ0FBQztJQUMxQjtJQUVBLEdBQUcsQ0FBQyxJQUFJLEdBQUcsT0FBTyxvQkFBb0IsV0FDbEMsa0JBQ0EsT0FBTyxpQkFBaUIsV0FDeEIsaUJBQWlCLGdCQUNqQixTQUFTLElBQUk7RUFDbkI7RUFFQSx5R0FBeUc7RUFDekcsTUFBTSxlQUFlO0lBQUUsR0FBRyxHQUFHO0VBQUM7RUFDOUIsbUJBQW1CLE9BQU8sQ0FBQyxDQUFDO0lBQzFCLEdBQUcsQ0FBQyxJQUFJLEdBQUcsT0FBTyxHQUFHLENBQUMsSUFBSSxFQUFHO0VBQy9CO0VBRUEsT0FBTztBQUNUIn0=