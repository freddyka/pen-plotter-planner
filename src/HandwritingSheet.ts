import {alphabet,type Glyph,type Point} from "./Handwriting";

const corners:Point[]=[[10,10],[200,10],[200,287],[10,287]];
const cell=(i:number)=>[15+(i%9)*20,24+Math.floor(i/9)*25];

export function sheet(de:boolean){
  const marks=corners.map(([x,y])=>'<rect x="'+(x-3)+'" y="'+(y-3)+'" width="6" height="6"/>').join("");
  const letters=[...alphabet].map((c,i)=>{
    const [x,y]=cell(i);
    return '<g transform="translate('+x+' '+y+')"><text x="1.5" y="3.1" font-size="3.2">'+(c==="&"?"&amp;":c)+'</text>'+
      '<rect x="1.5" y="5" width="17" height="17" fill="none" stroke="#c4dfee" stroke-width=".2"/>'+
      '<path d="M1.5 18.26H18.5 M1.5 13.16H18.5" stroke="#c1dfeb" stroke-width=".17"/></g>';
  }).join("");
  return '<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297" font-family="sans-serif">'+
    '<rect width="210" height="297" fill="white"/>'+marks+
    '<text x="15" y="12" font-size="5" font-weight="bold">'+(de?"Handschrift":"Handwriting")+'</text>'+
    '<text x="15" y="18" font-size="3">'+(de?"Schwarz auf die untere Linie schreiben. Leere Felder bleiben frei. Alle vier Ecken mitfotografieren.":"Write in black on the lower line. Skip any letters you like. Include all four corner marks in the photo.")+'</text>'+
    letters+'</svg>';
}

// Find a compact dark square near each corner rather than assuming a perfectly cropped scan.
function locate(grey:Uint8Array,w:number,h:number):Point[]{
  const visited=new Uint8Array(grey.length),queue=new Int32Array(grey.length);
  const guesses:Point[]=[],scores=[0,0,0,0];
  const size=Math.min(w,h);
  for(let i=0;i<grey.length;i++){
    if(grey[i]>102||visited[i])continue;
    const x=i%w,y=Math.floor(i/w);
    if(Math.min(x,w-x)>w*.31||Math.min(y,h-y)>h*.26)continue;
    let left=x,top=y,right=x,bottom=y,count=1;
    queue[0]=i;visited[i]=1;
    for(let j=0;j<count;j++){
      const n=queue[j],u=n%w,v=Math.floor(n/w);
      left=Math.min(u,left);right=Math.max(u,right);
      top=Math.min(v,top);bottom=Math.max(v,bottom);
      for(const k of [n-1,n+1,n-w,n+w]){
        if(!visited[k]&&grey[k]<103){
          queue[count++]=k;visited[k]=1;
        }
      }
    }
    const a=right-left+1,b=bottom-top+1;
    if(Math.min(a,b)<size*.011||Math.max(a,b)>size*.065||Math.min(a/b,b/a)<.58||count<a*b*.54)continue;
    const cx=(left+right)/2,cy=(top+bottom)/2;
    const corner=cy<h/2?(cx<w/2?0:1):(cx>w/2?2:3);
    const score=count/(1+Math.min(cx,w-cx)/w+Math.min(cy,h-cy)/h);
    if(score>scores[corner]){scores[corner]=score;guesses[corner]=[cx,cy]}
  }
  if(scores.some(s=>!s)||Math.min(...scores)<.21*Math.max(...scores))throw Error("Registration marks");
  return guesses;
}

// Map the four paper marks to the photographed quadrilateral using a projective transform.
function transform([[x0,y0],[x1,y1],[x2,y2],[x3,y3]]:Point[]){
  const ax=x1-x2,bx=x3-x2,cx=x0-x1+x2-x3;
  const ay=y1-y2,by=y3-y2,cy=y0-y1+y2-y3;
  const determinant=ax*by-bx*ay;
  if(Math.abs(determinant)<1)throw Error("Perspective");
  const g=(cx*by-bx*cy)/determinant,h=(ax*cy-cx*ay)/determinant;
  return (x:number,y:number):Point=>{
    const u=(x-10)/190,v=(y-10)/277,k=1+u*g+v*h;
    return [
      Math.round((x0+(x1-x0+g*x1)*u+(x3-x0+h*x3)*v)/k),
      Math.round((y0+(y1-y0+g*y1)*u+(y3-y0+h*y3)*v)/k)
    ];
  };
}

const side=96;
const offsets=[-side,-side+1,1,side+1,side,side-1,-1,-side-1];

