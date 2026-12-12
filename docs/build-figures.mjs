/** Regenerate documentation figures from tracked data. Run: node docs/build-figures.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as vega from 'vega';
const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(dir);
const output = path.join(dir, 'figures');
fs.mkdirSync(output, { recursive: true });
const read = p => fs.readFileSync(path.join(root, p), 'utf8').replace(/^\uFEFF/, '');
const json = p => JSON.parse(read(p));
const mean = xs => xs.reduce((a,b) => a+b,0)/xs.length;
const sd = xs => Math.sqrt(mean(xs.map(x => (x-mean(xs))**2)));
const modes = ['unconstrained','standard','curriculum','fixed_ablation'];
const labels = {unconstrained:'Unconstrained',standard:'Standard',curriculum:'Curriculum',fixed_ablation:'Fixed multiplier'};
const palette = ['#767676','#1769aa','#d16700','#754a9c'];
const runs = Object.fromEntries(modes.map(m => [m,[0,1,2].map(s=>json(`results/${m}_metrics_seed${s}.json`))]));
const summary = json('results/seed_aggregate_summary.json');
const close = (a,b,what) => { if(Math.abs(a-b)>1e-7) throw Error(`${what}: ${a} != ${b}`); };
for(const m of modes) {
  for(const [i,d] of runs[m].entries()) {
    if(d.seed!==i || d.n_episodes!==500) throw Error('Unexpected run metadata');
    for(const k of ['reward','violation','success','lambda']) if(d[k+'_history'].length!==500) throw Error('Incomplete history');
    for(const k of ['reward','violation','success']) close(mean(d[k+'_history'].slice(-50)), d['final_50ep_'+k], `${m} seed${i} ${k}`);
    close(sd(d.lambda_history.slice(-200)),d.lambda_stability,'stability');
  }
  for(const k of ['final_50ep_reward','final_50ep_violation','final_50ep_success','lambda_stability']) {
    const values=runs[m].map(d=>d[k]);
    close(mean(values),summary[m][k].mean,`${m} ${k} mean`);
    close(sd(values),summary[m][k].std,`${m} ${k} SD`);
  }
}
const base = { $schema:'https://vega.github.io/schema/vega/v6.json',width:740,height:330,padding:18,background:'white',
  config:{font:'Arial',axis:{labelFontSize:13,titleFontSize:14,titlePadding:14,gridColor:'#e2e8f0'},legend:{labelFontSize:13,titleFontSize:13,labelLimit:220},title:{fontSize:19,anchor:'start',offset:18}} };
async function chart(name,spec) {
 const view = new vega.View(vega.parse({...base,...spec}),{renderer:'none'});
 await view.runAsync(); fs.writeFileSync(path.join(output,name+'.svg'),await view.toSVG()); view.finalize();
}
const points=[];
for(const m of ['standard','curriculum','fixed_ablation']) for(let i=0;i<500;i++) {
 const values=runs[m].map(d=>d.lambda_history[i]);const mu=mean(values),sigma=sd(values);
 points.push({method:labels[m],episode:i+1,value:mu,low:mu-sigma,high:mu+sigma});
}
await chart('multiplier',{
 title:{text:'Multiplier dynamics across three training seeds',subtitle:'Mean and ±1 SD across seeds; recorded after each episode update'},
 data:[{name:'points',values:points},{name:'boundaries',values:[{episode:150.5},{episode:300.5}]},{name:'stages',values:[{episode:75.5,label:'Curriculum target: 30%'},{episode:225.5,label:'15%'},{episode:400.5,label:'5%'}]}],
 scales:[{name:'x',type:'linear',domain:[1,500],range:'width',zero:false},{name:'y',type:'linear',domain:[0.32,0.75],range:'height',zero:false},{name:'color',type:'ordinal',domain:['Standard','Curriculum','Fixed multiplier'],range:[palette[1],palette[2],palette[3]]}],
 axes:[{orient:'bottom',scale:'x',title:'Training episode (1-based)',values:[1,100,150,200,300,400,500]},{orient:'left',scale:'y',title:'Lagrange multiplier λ (dimensionless)',grid:true}],
 legends:[{stroke:'color',orient:'bottom',direction:'horizontal',title:null}],
 marks:[{type:'rule',from:{data:'boundaries'},encode:{update:{x:{scale:'x',field:'episode'},y:{value:0},y2:{signal:'height'},stroke:{value:'#94a3b8'},strokeDash:{value:[5,5]}}}},
 {type:'text',from:{data:'stages'},encode:{update:{x:{scale:'x',field:'episode'},y:{value:10},text:{field:'label'},align:{value:'center'},fontSize:{value:12},fill:{value:'#475569'}}}},
 {type:'group',from:{facet:{name:'series',data:'points',groupby:'method'}},marks:[
 {type:'area',from:{data:'series'},encode:{update:{x:{scale:'x',field:'episode'},y:{scale:'y',field:'low'},y2:{scale:'y',field:'high'},fill:{scale:'color',field:'method'},fillOpacity:{value:0.15}}}},
 {type:'line',from:{data:'series'},encode:{update:{x:{scale:'x',field:'episode'},y:{scale:'y',field:'value'},stroke:{scale:'color',field:'method'},strokeWidth:{value:2.5}}}}]}]
});
const evaluation=json('results/generalization_results.json'),bars=[];
for(const map of ['B','C','D']) for(const m of modes.slice(0,3)) bars.push({map,method:labels[m],value:evaluation[m][map].stochastic.success_rate});
await chart('generalization',{
 title:{text:'Zero-shot success on held-out maps',subtitle:'100 stochastic episodes per map and method; one checkpoint per method'},
 data:[{name:'bars',values:bars}],
 scales:[{name:'x',type:'band',domain:['B','C','D'],range:'width',padding:0.22},{name:'y',type:'linear',domain:[0,100],range:'height'},{name:'color',type:'ordinal',domain:['Unconstrained','Standard','Curriculum'],range:palette.slice(0,3)}],
 axes:[{orient:'bottom',scale:'x',title:'Held-out map (training uses Map A)'},{orient:'left',scale:'y',title:'Goal-reaching success (%)',grid:true,values:[0,20,40,60,80,100]}],
 legends:[{fill:'color',orient:'bottom',direction:'horizontal',title:null}],
 marks:[{type:'group',from:{facet:{name:'mapbars',data:'bars',groupby:'map'}},encode:{enter:{x:{scale:'x',field:'map'},width:{signal:"bandwidth('x')"}}},
 scales:[{name:'inner',type:'band',domain:['Unconstrained','Standard','Curriculum'],range:[0,{signal:"bandwidth('x')"}],padding:0.08}],
 marks:[{type:'rect',from:{data:'mapbars'},encode:{update:{x:{scale:'inner',field:'method'},width:{scale:'inner',band:1},y:{scale:'y',field:'value'},y2:{scale:'y',value:0},fill:{scale:'color',field:'method'}}}},
 {type:'text',from:{data:'mapbars'},encode:{update:{x:{scale:'inner',field:'method',band:0.5},y:{scale:'y',field:'value',offset:-7},text:{signal:"datum.value + '%'"},align:{value:'center'},fontSize:{value:14},fill:{value:'#1e293b'}}}}]}]
});
// Native vector diagrams: no external fonts, images, or scripts.
const escape = t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const text=(x,y,t,size=16,anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}">${escape(t)}</text>`;
const box=(x,y,w,h,a,b)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#eef4fa" stroke="#537799"/>${text(x+w/2,y+30,a,17,'middle')}${text(x+w/2,y+55,b,14,'middle')}`;
const arrow=(x,y,x2,y2)=>{const a=Math.atan2(y2-y,x2-x);const h=10,w=5;return `<path d="M${x},${y} L${x2},${y2}" fill="none" stroke="#537799" stroke-width="2"/><polygon points="${x2},${y2} ${x2-h*Math.cos(a)+w*Math.sin(a)},${y2-h*Math.sin(a)-w*Math.cos(a)} ${x2-h*Math.cos(a)-w*Math.sin(a)},${y2-h*Math.sin(a)+w*Math.cos(a)}" fill="#537799"/>`;};
function svg(name,w,h,title,body){fs.writeFileSync(path.join(output,name+'.svg'),`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title"><title id="title">${escape(title)}</title><defs><marker id="arrow" markerWidth="9" markerHeight="9" refX="8" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8" fill="none" stroke="#537799"/></marker></defs><rect width="100%" height="100%" fill="white"/><g font-family="Arial, sans-serif" fill="#172d45">${text(25,35,title,22)}${body}</g></svg>`);}
svg('network',1000,300,'Shared actor–critic network',
 box(25,110,170,80,'Observation','8 scalar inputs')+arrow(195,150,235,150)+box(235,110,180,80,'Shared layer 1','Linear 8 → 128 + ReLU')+arrow(415,150,455,150)+box(455,110,180,80,'Shared layer 2','Linear 128 → 64 + ReLU')+
 arrow(635,150,720,100)+arrow(635,150,720,220)+box(725,60,250,80,'Actor: Linear 64 → 4','Categorical action logits')+box(725,180,250,80,'Critic: Linear 64 → 1','Reward value V(s)'));
svg('training-loop',1000,410,'One episode of PPO with a constraint controller',
 box(25,85,280,80,'1. Collect one rollout','Map A + current stochastic policy')+arrow(305,125,355,125)+box(360,85,280,80,'2. Build advantages','Reward GAE − λ × cost GAE')+arrow(640,125,690,125)+box(695,85,280,80,'3. Update network','4 clipped PPO epochs')+
 arrow(835,165,835,235)+box(695,240,280,80,'4. Update multiplier','Recent violation minus target')+arrow(695,280,645,280)+box(360,240,280,80,'5. Next episode','Updated policy and multiplier')+
 `<path d="M360 280 L165 280 L165 170" fill="none" stroke="#537799" stroke-width="2"/><polygon points="165,170 160,180 170,180" fill="#537799"/>`+text(25,365,'Reward advantages and combined advantages are normalized; cost advantages retain their raw scale.',15)+text(25,390,'The multiplier update is separate from backpropagation. Curriculum changes only the target schedule.',15));
const source=read('environment.py'); const maps={};
for(const match of source.matchAll(/"([ABCD])":\s*\[([^\]]+)\]/g)) maps[match[1]]=[...match[2].matchAll(/\((\d+),\s*(\d+)\)/g)].map(m=>[+m[1],+m[2]]);
if(Object.keys(maps).length!==4 || Object.values(maps).some(m=>m.length!==5)) throw Error('Map parse failed');
let grid='';
for(const [i,m] of ['A','B','C','D'].entries()) {
 const x=60+(i%2)*470,y=110+Math.floor(i/2)*365,cell=25;
 grid+=text(x,y-35,`Map ${m} — ${m==='A'?'training':'held out'}`,19);
 grid+=text(x+125,y-12,'Column →',13,'middle');
 grid+=`<text transform="translate(${x-40},${y+125}) rotate(-90)" text-anchor="middle" font-size="13">Row →</text>`;
 for(let r=0;r<10;r++) for(let c=0;c<10;c++) grid+=`<rect x="${x+c*cell}" y="${y+r*cell}" width="${cell}" height="${cell}" fill="${maps[m].some(p=>p[0]===r&&p[1]===c)?'#344c6b':'#f4f7fb'}" stroke="#b7c4d2"/>`;
 for(let j=0;j<10;j++){grid+=text(x+j*cell+12.5,y+270,j,12,'middle');grid+=text(x-10,y+j*cell+17,j,12,'end');}
}
svg('maps',900,820,'Gridworld obstacle maps (zero-based coordinates)',grid+`<rect x="60" y="780" width="18" height="18" fill="#344c6b"/>`+text(88,795,'Obstacle',14)+`<rect x="210" y="780" width="18" height="18" fill="#f4f7fb" stroke="#b7c4d2"/>`+text(238,795,'Traversable cell; start and goal vary by episode',14));
console.log('Verified all 12 run summaries and aggregate means/SDs. Generated five SVG figures.');
