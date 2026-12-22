import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const read=p=>readFileSync(p,'utf8');
const ai=()=>read('src/components/admin/recipes/ai-recipe-import-review.tsx');
const comments=()=>read('src/components/recipes/recipe-comments-panel.tsx');
test('A11Y-A01 global keyboard focus is opaque and offset',()=>{assert.match(read('src/app/globals.css'),/:focus-visible\s*\{\s*outline: 3px solid var\(--color-text-primary\);\s*outline-offset: 3px;/)});
test('A11Y-A02 dynamic AI controls have contextual names',()=>{const s=ai();for(const n of ['Nombre del grupo','Cantidad del ingrediente','Unidad del ingrediente','Ingrediente','Notas: al gusto, picado','Título del paso','Minutos del paso','Instrucciones del paso','Consejo del paso','Alérgeno','Presencia del alérgeno'])assert.ok(s.includes('aria-label={`'+n),n)});
test('A11Y-A03 visible AI labels are associated with unique instance ids',()=>{const s=ai();assert.match(s,/const fieldId = useId\(\)/);for(const n of ['recipe-type','categories','tags','source-type','source-title','source-author','source-page','source-url','source-notes']){assert.ok(s.includes('htmlFor={`${fieldId}-'+n+'`}'));assert.ok(s.includes('id={`${fieldId}-'+n+'`}'))}});
test('A11Y-A04 comment edit and file controls are named without duplicate tab stops',()=>{const s=comments();assert.match(s,/ref=\{editingTextareaRef\}\s+aria-label="Editar comentario"/);for(const n of ['handleSelectImages','handleSelectEditingImages'])assert.match(s,new RegExp('onChange=\\{'+n+'\\}\\s+className="sr-only"\\s+tabIndex=\\{-1\\}\\s+aria-label="[^"]+"'))});
test('A11Y-A05 import file and tag search have explicit names',()=>{assert.match(read('src/components/admin/recipes/ai-recipe-import-uploader.tsx'),/className="sr-only"\s+tabIndex=\{-1\}\s+aria-label="Seleccionar imagen para importar receta"/);assert.match(read('src/app/mi-cocihub/recetas/[id]/editar/classification-form.tsx'),/type="search"\s+aria-label="Buscar una etiqueta"\s+value=\{\s+tagSearch/)});

test('A11Y-A06 compact desktop account disclosure has a contextual accessible name',()=>{
  const s=read('src/components/layout/public-header.tsx');
  assert.match(s,/<summary aria-label=\{`Hola, \$\{displayName\}\. Menú de cuenta`\} className="flex cursor-pointer list-none items-center gap-2 rounded-2xl/);
});

test('A11Y-A07 admin Escape closes the mobile disclosure and returns focus to its trigger',()=>{
  const s=read('src/components/admin/admin-shell.tsx');
  assert.match(s,/const menuButtonRef = useRef<HTMLButtonElement>\(null\)/);
  assert.match(s,/const handleMenuEscape = \(event: KeyboardEvent<HTMLElement>\) => \{\s*if \(!menuOpen \|\| event\.key !== "Escape"\) return;\s*event\.preventDefault\(\);\s*event\.stopPropagation\(\);\s*closeMenu\(\);\s*menuButtonRef\.current\?\.focus\(\);\s*\}/);
  assert.match(s,/<button ref=\{menuButtonRef\}[^\n]*onKeyDown=\{handleMenuEscape\}[^\n]*aria-controls="admin-mobile-navigation"/);
  assert.match(s,/<nav id="admin-mobile-navigation"[^>]*hidden=\{!menuOpen\}[^\n]*onKeyDown=\{handleMenuEscape\}/);
});

test('A11Y-A08 scoped admin new-recipe action has sufficient text contrast in both theme palettes',()=>{
  const page=read('src/app/admin/page.tsx');
  const css=read('src/app/globals.css');
  assert.match(page,/<Link href="\/admin\/recipes\/new"[^>]*className="cocihub-admin-new-recipe [^"]*"/);
  const light=css.match(/\na\.cocihub-admin-new-recipe \{\s*background: (#\w{6});\s*color: (#\w{6});\s*\}/);
  const dark=css.match(/:root\[data-theme="dark"\] a\.cocihub-admin-new-recipe \{\s*background: (#\w{6});\s*color: (#\w{6});\s*\}/);
  const lightHover=css.match(/\na\.cocihub-admin-new-recipe:hover \{\s*background: (#\w{6});\s*\}/);
  const darkHover=css.match(/:root\[data-theme="dark"\] a\.cocihub-admin-new-recipe:hover \{\s*background: (#\w{6});\s*\}/);
  assert.ok(light && dark && lightHover && darkHover);
  const luminance=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[0.2126,0.7152,0.0722][i],0);
  for(const [bg,fg] of [[light[1],light[2]],[dark[1],dark[2]],[lightHover[1],light[2]],[darkHover[1],dark[2]]]){
    const [a,b]=[luminance(bg),luminance(fg)].sort((x,y)=>y-x);
    const ratio=(a+0.05)/(b+0.05);
    assert.ok(ratio>=4.5,`${bg} / ${fg}: ${ratio.toFixed(2)}:1`);
  }
});
