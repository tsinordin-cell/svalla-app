/**
 * Skriptet som låtsas att webbläsaren är någon annanstans, bara för
 * förhandsvisningen. Körs före React, så att sidan får samma svar som på en
 * riktig telefon. Okänt läge ändrar ingenting.
 */
type Lage = {
  /** Svaret från Permissions API. Null: API:t saknas, som i äldre Safari. */
  svar?: 'granted' | 'denied' | 'prompt' | null
  pos?: [number, number]
  gpsFel?: boolean
  vantaMs?: number
  /** Väderanrop som ska misslyckas: alla, eller bara den simulerade positionens. */
  vaderfel?: boolean
}

const LAGEN: Record<string, Lage> = {
  sandhamn: { svar: 'granted', pos: [59.2889, 18.9167] },
  orust: { svar: 'granted', pos: [58.2167, 11.6833] },
  hav: { svar: 'granted', pos: [59.0, 20.2] },
  usa: { svar: 'granted', pos: [30.27, -97.74] },
  nekad: { svar: 'denied' },
  fraga: { svar: 'prompt', pos: [59.2889, 18.9167] },
  'gammal-safari': { svar: null, pos: [59.2889, 18.9167] },
  'gps-fel': { svar: 'granted', gpsFel: true },
  langsam: { svar: 'granted', pos: [59.2889, 18.9167], vantaMs: 4000 },
  vaderfel: { svar: 'prompt', vaderfel: true },
  'vaderfel-position': { svar: 'granted', pos: [59.2889, 18.9167], vaderfel: true },
}

export function simulera(namn: string, matt: boolean): string {
  const lage = Object.hasOwn(LAGEN, namn) ? LAGEN[namn] : null
  return `(function(){var L=${JSON.stringify(lage ?? null)};var M={fragor:0,vader:0,ort:0,visat:[],hojd:[]};window.__vader=M;
if(L){
 try{Object.defineProperty(navigator,'permissions',{configurable:true,value:L.svar===null?undefined:{query:function(){return Promise.resolve({state:L.svar,addEventListener:function(){},removeEventListener:function(){}})}}})}catch(e){}
 try{Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:function(ok,fel){M.fragor++;setTimeout(function(){if(L.pos&&!L.gpsFel&&L.svar==='granted')ok({coords:{latitude:L.pos[0],longitude:L.pos[1],accuracy:50},timestamp:Date.now()});else if(fel)fel({code:1,message:'simulerat'})},L.vantaMs||150)},watchPosition:function(){return 0},clearWatch:function(){}}})}catch(e){}
}
var f=window.fetch;window.fetch=function(u){var s=String(u&&u.url||u);if(s.indexOf('/api/vader')>-1){M.vader++;if(L&&L.vaderfel)return Promise.resolve(new Response('{}',{status:502}))}if(s.indexOf('nominatim')>-1)M.ort++;return f.apply(this,arguments)};
function titta(){var e=document.querySelector('.planera-vader');if(e){var h=Math.round(e.parentElement.getBoundingClientRect().height*10)/10;if(M.hojd.indexOf(h)<0)M.hojd.push(h);if(getComputedStyle(e).visibility!=='hidden'){var t=(e.querySelector('span')||{}).textContent||'';if(M.visat[M.visat.length-1]!==t)M.visat.push(t)}}
${matt ? "var r=document.getElementById('vader-matt');if(!r&&document.body){r=document.createElement('p');r.id='vader-matt';r.style.cssText='position:fixed;left:8px;right:8px;top:0;z-index:99999;margin:0;padding:4px 8px;background:#fff;color:#000;font:12px monospace';document.body.appendChild(r)}if(r){var x='Visat: '+M.visat.join(' > ')+' | platsanrop '+M.fragor+' | väderanrop '+M.vader+' | ortnamnsanrop '+M.ort+' | höjd '+M.hojd.join(', ');if(r.textContent!==x)r.textContent=x}" : ''}
requestAnimationFrame(titta)}requestAnimationFrame(titta)})()`
}
