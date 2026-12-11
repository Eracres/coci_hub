import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as zod from "zod";

const SEARCH = "src/services/recipes/public-recipe-list-service.ts";
const HOME = "src/services/recipes/public-home-recipe-service.ts";
const RELATED = "src/services/recipes/public-related-recipe-service.ts";
const CATEGORY = "src/services/categories/public-category-service.ts";
const PAGE = "src/app/(public)/page.tsx";

function load(filename, imports = {}) {
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    fileName: filename,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} };
  new Function("require", "module", "exports", "console", compiled)(
    name => { assert.ok(Object.hasOwn(imports, name), `Unexpected dependency: ${name}`); return imports[name]; },
    mod, mod.exports, { ...console, error() {} },
  );
  return mod.exports;
}
const delivery = load("src/lib/recipes/recipe-image-delivery.ts");
const shared = load(SEARCH, { zod, "@/lib/supabase/server": { createClient: async () => { throw new Error("Unexpected client"); } }, "@/lib/recipes/recipe-image-delivery": delivery });
function row(index, featured = false) {
  const id = "00000000-0000-4000-8000-" + String(index).padStart(12, "0");
  return { id, title: `Receta ${index}`, slug: `receta-${index}`, short_description: null, image_path: `recipes/${id}/main.webp`, difficulty: "easy", base_servings: 4, preparation_minutes: 15, elaboration_minutes: null, featured, published_at: "2026-01-01T12:00:00Z" };
}
function fixture(file, data, error = null) {
  const calls = [];
  const client = { async rpc(...args) { calls.push(args); return { data, error }; }, from() { throw new Error("Unexpected direct database query"); } };
  const deps = { zod, "@/lib/supabase/server": { createClient: async () => client }, "@/services/recipes/public-recipe-list-service": shared, react: { cache: fn => fn } };
  return { calls, service: load(file, deps) };
}

