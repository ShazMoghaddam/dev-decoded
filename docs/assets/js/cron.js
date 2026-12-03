/**
 * Cron expression logic: parse, describe and find the next run times.
 * Pure functions with no DOM access, so the tests can run them in Node.
 *
 * Supports the standard five fields (minute hour day-of-month month day-of-week),
 * the six-field form with a leading seconds field, names (JAN-DEC, SUN-SAT)
 * and the @yearly, @monthly, @weekly, @daily, @hourly and @reboot shortcuts.
 */


export const MONTHS = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
export const DOWS   = {sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
export const MONTH_NAMES = ["","January","February","March","April","May","June","July","August","September","October","November","December"];
export const DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

export const SHORTCUTS = {
  "@yearly":"0 0 1 1 *", "@annually":"0 0 1 1 *",
  "@monthly":"0 0 1 * *", "@weekly":"0 0 * * 0",
  "@daily":"0 0 * * *", "@midnight":"0 0 * * *",
  "@hourly":"0 * * * *"
};

export function specs(hasSeconds){
  const base = [
    {key:"minute", label:"Minute",       min:0, max:59, names:null,   c:"#2563EB"},
    {key:"hour",   label:"Hour",         min:0, max:23, names:null,   c:"#16A34A"},
    {key:"dom",    label:"Day of month", min:1, max:31, names:null,   c:"#D97706"},
    {key:"month",  label:"Month",        min:1, max:12, names:MONTHS, c:"#7C3AED"},
    {key:"dow",    label:"Day of week",  min:0, max:6,  names:DOWS,   c:"#0891B2", allowSeven:true}
  ];
  if(hasSeconds){
    return [{key:"second", label:"Second", min:0, max:59, names:null, c:"#DB2777"}, ...base];
  }
  return base;
}

export function nameToNum(s, spec){
  s = s.trim().toLowerCase();
  if(s === "") return null;
  if(spec.names && spec.names[s.slice(0,3)] !== undefined) return spec.names[s.slice(0,3)];
  if(/^\d+$/.test(s)) return Number(s);
  return null;
}

export function parseField(tok, spec){
  const star = (tok === "*" || tok === "?");
  const set = new Set();
  const parts = tok.split(",");
  for(const raw of parts){
    if(raw === "") return {error:`empty value in "${spec.label}"`};
    let part = raw, step = 1, hasStep = false;
    const slash = part.split("/");
    if(slash.length > 2) return {error:`too many "/" in "${spec.label}"`};
    if(slash.length === 2){
      step = Number(slash[1]); hasStep = true;
      if(!Number.isInteger(step) || step < 1) return {error:`bad step "/${slash[1]}" in "${spec.label}"`};
      part = slash[0];
    }
    let lo, hi;
    if(part === "*" || part === "?"){
      lo = spec.min; hi = spec.max;
    } else if(part.indexOf("-") > 0){
      const seg = part.split("-");
      if(seg.length !== 2) return {error:`bad range "${part}" in "${spec.label}"`};
      lo = nameToNum(seg[0], spec); hi = nameToNum(seg[1], spec);
      if(lo === null || hi === null) return {error:`unknown value "${part}" in "${spec.label}"`};
    } else {
      lo = nameToNum(part, spec);
      if(lo === null) return {error:`unknown value "${part}" in "${spec.label}"`};
      hi = hasStep ? spec.max : lo;
    }
    if(spec.allowSeven){ if(lo === 7) lo = 0; if(hi === 7) hi = 0; }
    if(lo < spec.min || hi > spec.max || lo > hi){
      return {error:`"${part}" is out of range for "${spec.label}" (${spec.min}\u2013${spec.max})`};
    }
    for(let v = lo; v <= hi; v += step) set.add(v);
  }
  if(spec.allowSeven && set.has(7)){ set.delete(7); set.add(0); }
  return {set, star, error:null};
}

export function parseCron(input){
  let raw = input.trim().replace(/\s+/g," ");
  if(raw === "") return {ok:false, error:"Enter a cron expression above."};

  if(raw.toLowerCase() === "@reboot"){
    return {ok:true, reboot:true, hasSeconds:false, fields:[], raw:"@reboot"};
  }
  const sc = SHORTCUTS[raw.toLowerCase()];
  const shortcutOf = sc ? raw.toLowerCase() : null;
  if(sc) raw = sc;

  const toks = raw.split(" ");
  if(toks.length !== 5 && toks.length !== 6){
    return {ok:false, error:`Expected 5 fields (or 6 with seconds), got ${toks.length}.`};
  }
  for(const t of toks){
    const m = t.match(/[LW#]/i);
    if(m) return {ok:false, error:`This decoder doesn't support the "${m[0].toUpperCase()}" operator (Quartz-only). Try a range, list or step instead.`};
  }
  const hasSeconds = toks.length === 6;
  const sp = specs(hasSeconds);
  const fields = [];
  for(let i=0;i<sp.length;i++){
    const r = parseField(toks[i], sp[i]);
    if(r.error) return {ok:false, error:capitalise(r.error)};
    fields.push({spec:sp[i], tok:toks[i], set:r.set, star:r.star});
  }
  return {ok:true, reboot:false, hasSeconds, fields, raw:toks.join(" "), shortcutOf};
}

export function capitalise(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
export function byKey(parsed, key){ return parsed.fields.find(f=>f.spec.key===key); }

export function nextRuns(parsed, count, from){
  const runs = [];
  const has = parsed.hasSeconds;
  const sec  = has ? byKey(parsed,"second").set : new Set([0]);
  const min  = byKey(parsed,"minute").set;
  const hour = byKey(parsed,"hour").set;
  const dom  = byKey(parsed,"dom");
  const mon  = byKey(parsed,"month").set;
  const dow  = byKey(parsed,"dow");

  const d = new Date(from.getTime());
  d.setMilliseconds(0);
  if(has) d.setSeconds(d.getSeconds()+1); else { d.setSeconds(0); d.setMinutes(d.getMinutes()+1); }

  let guard = 0;
  const GUARD_MAX = 800000;
  while(runs.length < count && guard++ < GUARD_MAX){
    if(!mon.has(d.getMonth()+1)){ d.setMonth(d.getMonth()+1, 1); d.setHours(0,0,0,0); continue; }
    if(!dayMatches(dom, dow, d)){ d.setDate(d.getDate()+1); d.setHours(0,0,0,0); continue; }
    if(!hour.has(d.getHours())){ d.setHours(d.getHours()+1, 0, 0, 0); continue; }
    if(!min.has(d.getMinutes())){ d.setMinutes(d.getMinutes()+1, 0, 0); continue; }
    if(has && !sec.has(d.getSeconds())){ d.setSeconds(d.getSeconds()+1, 0); continue; }
    runs.push(new Date(d.getTime()));
    if(has) d.setSeconds(d.getSeconds()+1, 0); else d.setMinutes(d.getMinutes()+1, 0);
  }
  return runs;
}

export function dayMatches(dom, dow, d){
  const domRestricted = !dom.star;
  const dowRestricted = !dow.star;
  const domOk = dom.set.has(d.getDate());
  const dowOk = dow.set.has(d.getDay());
  if(domRestricted && dowRestricted) return domOk || dowOk;
  if(domRestricted) return domOk;
  if(dowRestricted) return dowOk;
  return true;
}

export function pad(n){ return String(n).padStart(2,"0"); }

export function compress(nums){
  const a = [...nums].sort((x,y)=>x-y);
  const out = []; let i = 0;
  while(i < a.length){
    let j = i;
    while(j+1 < a.length && a[j+1] === a[j]+1) j++;
    out.push(i===j ? `${a[i]}` : `${a[i]}\u2013${a[j]}`);
    i = j+1;
  }
  return out.join(", ");
}

export function stepOf(field){
  const {set, spec} = field;
  const vals = [...set].sort((x,y)=>x-y);
  if(vals.length < 2) return null;
  if(vals[0] !== spec.min) return null;
  const step = vals[1]-vals[0];
  if(step < 2) return null;
  for(let i=1;i<vals.length;i++){ if(vals[i]-vals[i-1] !== step) return null; }
  if(vals[vals.length-1] + step <= spec.max) return null;
  return step;
}

export function ordinal(n){
  const s=["th","st","nd","rd"], v=n%100;
  return n + (s[(v-20)%10] || s[v] || s[0]);
}

export function describeField(field){
  const {spec, set, star} = field;
  const key = spec.key;
  if(star){
    return {second:"every second", minute:"every minute", hour:"every hour",
            dom:"every day of the month", month:"every month", dow:"every day of the week"}[key];
  }
  const st = stepOf(field);
  if(st){
    return {second:`every ${st} seconds`, minute:`every ${st} minutes`, hour:`every ${st} hours`,
            dom:`every ${st} days`, month:`every ${st} months`, dow:`every ${st} days of the week`}[key];
  }
  const vals = [...set].sort((x,y)=>x-y);
  if(key === "month") return "in " + vals.map(m=>MONTH_NAMES[m]).join(", ");
  if(key === "dow")   return "on " + vals.map(w=>DAY_NAMES[w]).join(", ");
  if(key === "hour")  return vals.length === 1 ? `at hour ${vals[0]}` : "at hours " + compress(vals);
  if(key === "dom")   return vals.length === 1 ? `on the ${ordinal(vals[0])}` : "on days " + compress(vals);
  return vals.length === 1 ? `at ${key} ${vals[0]}` : `at ${key}s ` + compress(vals);
}

export function valuesLine(field){
  const {set, spec, star} = field;
  if(star) return `${spec.min}\u2013${spec.max} (all)`;
  const vals = [...set].sort((x,y)=>x-y);
  if(vals.length > 12) return compress(vals);
  return vals.join(", ");
}

export function summarise(parsed){
  if(parsed.reboot) return {main:"Runs once at startup."};
  const has = parsed.hasSeconds;
  const sec = has ? byKey(parsed,"second") : null;
  const min = byKey(parsed,"minute");
  const hour = byKey(parsed,"hour");
  const dom = byKey(parsed,"dom");
  const mon = byKey(parsed,"month");
  const dow = byKey(parsed,"dow");

  const isSingle = f => f.set.size === 1;
  const only = f => [...f.set][0];

  let time;
  if(isSingle(min) && isSingle(hour) && (!has || isSingle(sec))){
    const hh = pad(only(hour)), mm = pad(only(min));
    time = has ? `at ${hh}:${mm}:${pad(only(sec))}` : `at ${hh}:${mm}`;
  } else if(min.star && hour.star && (!has || sec.star)){
    time = has ? "every second" : "every minute";
  } else {
    const secPart = has ? (sec.star ? null : describeField(sec)) : null;
    const minPart = describeField(min);
    const hourPart = hour.star ? "of every hour" : describeField(hour);
    time = [secPart, minPart, hourPart].filter(Boolean).join(", ");
  }

  const clauses = [];
  const domR = !dom.star, dowR = !dow.star;
  if(domR && dowR){
    clauses.push(`on ${dayClause(dom)} and ${dowClause(dow)} (whichever matches)`);
  } else if(domR){
    clauses.push(`on ${dayClause(dom)}`);
  } else if(dowR){
    clauses.push(dowClause(dow, true));
  } else {
    clauses.push("every day");
  }
  if(!mon.star){
    clauses.push("in " + [...mon.set].sort((a,b)=>a-b).map(m=>MONTH_NAMES[m]).join(", "));
  }
  return {main: capitalise(`${time}, ${clauses.join(", ")}.`)};
}

export function dayClause(dom){
  const vals = [...dom.set].sort((a,b)=>a-b);
  const st = stepOf(dom);
  if(st) return `every ${ordinal(st)} day`;
  if(vals.length === 1) return `the ${ordinal(vals[0])}`;
  return "the " + vals.map(ordinal).join(", ");
}
export function dowClause(dow, lead){
  const vals = [...dow.set].sort((a,b)=>a-b);
  const key = vals.join(",");
  const nice = {"1,2,3,4,5":"on weekdays", "0,6":"on weekends", "0":"on Sundays", "6":"on Saturdays"}[key];
  if(nice) return lead ? nice : nice.replace(/^on /,"");
  const named = vals.map(w=>DAY_NAMES[w]).join(", ");
  return (lead ? "on " : "") + named;
}

export function relative(date, now){
  let s = Math.round((date.getTime()-now.getTime())/1000);
  if(s < 0) return "now";
  if(s < 60) return `in ${s}s`;
  let m = Math.round(s/60);
  if(m < 60) return `in ${m} min`;
  let h = Math.floor(m/60); const rm = m%60;
  if(h < 24) return rm ? `in ${h}h ${rm}m` : `in ${h}h`;
  let d = Math.floor(h/24); const rh = h%24;
  if(d < 30) return rh ? `in ${d}d ${rh}h` : `in ${d}d`;
  let mo = Math.round(d/30);
  if(mo < 24) return `in ~${mo} mo`;
  return `in ~${Math.round(mo/12)} yr`;
}

