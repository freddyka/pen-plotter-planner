import {useEffect,useMemo,useRef,useState,type PointerEvent} from "react";
import {curve,lettersIn,plan,positionAt,previewPath,write,type Glyph,type Point,type Samples} from "./Handwriting";
import {scan,sheet} from "./HandwritingSheet";
import s from "./PenLab.module.css";

const parts=[
  ["2 Schrittmotoren","2 stepper motors",28,"NEMA 17","https://www.adafruit.com/product/324"],
  ["2 Motortreiber und Steuerplatine","2 motor drivers and a controller",19,"A4988","https://www.pololu.com/product/1182"],
  ["Führungen und Schlitten","Rails and carriages",38,"drylin T","https://www.igus.com/drylin/t-carriages"],
  ["Zahnriemen und Rollen","Belts and pulleys",15,"GT2","https://www.adafruit.com/product/1184"],
  ["Servo und Stifthalter","Servo and pen holder",9,"SG92R","https://www.adafruit.com/product/169"],
  ["Rahmen und Schrauben","Frame and fasteners",23,"20 × 20 mm","https://www.adafruit.com/product/1221"],
  ["Netzteil und Kabel","Power supply and wiring",18,"12 V","https://www.adafruit.com/product/352"],
  ["Filament für Halterungen","Filament for brackets",6,"PETG","https://prusament.com/materials/prusament-petg/"]
] as const;

function Sketch({index}:{index:number}){
  const silver="#b8dbec",blue="#163751",orange="#ff8d4a",white="#f9f8ee";
  return <svg viewBox="0 0 56 48" aria-hidden="true" fill={blue} stroke={silver} strokeWidth="1.5" strokeLinejoin="round">
    {[
      <g key="motor"><path d="M7 12L19 5H48V34L36 42H7Z"/><path d="M7 12H36V42M36 12L48 5M40 11V39M45 8V36"/>
        <circle cx="21" cy="27" r="10" fill={silver}/><path d="M20 24L12 29V34L17 35L25 29V25Z" fill={orange} stroke={blue}/>
        {[[11,16],[32,16],[32,38],[11,38]].map(([x,y])=><circle key={x+y*50} cx={x} cy={y} r={1.4} fill={white}/>)}</g>,
      <g key="driver"><path d="M5 10H51V37H5Z" fill="#326c82"/><rect x="17" y="16" width="17" height="15" rx="1"/><circle cx="43" cy="24" r="4" fill={orange}/>
        {[10,16,22,28,34,40,46].map(x=><path key={x} d={"M"+x+" 6v8m0 19v9"} stroke={white} strokeWidth="2.6"/>)}</g>,
      <g key="guide"><path d="M3 32L47 10L53 14V20L9 42L3 38Z"/><path d="M3 32L9 36L53 14M9 36V42"/>
        <path d="M13 18L32 9L46 17V26L27 36L13 28Z" fill={orange}/><path d="M13 18L27 26L46 17M27 26V36" stroke={blue}/></g>,
      <g key="belt"><rect x="4" y="12" width="48" height="24" rx="12"/>{[16,40].map(x=><g key={x}>
        <circle cx={x} cy="24" r="9" strokeDasharray="3 2" strokeWidth="3" stroke={orange}/><circle cx={x} cy="24" r="3" fill={silver}/></g>)}</g>,
      <g key="servo"><path d="M12 17H44V40H12ZM6 20H50V23H6Z" fill="#337ab1"/><path d="M15 17V12H29V17ZM26 40L30 44H50" stroke={orange}/>
        <path d="M9 8L40 5L42 9L9 12Z" fill={white}/><circle cx="21" cy="9" r="2" fill={blue}/></g>,
      <g key="frame"><path d="M5 16L26 5H49V29L28 41H5Z"/><path d="M5 16H28V41M28 16L49 5M28 27L49 16M16 16L37 5M5 28H28M16 16V41"/>
        <circle cx="16" cy="28" r="6" fill={blue}/><circle cx="16" cy="28" r="2" fill={orange}/></g>,
      <g key="power"><rect x="12" y="7" width="27" height="30" rx="3"/><path d="M12 21H6V14H2M39 31H45Q51 31 51 37T44 43H30" fill="none"/>
        <path d="M20 13H31M20 17H31M20 21H31"/><path d="M20 28H30" stroke={orange}/></g>,
      <g key="reel"><ellipse cx="34" cy="24" rx="14" ry="19"/><path d="M21 9H35C49 11 49 37 35 39H21Z" fill={orange}/>
        <path d="M25 10Q41 24 25 38M31 10Q47 24 31 38" stroke={blue} fill="none"/>
        <ellipse cx="20" cy="24" rx="14" ry="19"/><ellipse cx="20" cy="24" rx="6" ry="8" fill={orange}/></g>
    ][index]}
  </svg>;
}

