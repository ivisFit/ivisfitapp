import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HELPER_NAMES = [
  "_async_to_generator",
  "__async_to_generator",
  "_ts_generator",
  "_asyncToGenerator",
];

const HELPERS_PREAMBLE = `/* ivisfit: inject missing SWC/TS async helpers used by next-pwa fallbacks */
function asyncGeneratorStep(n,t,e,r,o,a,c){try{var i=n[a](c),u=i.value}catch(n){e(n);return}i.done?t(u):Promise.resolve(u).then(r,o)}
function _async_to_generator(n){return function(){var t=this,e=arguments;return new Promise(function(r,o){var a=n.apply(t,e);function c(n){asyncGeneratorStep(a,r,o,c,i,"next",n)}function i(n){asyncGeneratorStep(a,r,o,c,i,"throw",n)}c(void 0)})}}
function __async_to_generator(n){return _async_to_generator(n)}
function _asyncToGenerator(n){return _async_to_generator(n)}
function _ts_generator(thisArg,body){var _={label:0,sent:function(){if(t[0]&1)throw t[1];return t[1]},trys:[],ops:[]},f,y,t,g={};return g.next=verb(0),g.throw=verb(1),g.return=verb(2),typeof Symbol==="function"&&(g[Symbol.iterator]=function(){return this}),g;function verb(n){return function(v){return step([n,v])}}function step(op){if(f)throw new TypeError("Generator is already executing.");for(;g&&(op[0]===6&&(_=0),t&&(_=0),_);)try{if(f=1,y&&(t=op[0]&2?y.return:op[0]?y.throw||((t=y.return)&&t.call(y),0):y.next)&&!(t=t.call(y,op[1])).done)return t;if(y=0,t)op=[op[0]&2,t.value];switch(op[0]){case 0:case 1:t=op;break;case 4:_.label++;return{value:op[1],done:false};case 5:_.label++;y=op[1];op=[0];continue;case 7:op=_.ops.pop();_.trys.pop();continue;default:if(!(t=_.trys,t=t.length>0&&t[t.length-1])&&(op[0]===6||op[0]===2)){_=0;continue}if(op[0]===3&&(!t||op[1]>t[0]&&op[1]<t[3])){_.label=op[1];break}if(op[0]===6&&_.label<t[1]){_.label=t[1];t=op;break}if(t&&_.label<t[2]){_.label=t[2];_.ops.push(op);break}if(t[2])_.ops.pop();_.trys.pop();continue}op=body.call(thisArg,_)}catch(e){op=[6,e];y=0}finally{f=t=0}if(op[0]&5)throw op[1];return{value:op[0]?op[1]:void 0,done:true}}}
`;

const swPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "public",
  "sw.js",
);

function isDefined(source, name) {
  return (
    new RegExp(`function\\s+${name}\\b`).test(source) ||
    new RegExp(`(?:const|var|let)\\s+${name}\\s*=`).test(source)
  );
}

function missingHelpers(source) {
  return HELPER_NAMES.filter((name) => {
    const used = new RegExp(`\\b${name}\\b`).test(source);
    return used && !isDefined(source, name);
  });
}

if (!existsSync(swPath)) {
  console.warn("assert-sw-helpers: public/sw.js not found, skipping");
  process.exit(0);
}

let source = readFileSync(swPath, "utf8");
const missing = missingHelpers(source);

if (missing.length > 0) {
  source = `${HELPERS_PREAMBLE}\n${source}`;
  writeFileSync(swPath, source);
  console.log(
    `assert-sw-helpers: patched public/sw.js with ${missing.join(", ")}`,
  );
}

const stillMissing = missingHelpers(source);
if (stillMissing.length > 0) {
  console.error(
    `Broken service worker: ${stillMissing.join(", ")} is used but not defined in public/sw.js`,
  );
  process.exit(1);
}

console.log("assert-sw-helpers: sw.js async helpers OK");
