const cache = new Map();
export const ASSET_VERSION = '20261225-1';
export async function loadVueFile(path) {
  if (cache.has(path)) return cache.get(path);
  const versionedPath = path + (path.includes('?') ? '&' : '?') + 'v=' + ASSET_VERSION;
  const response = await fetch(versionedPath, { cache: 'no-store' });
  if (!response.ok) throw new Error('页面不存在：' + path);
  const source = await response.text();
  // 页面内允许使用 <template v-if/v-for>；必须取 script 之前的最后一个 </template>，
  // 不能用非贪婪正则，否则会截断到第一个嵌套 </template>。
  const templateStart = source.indexOf('<template>');
  const scriptStart = source.indexOf('<script>');
  const templateEnd = source.lastIndexOf('</template>', scriptStart < 0 ? source.length : scriptStart);
  const template = templateStart >= 0 && templateEnd > templateStart
    ? source.slice(templateStart + '<template>'.length, templateEnd) : '';
  const script = source.match(/<script>([\s\S]*?)<\/script>/)?.[1] || 'export default {}';
  if (!template) throw new Error('模板缺失：' + path);
  const body = script.replace(/export\s+default\s+/, 'return ');
  const factory = new Function('Vue', body);
  const options = factory(Vue) || {};
  const render = Vue.compile(template, { onError: e => console.error('template compile', path, e) });
  const component = { ...options, render };
  cache.set(path, component);
  return component;
}
export function loadVue(name) { return loadVueFile('/src/pages/' + name + '.vue'); }