function Budget({de}:{de:boolean}){
  const [values,setValues]=useState(parts.map(part=>String(part[2])));
  const total=values.reduce((sum,value)=>sum+Number(value),0);
  return <section className={s.budget}>
    <div>
      <h2>{de?"Was kostet der Aufbau?":"What will it cost?"}</h2>
      <p>{de?"Anfang Januar will ich mit dem Bau anfangen. Die Links zeigen mögliche Bauteile. Die Beträge sind meine Schätzungen pro Position.":"I plan to start building in early January. The links show parts I’m considering. Each figure is my estimate for the whole line."}</p>
      <button type="button" onClick={()=>setValues(parts.map(part=>String(part[2])))}>
        {de?"Schätzwerte zurücksetzen":"Reset estimates"}
      </button>
    </div>
    <div>
      {parts.map((part,index)=><div className={s.item} key={part[1]}>
        <a target="_blank" rel="noreferrer" href={part[4]}>
          <Sketch index={index}/><span>{part[de?0:1]}<small>{part[3]} ↗</small></span>
        </a>
        <input aria-label={part[de?0:1]+" (€)"} value={values[index]} inputMode="numeric"
          onChange={event=>{
            const price=event.currentTarget.value;
            if(/^\d{0,4}$/.test(price))setValues(values.map((v,i)=>i===index?price:v));
          }}/>
        <span>€</span>
      </div>)}
      <div className={s.total}>{de?"Planbudget":"Estimated total"}<output>{total} €</output></div>
    </div>
  </section>;
}

function download(name:string,svg:string){
  const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;
  link.download=name;
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),2000);
}

type PadProps={
  de:boolean;letter:string;variants:Glyph[];
  save:(list:Glyph[])=>void;
};

function Pad({de,letter,variants,save}:PadProps){
  const [ink,setInk]=useState<Glyph>([]);
  const pointer=useRef<number|null>(null);
  function draw(event:PointerEvent<SVGSVGElement>,start=false){
    if(pointer.current!==event.pointerId)return;
    const rect=event.currentTarget.getBoundingClientRect();
    const clamp=(n:number)=>Math.max(1,Math.min(99,100*n));
    const point:Point=[clamp((event.clientX-rect.x)/rect.width),clamp((event.clientY-rect.y)/rect.height)];
    setInk(previous=>{
      if(start)return previous.length<16?[...previous,[point]]:previous;
      const line=previous.at(-1),end=line?.at(-1);
      if(!line||!end||line.length>=200||Math.hypot(end[0]-point[0],end[1]-point[1])<1.6)return previous;
      return [...previous.slice(0,-1),[...line,point]];
    });
  }
  return <div className={s.pad}>
    <svg viewBox="0 0 100 100" role="img"
      aria-label={de?"Hier "+letter+" schreiben":"Write "+letter+" here"}
      onPointerDown={event=>{
        if(!event.isPrimary||event.button!==0||ink.length>=16)return;
        pointer.current=event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        draw(event,true);
      }}
      onPointerMove={event=>draw(event)} onLostPointerCapture={()=>{pointer.current=null}}>
      <path d="M0 18H100M0 48H100" stroke="#90b0ca" strokeWidth=".5" strokeDasharray="3 2"/>
      <path d="M0 78H100" stroke="#7899b5" strokeWidth=".7"/>
      {!ink.length&&<text x="50" y="78" textAnchor="middle" fill="#c6d4db" fontSize="80" fontFamily="Georgia,serif">{letter}</text>}
      {ink.map((line,i)=>line.length===1?<circle key={i} cx={line[0][0]} cy={line[0][1]} r="1.1" fill="#183c60"/>:
        <path key={i} d={previewPath([line])} fill="none" stroke="#183c60" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>)}
    </svg>
    <div>
      <strong>{de?"Muster für „"+letter+"“":"Samples for “"+letter+"”"}</strong>
      <div className={s.samples}>
        {variants.map((sample,i)=><button type="button" key={i}
          title={de?"Muster entfernen":"Remove sample"} aria-label={(de?"Muster entfernen ":"Remove sample ")+letter+" "+(i+1)}
          onClick={()=>save(variants.filter((_,idx)=>idx!==i))}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d={previewPath(sample.map(line=>line.length===1?[line[0],[line[0][0]+1,line[0][1]]]:line))}
              stroke="currentColor" fill="none" strokeWidth="5" strokeLinecap="round"/>
          </svg><span aria-hidden="true">×</span>
        </button>)}
      </div>
      {variants.length<4?<button className={s.primary} type="button" disabled={!ink.length} onClick={()=>{
        save([...variants,ink]);setInk([]);
      }}>{de?"Übernehmen":"Use sample"}</button>:<p>{de?"Zum Ersetzen ein Muster entfernen.":"Remove a sample to replace it."}</p>}
      <button type="button" disabled={!ink.length} onClick={()=>setInk(ink.slice(0,-1))}>
        {de?"Strich zurück":"Undo stroke"}
      </button>
    </div>
  </div>;
}

