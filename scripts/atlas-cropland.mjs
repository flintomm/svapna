// Run after npm run build. Pass the Natural Earth 50m admin 0 GeoJSON and OWID CSV paths.
// Data sources, usage terms and methodology in docs/atlas-review.md.
import fs from 'node:fs';
import vm from 'node:vm';
const d3 = {};
vm.runInNewContext(fs.readFileSync('public/globe-of-thought/d3.min.js','utf8'),{exports:d3,module:{exports:d3}});
const load=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const polygons=load(process.argv[2]).features.map(f=>{
 const geo=structuredClone(f.geometry);
 const shapes=geo.type==='Polygon'?[geo.coordinates]:geo.coordinates;
 for(const poly of shapes){
  if(d3.geoArea({type:'Polygon',coordinates:[poly[0]]})>2*Math.PI)for(const ring of poly)ring.reverse();
 }
 return {geo,code:f.properties.ADM0_A3,area:Math.round(d3.geoArea(geo)*6371**2*100),bounds:d3.geoBounds(geo)};
});
const data={},points={};
for(const r of d3.csvParse(fs.readFileSync(process.argv[3],'utf8'))){
 if(!/^[A-Z]{3}$/.test(r.Code)||+r.Year< -3000)continue;
 const series=data[r.Code]??={name:r.Entity,values:[]};
 series.values.push([+r.Year,Math.round(+r['Land use: Cropland'])])
}
for(const {lng,lat} of load('dist/data/map.json').records){
 const k=lng+','+lat;
 if(k in points)continue;
 const found=polygons.find(({geo,bounds:[[w,s],[e,n]]})=>lat>=s&&lat<=n&&(w>e||lng>=w&&lng<=e)&&d3.geoContains(geo,[lng,lat]));
 if(!found||!data[found.code])continue;
 points[k]=found.code;data[found.code].area=found.area;
}
for(const code in data)if(!data[code].area)delete data[code];
console.log(Object.keys(points).length,Object.keys(data).length,points['116.99,35.6'],points['41.5,30']);
fs.writeFileSync('public/atlas/crop.json',JSON.stringify({source:'HYDE 3.5 (2025), PBL via Our World in Data, CC BY-NC 4.0. Rounded hectares. Modern boundaries and area from Natural Earth 1:50m.',url:'https://ourworldindata.org/grapher/cropland-use-over-the-long-term',points,data}))
