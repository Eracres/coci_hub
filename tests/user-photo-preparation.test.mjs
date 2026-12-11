import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { targetPhotoDimensions, isAnimatedPhoto, prepareUserPhoto } from "../src/lib/images/user-photo-preparation.ts";

const jpeg = () => new File([Uint8Array.of(255,216,255), new Uint8Array(100)], "photo.jpg", {type:"image/jpeg"});
function webp(animated=false) {
  const b=Buffer.alloc(22); b.write("RIFF",0); b.writeUInt32LE(14,4); b.write("WEBPVP8X",8); b.writeUInt32LE(1,16); b[20]=animated?2:0; return b;
}
function png(animated=false) {
  const b=Buffer.alloc(20); Buffer.from([137,80,78,71,13,10,26,10]).copy(b); b.write(animated?"acTL":"IEND",12); return b;
}
// DOM/encoder doubles: these verify policy and resource lifecycle, not browser decoding fidelity.
async function withCanvas(opts, fn) {
  const saved = {Image:globalThis.Image, document:globalThis.document, create:URL.createObjectURL, revoke:URL.revokeObjectURL};
  const state={revoked:0,drawn:0,quality:0};
  const canvas={width:0,height:0,getContext:()=>({drawImage:()=>{state.drawn++;}}),toBlob:(cb,type,q)=>{state.quality=q;cb(opts.blob===undefined?new Blob([webp()],{type}):opts.blob);}};
  try {
    globalThis.Image=class {naturalWidth=opts.width??2400;naturalHeight=opts.height??1600;async decode(){if(opts.fail) throw new Error("decode");}};
    globalThis.document={createElement:()=>canvas}; URL.createObjectURL=()=>"blob:mock"; URL.revokeObjectURL=()=>{state.revoked++;};
    await fn(state); assert.equal(state.revoked,1); assert.equal(canvas.width,0); assert.equal(canvas.height,0);
  } finally {globalThis.Image=saved.Image;globalThis.document=saved.document;URL.createObjectURL=saved.create;URL.revokeObjectURL=saved.revoke;}
}
test("IMG-A01 recipe dimensions",()=>assert.deepEqual(targetPhotoDimensions(2400,1600,"recipe"),{width:1600,height:1067}));
test("IMG-A02 comment dimensions",()=>assert.deepEqual(targetPhotoDimensions(2400,1600,"comment"),{width:1200,height:800}));
test("IMG-A03 no enlargement",()=>assert.deepEqual(targetPhotoDimensions(24,24,"recipe"),{width:24,height:24}));
test("IMG-A04 invalid or excessive dimensions",()=>{for(const dims of [[0,1],[1,0],[NaN,1],[10000,10000]])assert.throws(()=>targetPhotoDimensions(...dims,"recipe"));});
test("IMG-A05 animation marker detection",()=>{assert.equal(isAnimatedPhoto(webp(true),"image/webp"),true);assert.equal(isAnimatedPhoto(webp(),"image/webp"),false);assert.equal(isAnimatedPhoto(png(true),"image/png"),true);assert.equal(isAnimatedPhoto(png(),"image/png"),false);});
test("IMG-A06 malformed signatures rejected",()=>{assert.throws(()=>isAnimatedPhoto(new Uint8Array(12),"image/webp"));assert.throws(()=>isAnimatedPhoto(new Uint8Array(8),"image/png"));assert.throws(()=>isAnimatedPhoto(new Uint8Array(3),"image/jpeg"));});
test("IMG-A07 converted file MIME name bytes",async()=>withCanvas({},async state=>{const f=await prepareUserPhoto(jpeg(),"recipe");assert.equal(f.type,"image/webp");assert.equal(f.name,"photo.webp");assert.equal(f.size,22);assert.equal(state.quality,0.85);}));
test("IMG-A08 comment quality",async()=>withCanvas({},async state=>{await prepareUserPhoto(jpeg(),"comment");assert.equal(state.quality,0.82);}));
test("IMG-A09 original retained when larger or encoder unavailable",async()=>{for(const blob of [null,new Blob([new Uint8Array(200)],{type:"image/webp"}),new Blob([new Uint8Array(10)],{type:"image/png"})])await withCanvas({blob},async()=>{const f=jpeg();assert.equal(await prepareUserPhoto(f,"recipe"),f);});});
test("IMG-A10 animated original retained",async()=>withCanvas({},async state=>{const f=new File([webp(true)],"animation.webp",{type:"image/webp"});assert.equal(await prepareUserPhoto(f,"recipe"),f);assert.equal(state.drawn,0);}));
test("IMG-A11 decoding failure and URL cleanup",async()=>withCanvas({fail:true},async()=>{await assert.rejects(prepareUserPhoto(jpeg(),"recipe"));}));
test("IMG-A12 empty, unsupported and oversized files rejected",async()=>{for(const f of [new File([],"a.jpg",{type:"image/jpeg"}),new File(["a"],"a.gif",{type:"image/gif"}),new File([new Uint8Array(5*1024*1024+1)],"a.jpg",{type:"image/jpeg"})])await assert.rejects(prepareUserPhoto(f,"recipe"));});
test("IMG-A13 recipe preview uses prepared file in both editors",()=>{for(const p of ["src/app/mi-cocihub/recetas/[id]/editar/image-form.tsx","src/components/admin/recipes/versioned-recipe-image-editor.tsx"]){const s=readFileSync(p,"utf8");assert.match(s,/file = await prepareUserPhoto\(file, "recipe"\);[\s\S]*?objectUrl = URL.createObjectURL\(file\);/);}});
test("IMG-A14 comment preparation precedes reservations and upload",()=>{const s=readFileSync("src/components/recipes/recipe-comments-panel.tsx","utf8");assert.match(s,/await prepareCommentPhotos\(selectedImages\)[\s\S]*?await reserveRecipeCommentPublicationAction\([\s\S]*?preparedImages.map\([\s\S]*?image => image.file.type/);assert.match(s,/const file = preparedImages\[i\].file;/);assert.match(s,/await prepareCommentPhotos\(editingSelectedImages\)[\s\S]*?await uploadCommentImages\(\s*comment.id,\s*preparedImages,/);});