function Drawing({ink,de,reduce}:{ink:Glyph;de:boolean;reduce:boolean}){
  const plot=useMemo(()=>plan(ink),[ink]);
  const [speed,setSpeed]=useState(75);
  const [position,setPosition]=useState(1);
  const [playing,setPlaying]=useState(false);
  const active=playing&&position<1&&!reduce;
  useEffect(()=>{
    setPosition(1);setPlaying(false);
  },[plot]);
  useEffect(()=>{
    if(!active||!plot.length)return;
    let last=performance.now(),frame=0;
    function tick(now:number){
      if(now-last>30){
        const dt=Math.min(.1,(now-last)/1000);
        setPosition(value=>Math.min(1,value+speed*dt/plot.length));
        last=now;
      }
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[active,speed,plot]);
  const {x,y,up,stroke}=positionAt(plot,position);
  return <div className={s.paper}>
    <svg viewBox="-12 -9 234 166" role="img" aria-label={de?"Stiftposition auf dem Papier":"Pen position on paper"}>
      <rect width="210" height="148" fill="#faf8ef"/>
      <path d="M5 10V5H10M200 5H205V10M5 138V143H10M200 143H205V138" fill="none" stroke="#aac0cf" strokeWidth=".44"/>
      <g fill="none" strokeWidth=".85" strokeLinecap="round" strokeLinejoin="round">
        {position<1&&<path d={plot.path} stroke="#c3d1d9"/>}
        <path d={stroke} stroke="#133d68"/>
      </g>
      <path d="M-6 0V148M216 0V148" stroke="#6c8ca4" strokeWidth="5"/>
      <path d="M-6 0V148M216 0V148" stroke="#c6d9df" strokeWidth="2"/>
      <g transform={"translate(0 "+(position>=1?7:y)+")"}>
        <path d="M-9-5H219" stroke="#142d47" strokeWidth="6"/>
        <path d="M-6-6H216" stroke="#a2bccd" strokeWidth="1.5"/>
        <g transform={"translate("+(position>=1?9:x)+" 0)"}>
          <rect x="-5" y="-10" width="10" height="10" fill="#ff702a"/>
          <path d={up||position>=1?"M0 -9V-2":"M0 -9V0"} stroke="#172c3c" strokeWidth="3"/>
          <circle cy={up||position>=1?-2:0} r="1.4" fill="#faf8ef"/>
        </g>
      </g>
    </svg>
    <div className={s.transport}>
      {!reduce&&<button type="button" className={s.primary} disabled={!plot.drawn} onClick={()=>{
        if(position>=1)setPosition(0);
        setPlaying(!active);
      }}>{active?"Pause":(position>0&&position<1?de?"Weiter":"Resume":de?"Zeichnen":"Draw")}</button>}
      <input type="range" aria-label={de?"Stiftposition":"Pen position"} min="0" max="1000" value={Math.round(1000*position)}
        onChange={event=>{setPlaying(false);setPosition(event.currentTarget.valueAsNumber/1000)}}/>
      <button type="button" disabled={!plot.drawn} onClick={()=>download("plot-a5.svg",plot.svg)}>
        {de?"SVG speichern":"Save SVG"}
      </button>
    </div>
    <label className={s.setting}>{de?"Vorschub":"Feed rate"}<input type="range" min="20" max="150" step="5" value={speed} onChange={event=>setSpeed(event.currentTarget.valueAsNumber)}/><output>{speed} mm/s</output></label>
    <div className={s.measures}>
      <span>A5 · {Math.round(plot.length)} mm · ≈ {Math.round(plot.length/speed)} s</span>
      <span>X {(position>=1?9:x).toFixed(1)} · Y {(position>=1?7:y).toFixed(1)} mm</span>
    </div>
  </div>;
}

export default function PenLab({lang="en",reduce=false}:{lang?:string;reduce?:boolean}){
  const de=lang==="de";
  const [hand,setHand]=useState(true);
  const [turns,setTurns]=useState(3);
  const [text,setText]=useState(de?"Hallo Welt!":"Hello world!");
  const [selected,setSelected]=useState("H");
  const [samples,setSamples]=useState<Samples>(()=>new Map());
  const [seed,setSeed]=useState(0);
  const [status,setStatus]=useState("");
  const input=useRef<HTMLInputElement>(null);
  const [scanning,setScanning]=useState(false);
  const unique=lettersIn(text);
  const letter=unique.includes(selected)?selected:unique[0];
  const content=useMemo(()=>write(text,samples,seed),[text,samples,seed]);
  const wave=useMemo(()=>curve(turns),[turns]);

  async function importPaper(file:File){
    setScanning(true);
    setStatus(de?"Raster wird gelesen …":"Reading the sheet…");
    try{
      const data=await scan(file);
      setSamples(old=>{
        const next=new Map(old);
        for(const [letter,variant] of data){
          const saved=old.get(letter)??[];
          if(saved.length<4)next.set(letter,[...saved,variant]);
        }
        return next;
      });
      setStatus(de?data.size+" Zeichen erkannt. Pro Zeichen bleiben bis zu vier Muster.":data.size+" characters detected. Up to four samples per character.");
    }catch{
      setStatus(de?"Das Raster war nicht lesbar. Bitte ein helles Hochformat mit allen vier Eckmarken wählen.":"Couldn’t read this sheet. Choose a well-lit portrait photo with all four corner marks.");
    }finally{setScanning(false)}
  }

  return <div dir="ltr" lang={de?"de":"en"} className={s.lab}>
    <h2>{de?"Vom Schriftzug zum Stiftweg":"From handwriting to a pen path"}</h2>
    <p>{de?"Wähle einen Buchstaben und schreib ihn ins Feld. Die Software wechselt zwischen deinen Mustern und ergänzt fehlende Zeichen aus meinem Beispielalphabet. Den Pfad soll später der Plotter zeichnen.":"Pick a letter and draw it in the box. The preview alternates between your samples and fills in missing letters from my example alphabet. I plan to build a plotter to trace the path on paper."}</p>
    <section className={s.planner}>
      <div className={s.editor}>
        <div className={s.tabs}>
          <button type="button" aria-pressed={hand} onClick={()=>setHand(true)}>{de?"Handschrift":"Handwriting"}</button>
          <button type="button" aria-pressed={!hand} onClick={()=>setHand(false)}>{de?"XY-Kurve":"XY curve"}</button>
        </div>
        {hand?<div>
          <textarea maxLength={100} spellCheck={false} rows={2} value={text}
            placeholder={de?"Neuer Text":"New text"} aria-label={de?"Text für den Plotter":"Text for the plotter"}
            onChange={event=>setText(event.currentTarget.value.split("\n").slice(0,5).join("\n"))}/>
          <div className={s.letters}>
            {unique.map(c=><button type="button" key={c} aria-pressed={letter===c} onClick={()=>setSelected(c)}
              title={c+" · "+(samples.get(c)?.length??0)}>{c}{samples.has(c)&&<small>{samples.get(c)?.length}</small>}</button>)}
          </div>
          {letter&&<Pad key={letter} de={de} letter={letter} variants={samples.get(letter)??[]}
            save={list=>setSamples(old=>{
              const next=new Map(old);
              if(list.length)next.set(letter,list);
              else next.delete(letter);
              return next;
            })}/>}
          <div className={s.sampleInfo}>
            <span>{content.personal}/{content.count} {de?"aus deiner Hand":"from your samples"}</span>
            <button type="button" onClick={()=>setSeed(seed+1)} disabled={!content.count}>{de?"Neu mischen":"Shuffle"}</button>
          </div>
          {content.missing.length>0&&<p role="status">{de?"Muster fehlt für ":"Missing sample for "}{content.missing.join(" ")}</p>}
        </div>:<>
          <p>{de?"Ein Motor schiebt den Stift seitwärts, der andere bewegt die Querachse. Verschiedene Taktverhältnisse ergeben unterschiedliche Kurven.":"One motor moves the pen sideways. The other moves the crossbar. Change the ratio of their cycles to change the curve."}</p>
          <label className={s.setting}>{de?"Takt X zu Y":"X to Y cycles"}<input type="range" min="1" max="7" value={turns} onChange={event=>setTurns(event.currentTarget.valueAsNumber)}/><output>{turns} ∶ {turns+1}</output></label>
        </>}
      </div>
      <Drawing ink={hand?content.ink:wave} de={de} reduce={reduce}/>
    </section>
    {hand&&<details className={s.import}>
      <summary>{de?"Schriftproben vom Papier übernehmen":"Import handwriting from paper"}</summary>
      <p>{de?"Druck das A4-Raster aus und fülle die gewünschten Felder in Schwarz aus. Fotografiere das Blatt hochkant mit allen vier Eckmarken. Aus der Mitte der Striche entsteht der Stiftweg.":"Print the A4 sheet and fill in any letters in black. Photograph the page upright with all four corner marks. The pen follows the centre line of each stroke."}</p>
      <div className={s.importActions}>
        <button type="button" onClick={()=>download("alphabet-a4.svg",sheet(de))}>{de?"A4-Vorlage speichern":"Save A4 sheet"}</button>
        <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{
          const file=event.currentTarget.files?.[0];
          event.currentTarget.value="";
          if(file)void importPaper(file);
        }}/>
        <button type="button" className={s.primary} disabled={scanning} onClick={()=>input.current?.click()}>{de?"Foto auswählen":"Choose photo"}</button>
        {samples.size>0&&<button type="button" disabled={scanning} onClick={()=>{setSamples(new Map());setStatus("")}}>{de?"Alle Muster entfernen":"Remove all samples"}</button>}
      </div>
      <p role="status">{status}</p>
      <small>{de?"JPG, PNG oder WebP bis 12 MB. Das Foto bleibt auf deinem Gerät. Beim Neuladen verschwinden alle Muster.":"JPG, PNG or WebP up to 12 MB. Your photo stays on this device. Reloading clears all samples."}</small>
    </details>}
    <Budget de={de}/>
    <section className={s.ideas}>
      <h2>{de?"Was ich testen will":"What I want to test"}</h2>
      <p>{de?"Zuerst will ich prüfen, ob der Stift einen Kreis sauber schließt. Später könnte eine Kamera die Ecken des Papiers erkennen und den Pfad an ein schief liegendes Blatt anpassen. Mit Positionssensoren könnte ich außerdem testen, ob ein PID-Regler die Abweichung vom Pfad verringert.":"First I’ll check whether a drawn circle closes cleanly. Later, a camera could detect the paper corners and rotate the path to match a skewed sheet. With position sensors I could test whether a PID controller reduces tracking errors."}</p>
    </section>
  </div>;
}