test("NEXT-A01 Home one RPC, exact total and shared public mapping", async () => {
  const featured = row(1,true), latest = row(2);
  const { service, calls } = fixture(HOME,{ total: 2, featured:[featured], latest:[latest] });
  assert.deepEqual(await service.getPublicHomeRecipeSelection(), { total:2, featured:[shared.mapRecipe(featured)], latest:[shared.mapRecipe(latest)] });
  assert.deepEqual(calls,[["get_public_home_recipe_selection"]]);
  assert.equal(shared.mapRecipe(latest).totalMinutes,15);
  assert.equal(shared.mapRecipe(latest).imageUrl,delivery.buildRecipeImageUrl(latest.image_path));
});
test("NEXT-A02 Home empty and large catalogue bounded cards", async () => {
  const empty=fixture(HOME,{total:0,featured:[],latest:[]});
  assert.deepEqual(await empty.service.getPublicHomeRecipeSelection(),{total:0,featured:[],latest:[]});
  const large=fixture(HOME,{total:1425,featured:[row(1,true),row(2,true),row(3,true)],latest:[row(4),row(5),row(6)]});
  const value=await large.service.getPublicHomeRecipeSelection();
  assert.equal(value.total,1425);assert.equal(value.featured.length+value.latest.length,6);assert.equal(large.calls.length,1);
});
test("NEXT-A03 Home rejects duplicate, incomplete, unfeatured and private-field payloads", async () => {
  for(const payload of [
    {total:2,featured:[row(1,true)],latest:[row(1,true)]},
    {total:4,featured:[],latest:[row(1)]},
    {total:1,featured:[row(1)],latest:[]},
    {total:1,featured:[],latest:[{...row(1),private_notes:"secret"}]},
    {total:1,featured:[],latest:[row(1)],extra:true},
  ]) await assert.rejects(fixture(HOME,payload).service.getPublicHomeRecipeSelection());
});
test("NEXT-A04 Home RPC failure is sanitized", async () => {
  await assert.rejects(fixture(HOME,null,{message:"private-token"}).service.getPublicHomeRecipeSelection(), e=>e.message==="No se pudieron cargar las recetas de inicio.");
});
test("NEXT-A05 Categories one RPC preserves order and zero counts", async () => {
  const { service,calls }=fixture(CATEGORY,[{id:"a",name:"A",slug:"a",recipe_count:1425},{id:"b",name:"B",slug:"b",recipe_count:0}]);
  assert.deepEqual(await service.getPublicCategories(),[{id:"a",name:"A",slug:"a",recipeCount:1425},{id:"b",name:"B",slug:"b",recipeCount:0}]);
  assert.deepEqual(calls,[["get_public_category_summaries"]]);
});
test("NEXT-A06 Categories rejects duplicate, negative and unexpected fields", async () => {
  const a={id:"a",name:"A",slug:"a",recipe_count:0};
  for(const payload of [[a,a],[{...a,recipe_count:-1}],[{...a,private_count:1}],null]) await assert.rejects(fixture(CATEGORY,payload).service.getPublicCategories());
  assert.deepEqual(await fixture(CATEGORY,[]).service.getPublicCategories(),[]);
});
test("NEXT-A07 Related one RPC preserves ranking and maps cards", async () => {
  const seed=row(1), rows=[row(3),row(2,true)];const {service,calls}=fixture(RELATED,rows);
  assert.deepEqual(await service.getRelatedPublishedRecipes({id:seed.id}),rows.map(shared.mapRecipe));
  assert.deepEqual(calls,[["get_related_published_recipes",{p_recipe_id:seed.id,p_limit:3}]]);
});
test("NEXT-A08 Related custom limit and empty fallback", async () => {
  const {service,calls}=fixture(RELATED,[]);const seed=row(1);
  assert.deepEqual(await service.getRelatedPublishedRecipes({id:seed.id},24),[]);
  assert.deepEqual(calls,[["get_related_published_recipes",{p_recipe_id:seed.id,p_limit:24}]]);
});
test("NEXT-A09 Related rejects invalid limit before RPC", async () => {
  const {service,calls}=fixture(RELATED,[]);
  for(const limit of [0,-1,25,1.5,NaN,Infinity]) await assert.rejects(service.getRelatedPublishedRecipes({id:row(1).id},limit));
  assert.equal(calls.length,0);
});
test("NEXT-A10 Related rejects current recipe, duplicates and over-limit results", async () => {
  const seed=row(1), other=row(2);
  for(const payload of [[seed],[other,other],[other,row(3)],[{...other,private_notes:"secret"}]]) await assert.rejects(fixture(RELATED,payload).service.getRelatedPublishedRecipes({id:seed.id},1));
});
test("NEXT-A11 Category detail preserves search contract and uses injected cache wrapper", async () => {
  let wrappers=0, lookups=0, searches=0;
  const category={id:"a",name:"A",slug:"a"};
  const service=load(CATEGORY,{zod,react:{cache(fn){wrappers++;return fn;}},"@/lib/supabase/server":{createClient:async()=>({from(name){assert.equal(name,"categories");return {select(){return this;},eq(key,value){assert.equal(key,"slug");assert.equal(value,"a");return this;},async maybeSingle(){lookups++;return {data:category,error:null};}};}})},"@/services/recipes/public-recipe-list-service":{async searchPublishedRecipes(filters){searches++;assert.deepEqual(filters,{search:"",category:"a",recipeType:"",difficulty:"",tag:"",order:"featured"});return {total:1,recipes:[shared.mapRecipe(row(1))]};}}});
  assert.equal(wrappers,1);const result=await service.getPublicCategoryBySlug("a");
  assert.equal(result.total,1);assert.equal(result.category.recipeCount,1);assert.equal(lookups,1);assert.equal(searches,1);
  // The actual React cache hit count is checked by the production HTTP observer, not by this stub.
});
test("NEXT-A12 Home source consumes bounded selection and exact total", () => {
  const source=readFileSync(PAGE,"utf8");
  assert.match(source,/getPublicHomeRecipeSelection\(\)/);
  assert.match(source,/total: publishedRecipeCount/);
  assert.match(source,/publishedRecipeCount ===/);
  assert.doesNotMatch(source,/getPublishedRecipes\(|recipes\.length/);
});
