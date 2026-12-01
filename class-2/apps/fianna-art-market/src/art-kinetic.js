  const artCanvas=get('ag-living-art'),artBox=get('ag-painting'),artContext=artCanvas.getContext('2d');
  const shortArtists={'ANDY WARHOL':'וורהול','CLAUDE MONET':'מונה','DAVID HOCKNEY':'הוקני','FRANCIS BACON':'בייקון','GERHARD RICHTER':'ריכטר','JEAN MICHEL BASQUIAT':'בסקיאט','MARK ROTHKO':'רותקו','PABLO PICASSO':'פיקאסו','ZAO WOU KI':'זאו'};
  const kinetic={width:0,height:0,dpr:1,clock:0,last:0,painted:0,raf:0,frame:0,theme:null,cache:null,tiles:[],marks:[],positions:new Map(),previousPositions:new Map(),transitionStart:0,transitionEnd:0,sprites:new Map(),disposed:false};
  const hash=(id,offset=0)=>{const x=Math.sin((id+1)*127.1+offset*311.7)*43758.5453123;return x-Math.floor(x);};
  const rgba=(rgb,alpha=1)=>`rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
  function kineticTheme(){
    const probe=document.createElement('span');probe.hidden=true;probe.className='text-small';root.append(probe);
    const pixel=document.createElement('canvas');pixel.width=pixel.height=1;const p=pixel.getContext('2d',{willReadFrequently:true});
    function color(token){probe.style.color=token;p.clearRect(0,0,1,1);p.fillStyle=getComputedStyle(probe).color;p.fillRect(0,0,1,1);return [...p.getImageData(0,0,1,1).data].slice(0,3);}
    const style=getComputedStyle(root),theme={background:color('var(--background)'),foreground:color('var(--foreground)'),muted:color('var(--muted-foreground)'),colors:periodGroups.map((_,i)=>color(`var(--viz-series-${i+1})`)),font:style.fontFamily,fontSize:parseFloat(style.fontSize)||16,smallSize:parseFloat(getComputedStyle(probe).fontSize)||12};
    probe.remove();theme.signature=JSON.stringify(theme);return theme;
  }
  function kineticSprite(artist,group){
    const key=artist+'|'+group;if(kinetic.sprites.has(key))return kinetic.sprites.get(key);
    const sprite=document.createElement('canvas');sprite.width=sprite.height=96;const c=sprite.getContext('2d'),color=kinetic.theme.colors[group],ink=kinetic.theme.foreground;
    c.lineCap='round';c.lineJoin='round';
    const fill=(alpha=1)=>c.fillStyle=rgba(color,alpha),stroke=(alpha=1,width=3)=>{c.strokeStyle=rgba(color,alpha);c.lineWidth=width;};
    function oval(x,y,rx,ry,rotation=0,alpha=1){fill(alpha);c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);c.fill();}
    function polygon(points,alpha=1){fill(alpha);c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
    switch(artist){
      case 'ANDY WARHOL':
        // Repeated, flat screenprint-like flowers; each flower is one source record.
        for(let i=0;i<5;i++){const a=i/5*Math.PI*2;oval(48+Math.cos(a)*20,48+Math.sin(a)*20,18,13,a,.92);}
        c.fillStyle=rgba(ink,.65);c.beginPath();c.arc(48,48,10,0,Math.PI*2);c.fill();
        c.fillStyle=rgba(color,.95);c.beginPath();c.arc(45,44,3,0,Math.PI*2);c.fill();
        break;
      case 'CLAUDE MONET':
        // Broken brush marks and watery, translucent impressions.
        for(let i=0;i<10;i++){
          const x=20+hash(i,2)*56,y=28+hash(i,3)*40;c.save();c.translate(x,y);c.rotate((hash(i,4)-.5)*.6);c.filter='blur(1px)';oval(0,0,13+hash(i,5)*7,3+hash(i,6)*4,0,.25+hash(i,7)*.4);c.restore();
        }
        c.filter='none';stroke(.6,2.3);c.beginPath();c.moveTo(16,61);c.bezierCurveTo(31,53,64,71,80,56);c.stroke();
        break;
      case 'DAVID HOCKNEY':
        // Clear planes, sharp edges and a pool-like wave.
        fill(.75);c.fillRect(14,16,64,64);fill(.95);c.fillRect(22,35,59,44);c.fillStyle=rgba(ink,.22);c.fillRect(14,16,18,54);
        c.strokeStyle=rgba(ink,.65);c.lineWidth=3;c.beginPath();c.moveTo(22,57);c.bezierCurveTo(34,43,47,72,60,57);c.bezierCurveTo(66,50,74,53,81,51);c.stroke();
        break;
      case 'FRANCIS BACON':
        // Distorted organic forms, deliberately abstract rather than a copied figure.
        c.save();c.filter='blur(2px)';oval(45,47,22,36,-.17,.62);oval(55,49,17,32,.28,.5);c.restore();
        c.strokeStyle=rgba(ink,.65);c.lineWidth=3;c.beginPath();c.ellipse(46,48,16,29,-.1,0,Math.PI*2);c.stroke();
        stroke(.95,8);c.beginPath();c.moveTo(34,68);c.bezierCurveTo(65,51,21,36,57,20);c.stroke();
        break;
      case 'GERHARD RICHTER':
        // Layered squeegee-like strokes and scraped interruptions.
        for(let i=0;i<12;i++){fill(.2+hash(i,3)*.55);const y=13+i*5.5;c.fillRect(12+hash(i,1)*10,y,56+hash(i,2)*16,3+hash(i,4)*5);}
        c.strokeStyle=rgba(ink,.45);c.lineWidth=1.3;for(let i=0;i<5;i++){c.beginPath();c.moveTo(20+i*12,16);c.lineTo(13+i*12,80);c.stroke();}
        break;
      case 'JEAN MICHEL BASQUIAT':
        // Angular, gestural marks and a generic three-point motif.
        fill(.2);c.fillRect(15,23,62,54);stroke(.95,5);c.beginPath();c.moveTo(18,57);c.lineTo(16,25);c.lineTo(34,39);c.lineTo(47,15);c.lineTo(60,39);c.lineTo(79,23);c.lineTo(74,58);c.closePath();c.stroke();
        c.strokeStyle=rgba(ink,.72);c.lineWidth=3;c.beginPath();c.moveTo(22,72);c.lineTo(73,68);c.moveTo(29,80);c.lineTo(66,76);c.moveTo(39,51);c.lineTo(56,66);c.moveTo(56,51);c.lineTo(39,66);c.stroke();
        break;
      case 'MARK ROTHKO':
        // Soft-edged floating color fields.
        c.save();c.filter='blur(3px)';fill(.42);c.fillRect(9,11,78,76);fill(.9);c.fillRect(15,18,66,28);fill(.64);c.fillRect(13,51,70,29);c.restore();
        fill(.32);c.fillRect(18,25,60,14);
        break;
      case 'PABLO PICASSO':
        // Intersecting planes and displaced features, not a reconstruction.
        polygon([[15,23],[51,12],[78,37],[65,81],[25,73]],.78);polygon([[51,12],[50,67],[78,37]],.96);polygon([[15,23],[50,44],[25,73]],.44);
        c.strokeStyle=rgba(ink,.72);c.lineWidth=3;c.beginPath();c.moveTo(49,20);c.lineTo(40,52);c.lineTo(57,55);c.moveTo(27,40);c.lineTo(38,36);c.moveTo(58,37);c.lineTo(69,44);c.moveTo(34,66);c.lineTo(58,69);c.stroke();
        break;
      default:
        // Calligraphic, atmospheric gestures for Zao Wou-Ki.
        c.save();c.filter='blur(3px)';oval(48,51,31,20,-.35,.24);c.restore();
        for(let i=0;i<4;i++){stroke(.35+i*.14,7-i*1.3);c.beginPath();c.moveTo(12,67-i*9);c.bezierCurveTo(38,75-i*7,43,15+i*6,83,27+i*7);c.stroke();}
        c.fillStyle=rgba(ink,.55);for(let i=0;i<8;i++){c.beginPath();c.arc(15+hash(i,3)*67,20+hash(i,7)*57,1+hash(i,2)*2,0,Math.PI*2);c.fill();}
    }
    kinetic.sprites.set(key,sprite);return sprite;
  }
  function prepareKinetic(){
    if(!artContext||kinetic.disposed||state.view!=='painting')return;
    const box=artCanvas.getBoundingClientRect();if(!box.width||!box.height)return;
    kinetic.previousPositions=new Map(kinetic.positions);kinetic.transitionStart=performance.now();kinetic.transitionEnd=kinetic.previousPositions.size&&!reduced.matches?kinetic.transitionStart+560:0;
    const theme=kineticTheme();if(theme.signature!==kinetic.theme?.signature)kinetic.sprites.clear();kinetic.theme=theme;
    kinetic.width=box.width;kinetic.height=box.height;kinetic.dpr=Math.min(devicePixelRatio||1,2);
    artCanvas.width=Math.round(box.width*kinetic.dpr);artCanvas.height=Math.round(box.height*kinetic.dpr);
    const artists=[state.artist],columns=1,rows=1;
    const gap=box.width<400?8:14,cellW=box.width/columns,cellH=box.height/rows;
    kinetic.tiles=[];kinetic.marks=[];
    const backdrop=document.createElement('canvas');backdrop.width=artCanvas.width;backdrop.height=artCanvas.height;const b=backdrop.getContext('2d');b.scale(kinetic.dpr,kinetic.dpr);b.fillStyle=rgba(theme.background);b.fillRect(0,0,box.width,box.height);
    artists.forEach((artist,artistIndex)=>{
      const cohort=visible.filter(r=>r.artist_name===artist).slice().sort((a,b)=>periodGroup(a)-periodGroup(b)||a.id-b.id),col=artistIndex%columns,row=Math.floor(artistIndex/columns);
      const tile={artist,x:col*cellW+gap/2,y:row*cellH+gap/2,w:cellW-gap,h:cellH-gap};
      tile.paint={x:tile.x+3,y:tile.y+3,w:tile.w-6,h:tile.h-6};kinetic.tiles.push(tile);
      b.fillStyle=rgba(theme.foreground,.035);b.fillRect(tile.paint.x,tile.paint.y,tile.paint.w,tile.paint.h);
      b.strokeStyle=rgba(theme.foreground,.13);b.lineWidth=1;b.strokeRect(tile.paint.x+.5,tile.paint.y+.5,tile.paint.w-1,tile.paint.h-1);
      const minPrice=Math.min(...cohort.flatMap(r=>[log(r.purchase_value),log(r.sale_value)])),maxPrice=Math.max(...cohort.flatMap(r=>[log(r.purchase_value),log(r.sale_value)]));
      const grid=['ANDY WARHOL','PABLO PICASSO','DAVID HOCKNEY'].includes(artist),cols=Math.max(1,Math.ceil(Math.sqrt(cohort.length*tile.paint.w/tile.paint.h))),rs=Math.ceil(cohort.length/cols),sx=tile.paint.w/cols,sy=tile.paint.h/rs;
      const unit=grid?Math.min(sx,sy)*.88:Math.sqrt(tile.paint.w*tile.paint.h/cohort.length)*1.32;
      cohort.forEach((record,i)=>{
        const normalize=value=>maxPrice===minPrice?.5:(log(value)-minPrice)/(maxPrice-minPrice);
        const maximum=Math.min(tile.paint.w*.48,tile.paint.h*.72),size=clamp(unit*(.4+.72*normalize(record.sale_value)),2,maximum),buySize=clamp(unit*(.4+.72*normalize(record.purchase_value)),2,maximum);
        let x,y;
        if(grid){x=tile.paint.x+(i%cols+.5)*sx;y=tile.paint.y+(Math.floor(i/cols)+.5)*sy;}
        else if(artist==='MARK ROTHKO'){x=tile.paint.x+tile.paint.w*(.25+.5*hash(record.id,1));y=tile.paint.y+tile.paint.h*(.08+.84*(i+.5)/cohort.length);}
        else {const angle=hash(record.id,2)*Math.PI*2,r=Math.sqrt(hash(record.id,4));x=tile.paint.x+tile.paint.w*(.5+Math.cos(angle)*r*.44);y=tile.paint.y+tile.paint.h*(.5+Math.sin(angle)*r*.42);}
        const change=log(record.multiple_value),energy=clamp(Math.log1p(Math.abs(change))/Math.log1p(multipleTop),0,1),amplitude=change===0?0:Math.min(unit*(.2+.55*energy),20);
        kinetic.marks.push({record,tile,x,y,size,buySize,energy,amplitude,phase:hash(record.id,8)*Math.PI*2,direction:Math.sign(change),sprite:kineticSprite(artist,periodGroup(record))});
      });
    });
    kinetic.cache=backdrop;kinetic.last=0;
    artCanvas.setAttribute('aria-label',`${nf.format(visible.length)} רשומות מצוירות ב-${artists.length} קומפוזיציות בהשראת האמנים. גודל הסימן עובר אמנותית בין מחיר קנייה למחיר מכירה יחסי בתוך האמן בסולם לוגריתמי. צבע משקף קבוצת תקופת החזקה. כיוון ועוצמת תנועה משקפים את המכפיל המדווח. לבחירה במקלדת השתמשו ברשימת היצירות.`);
    artCanvas.dataset.renderedRecords=String(kinetic.marks.length);artCanvas.dataset.artistStyles=String(artists.length);
    get('ag-motion').textContent=state.motion?'השהיית התנועה':'הפעלת התנועה';get('ag-motion').setAttribute('aria-pressed',String(state.motion));
    requestKinetic();
  }
  function drawKinetic(){
    if(!kinetic.cache)return;const c=artContext,d=kinetic.dpr,t=kinetic.clock,progress=kinetic.transitionEnd?clamp((performance.now()-kinetic.transitionStart)/(kinetic.transitionEnd-kinetic.transitionStart),0,1):1,ease=1-(1-progress)**3;
    c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,kinetic.width,kinetic.height);c.drawImage(kinetic.cache,0,0,kinetic.width,kinetic.height);kinetic.positions.clear();
    let selected=null;
    for(const mark of kinetic.marks){
      const p=mark.tile.paint,a=mark.phase+t*(.38+.5*mark.energy)*mark.direction,blend=(1-Math.cos(t*.75+mark.phase))*.5,size=mark.buySize+(mark.size-mark.buySize)*blend,padding=Math.max(mark.size,mark.buySize)/2;
      let x=clamp(mark.x+Math.cos(a)*mark.amplitude,p.x+padding,p.x+p.w-padding),y=clamp(mark.y+Math.sin(a)*mark.amplitude*.7,p.y+padding,p.y+p.h-padding);
      const previous=kinetic.previousPositions.get(mark.record.id);if(progress<1&&previous){x=previous.x+(x-previous.x)*ease;y=previous.y+(y-previous.y)*ease;}
      const rotation=['ANDY WARHOL','MARK ROTHKO','GERHARD RICHTER'].includes(mark.record.artist_name)?Math.sin(a)*.025:Math.sin(a*.7)*(.06+.13*mark.energy);
      c.save();c.translate(x,y);c.rotate(rotation);c.globalAlpha=.14;c.drawImage(mark.sprite,-mark.buySize/2,-mark.buySize/2,mark.buySize,mark.buySize);c.globalAlpha=1;c.drawImage(mark.sprite,-size/2,-size/2,size,size);c.restore();
      kinetic.positions.set(mark.record.id,{x,y,size});if(mark.record.id===state.id)selected={x,y,size};
    }
    if(selected){const s=Math.max(10,selected.size*.85);c.strokeStyle=rgba(kinetic.theme.foreground,.95);c.lineWidth=1.5;c.strokeRect(selected.x-s/2-2,selected.y-s/2-2,s+4,s+4);}
    artCanvas.dataset.frame=String(++kinetic.frame);
  }
  function kineticFrame(now){
    kinetic.raf=0;if(kinetic.disposed)return;
    if(!root.isConnected){disposeKinetic();return;}
    if(state.view!=='painting'||document.hidden||!artCanvas.getClientRects().length){kinetic.last=0;return;}
    const dt=kinetic.last?Math.min(.12,(now-kinetic.last)/1000):0;kinetic.last=now;if(state.motion)kinetic.clock+=dt;
    if(!state.motion||now-kinetic.painted>=32){drawKinetic();kinetic.painted=now;}
    if(state.motion||performance.now()<kinetic.transitionEnd)requestKinetic();
  }
  function requestKinetic(){if(!kinetic.raf&&!kinetic.disposed&&state.view==='painting')kinetic.raf=requestAnimationFrame(kineticFrame);}
  get('ag-motion').addEventListener('click',()=>{state.motion=!state.motion;kinetic.last=0;get('ag-motion').textContent=state.motion?'השהיית התנועה':'הפעלת התנועה';get('ag-motion').setAttribute('aria-pressed',String(state.motion));requestKinetic();save();});
  artCanvas.addEventListener('click',event=>{
    const box=artCanvas.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top;
    const title=kinetic.tiles.find(tile=>x>=tile.x&&x<=tile.x+tile.w&&y>tile.paint.y+tile.paint.h&&y<=tile.y+tile.h);
    if(title&&state.artist==='all'){state.artist=title.artist;updateCohort();save();return;}
    const nearby=visible.map(row=>{const p=kinetic.positions.get(row.id);return {row,d:p?Math.hypot(p.x-x,p.y-y):Infinity,size:p?.size??0};}).sort((a,b)=>a.d-b.d);
    if(!nearby.length||nearby[0].d>Math.max(18,nearby[0].size*.65))return;
    const choices=nearby.filter(p=>p.d<=Math.max(10,nearby[0].d+2)).map(p=>p.row);get('ag-overlap').hidden=choices.length<2;
    get('ag-nearby-label').textContent=`${nf.format(choices.length)} רשומות סמוכות למקום שנבחר`;get('ag-nearby').replaceChildren(...choices.map(row=>option(row.id,recordLabel(row))));choose(choices[0].id);
  });
  const kineticObserver=new ResizeObserver(()=>{if(state.view==='painting')prepareKinetic();});kineticObserver.observe(artBox);
  const artThemeObserver=new MutationObserver(()=>{if(state.view==='painting')prepareKinetic();});artThemeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class','style','data-theme']});
  const kineticVisibility=()=>{kinetic.last=0;if(!document.hidden)requestKinetic();};document.addEventListener('visibilitychange',kineticVisibility);
  const reduceKinetic=()=>{if(reduced.matches){state.motion=false;get('ag-motion').textContent='הפעלת התנועה';get('ag-motion').setAttribute('aria-pressed','false');requestKinetic();}};reduced.addEventListener('change',reduceKinetic);
  function disposeKinetic(){kinetic.disposed=true;cancelAnimationFrame(kinetic.raf);kineticObserver.disconnect();artThemeObserver.disconnect();document.removeEventListener('visibilitychange',kineticVisibility);reduced.removeEventListener('change',reduceKinetic);}
