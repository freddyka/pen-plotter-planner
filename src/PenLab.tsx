import {useEffect,useMemo,useState} from "react";
import s from "./PenLab.module.css";

const parts=[
  ["2 Schrittmotoren","2 stepper motors",28],
  ["2 Motortreiber und Steuerplatine","2 motor drivers and a controller",19],
  ["Führungen und Schlitten","Rails and carriages",38],
  ["Zahnriemen und Rollen","Belts and pulleys",15],
  ["Servo und Stifthalter","Servo and pen holder",9],
  ["Rahmen und Schrauben","Frame and fasteners",23],
  ["Netzteil und Kabel","Power supply and wiring",18],
  ["Filament für Halterungen","Filament for brackets",6]
] as const;

// Subdivide the curve and accumulate distance so the preview follows the pen at a steady feed.
function plan(turns:number){
  const points:{x:number;y:number;at:number}[]=[];
  let length=0;
  for(let i=0;i<=1200;i++){
    const angle=Math.PI*2*i/1200;
    const x=105+86*Math.sin(turns*angle);
    const y=74+56*Math.sin((turns+1)*angle+.75);
    if(i>0)length+=Math.hypot(x-points[i-1].x,y-points[i-1].y);
    points.push({x,y,at:length});
  }
  const path="M"+points.map(({x,y})=>x.toFixed(2)+" "+y.toFixed(2)).join("L");
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="148mm" viewBox="0 0 210 148"><path d="'+path+'" stroke="#123b64" fill="none" stroke-width=".5"/></svg>';
  return {length,path,url:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg),points};
}

function Budget({de}:{de:boolean}){
  const [values,setValues]=useState(parts.map(part=>String(part[2])));
  const total=values.reduce((sum,value)=>sum+Number(value),0);
  return <section className={s.budget}>
    <div>
      <h2>{de?"Was kostet der Aufbau?":"What will it cost?"}</h2>
      <p>{de?"Anfang Januar will ich mit dem Bau anfangen. Die Teile stehen noch nicht fest. Hier rechne ich mit groben Schätzungen pro Position.":"I plan to start building in early January. I’m still choosing the parts. Each line is a rough estimate for the whole item."}</p>
      <button type="button" onClick={()=>setValues(parts.map(part=>String(part[2])))}>
        {de?"Schätzwerte zurücksetzen":"Reset estimates"}
      </button>
    </div>
    <div>
      {parts.map((part,index)=><label key={part[1]}>
        <span>{part[de?0:1]}</span>
        <input aria-label={part[de?0:1]+" (€)"} value={values[index]} inputMode="numeric"
          onChange={event=>{
            const price=event.currentTarget.value;
            if(/^\d{0,4}$/.test(price))setValues(values.map((v,i)=>i===index?price:v));
          }}/>
        <span>€</span>
      </label>)}
      <div className={s.total}>{de?"Planbudget":"Estimated total"}<output>{total} €</output></div>
    </div>
  </section>;
}

