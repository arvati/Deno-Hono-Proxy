import { normalizeIntrinsicElementProps } from '../utils.ts';
export const jsxDEV = (tag, props, key)=>{
  if (typeof tag === 'string') {
    normalizeIntrinsicElementProps(props);
  }
  let children;
  if (props && 'children' in props) {
    children = props.children;
    delete props['children'];
  } else {
    children = [];
  }
  return {
    tag,
    props,
    key,
    children: Array.isArray(children) ? children : [
      children
    ]
  };
};
export const Fragment = (props)=>jsxDEV('', props, undefined);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vZGVuby5sYW5kL3gvaG9ub0B2NC4xLjYvanN4L2RvbS9qc3gtZGV2LXJ1bnRpbWUudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHR5cGUgeyBQcm9wcyB9IGZyb20gJy4uL2Jhc2UudHMnXG5pbXBvcnQgeyBub3JtYWxpemVJbnRyaW5zaWNFbGVtZW50UHJvcHMgfSBmcm9tICcuLi91dGlscy50cydcblxuZXhwb3J0IGNvbnN0IGpzeERFViA9ICh0YWc6IHN0cmluZyB8IEZ1bmN0aW9uLCBwcm9wczogUHJvcHMsIGtleT86IHN0cmluZykgPT4ge1xuICBpZiAodHlwZW9mIHRhZyA9PT0gJ3N0cmluZycpIHtcbiAgICBub3JtYWxpemVJbnRyaW5zaWNFbGVtZW50UHJvcHMocHJvcHMpXG4gIH1cbiAgbGV0IGNoaWxkcmVuXG4gIGlmIChwcm9wcyAmJiAnY2hpbGRyZW4nIGluIHByb3BzKSB7XG4gICAgY2hpbGRyZW4gPSBwcm9wcy5jaGlsZHJlblxuICAgIGRlbGV0ZSBwcm9wc1snY2hpbGRyZW4nXVxuICB9IGVsc2Uge1xuICAgIGNoaWxkcmVuID0gW11cbiAgfVxuICByZXR1cm4ge1xuICAgIHRhZyxcbiAgICBwcm9wcyxcbiAgICBrZXksXG4gICAgY2hpbGRyZW46IEFycmF5LmlzQXJyYXkoY2hpbGRyZW4pID8gY2hpbGRyZW4gOiBbY2hpbGRyZW5dLFxuICB9XG59XG5cbmV4cG9ydCBjb25zdCBGcmFnbWVudCA9IChwcm9wczogUmVjb3JkPHN0cmluZywgdW5rbm93bj4pID0+IGpzeERFVignJywgcHJvcHMsIHVuZGVmaW5lZClcbiJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFDQSxTQUFTLDhCQUE4QixRQUFRLGNBQWE7QUFFNUQsT0FBTyxNQUFNLFNBQVMsQ0FBQyxLQUF3QixPQUFjO0VBQzNELElBQUksT0FBTyxRQUFRLFVBQVU7SUFDM0IsK0JBQStCO0VBQ2pDO0VBQ0EsSUFBSTtFQUNKLElBQUksU0FBUyxjQUFjLE9BQU87SUFDaEMsV0FBVyxNQUFNLFFBQVE7SUFDekIsT0FBTyxLQUFLLENBQUMsV0FBVztFQUMxQixPQUFPO0lBQ0wsV0FBVyxFQUFFO0VBQ2Y7RUFDQSxPQUFPO0lBQ0w7SUFDQTtJQUNBO0lBQ0EsVUFBVSxNQUFNLE9BQU8sQ0FBQyxZQUFZLFdBQVc7TUFBQztLQUFTO0VBQzNEO0FBQ0YsRUFBQztBQUVELE9BQU8sTUFBTSxXQUFXLENBQUMsUUFBbUMsT0FBTyxJQUFJLE9BQU8sV0FBVSJ9