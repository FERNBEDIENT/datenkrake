import fs from "node:fs";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { louvainMultilevel, forceLayoutBH, COMMUNITY_COLORS, type WeightedEdge } from "../packages/analysis/src/index.ts";
for (const f of ["C:/Windows/Fonts/arial.ttf"]) { try { GlobalFonts.registerFromPath(f, "Lbl"); } catch {} }
const color = (c:number)=>COMMUNITY_COLORS[((c%COMMUNITY_COLORS.length)+COMMUNITY_COLORS.length)%COMMUNITY_COLORS.length]!;
const g = JSON.parse(fs.readFileSync("scratch/graph.json","utf8"));
const RES=3, MC=25;
const gBrand=g.brand??g.terms.map(()=>false);
const fullIds=g.terms.map((_:any,i:number)=>String(i));
const fullEdges:WeightedEdge[]=g.es.map((s:number,i:number)=>({source:String(s),target:String(g.et[i]),weight:g.ew[i]}));
const comm0=louvainMultilevel(fullIds,fullEdges,RES); const csz=new Map<number,number>(); for(const c of comm0.values())csz.set(c,(csz.get(c)??0)+1);
const live=g.terms.map((_:any,i:number)=>i).filter((i:number)=>gBrand[i]||(csz.get(comm0.get(String(i))!)??0)>=MC);
const newOf=new Map<number,number>(); live.forEach((o:number,ni:number)=>newOf.set(o,ni));
const terms=live.map((o:number)=>g.terms[o]), size=live.map((o:number)=>g.size[o]);
const es:number[]=[],et:number[]=[],ew:number[]=[];
for(let e=0;e<g.es.length;e++){const a=newOf.get(g.es[e]),b=newOf.get(g.et[e]); if(a===undefined||b===undefined)continue; es.push(a);et.push(b);ew.push(g.ew[e]);}
const ids=terms.map((_:any,i:number)=>String(i));
const wE:WeightedEdge[]=es.map((s,i)=>({source:String(s),target:String(et[i]),weight:ew[i]}));
const community=louvainMultilevel(ids,wE,RES);
const pos=forceLayoutBH(ids,wE,community,{width:2000,height:2000,iterations:320,seed:17,repulsion:0.5,kAnchor:0.28,gravity:0.003});
const xs=ids.map(id=>pos.get(id)!.x), ys=ids.map(id=>pos.get(id)!.y), cl=ids.map(id=>community.get(id)??0);
const N=terms.length, maxSize=Math.max(1,...size), maxW=Math.max(1,...ew);
const order=[...Array(N).keys()].sort((a,b)=>size[b]-size[a]);
function rOf(i:number){return 2+8*Math.sqrt(size[i]/maxSize);}
function frame(name:string, CW:number, CH:number, scale:number, tx:number, ty:number){
  const c=createCanvas(CW,CH); const ctx=c.getContext("2d");
  ctx.fillStyle="#0d0d0d"; ctx.fillRect(0,0,CW,CH);
  const sx=(w:number)=>w*scale+tx, sy=(w:number)=>w*scale+ty;
  for(let e=0;e<es.length;e++){const a=es[e],b=et[e],tt=Math.sqrt(ew[e]/maxW); ctx.strokeStyle=color(cl[a]); ctx.globalAlpha=0.14+0.55*tt; ctx.lineWidth=0.5+2.4*tt; ctx.beginPath();ctx.moveTo(sx(xs[a]),sy(ys[a]));ctx.lineTo(sx(xs[b]),sy(ys[b]));ctx.stroke();}
  ctx.globalAlpha=1;
  for(let i=0;i<N;i++){ctx.fillStyle=color(cl[i]);ctx.globalAlpha=0.92;ctx.beginPath();ctx.arc(sx(xs[i]),sy(ys[i]),rOf(i),0,Math.PI*2);ctx.fill();}
  ctx.globalAlpha=1; ctx.textBaseline="middle";
  const cell=12,gc=Math.ceil(CW/cell)+1,gr=Math.ceil(CH/cell)+1,occ=new Uint8Array(gc*gr);
  const place=(x0:number,y0:number,w:number,h:number)=>{const c0=Math.max(0,x0/cell|0),c1=Math.min(gc-1,(x0+w)/cell|0),r0=Math.max(0,y0/cell|0),r1=Math.min(gr-1,(y0+h)/cell|0);for(let r=r0;r<=r1;r++)for(let cc=c0;cc<=c1;cc++)if(occ[r*gc+cc])return false;for(let r=r0;r<=r1;r++)for(let cc=c0;cc<=c1;cc++)occ[r*gc+cc]=1;return true;};
  let placed=0;
  for(const i of order){const X=sx(xs[i]),Y=sy(ys[i]); if(X<-20||X>CW+20||Y<-20||Y>CH+20)continue; const fs=10+13*Math.sqrt(size[i]/maxSize); ctx.font=`${fs}px Lbl`; const tx2=X+rOf(i)+3; const w=ctx.measureText(terms[i]).width; if(!place(tx2,Y-fs/2,w,fs))continue; ctx.fillStyle="#e9e4d8"; ctx.fillText(terms[i],tx2,Y); placed++;}
  fs.writeFileSync(name, c.toBuffer("image/png"));
  console.error(`${name}: scale=${scale.toFixed(2)} labels=${placed}/${N}`);
}
const CW=1600,CH=900;
const fit=Math.min(CW,CH)/2000*0.92;
frame("scratch/labels_fit.png", CW,CH, fit, (CW-2000*fit)/2,(CH-2000*fit)/2);
const z=fit*3; // zoomed 3x, centered on map middle (~1000,1000)
frame("scratch/labels_zoom.png", CW,CH, z, CW/2-1000*z, CH/2-1000*z);
