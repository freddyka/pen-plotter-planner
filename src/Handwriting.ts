export type Point=[number,number];
export type Glyph=Point[][];
export type Samples=Map<string,Glyph[]>;

// Single-line alphabet for letters that have no handwriting sample yet.
// Two digits encode an anchor on a 10 × 10 grid, | lifts the pen.
const examples:Record<string,string>={
  A:"174177|2565",B:"17114162634414|4465664717",C:"6241211216274766",
  D:"1711416274664717",E:"61111767|1454",F:"611117|1454",G:"62412112262747666545",
  H:"1117|6167|1464",I:"1151|3137|1757",J:"216166472716",K:"1117|61155667",
  L:"111767",M:"1711447177",N:"17116761",O:"4112162767656241",P:"17115162635414",
  Q:"4112162767656241|5568",R:"17115162635414|3467",S:"62412112235466472716",
  T:"1171|4147",U:"111627476661",V:"113761",W:"1127446771",X:"1167|6117",Y:"113461|3437",Z:"11611767",
  a:"6443231416274756545367",b:"1117|165364664717",c:"5343231416274756",
  d:"6143231416274756626167",e:"155453331416274756",f:"52312228|1353",g:"634323141627475653582918",
  h:"1117|1524435457",i:"232627|2121",j:"33381909|3131",k:"1117|53155667",
  l:"212637",m:"1317 152433444745637477",n:"13171524435457",o:"332314162747565433",
  p:"131915345364664717",q:"53432314162747565359",r:"131715244354",s:"534323142556472717",
  t:"22263746|1353",u:"13162747565357",v:"133753",w:"1327446773",x:"1357|5317",y:"131627475653582918",
  z:"13531757","ß":"191221415243546647",
  0:"31121416274756545131",1:"133137|1757",2:"1221415253161757",3:"1221415253344556472716",
  4:"411565|4347",5:"511114435456472716",6:"51312216274756543315",7:"115127|2454",8:"33231221415243331527475643",
  9:"554627151231515628",
  ".":"2727",",":"2718",":":"2323|2727",";":"2323|2718","?":"12214152533435|3737","!":"2125|2727",
  "'":"2123",'"':"1113|3133","-":"1454","+":"1454|3236","=":"1353|1555","/":"5117",
  "(":"41132447",")":"11234417","&":"67542412214142332617476573","_":"1757",
  "#":"2127|5157|0363|0565","%":"6117|1121221211|5666675756","@":"6543332436475357677672612112163787",
};
for(const [base,umlaut] of [["a","ä"],["o","ö"],["u","ü"],["A","Ä"],["O","Ö"],["U","Ü"]]){
  examples[umlaut]=examples[base]+(base<"a"?"|2020|5050":"|2121|5151");
}
export const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜabcdefghijklmnopqrstuvwxyzäöüß0123456789.,!?-+&/:;()=%#@\"'_";

function smooth(points:Point[]):Point[]{
  if(points.length<=2)return points;
  const output:Point[]=[points[0]];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i];
    output.push([.72*x+.28*u,.72*y+.28*v],[.28*x+.72*u,.28*y+.72*v]);
  }
  output.push(points[points.length-1]);
  return output;
}

function example(char:string):Glyph{
  const outline=examples[char];
  if(!outline)return [];
  return outline.split("|").map(stroke=>{
    const anchors=stroke.replaceAll(" ","").match(/\d\d/g)!.map((pair):Point=>[10*Number(pair[0]),8+10*Number(pair[1])]);
    if("aäbcdeéfghjlmnöopqrsßtuüyBCDGJOPQRSUÜÖ0235689?()&@".includes(char))return smooth(smooth(anchors));
    return anchors;
  });
}

function randomSequence(seed:number){
  let x=seed+371;
  return ()=>{
    x=(Math.imul(x,1664525)+1013904223)>>>0;
    return x/4294967296-.5;
  };
}

export function previewPath(ink:Glyph){
  return ink.map(stroke=>"M"+stroke.map(([x,y])=>x.toFixed(2)+" "+y.toFixed(2)).join("L")).join("");
}

export function lettersIn(text:string){
  return [...new Set([...text.normalize("NFC")].filter(c=>c.trim()))];
}

