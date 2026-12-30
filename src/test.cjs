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
const selected=(a,b,m,c=[])=>Array.from(x.selection(a,b,m,c));
assert.deepStrictEqual(selected(true,true,0),[true,false,false,true,true]);
assert.deepStrictEqual(selected(true,false,0),[true,false,true,false,false]);
assert.deepStrictEqual(selected(false,true,1),[false,false,false,true,true]);
assert.deepStrictEqual(selected(true,true,1),[true,true,true,true,true]);
assert.deepStrictEqual(selected(true,false,2,[false,true,false,true,true]),[false,true,false,false,false]);
const v={id:"A",image:{width:64,height:64}};
assert(x.problem(v,v,"LS_",[true]));
assert(x.problem(v,null,"0bad",[true]));
assert(x.problem(v,null,"OK_",[false]));
assert.strictEqual(x.problem(v,null,"OK_",[true]),"");
