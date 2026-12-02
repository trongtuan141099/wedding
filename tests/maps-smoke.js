'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../maps.js'),'utf8');
function run({touch=false,ua='Desktop browser',language='vn',mode='invitation'}={}){
 const handlers={},created=[];
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';}
  append(...elements){this.children.push(...elements);}
  replaceChildren(){this.children=[];}
  setAttribute(key,value){this[key]=value;}
 }
 const container=new Element('div');container.dataset.mapSrc='https://www.google.com/maps?q=Saved%20Address&output=embed';
 const media={matches:touch,addEventListener(event,handler){handlers.media=handler;}};
 const document={getElementById:()=>({textContent:JSON.stringify({mode,language})}),querySelectorAll:()=>[container],addEventListener(event,handler){handlers[event]=handler;},createElement(tag){created.push(tag);return new Element(tag);}};
 vm.runInNewContext(source,{document,matchMedia:()=>media,navigator:{userAgent:ua}});
 return {container,media,handlers,created};
}
let page=run({touch:true});assert.equal(page.container.dataset.mapMode,'external');assert.ok(!page.created.includes('iframe'));
assert.equal(page.container.children[0].children[1].textContent,'Google Maps');
assert.match(page.container.children[0].children[2].textContent,/Nhấn nút/);
page=run({ua:'Mozilla/5.0 Android WebView'});assert.ok(!page.created.includes('iframe'));
page=run({ua:'Mozilla/5.0 iPhone',language:'jp'});assert.match(page.container.children[0].children[2].textContent,/Googleマップ/);
page=run();assert.equal(page.container.children[0].tag,'iframe');assert.equal(page.container.children[0].src,page.container.dataset.mapSrc);
assert.equal(page.container.children[0].loading,'lazy');
page.media.matches=true;page.handlers.media();assert.equal(page.container.dataset.mapMode,'external');assert.equal(page.container.children[0].tag,'div');
page.media.matches=false;page.handlers.media();assert.equal(page.container.children[0].tag,'iframe');
page.container.replaceChildren();delete page.container.dataset.mapMode;page.handlers['wedding:render']();assert.equal(page.container.children[0].tag,'iframe');
page=run({mode:'admin'});assert.equal(page.created.length,0);
console.log('PASS: mobile/Android/iPhone avoid blocked Maps frames, Japanese guidance, desktop embed, resize and rerender.');