// Preserve the baseline, vary the slant and choose consecutive samples in turn.
export function write(text:string,samples:Samples,seed:number){
  const random=randomSequence(seed),usage=new Map<string,number>(),absent=new Set<string>();
  const lines:{ink:Glyph;width:number}[]=[{ink:[],width:0}];
  let line=lines[0],personal=0,count=0;
  const content=[...text.normalize("NFC")].slice(0,100);
  const maxWidth=Math.max(625,Math.sqrt(content.length)*102);
  for(const char of content){
    if(char==="\n"){
      lines.push(line={ink:[],width:0});
      continue;
    }
    if(!char.trim()){line.width+=40;continue}
    const options=samples.get(char);
    const index=usage.get(char)??seed;
    const custom=options?.length;
    const glyph=custom?options[index%options.length]:example(char);
    usage.set(char,index+1);
    count++;
    if(custom)personal++;
    if(!glyph.length){absent.add(char);line.width+=38;continue}
    const xs=glyph.flat().map(p=>p[0]);
    const left=Math.min(...xs);
    const width=(Math.max(...xs)-left)*1.02;
    if(line.width+width>maxWidth&&line.width>0)lines.push(line={ink:[],width:0});
    const shear=(custom?0:.115)+random()*.11;
    const stretch=1+random()*.075,shift=random()*4.1;
    const advance=Math.max(11,width)+14+random()*5;
    for(const stroke of glyph){
      if(!stroke.length)continue;
      const shape=stroke.map(([x,y]):Point=>[line.width+x-left+(78-y)*shear,78+(y-78)*stretch+shift]);
      if(shape.length===1||shape.every(([x,y])=>x===shape[0][0]&&y===shape[0][1])){
        shape.push([shape[0][0]+1.5,shape[0][1]+.5]);
      }
      line.ink.push(custom?smooth(shape):shape);
    }
    line.width+=advance;
  }
  const scale=Math.min(.29,176/Math.max(1,...lines.map(l=>l.width)),120/(lines.length*113));
  const top=(148-lines.length*113*scale)/2;
  const ink:Glyph=[];
  lines.forEach(({ink:row,width},i)=>{
    const start=(210-width*scale)/2;
    for(const stroke of row)ink.push(stroke.map(([x,y])=>[start+scale*x,top+(i*113+y)*scale]));
  });
  return {ink,personal,count,missing:[...absent]};
}

export function curve(turns:number):Glyph{
  return [Array.from({length:1201},(_,i):Point=>{
    const angle=Math.PI*2*i/1200;
    return [105+86*Math.sin(turns*angle),74+56*Math.sin((turns+1)*angle+.75)];
  })];
}

// Each pen-up trip contributes to time and carriage position but never to the exported lines.
export function plan(ink:Glyph){
  let x=11,y=11,length=0,drawn=0;
  let path="";
  const steps=[{x,y,at:0,offset:0,up:true}];
  for(const stroke of ink){
    stroke.forEach(([u,v],i)=>{
      const distance=Math.hypot(u-x,v-y);
      if(distance<.00001&&i>0)return;
      x=u;y=v;length+=distance;
      if(i>0)drawn+=distance;
      path+=(i===0?"M":"L")+x.toFixed(2)+" "+y.toFixed(2);
      steps.push({x,y,at:length,offset:path.length,up:i===0});
    });
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="148mm" viewBox="0 0 210 148"><path d="'+path+'" stroke="#123b64" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width=".62"/></svg>';
  return {steps,path,svg,length,drawn};
}

export function positionAt(plot:ReturnType<typeof plan>,fraction:number){
  const {steps,length,path}=plot;
  const at=fraction*length;
  let left=0,right=steps.length-1;
  while(left+1<right){
    const mid=(left+right)>>1;
    if(steps[mid].at<at)left=mid;
    else right=mid;
  }
  const a=steps[left],b=steps[right];
  const t=(at-a.at)/(b.at-a.at||1);
  const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
  const stroke=path.slice(0,a.offset)+(b.up?"":"L"+x.toFixed(2)+" "+y.toFixed(2));
  return {x,y,up:b.up,stroke};
}
