// Simulation A1 : un enfant qui clique au hasard sur les choix, et ne trouve rien ailleurs.
// Rend, pour chaque classe, la part des missions validées.
module.exports = async (L, p, n = 300) => L.run(p, `
  const N=${n},pick=a=>a[Math.floor(Math.random()*a.length)];
  const choix=e=>S.level==='CP'&&Array.isArray(e.choix)&&e.choix.length>=2?{n:e.choix.length,read:i=>e.type==='num'?String(i+1):(e.cands||[])[i],cp:1}:(()=>{const o=fxOpts(e,1);return o?{n:o.opts.length,read:i=>String(i+1)}:null})();
  let val=0,nCh=0,nEx=0;
  for(let m=0;m<N;m++){S.doneToday={};bonusMode=false;practice=false;set=newSet();S.run={d:today(),set,cur:0,ok:0};
    for(let i=0;i<3;i++){cur=i;S.run.cur=i;renderEx();const e=set[i],c=choix(e);nEx++;if(!c)continue;nCh++;
      const left=[...Array(c.n).keys()];let k=0;
      while(!done&&k++<6){const j=pick(left);left.splice(left.indexOf(j),1);if(c.cp)cpChoose(j);else judge(e,c.read(j),'qc');if(!left.length)break}}
    if((S.run.ok||0)>=2)val++}
  return {val:Math.round(1000*val/N)/10,choix:Math.round(100*nCh/nEx)}`);
