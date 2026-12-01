(()=>{
  'use strict';
  const root=document.getElementById('art-price-gallery'),get=id=>root.querySelector('#'+id);
  const data=JSON.parse(get('ag-data').textContent);
  if(data.meta.url_prefix){
    const expand=(value,prefix)=>value&&!value.startsWith('https://')?prefix+value:value;
    for(const row of data.records){row.url=expand(row.url,data.meta.url_prefix);row.image_url=expand(row.image_url,data.meta.image_prefix);for(const source of row.sources){if(typeof source.file==='number')source.file=data.meta.files[source.file];source.image_url=expand(source.image_url,data.meta.image_prefix);}}
  }
  const records=data.records,byId=new Map(records.map(r=>[r.id,r]));
  const artistNames={
    'ANDY WARHOL':'אנדי וורהול','CLAUDE MONET':'קלוד מונה','DAVID HOCKNEY':'דייוויד הוקני','FRANCIS BACON':'פרנסיס בייקון','GERHARD RICHTER':'גרהרד ריכטר','JEAN MICHEL BASQUIAT':'ז׳אן־מישל בסקיאט','MARK ROTHKO':'מארק רותקו','PABLO PICASSO':'פבלו פיקאסו','ZAO WOU KI':'זאו וו־קי'
  };
  const nf=new Intl.NumberFormat('he-IL'),exact=new Intl.NumberFormat('en-US',{maximumFractionDigits:10});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),svg=get('ag-chart'),portrait=get('ag-portrait'),ns='http://www.w3.org/2000/svg';
  const log=Math.log10,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const priceDomain=[Math.floor(log(Math.min(...records.flatMap(r=>[r.purchase_value,r.sale_value])))),Math.ceil(log(Math.max(...records.flatMap(r=>[r.purchase_value,r.sale_value]))))];
  const maxYears=Math.ceil(Math.max(...records.map(r=>r.period_years??0))/10)*10;
  const multipleTop=Math.ceil(log(Math.max(...records.map(r=>r.multiple_value))));
  const periodGroups=[['פחות משנה','var(--viz-series-1)'],['1–5 שנים','var(--viz-series-2)'],['6–10 שנים','var(--viz-series-3)'],['11–20 שנים','var(--viz-series-4)'],['21 שנים ומעלה','var(--viz-series-5)']];
  const periodGroup=row=>row.under_year?0:row.period_years<=5?1:row.period_years<=10?2:row.period_years<=20?3:4;
  let state={artist:data.meta.artists[0],view:'painting',motion:!reduced.matches,id:records.filter(r=>r.artist_name===data.meta.artists[0]).reduce((a,b)=>b.sale_value>a.sale_value?b:a).id};
  let visible=[],ordered=[],positions=new Map(),selectionLayer=null,resizeFrame=0,previousView=null;
  const moneyFull=n=>'$'+exact.format(n),moneyShort=n=>{
    const unit=n>=1e9?['B',1e9]:n>=1e6?['M',1e6]:n>=1e3?['K',1e3]:['',1];
    return '$'+new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n/unit[1])+unit[0];
  };
  const median=values=>{const a=values.slice().sort((x,y)=>x-y),m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;};
  function restore(saved){
    const content=saved?.modelContent,value=content?.kind==='art-market-exhibition-v3'?content.gallery:content;if(value?.kind!=='art-price-gallery-v3')return;
    if(data.meta.artists.includes(value.artist))state.artist=value.artist;
    if(['painting','prices','multiple','time'].includes(value.view))state.view=value.view;
    if(typeof value.motion==='boolean')state.motion=value.motion&&!reduced.matches;
    if(Number.isInteger(value.id)&&byId.has(value.id))state.id=value.id;
  }
  restore(window.openai?.widgetState);
  function save(){try{const current=window.openai?.widgetState?.modelContent;window.openai?.setWidgetState?.({modelContent:{kind:'art-market-exhibition-v3',view:'data',gallery:{kind:'art-price-gallery-v3',...state,title:byId.get(state.id).title},network:current?.kind==='art-market-exhibition-v3'?current.network??null:null},privateContent:null})?.catch(()=>{});}catch(_) {}}
  const option=(value,label)=>{const e=document.createElement('option');e.value=String(value);e.textContent=label;return e;};
  for(const name of data.meta.artists){const count=records.filter(r=>r.artist_name===name).length;get('ag-artist').append(option(name,`${artistNames[name]??name} (${count})`));}
  get('ag-archive').textContent=`${nf.format(records.length)} רשומות · ${data.meta.artists.length} אמנים`;
  function pair(label,value){const block=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.className='text-small text-muted';dt.textContent=label;dd.textContent=value;block.append(dt,dd);return block;}
  get('ag-cleaning').replaceChildren(
    pair('רשומות שנקראו מהארכיון',nf.format(data.meta.input_rows)),pair('רשומות נפרדות לפי קישור יצירה',nf.format(records.length)),
    pair('עותקים כפולים שאוחדו',nf.format(data.meta.duplicate_rows)),pair('שורות כותרת שהוצאו',String(data.meta.excluded_headers.length)),
    pair('קובצי מקור',String(data.meta.files.length)),pair('רשומות עם כתובת תמונה במקור',nf.format(data.meta.image_urls))
  );
  function recordLabel(row){return `${row.id+1}. ${row.title} — ${artistNames[row.artist_name]??row.artist_name} — ${row.sale_price}`;}
  function updateCohort(){
    if(!data.meta.artists.includes(state.artist))state.artist=data.meta.artists[0];
    visible=records.filter(r=>r.artist_name===state.artist);
    ordered=visible.slice().sort((a,b)=>a.title.localeCompare(b.title,'en')||a.id-b.id);
    if(!visible.some(r=>r.id===state.id))state.id=visible.reduce((a,b)=>b.sale_value>a.sale_value?b:a).id;
    get('ag-artist').value=state.artist;get('ag-view').value=state.view;
    get('ag-count').textContent=nf.format(visible.length);
    get('ag-artist-title').textContent=artistNames[state.artist]??state.artist;
    get('ag-artist-index').textContent=(data.meta.artists.indexOf(state.artist)+1)+' / '+data.meta.artists.length;
    const medianSale=median(visible.map(r=>r.sale_value)),medianMultiple=median(visible.map(r=>r.multiple_value));
    get('ag-median-sale').textContent=moneyShort(medianSale);get('ag-median-sale').setAttribute('data-tooltip',moneyFull(medianSale));
    get('ag-median-multiple').textContent=exact.format(medianMultiple)+'×';
    const legend=document.createDocumentFragment();const heading=document.createElement('span');heading.textContent='תקופת החזקה:';legend.append(heading);
    periodGroups.forEach(([label,color],i)=>{const span=document.createElement('span'),swatch=document.createElement('i');swatch.className='ag-swatch';swatch.style.borderColor=color;span.append(swatch,document.createTextNode(`${label} (${visible.filter(r=>periodGroup(r)===i).length})`));legend.append(span);});get('ag-period-legend').replaceChildren(legend);
    const fragment=document.createDocumentFragment();ordered.forEach(r=>fragment.append(option(r.id,recordLabel(r))));get('ag-work').replaceChildren(fragment);
    const painting=state.view==='painting';get('ag-painting').hidden=!painting;get('ag-plot').hidden=painting;get('ag-motion-controls').hidden=!painting;
    get('ag-mark-key').textContent=painting?'סימן מצויר = רשומה · מסגרת בהירה = הבחירה':'מסגרות = רשומות · נקודה במרכז = חפיפה';
    get('ag-overlap').hidden=true;renderDetail();
    if(painting){get('ag-scale-note').textContent='גודל: קנייה ↔ מכירה, יחסית בתוך האמן (לוגריתמי) · תנועה: מכפיל מדווח';prepareKinetic();}
    else drawPlot(previousView!==null&&previousView!==state.view);
    previousView=state.view;
  }
  function choose(id){if(!visible.some(r=>r.id===id))return;state.id=id;renderDetail();if(state.view==='painting')requestKinetic();else drawSelection();save();}
  function renderDetail(){
    const row=byId.get(state.id),position=ordered.findIndex(r=>r.id===row.id);
    get('ag-work').value=row.id;get('ag-work').setAttribute('data-tooltip',recordLabel(row));
    get('ag-record-id').textContent=`רשומה ${nf.format(row.id+1)} · ${position+1} מתוך ${nf.format(ordered.length)} בתצוגה`;
    get('ag-work-title').textContent=row.title;get('ag-work-artist').textContent=row.artist;
    get('ag-description').textContent=row.description||'תיאור לא נמסר';
    get('ag-buy').textContent=row.purchase_price;get('ag-sell').textContent=row.sale_price;
    get('ag-multiple').textContent=row.gross_appreciation_multiplier;
    get('ag-period').textContent=row.under_year?'פחות משנה':row.period_years===1?'שנה אחת':nf.format(row.period_years)+' שנים';
    get('ag-prev').disabled=position<=0;get('ag-next').disabled=position>=ordered.length-1;
    get('ag-audit').replaceChildren(pair('תקופת החזקה כפי שנמסרה',row.gross_appreciation_period),pair('כתובת תמונה ברשומה המאוחדת',row.has_image?'יש':'אין'),pair('מספר עותקי המקור',String(row.sources.length)),pair('יחס מכירה / קנייה, מחושב',exact.format(row.sale_value/row.purchase_value)+'×'));
    get('ag-source-url').href=row.url;get('ag-image-url').hidden=!row.image_url;
    if(row.image_url)get('ag-image-url').href=row.image_url;else get('ag-image-url').removeAttribute('href');
    get('ag-source-files').replaceChildren(...row.sources.map(source=>{const li=document.createElement('li');li.dir='auto';li.textContent=`${source.file} · רשומה ${source.row-1} בקובץ · has_image: ${source.has_image?'True':'False'}`;return li;}));
    drawPortrait();
  }
  function element(tag,attributes={},text){const e=document.createElementNS(ns,tag);for(const [key,value]of Object.entries(attributes))e.setAttribute(key,String(value));if(text!==undefined)e.textContent=text;return e;}
  function line(x1,y1,x2,y2,attributes={}){return element('line',{x1,y1,x2,y2,...attributes});}
  function text(x,y,value,anchor='middle',attributes={}){return element('text',{x,y,'text-anchor':anchor,class:'text-small',...attributes},value);}
  function drawPortrait(){
    const row=byId.get(state.id),b=portrait.getBoundingClientRect(),w=b.width||208,h=b.height||192;portrait.setAttribute('viewBox',`0 0 ${w} ${h}`);portrait.replaceChildren();
    const left=w*.18,right=w*.82,top=24,bottom=h-35,bw=Math.min(30,w*.14),range=priceDomain[1]-priceDomain[0];
    portrait.append(element('rect',{x:6,y:6,width:w-12,height:h-12,rx:0,class:'ag-frame-image'}));
    portrait.append(line(w*.1,bottom,w*.9,bottom,{stroke:'var(--border)','stroke-width':1}));
    for(const [x,value,label,opacity]of [[left,row.purchase_value,'קנייה',.5],[right,row.sale_value,'מכירה',.95]]){
      const y=bottom-(log(value)-priceDomain[0])/range*(bottom-top),bar=element('rect',{x:x-bw/2,y,width:bw,height:bottom-y,fill:periodGroups[periodGroup(row)][1],opacity,'data-tooltip':label+': '+moneyFull(value)});
      portrait.append(bar,text(x,Math.max(18,y-8),moneyShort(value)),text(x,h-16,label));
    }
    portrait.setAttribute('aria-label',`דיוקן נתונים בסולם לוגריתמי. מחיר קנייה ${moneyFull(row.purchase_value)}; מחיר מכירה ${moneyFull(row.sale_value)}. אינו צילום היצירה.`);
  }
  function tickPrice(power){return moneyShort(10**power);}
  function drawPlot(animate=false){
    if(state.view==='painting')return;
    const b=svg.getBoundingClientRect();if(!b.width)return;
    const width=b.width,height=b.height,small=width<500,left=small?58:72,right=18,top=32,bottom=height-58,pw=width-left-right,ph=bottom-top;
    const previousPositions=positions;positions=new Map();svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.replaceChildren();
    const axes=element('g',{'pointer-events':'none'}),marks=element('g'),selection=element('g',{'pointer-events':'none'});selectionLayer=selection;
    svg.append(axes,marks,selection);
    const yIsPrice=state.view==='prices',xIsTime=state.view==='time';
    const xLog=value=>left+(log(value)-priceDomain[0])/(priceDomain[1]-priceDomain[0])*pw;
    const yMap=value=>bottom-((log(value)-(yIsPrice?priceDomain[0]:-1))/((yIsPrice?priceDomain[1]:multipleTop)-(yIsPrice?priceDomain[0]:-1)))*ph;
    const timeBand=small?32:42,xTime=row=>row.under_year?left+timeBand*.35:left+timeBand+(row.period_years-1)/(maxYears-1)*(pw-timeBand);
    const xFor=row=>xIsTime?xTime(row):xLog(state.view==='prices'?row.purchase_value:row.sale_value);
    const yFor=row=>yMap(yIsPrice?row.sale_value:row.multiple_value);
    if(xIsTime){
      axes.append(element('rect',{x:left,y:top,width:timeBand*.75,height:ph,fill:'var(--muted)',opacity:.55}));
      axes.append(text(left+timeBand*.35,bottom+22,'<1'));
      const years=small?[1,20,40]:[1,10,20,30,40];
      for(const year of years){const x=left+timeBand+(year-1)/(maxYears-1)*(pw-timeBand);axes.append(line(x,top,x,bottom,{stroke:'var(--border)','stroke-width':1}),text(x,bottom+22,String(year)));}
    }else{
      const powers=small?[priceDomain[0],4,6,priceDomain[1]]:Array.from({length:priceDomain[1]-priceDomain[0]+1},(_,i)=>priceDomain[0]+i);
      for(const power of [...new Set(powers)]){const x=xLog(10**power);axes.append(line(x,top,x,bottom,{stroke:'var(--border)','stroke-width':1}),text(x,bottom+22,tickPrice(power)));}
    }
    const yPowers=yIsPrice?Array.from({length:priceDomain[1]-priceDomain[0]+1},(_,i)=>priceDomain[0]+i):Array.from({length:multipleTop+2},(_,i)=>i-1);
    for(const power of yPowers){const value=10**power,y=yMap(value);axes.append(line(left,y,width-right,y,{stroke:'var(--border)','stroke-width':1}),text(left-9,y+4,yIsPrice?tickPrice(power):exact.format(value)+'×','end'));}
    axes.append(line(left,top,left,bottom,{stroke:'var(--muted-foreground)','stroke-width':1}),line(left,bottom,width-right,bottom,{stroke:'var(--muted-foreground)','stroke-width':1}));
    axes.append(text(left,15,yIsPrice?'מחיר מכירה ($)':'מכפיל מדווח','start',{class:'ag-axis-label'}));
    axes.append(text(left+pw/2,height-8,xIsTime?'תקופת החזקה (שנים)':state.view==='prices'?'מחיר קנייה ($)':'מחיר מכירה ($)','middle',{class:'ag-axis-label'}));
    if(yIsPrice){
      axes.append(line(left,bottom,width-right,top,{stroke:'var(--muted-foreground)','stroke-width':1,'stroke-dasharray':'4 5'}));
      axes.append(text(width-right-4,top+18,'קנייה = מכירה','end'));
    }else{
      const y=yMap(1);axes.append(line(left,y,width-right,y,{stroke:'var(--muted-foreground)','stroke-width':1.4,'stroke-dasharray':'4 5'}));
      axes.append(text(width-right-4,y-8,'מכפיל 1×','end'));
    }
    const groups=new Map();
    for(const row of visible){const x=xFor(row),y=yFor(row);positions.set(row.id,{x,y});const key=x.toFixed(3)+','+y.toFixed(3),g=groups.get(key)||{x,y,rows:[]};g.rows.push(row);groups.set(key,g);}
    for(const g of groups.values()){
      const node=element('g',{transform:`translate(${g.x} ${g.y})`,class:'ag-record cursor-interaction','data-tooltip':g.rows.map(r=>`${r.title} · ${artistNames[r.artist_name]??r.artist_name} · קנייה ${r.purchase_price} · מכירה ${r.sale_price} · ${r.gross_appreciation_multiplier} · ${r.under_year?'פחות משנה':r.period_years+' שנים'}`).join('\n')});
      const colors=[...new Set(g.rows.map(row=>periodGroups[periodGroup(row)][1]))];
      if(colors.length===1)node.append(element('rect',{x:-2.5,y:-3.5,width:5,height:7,fill:'var(--background)',stroke:colors[0],'stroke-width':1.3,opacity:.85}));
      else{colors.forEach((color,i)=>node.append(element('rect',{x:-3+i*6/colors.length,y:-3.5,width:6/colors.length,height:7,fill:color,opacity:.9})));}
      if(g.rows.length>1)node.append(element('circle',{cx:0,cy:0,r:1.3,fill:'var(--foreground)'}));
      marks.append(node);
      const previous=previousPositions.get(g.rows[0].id);
      if(animate&&!reduced.matches&&previous&&(Math.abs(previous.x-g.x)>1||Math.abs(previous.y-g.y)>1)&&node.animate)node.animate([{transform:`translate(${previous.x}px,${previous.y}px)`},{transform:`translate(${g.x}px,${g.y}px)`}],{duration:240,easing:'ease-out'});
    }
    const timeUnknown=visible.filter(r=>r.under_year).length;
    get('ag-scale-note').textContent=xIsTime?`מכפיל: סולם לוגריתמי · <1: טור נפרד (${timeUnknown})`:yIsPrice?'שני צירי המחיר בסולם לוגריתמי':'מחיר ומכפיל בסולם לוגריתמי';
    svg.setAttribute('aria-label',`${nf.format(visible.length)} רשומות. ${get('ag-view').selectedOptions[0].textContent}. ${get('ag-scale-note').textContent}. לבחירת רשומה במקלדת השתמשו ברשימת היצירות שמתחת לגרף.`);
    drawSelection();
  }
  function drawSelection(){
    if(!selectionLayer)return;selectionLayer.replaceChildren();const p=positions.get(state.id);if(!p)return;
    selectionLayer.append(element('rect',{x:p.x-6,y:p.y-8,width:12,height:16,fill:'var(--background)',stroke:'var(--foreground)','stroke-width':2.5}));
    selectionLayer.append(element('rect',{x:p.x-1.5,y:p.y-3,width:3,height:6,fill:periodGroups[periodGroup(byId.get(state.id))][1]}));
  }
  svg.addEventListener('click',event=>{
    const b=svg.getBoundingClientRect(),x=event.clientX-b.left,y=event.clientY-b.top;
    const near=visible.map(row=>({row,distance:Math.hypot(positions.get(row.id).x-x,positions.get(row.id).y-y)})).sort((a,b)=>a.distance-b.distance);
    if(!near.length||near[0].distance>16)return;
    const candidates=near.filter(p=>p.distance<=Math.max(10,near[0].distance+2)).map(p=>p.row);
    get('ag-overlap').hidden=candidates.length<2;
    get('ag-nearby-label').textContent=`${nf.format(candidates.length)} רשומות קרובות למקום שנבחר`;
    get('ag-nearby').replaceChildren(...candidates.map(row=>option(row.id,recordLabel(row))));
    choose(candidates[0].id);
  });
  get('ag-nearby').addEventListener('change',event=>choose(Number(event.target.value)));
  get('ag-work').addEventListener('change',event=>choose(Number(event.target.value)));
  get('ag-artist').addEventListener('change',event=>{state.artist=event.target.value;updateCohort();save();});
  for(const [id,direction]of [['ag-artist-prev',-1],['ag-artist-next',1]])get(id).addEventListener('click',()=>{const next=(data.meta.artists.indexOf(state.artist)+direction+data.meta.artists.length)%data.meta.artists.length;state.artist=data.meta.artists[next];updateCohort();save();});
  get('ag-view').addEventListener('change',event=>{state.view=event.target.value;updateCohort();save();});
  for(const [id,direction]of [['ag-prev',-1],['ag-next',1]])get(id).addEventListener('click',()=>{const i=ordered.findIndex(r=>r.id===state.id);if(ordered[i+direction])choose(ordered[i+direction].id);});
  /* KINETIC_CODE */
  const observer=new ResizeObserver(()=>{if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;drawPlot();drawPortrait();});});observer.observe(root.querySelector('.ag-plot'));observer.observe(portrait);
  window.addEventListener('openai:set_globals',event=>{restore(event.detail?.globals?.widgetState);updateCohort();});
  updateCohort();
})();
