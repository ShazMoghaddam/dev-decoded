/**
 * Regular expression explainer: splits a pattern into tokens and describes each one
 * in plain English. Pure functions with no DOM access, so the tests can run them in Node.
 * The explanation is a guide; matching always uses the browser's real RegExp engine.
 */

/* ---------- colour categories ---------- */
export const CAT = {
  literal:  {c:"#16A34A", title:"Literal"},
  anchor:   {c:"#DB2777", title:"Anchor"},
  charclass:{c:"#0891B2", title:"Character class"},
  set:      {c:"#2563EB", title:"Character set"},
  quantifier:{c:"#D97706", title:"Quantifier"},
  group:    {c:"#7C3AED", title:"Group"},
  special:  {c:"#DC2626", title:"Special"}
};

/* ---------- tokenizer ---------- */
// Returns array of {raw, cat, title, desc, depth}. Never throws; concatenated raw === pattern.
export function tokenize(src){
  const out = [];
  let i = 0, depth = 0;
  const push = (raw, cat, title, desc, d) => out.push({raw, cat, title, desc, depth: d===undefined?depth:d});

  const CLASS_DESC = {
    "d":"any digit (0\u20139)", "D":"any non-digit",
    "w":"any word character (a\u2013z, A\u2013Z, 0\u20139, _)", "W":"any non-word character",
    "s":"any whitespace", "S":"any non-whitespace"
  };
  const ANCHOR_DESC = {
    "b":"a word boundary", "B":"a position that is not a word boundary"
  };
  const ESC_WS = {
    "n":"a newline", "r":"a carriage return", "t":"a tab", "f":"a form feed", "v":"a vertical tab", "0":"a NUL character"
  };

  while(i < src.length){
    const ch = src[i];

    // escapes
    if(ch === "\\"){
      const nx = src[i+1];
      if(nx === undefined){ push("\\", "special", "Dangling escape", "a backslash with nothing after it"); i++; continue; }
      if(CLASS_DESC[nx]){ push("\\"+nx, "charclass", CAT.charclass.title, "matches "+CLASS_DESC[nx]); i+=2; continue; }
      if(ANCHOR_DESC[nx]){ push("\\"+nx, "anchor", CAT.anchor.title, "matches "+ANCHOR_DESC[nx]); i+=2; continue; }
      if(ESC_WS[nx]){ push("\\"+nx, "charclass", "Escape", "matches "+ESC_WS[nx]); i+=2; continue; }
      if(nx === "u"){
        // \uXXXX or \u{XXXX}
        let m = /^\\u\{[0-9a-fA-F]+\}/.exec(src.slice(i)) || /^\\u[0-9a-fA-F]{4}/.exec(src.slice(i));
        if(m){ push(m[0], "charclass", "Unicode escape", "the character with code "+m[0].replace(/\\u/,"U+").replace(/[{}]/g,"")); i+=m[0].length; continue; }
      }
      if(nx === "x"){
        let m = /^\\x[0-9a-fA-F]{2}/.exec(src.slice(i));
        if(m){ push(m[0], "charclass", "Hex escape", "the character with hex code "+m[0].slice(2)); i+=m[0].length; continue; }
      }
      if(nx === "p" || nx === "P"){
        // Unicode property escapes, e.g. \p{L} or \p{Script=Greek}. Need the u or v flag.
        let m = /^\\[pP]\{([^}]+)\}/.exec(src.slice(i));
        if(m){
          const neg = nx === "P";
          push(m[0], "charclass", neg ? "Not a Unicode property" : "Unicode property",
               (neg ? "any character that is not " + article(describeProperty(m[1])) : "any " + describeProperty(m[1])) + " (needs the u or v flag)");
          i+=m[0].length; continue;
        }
      }
      if(nx === "c"){
        let m = /^\\c[A-Za-z]/.exec(src.slice(i));
        if(m){ push(m[0], "charclass", "Control character", "the control character Ctrl+"+m[0][2].toUpperCase()); i+=m[0].length; continue; }
      }
      if(nx === "k"){
        let m = /^\\k<([^>]+)>/.exec(src.slice(i));
        if(m){ push(m[0], "special", "Named backreference", 'matches the same text as group "'+m[1]+'"'); i+=m[0].length; continue; }
      }
      if(/[1-9]/.test(nx)){
        let m = /^\\[0-9]+/.exec(src.slice(i));
        push(m[0], "special", "Backreference", "matches the same text as group "+m[0].slice(1)); i+=m[0].length; continue;
      }
      // escaped literal
      push("\\"+nx, "literal", "Escaped literal", 'a literal "'+nx+'"'); i+=2; continue;
    }

    // character set [...]
    if(ch === "["){
      // In JavaScript, [] matches nothing and [^] matches any character, newlines included
      if(src.startsWith("[]", i)){ push("[]", "set", "Empty set", "nothing at all, so the pattern can never match here"); i+=2; continue; }
      if(src.startsWith("[^]", i)){ push("[^]", "set", "Any character", "any character at all, including line breaks"); i+=3; continue; }
      let j = i+1, neg = false;
      if(src[j] === "^"){ neg = true; j++; }
      while(j < src.length && src[j] !== "]"){
        if(src[j] === "\\") j++;
        j++;
      }
      const raw = src.slice(i, Math.min(j+1, src.length));
      const inner = raw.replace(/^\[\^?/,"").replace(/\]$/,"");
      push(raw, "set", neg ? "Negated set" : "Character set",
           (neg ? "any character except " : "any one of ") + describeSet(inner));
      i = j+1; continue;
    }

    // groups
    if(ch === "("){
      let raw = "(", title = "Capturing group", desc = "start of a capturing group", cat = "group";
      if(src.startsWith("(?:", i)){ raw="(?:"; title="Non-capturing group"; desc="start of a group that groups without capturing"; }
      else if(src.startsWith("(?=", i)){ raw="(?="; title="Lookahead"; desc="start of a positive lookahead (must be followed by\u2026)"; }
      else if(src.startsWith("(?!", i)){ raw="(?!"; title="Negative lookahead"; desc="start of a negative lookahead (must not be followed by\u2026)"; }
      else if(src.startsWith("(?<=", i)){ raw="(?<="; title="Lookbehind"; desc="start of a positive lookbehind (must be preceded by\u2026)"; }
      else if(src.startsWith("(?<!", i)){ raw="(?<!"; title="Negative lookbehind"; desc="start of a negative lookbehind (must not be preceded by\u2026)"; }
      else {
        const m = /^\(\?<([^>]+)>/.exec(src.slice(i));
        const mod = /^\(\?([ims]*)(?:-([ims]+))?:/.exec(src.slice(i));
        if(m){ raw=m[0]; title="Named group"; desc='start of a capturing group named "'+m[1]+'"'; }
        else if(mod && (mod[1] || mod[2])){
          raw=mod[0]; title="Modifier group";
          const on = mod[1] ? "turns on " + mod[1].split("").map(f=>MODIFIERS[f]).join(" and ") : "";
          const off = mod[2] ? "turns off " + mod[2].split("").map(f=>MODIFIERS[f]).join(" and ") : "";
          desc = "start of a group that " + [on, off].filter(Boolean).join(" and ") + " inside it";
        }
      }
      push(raw, "group", title, desc, depth);
      depth++; i += raw.length; continue;
    }
    if(ch === ")"){
      depth = Math.max(0, depth-1);
      push(")", "group", "Group end", "end of the group", depth);
      i++; continue;
    }

    // alternation
    if(ch === "|"){ push("|", "special", "Alternation", "matches what's before OR after it"); i++; continue; }

    // anchors
    if(ch === "^"){ push("^", "anchor", CAT.anchor.title, "the start of the string (or line with the m flag)"); i++; continue; }
    if(ch === "$"){ push("$", "anchor", CAT.anchor.title, "the end of the string (or line with the m flag)"); i++; continue; }

    // dot
    if(ch === "."){ push(".", "charclass", "Any character", "any character except a line break (any character at all with the s flag)"); i++; continue; }

    // quantifiers
    if(ch === "*" || ch === "+" || ch === "?"){
      let raw = ch, lazy = false;
      if(src[i+1] === "?"){ raw += "?"; lazy = true; }
      const base = {"*":"zero or more", "+":"one or more", "?":"zero or one"}[ch];
      push(raw, "quantifier", CAT.quantifier.title, base + " of the preceding" + (lazy ? ", as few as possible (lazy)" : ""));
      i += raw.length; continue;
    }
    if(ch === "{"){
      const m = /^\{(\d+)(,(\d*)?)?\}(\?)?/.exec(src.slice(i));
      if(m){
        const n = m[1], hasComma = m[2] !== undefined, max = m[3], lazy = !!m[4];
        let d;
        if(!hasComma) d = "exactly "+n+" of the preceding";
        else if(max === undefined || max === "") d = n+" or more of the preceding";
        else d = "between "+n+" and "+max+" of the preceding";
        if(lazy) d += ", as few as possible (lazy)";
        push(m[0], "quantifier", CAT.quantifier.title, d);
        i += m[0].length; continue;
      }
      // literal brace
      push("{", "literal", "Literal", 'a literal "{"'); i++; continue;
    }

    // plain literal (coalesce a run of plain literals into one token)
    let j = i;
    let lit = "";
    while(j < src.length && !"\\[](){}|^$.*+?".includes(src[j])){ lit += src[j]; j++; }
    if(lit.length === 0){ lit = ch; j = i+1; }
    push(lit, "literal", "Literal text", lit.length===1 ? 'the character "'+lit+'"' : 'the text "'+lit+'"');
    i = j;
  }
  return out;
}

const MODIFIERS = {i:"ignore case", m:"multiline", s:"dot matches newlines"};

const PROPERTIES = {
  L:"letter", Letter:"letter", Lu:"uppercase letter", Ll:"lowercase letter", Lt:"titlecase letter",
  N:"number", Nd:"decimal digit", P:"punctuation mark", S:"symbol", Sc:"currency symbol",
  Z:"separator", Zs:"space separator", M:"combining mark", Emoji:"emoji", Emoji_Presentation:"emoji",
  Alphabetic:"alphabetic character", White_Space:"whitespace character", ASCII:"ASCII character",
};
const article = noun => (/^[aeiou]/i.test(noun) && !/^u[^n]/i.test(noun) ? "an " : "a ") + noun;
function describeProperty(name){
  const [key, value] = name.split("=");
  if(value !== undefined) return (key === "Script" || key === "sc" || key === "Script_Extensions" || key === "scx") ? value.replace(/_/g," ")+" script character" : name+" character";
  return PROPERTIES[key] || ('"'+name+'" character');
}

export function describeSet(inner){
  // turn "a-z0-9_" into readable pieces
  const pieces = [];
  let k = 0;
  const NAMED = {"\\d":"digits","\\w":"word characters","\\s":"whitespace","\\D":"non-digits","\\W":"non-word characters","\\S":"non-whitespace"};
  while(k < inner.length){
    if(inner[k] === "\\" && inner[k+1]){
      const pair = inner.slice(k, k+2);
      pieces.push(NAMED[pair] || ('"'+inner[k+1]+'"'));
      k += 2; continue;
    }
    if(inner[k+1] === "-" && inner[k+2] && inner[k+2] !== "]"){
      pieces.push(inner[k]+"\u2013"+inner[k+2]);
      k += 3; continue;
    }
    // group consecutive singles lightly
    pieces.push('"'+inner[k]+'"');
    k++;
  }
  if(pieces.length === 0) return "(empty)";
  if(pieces.length === 1) return pieces[0];
  return pieces.slice(0,-1).join(", ") + " or " + pieces[pieces.length-1];
}