// Thin the ink to a one-pixel centreline, keeping endpoints and connected strokes.
function skeleton(bits:Uint8Array){
  for(let turn=0;turn<30;turn++){
    let changes=0;
    for(const pass of [0,1]){
      const remove:number[]=[];
      for(let i=side+1;i<bits.length-side-1;i++){
        if(!bits[i])continue;
        let count=0,runs=0;
        for(let k=0;k<8;k++){
          if(bits[i+offsets[k]]){
            count++;
            if(!bits[i+offsets[(k+1)%8]])runs++;
          }
        }
        if(count<2||count>6||runs!==1)continue;
        const north=bits[i-side],east=bits[i+1],south=bits[i+side],west=bits[i-1];
        if(pass?north*west*(south+east):east*south*(north+west))continue;
        remove.push(i);
      }
      for(const i of remove)bits[i]=0;
      changes+=remove.length;
    }
    if(!changes)break;
  }
}

function trace(bits:Uint8Array):Glyph{
  const edges=new Map<number,Set<number>>();
  for(let i=0;i<bits.length;i++)if(bits[i]){
    const links=new Set<number>();
    for(let k=0;k<8;k++){
      if(k%2&&(bits[i+offsets[k-1]]||bits[i+offsets[(k+1)%8]]))continue;
      if(bits[i+offsets[k]])links.add(i+offsets[k]);
    }
    edges.set(i,links);
  }
  const lines:Glyph=[];
  const point=(i:number):Point=>[(i%side+.5)*100/side,(Math.floor(i/side)+.5)*100/side];
  // Start at endpoints. At crossings, prefer continuing in the current direction.
  const order=[...edges.keys()].sort((a,b)=>edges.get(a)!.size-edges.get(b)!.size);
  for(const start of order){
    const first=edges.get(start)!;
    if(first.size===0){
      if(!offsets.some(dx=>bits[start+dx]))lines.push([point(start)]);
      continue;
    }
    while(first.size){
      let current=start,dx=0,dy=0;
      const stroke=[point(current)];
      for(;;){
        const choices=edges.get(current)!;
        if(!choices.size)break;
        const [x,y]=point(current);
        let next=0,best=-Infinity;
        for(const candidate of choices){
          const [u,v]=point(candidate);
          const score=(dx*(u-x)+dy*(v-y))/Math.hypot(u-x,v-y);
          if(score>best){best=score;next=candidate}
        }
        const [u,v]=point(next);
        dx=u-x;dy=v-y;
        choices.delete(next);edges.get(next)!.delete(current);
        current=next;stroke.push([u,v]);
      }
      if(stroke.length>2)lines.push(stroke.filter((_,idx)=>idx%3===0||idx===stroke.length-1));
    }
  }
  return lines;
}

export function readSheet(grey:Uint8Array,w:number,h:number){
  const map=transform(locate(grey,w,h));
  const result=new Map<string,Glyph>();
  [...alphabet].forEach((letter,index)=>{
    const [x,y]=cell(index);
    const pixels=new Uint8Array(side*side);
    let sum=0;
    for(let i=0;i<pixels.length;i++){
      const [u,v]=map(x+1.5+17*(i%side+.5)/side,y+5+17*(Math.floor(i/side)+.5)/side);
      pixels[i]=grey[v*w+u]??255;
      sum+=pixels[i];
    }
    const threshold=sum/pixels.length*.66;
    let ink=0;
    for(let i=0;i<pixels.length;i++){
      const u=i%side,v=Math.floor(i/side);
      pixels[i]=Number(u>=2&&v>=2&&u<side-2&&v<side-2&&pixels[i]<threshold);
      ink+=pixels[i];
    }
    if(ink<10||ink>pixels.length*.37)return;
    skeleton(pixels);
    const strokes=trace(pixels);
    if(strokes.length&&strokes.length<=18)result.set(letter,strokes);
  });
  if(!result.size)throw Error("No handwriting found");
  return result;
}

export async function scan(file:File){
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12*1024*1024)throw Error("Image type or size");
  const image=await createImageBitmap(file);
  try{
    if(image.width>image.height||image.width<460)throw Error("Use a portrait photo");
    const canvas=document.createElement("canvas");
    const scale=Math.min(1,2300/image.height);
    const w=canvas.width=Math.round(image.width*scale),h=canvas.height=Math.round(image.height*scale);
    const ctx=canvas.getContext("2d");
    if(!ctx)throw Error("Canvas unavailable");
    ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
    ctx.drawImage(image,0,0,w,h);
    const rgba=ctx.getImageData(0,0,w,h).data,grey=new Uint8Array(w*h);
    for(let i=0;i<grey.length;i++)grey[i]=(rgba[4*i]+2*rgba[4*i+1]+rgba[4*i+2])/4;
    return readSheet(grey,w,h);
  }finally{image.close()}
}
