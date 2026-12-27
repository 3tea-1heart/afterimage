// The portable format contains only whitelisted metadata and effect settings.
// Do not serialize a project, layer reference or arbitrary extra properties.
export const byteLimit = 2 * 1024 * 1024;
const format = 'afterimage-recipes';
const uses = ['当前图层','整幅作品','调整图层'];
function field(v,max) {
  if (typeof v!=='string' || v.length>max || /[\x00-\x1f\x7f]/.test(v))
    throw Error('文字无效或超过 '+max+' 个字符');
  return v.trim();
}
function scalar(n,min,max) {
  if (!Number.isFinite(n) || n<min || n>max) throw Error('数值应在 '+min+' 到 '+max+' 之间');
  return n;
}
function cleanEffect(e,effects) {
  if (!e || typeof e.type!=='string' || !Object.hasOwn(effects,e.type))
    throw Error('包含此版本不支持的效果');
  const spec=effects[e.type];
  const out={type:e.type,enabled:e.enabled,target:'all',params:{}};
  if (typeof e.enabled!=='boolean') throw Error('效果开关无效');
  for (const p of spec.params) out.params[p.key]=scalar(e.params?.[p.key],p.min,p.max);
  for (const key of ['color','color2']) if (spec[key]) {
    if (typeof e[key]!=='string' || !/^#[0-9a-f]{6}$/i.test(e[key])) throw Error('颜色应为六位十六进制');
    out[key]=e[key].toLowerCase();
  }
  return out;
}
function clean(v,effects) {
  if (!v || !Array.isArray(v.chain) || v.chain.length<1 || v.chain.length>40)
    throw Error('每条配方需要 1 到 40 个效果');
  const name=field(v.name,40);
  if (!name) throw Error('配方缺少名称');
  const usage=v.usage??uses[0];
  if (!uses.includes(usage)) throw Error('作用范围无效');
  return {
    name,en:'MY RECIPE',cat:'收藏',author:field(v.author??'',40),tags:field(v.tags??'',100),
    suitable:field(v.suitable??'',100),usage,strength:scalar(v.strength??100,0,200),
    chain:v.chain.map(e=>cleanEffect(e,effects))
  };
}
function normalize(list,effects) {
  if (!Array.isArray(list) || list.length<1 || list.length>100) throw Error('每包选择 1 到 100 条配方');
  return list.map((v,i)=>{
    try { return clean(v,effects); }
    catch (e) { throw Error('第 '+(i+1)+' 条配方 · '+e.message); }
  });
}
export function encodeRecipes(list,effects) {
  const text=JSON.stringify({format,version:1,recipes:normalize(list,effects)});
  if (new TextEncoder().encode(text).length>byteLimit) throw Error('超过 2 MB，请分批导出');
  return text;
}
export function decodeRecipes(text,effects) {
  if (new TextEncoder().encode(text).length>byteLimit) throw Error('文件超过 2 MB');
  let pack;
  try { pack=JSON.parse(text); } catch { throw Error('无法读取 JSON 文件'); }
  if (pack?.format!==format || pack.version!==1) throw Error('需要余像配方包（格式 1）');
  return normalize(pack.recipes,effects);
}
function suffixed(name,n) {
  const suffix=' ('+n+')';
  const prefix=name.slice(0,40-suffix.length).replace(/[\uD800-\uDBFF]$/,'').trimEnd();
  return prefix+suffix;
}
// Compare canonical values, including disabled effects and a zero strength.
// Re-importing a previously renamed item must not generate another copy.
export function planImport(existing,incoming,effects) {
  const used=new Map();
  for (const v of existing) {
    if (typeof v?.name!=='string') continue;
    try { used.set(v.name,JSON.stringify(clean(v,effects))); }
    catch { used.set(v.name,null); } // Keep older, non-exportable entries intact.
  }
  return normalize(incoming,effects).map(v=>{
    const original=v.name;
    let n=1;
    while (used.has(v.name)) {
      if (used.get(v.name)===JSON.stringify(v)) return {original,recipe:v,action:'skip'};
      v.name=suffixed(original,++n);
    }
    used.set(v.name,JSON.stringify(v));
    return {original,recipe:v,action:n===1?'add':'rename'};
  });
}
