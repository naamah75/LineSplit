const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync('LineSplit.js','utf8');
new vm.Script(code);
let x={};vm.runInNewContext(code.split('try {main();}')[0],x);
for(let m of [[x.Ha,x.Hb,x.Oa],[x.S,x.Ob]]){
 let p=x.solve(m);
 console.log('noise gains',p.map(r=>Math.sqrt(x.dot(r,r))));
 for(let i=0;i<1000;i++){
 let s=m.map((_,j)=>Math.sin(i*1.03+j*2.7));
 let y=[0,1,2].map(k=>x.dot(s,m.map(c=>c[k])));
 p.forEach((r,j)=>assert(Math.abs(x.dot(r,y)-s[j])<1e-10));
 }
}
assert.throws(()=>x.solve([x.Ha,x.Ha]));
