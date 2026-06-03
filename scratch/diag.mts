import fs from "node:fs";
import { louvainMultilevel, type WeightedEdge } from "../packages/analysis/src/index.ts";
const g = JSON.parse(fs.readFileSync("scratch/graph.json","utf8"));
const count=g.terms.length;
console.log("nodes",count,"edges",g.es.length);
// top by df (n) and by connectivity (size)
const byN=[...Array(count).keys()].sort((a,b)=>g.n[b]-g.n[a]);
const byS=[...Array(count).keys()].sort((a,b)=>g.size[b]-g.size[a]);
console.log("\nTOP 40 by document frequency (n):");
console.log(byN.slice(0,40).map(i=>`${g.terms[i]}(${g.n[i]})`).join(" "));
console.log("\nTOP 40 by connectivity (size):");
console.log(byS.slice(0,40).map(i=>g.terms[i]).join(" "));
for(const res of [2.0,3.0,4.0]){
  const wE:WeightedEdge[]=g.es.map((s:number,i:number)=>({source:String(s),target:String(g.et[i]),weight:g.ew[i]}));
  const ids=Array.from({length:count},(_,i)=>String(i));
  const comm=louvainMultilevel(ids,wE,res);
  const sz=new Map<number,number>(); for(const c of comm.values()) sz.set(c,(sz.get(c)??0)+1);
  const sizes=[...sz.values()].sort((a,b)=>b-a);
  console.log(`\nresolution ${res}: ${sz.size} communities, top sizes: ${sizes.slice(0,12).join(",")} (largest=${(100*sizes[0]/count).toFixed(0)}% of nodes)`);
}
