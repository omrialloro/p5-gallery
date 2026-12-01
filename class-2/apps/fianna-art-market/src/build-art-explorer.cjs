const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=JSON.parse(fs.readFileSync(path.join(__dirname,'artworks-raw.json'),'utf8').replace(/^\uFEFF/,''));
function money(value){const m=value.match(/^\$([\d,.]+)([KMB]?)$/i);if(!m)throw Error('Unparsed price: '+value);return Number(m[1].replace(/,/g,''))*({K:1e3,M:1e6,B:1e9}[m[2].toUpperCase()]||1);}
const counters=new Map(),groups=new Map(),headers=[];
source.forEach(row=>{
 const sourceRow=(counters.get(row.source_file)||1)+1;counters.set(row.source_file,sourceRow);
 if(row.title==='title'&&row.artist==='artist'){headers.push({file:row.source_file,row:sourceRow});return;}
 if(!row.url.startsWith('https://'))throw Error('Invalid record URL');
 const group=groups.get(row.url)||[];group.push({...row,source_row:sourceRow});groups.set(row.url,group);
});
const records=[...groups.values()].map((group,i)=>{
 const row=group[0],image=group.find(r=>r.image_url)?.image_url||'';
 for(const key of ['title','artist','description','purchase_price','sale_price','gross_appreciation_multiplier','gross_appreciation_period'])if(group.some(r=>r[key]!==row[key]))throw Error('Conflicting duplicate: '+key+' '+row.url);
 const period=row.gross_appreciation_period.match(/^(\d+) years$/),under=row.gross_appreciation_period==='less than a year';
 if(!period&&!under)throw Error('Unparsed period');
 const multiple=Number(row.gross_appreciation_multiplier.replace(/,/g,'').replace(/x$/i,''));if(!Number.isFinite(multiple)||multiple<=0)throw Error('Invalid multiplier');
 return {id:i,...Object.fromEntries(Object.entries(row).filter(([k])=>!['source_file','source_row'].includes(k))),has_image:!!image,image_url:image,artist_name:row.artist.replace(/\s*\(b\..*$/,''),purchase_value:money(row.purchase_price),sale_value:money(row.sale_price),multiple_value:multiple,period_years:period?Number(period[1]):null,under_year:under,sources:group.map(r=>({file:r.source_file,row:r.source_row,has_image:r.has_image==='True',image_url:r.image_url}))};
});
const data={records,meta:{input_rows:source.length,excluded_headers:headers,duplicate_rows:source.length-headers.length-records.length,artists:[...new Set(records.map(r=>r.artist_name))],image_urls:records.filter(r=>r.image_url).length,files:[...counters.keys()]}};
const packed=structuredClone(data);
packed.meta.url_prefix='https://www.masterworks.com/research/artist/';
packed.meta.image_prefix='https://static.masterworks.io/resize/800/masterworks-research/public-research/price_database/';
const compact=(value,prefix)=>value.startsWith(prefix)?value.slice(prefix.length):value;
for(const row of packed.records){row.url=compact(row.url,packed.meta.url_prefix);row.image_url=compact(row.image_url,packed.meta.image_prefix);for(const source of row.sources){source.file=packed.meta.files.indexOf(source.file);source.image_url=compact(source.image_url,packed.meta.image_prefix);}}
const restored=structuredClone(packed);
for(const row of restored.records){for(const key of ['url','image_url'])if(row[key]&&!row[key].startsWith('https://'))row[key]=(key==='url'?restored.meta.url_prefix:restored.meta.image_prefix)+row[key];for(const source of row.sources){source.file=restored.meta.files[source.file];if(source.image_url&&!source.image_url.startsWith('https://'))source.image_url=restored.meta.image_prefix+source.image_url;}}
if(JSON.stringify(restored.records)!==JSON.stringify(data.records))throw Error('Source data round-trip differs');
const dataJSON=JSON.stringify(packed).replace(/</g,'\\u003c');
const template=fs.readFileSync(path.join(__dirname,'art-artist-stage-template.html'),'utf8');
const script=fs.readFileSync(path.join(__dirname,'art-explorer-app.js'),'utf8').replace('/* KINETIC_CODE */',()=>fs.readFileSync(path.join(__dirname,'art-kinetic.js'),'utf8'));new vm.Script(script);
const fragment=template.replace('<!-- ART_DATA -->',()=>'<script type="application/json" id="ag-data">'+dataJSON+'</script>').replace('/* ART_SCRIPT */',()=>script);
if(Buffer.byteLength(fragment)>1e6)throw Error('Inline visualization exceeds 1 MB');
if(/<!doctype|<html[\s>]|<body[\s>]/i.test(fragment))throw Error('Expected fragment');
fs.writeFileSync(path.join(__dirname,'art-price-gallery.html'),fragment);
fs.writeFileSync(path.join(__dirname,'art-clean.json'),JSON.stringify(data));
const network=fs.readFileSync(path.join(__dirname,'art-value-network.html'),'utf8');
const exhibition=fs.readFileSync(path.join(__dirname,'art-exhibition-template.html'),'utf8').replace('<!-- DATA_GALLERY -->',()=>fragment).replace('<!-- SYSTEM_NETWORK -->',()=>network);
for(const script of exhibition.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
if(Buffer.byteLength(exhibition)>1e6)throw Error('Exhibition exceeds 1 MB');
fs.writeFileSync(path.join(__dirname,'art-market-exhibition.html'),exhibition);
fs.writeFileSync(path.join(__dirname,'art-market-in-motion.html'),exhibition);
fs.writeFileSync(path.join(__dirname,'art-artist-stage.html'),exhibition);
const median=a=>{const b=a.slice().sort((a,b)=>a-b),mid=Math.floor(b.length/2);return b.length%2?b[mid]:(b[mid-1]+b[mid])/2;};
console.log(JSON.stringify({records:records.length,artists:data.meta.artists.length,images:data.meta.image_urls,raw:data.meta.input_rows,duplicateRows:data.meta.duplicate_rows,excludedHeaders:headers.length,periodsUnderOneYear:records.filter(r=>r.under_year).length,medianSale:median(records.map(r=>r.sale_value)),medianMultiple:median(records.map(r=>r.multiple_value)),bytes:Buffer.byteLength(exhibition),allFieldsPreserved:true}));
