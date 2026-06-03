import fs from "node:fs";
import { louvainMultilevel, type WeightedEdge } from "../packages/analysis/src/index.ts";
const g=JSON.parse(fs.readFileSync("scratch/graph.json","utf8"));
// thin to BACKBONE 28 like the renders
const byNode:number[][]=Array.from({length:g.terms.length},()=>[]);
for(let e=0;e<g.es.length;e++){byNode[g.es[e]].push(e);byNode[g.et[e]].push(e);}
const keep=new Set<number>();for(const l of byNode){l.sort((a,b)=>g.ew[b]-g.ew[a]);for(const e of l.slice(0,28))keep.add(e);}
const es=[...keep].map(e=>g.es[e]),et=[...keep].map(e=>g.et[e]),ew=[...keep].map(e=>g.ew[e]);
const ids=g.terms.map((_:any,i:number)=>String(i));
const wE:WeightedEdge[]=es.map((s,i)=>({source:String(s),target:String(et[i]),weight:ew[i]}));
for(const res of [4,5,6,8,10]){
  const c=louvainMultilevel(ids,wE,res);
  const sz=new Map<number,number>();for(const v of c.values())sz.set(v,(sz.get(v)??0)+1);
  const sizes=[...sz.values()].sort((a,b)=>b-a);
  const N=ids.length;
  console.log(`res ${res}: ${sz.size} comms, top%: ${sizes.slice(0,8).map(s=>(100*s/N).toFixed(0)).join(",")}  (top3 sum=${(100*(sizes[0]+sizes[1]+sizes[2])/N).toFixed(0)}%)`);
}