export default function PenLab({lang="en",reduce=false}:{lang?:string;reduce?:boolean}){
  const de=lang==="de";
  const [turns,setTurns]=useState(3);
  const [speed,setSpeed]=useState(75);
  const [position,setPosition]=useState(1);
  const [playing,setPlaying]=useState(false);
  const plot=useMemo(()=>plan(turns),[turns]);

  const active=playing&&position<1&&!reduce;
  useEffect(()=>{
    if(!active)return;
    const timer=window.setInterval(()=>{
      setPosition(fraction=>Math.min(1,fraction+speed/(plot.length*30)));
    },1000/30);
    return ()=>window.clearInterval(timer);
  },[active,speed,plot]);
  const distance=plot.length*position;
  const index=Math.max(1,plot.points.findIndex(p=>p.at>=distance));
  const a=plot.points[index-1],b=plot.points[index];
  const fraction=(distance-a.at)/(b.at-a.at);
  const x=a.x+(b.x-a.x)*fraction,y=a.y+(b.y-a.y)*fraction;
  return <div dir="ltr" lang={de?"de":"en"} className={s.lab}>
    <section className={s.planner}>
      <div>
        <h2>{de?"Eine Linie, zwei Motoren":"One line, two motors"}</h2>
        <p>{de?"Ein Motor schiebt den Stift seitwärts, der andere bewegt die Querachse. Wenn beide im eigenen Takt hin und her fahren, entsteht diese Kurve.":"One motor moves the pen sideways. The other moves the crossbar. Give them different rhythms and they draw this curve."}</p>
        <div className={s.settings}>
          <label>{de?"Takt X zu Y":"X to Y cycles"}<input type="range" min="1" max="7" value={turns} onChange={event=>setTurns(event.currentTarget.valueAsNumber)}/><output>{turns} ∶ {turns+1}</output></label>
          <label>{de?"Vorschub":"Feed rate"}<input type="range" min="20" max="150" step="5" value={speed} onChange={event=>setSpeed(event.currentTarget.valueAsNumber)}/><output>{speed} mm/s</output></label>
        </div>
        <p className={s.length}>A5 · {Math.round(plot.length)} mm · ≈ {Math.round(plot.length/speed)} s</p>
        <div className={s.actions}>
          {!reduce&&<button type="button" onClick={()=>{
            if(position>=1)setPosition(0);
            setPlaying(!active);
          }}>{active?"Pause":(position>0&&position<1?de?"Weiterzeichnen":"Resume":de?"Zeichnen":"Draw")}</button>}
          <a download="plot-a5.svg" href={plot.url}>{de?"SVG speichern":"Save SVG"}</a>
        </div>
      </div>
      <div>
        <svg viewBox="-12 -9 234 166" role="img" aria-label={de?"Stiftposition auf dem Papier":"Pen position on paper"}>
          <rect width="210" height="148" fill="#faf8ef"/>
          <path d={plot.path} fill="none" stroke="#bfd1d9" strokeWidth=".65"/>
          <path d={plot.path} fill="none" stroke="#155689" pathLength="1" strokeDasharray={position+" 1"} strokeWidth=".95"/>
          <path d="M-6 0V148M216 0V148" stroke="#6c8ca4" strokeWidth="5"/>
          <path d="M-6 0V148M216 0V148" stroke="#c6d9df" strokeWidth="2"/>
          <g transform={"translate(0 "+y+")"}>
            <path d="M-9-5H219" stroke="#142d47" strokeWidth="6"/>
            <path d="M-6-6H216" stroke="#a2bccd" strokeWidth="1.5"/>
            <rect x={x-5} y="-12" width="10" height="10" fill="#ff702a"/>
            <path d={"M"+x+" -9V0"} stroke="#172c3c" strokeWidth="3"/>
            <circle cx={x} r="1.5" fill="#ff702a"/>
          </g>
        </svg>
        <label className={s.scrub}>
          <input type="range" aria-label={de?"Stiftposition":"Pen position"} min="0" max="1000" value={Math.round(1000*position)}
            onChange={event=>{setPlaying(false);setPosition(event.currentTarget.valueAsNumber/1000)}}/>
          <span>X {x.toFixed(1)} · Y {y.toFixed(1)} mm</span>
        </label>
      </div>
    </section>
    <Budget de={de}/>
    <section className={s.ideas}>
      <h2>{de?"Was ich testen will":"What I want to test"}</h2>
      <p>{de?"Zuerst will ich prüfen, ob der Stift einen Kreis sauber schließt. Später könnte eine Kamera die Ecken des Papiers erkennen und den Pfad an ein schief liegendes Blatt anpassen. Mit Positionssensoren könnte ich außerdem testen, ob ein PID-Regler die Abweichung vom Pfad verringert.":"First I’ll check whether a drawn circle closes cleanly. Later, a camera could detect the paper corners and rotate the path to match a skewed sheet. With position sensors I could test whether a PID controller reduces tracking errors."}</p>
    </section>
  </div>;
}
