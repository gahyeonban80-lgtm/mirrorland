/* 책장 넘김: 책등을 축으로 종이가 휘면서 넘어간다 (CSS 3D, 세로 띠를 이어 붙여 곡면을 만든다) */
class Turn{
  constructor(el,o){this.el=el;this.o=Object.assign({time:800,strips:9},o);this.h={};this.st='read';this.i=(o.startPage||0)&~1;}
  on(n,f){(this.h[n]||=[]).push(f);return this}
  emit(n,d){(this.h[n]||[]).forEach(f=>f({data:d}))}
  getState(){return this.st}
  getCurrentPageIndex(){return this.i}
  loadFromHTML(P){
    const {width:w,height:h}=this.o;this.P=P;this.w=w;this.hh=h;
    Object.assign(this.el.style,{position:'absolute',inset:'0',perspective:Math.round(w*4.2)+'px',perspectiveOrigin:'50% 50%'});
    P.forEach(p=>{Object.assign(p.style,{position:'absolute',top:'0',width:w+'px',height:h+'px',display:'none'});this.el.append(p)});
    this.sh=document.createElement('div');this.sh.className='tn-sh';this.el.append(this.sh);
    this.show(this.i,this.i+1);
  }
  show(l,r){this.P.forEach((p,k)=>{const on=k===l||k===r;p.style.display=on?'block':'none';if(on){p.style.left=(k===l?0:this.w)+'px';p.style.zIndex=2}})}
  turnToPage(p){p=Math.max(0,Math.min(this.P.length-2,p&~1));this.i=p;this.show(p,p+1)}
  flipNext(){this.flip(this.i+2)}
  flipPrev(){this.flip(this.i-2)}
  flip(p){
    p=Math.max(0,Math.min(this.P.length-2,p&~1));if(p===this.i||this.st!=='read')return;
    const fw=p>this.i,{w,P}=this,i=this.i;
    const front=fw?P[i+1]:P[i],back=fw?P[p]:P[p+1];
    this.show(fw?i:p,fw?p+1:i+1);                       // what lies under the turning leaf
    this.st='flipping';this.emit('changeState','flipping');
    if(this.o.time<=1){return this.done(p)}
    // build the leaf from N nested strips hinged at the spine
    const N=this.o.strips,sw=w/N,leaf=document.createElement('div');leaf.className='tn-leaf';leaf.setAttribute('aria-hidden','true');leaf.inert=true;
    Object.assign(leaf.style,{position:'absolute',top:0,left:w+'px',width:0,height:this.hh+'px',zIndex:4,transformStyle:'preserve-3d',pointerEvents:'none'});
    const S=[];let parent=leaf;
    for(let k=0;k<N;k++){
      const s=document.createElement('div');
      Object.assign(s.style,{position:'absolute',top:0,left:(k?sw:(fw?0:-sw))+'px',width:sw+'px',height:'100%',transformStyle:'preserve-3d',transformOrigin:fw?'0 50%':'100% 50%'});
      if(!fw&&k)s.style.left=-sw+'px';
      // front face shows slice k of the page being lifted, back face the matching slice of the page it reveals
      const fx=fw?k*sw:w-(k+1)*sw, bx=fw?w-(k+1)*sw:k*sw;
      const mk=(pg,x,isBack)=>{const f=document.createElement('div');Object.assign(f.style,{position:'absolute',inset:0,overflow:'hidden',backfaceVisibility:'hidden',webkitBackfaceVisibility:'hidden',transform:isBack?'rotateY(180deg)':'none'});
        const c=pg.cloneNode(true);c.removeAttribute('id');Object.assign(c.style,{display:'block',left:-x+'px',top:0,zIndex:''});f.append(c);
        const d=document.createElement('i');d.className='tn-shade';f.append(d);return [f,d]};
      const [ff,fd]=mk(front,fx,false),[bf,bd]=mk(back,bx,true);s.append(ff,bf);parent.append(s);parent=s;S.push([s,fd,bd]);
    }
    this.el.append(leaf);this.leaf=leaf;
    const T=this.o.time,t0=performance.now(),sg=fw?-1:1,ease=t=>(1-Math.cos(Math.PI*t))/2;
    const frame=now=>{
      const t=Math.min(1,(now-t0)/T),th=180*ease(t);let B=62*Math.sin(Math.PI*t)*(1-.25*t);
      let a0=Math.max(0,th-.4*B);if(a0+B>180)B=180-a0;
      // bend grows toward the free edge, like a sheet lifted by its corner
      const W=[];let sum=0;for(let k=1;k<N;k++){W.push(k*k);sum+=k*k}
      let acc=0;
      S.forEach(([s,fd,bd],k)=>{const d=k?B*W[k-1]/sum:a0;acc+=d;s.style.transform=`rotateY(${sg*d}deg)`;
        const g=acc/180;fd.style.opacity=(.62*Math.pow(Math.min(1,g*1.15),1.3)).toFixed(3);bd.style.opacity=(.55*Math.pow(Math.max(0,1-g),1.4)).toFixed(3)});
      // shadow the leaf throws on the pages beneath
      const mid=Math.min(180,a0+B*.6)*Math.PI/180,edge=w*Math.cos(mid),k=Math.sin(Math.PI*t);
      this.sh.style.cssText=`position:absolute;top:0;height:100%;z-index:3;pointer-events:none;opacity:${(k*.9).toFixed(3)};`+
        (fw===(edge>0)?`left:${fw?w:w-Math.abs(edge)-w*.12}px;width:${Math.abs(edge)+w*.12}px;background:linear-gradient(${fw?90:270}deg,rgba(10,6,3,.55),rgba(10,6,3,.28) 70%,transparent)`
                       :`left:${fw?w-Math.abs(edge):w}px;width:${Math.abs(edge)}px;background:linear-gradient(${fw?270:90}deg,rgba(10,6,3,.5),transparent)`);
      if(t<1)this.raf=requestAnimationFrame(frame);else this.done(p);
    };
    this.raf=requestAnimationFrame(frame);
  }
  done(p){this.leaf&&this.leaf.remove();this.leaf=null;this.sh.style.cssText='';this.i=p;this.show(p,p+1);this.st='read';this.emit('flip',p);this.emit('changeState','read')}
  destroy(){cancelAnimationFrame(this.raf);this.leaf&&this.leaf.remove();this.el.innerHTML=''}
}
