// CueShift 2.0. Pure, synchronous timeline operations shared by the workbench and Node.
// Timecodes and exports use ms. Keep sub-ms carry in a side table to avoid cumulative
// rounding when a user nudges a cue repeatedly at (for example) 24000/1001 fps.
import { drift, exportSrt, exportVtt, normalizeCueSettings } from './cue-engine.mjs';

const fail = code => { throw Error(code); };
const MAX = 359999999;
const round = x => Math.floor(x + 0.5000001);
function validMs(t) {
  if (!Number.isInteger(t)) fail('format');
  if (t < 0 || t > MAX) fail('bounds');
  return t;
}
function rate(fps) {
  if (!Number.isFinite(fps) || fps <= 0 || fps > 1000) fail('fps');
  return fps;
}
export function timeAtFrame(n, fps) {
  if (!Number.isSafeInteger(n) || n < 0) fail('range');
  return validMs(round(n * 1000 / rate(fps)));
}
export function frameAtTime(ms, fps) {
  // The presented frame is the last one whose rounded PTS is at or before ms.
  return Math.floor((validMs(ms) + 0.4999999) * rate(fps) / 1000);
}
export function parseClock(value) {
  const stamp = String(value).trim().replace(',', '.');
  const m = /^(?:(?:(\d{1,2}):)?([0-5]?\d):)?(\d{1,6})(?:\.(\d{1,3}))?s?$/i.exec(stamp);
  if (!m || (m[2] && (+m[3] >= 60 || m[3].length !== 2))) fail('format');
  return validMs(((Number(m[1] || 0) * 60 + Number(m[2] || 0)) * 60 + +m[3]) * 1000
    + Number((m[4] || '').padEnd(3, '0')));
}
function delta(expr, fps) {
  const m = /^([+-]?)(\d+(?:\.\d{1,3})?)\s*(ms|s|f)$/i.exec(
    expr.replace(/幀|帧|影?格|frames?$/gi,'f').replace(/毫秒|milliseconds?$/gi,'ms').replace(/秒|seconds?$/gi,'s')
  );
  if (!m || !+m[2]) fail('invalid');
  const unit = m[3].toLowerCase(), n = +m[2] * (m[1] === '-' ? -1 : 1);
  if (unit !== 's' && !Number.isSafeInteger(n)) fail('invalid');
  return unit === 'f' ? n * 1000 / rate(fps) : unit === 's' ? Math.round(n * 1000) : n;
}

const carry = new WeakMap();
function cue(start, end, text, settings) {
  if (typeof text !== 'string' || /[\0-\x08\x0b-\x1f]/.test(text) ||
      text.split('\n').some(s => !s.trim() || /^\s*\d+:[\d:,.]+\s*-->/.test(s))) fail('format');
  const result = { start:validMs(round(start)), end:validMs(round(end)), text };
  const position = normalizeCueSettings(settings);
  if (position) result.settings = position;
  if (result.start >= result.end) fail('duration');
  if (result.start !== start || result.end !== end) carry.set(result, {start, end});
  return result;
}
function checkTrack(t, index) {
  if (!Array.isArray(t?.cues) || t.cues.length > 200000 ||
      (t.name != null && typeof t.name !== 'string') ||
      (t.restructured != null && typeof t.restructured !== 'boolean') ||
      (t.locked != null && typeof t.locked !== 'boolean')) fail('format');
  return {
    name:t.name || 'S' + (index + 1), locked:t.locked ?? false,
    ...(typeof t.lang === 'string' ? {lang:t.lang} : {}),
    cues:t.cues.map(c => cue(validMs(c?.start), validMs(c?.end), c.text, c.settings))
  };
}
function checkMarkers(list, duration) {
  if (!Array.isArray(list)) fail('format');
  return list.map(m => {
    if (!m || typeof m.label !== 'string' || (m.type != null && typeof m.type !== 'string')) fail('format');
    if (duration && m.time > duration) fail('bounds');
    return {time:validMs(m.time), label:m.label, ...(m.type ? {type:m.type} : {})};
  }).sort((a,b) => a.time-b.time);
}
function checkRange([a,b], n) {
  if (!n) fail('empty');
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a || b > n) fail('range');
  return [a,b];
}
function range(spec, n) {
  if (/^(all|全部|全选|全選|\*)$/i.test(spec)) return checkRange([1,n], n);
  const m = /^(\d+)(?:\s*(?:[-–~到至]|to|through)\s*(\d+))?$/i.exec(spec);
  if (!m) fail('range');
  return checkRange([+m[1], +(m[2] || m[1])], n);
}
function trackId(id, tracks) {
  const m = /^S?(\d+)$/i.exec(id);
  if (!m || !tracks[+m[1]-1]) fail('track');
  return +m[1]-1;
}
function atCue(cues, time) {
  let nearest = 1, distance = Infinity;
  for (let i = 0; i < cues.length; i++) {
    const {start,end} = cues[i];
    if (start <= time && time < end) return i+1;
    const d = Math.min(Math.abs(time-start), Math.abs(time-end));
    if (d < distance) { distance = d; nearest = i+1; }
  }
  return nearest;
}
function findNext(sorted, t) {
  let l = 0, r = sorted.length;
  while (l < r) {
    const m = (l+r) >>> 1;
    if (sorted[m] <= t) l = m+1;
    else r = m;
  }
  return sorted[l];
}
function inspect({tracks,markers,duration}, cuts) {
  const result = [];
  const boundaries = cuts.concat(markers.filter(m=>['scene','cut'].includes(m.type)).map(m=>m.time)).sort((a,b)=>a-b);
  tracks.forEach(({cues}, track) => {
    let end = 0;
    const order = cues.map((c,i) => i).sort((i,j) => cues[i].start-cues[j].start);
    for (const i of order) {
      const {start,end:out,text} = cues[i];
      const issue = (code,time=start) => result.push({code,track,cue:i+1,time});
      if (start < end) issue('overlap');
      end = Math.max(end,out);
      if (duration && out > duration) issue('bounds');
      if (out-start < 700) issue('short');
      if (i && cues[i-1].start > start) issue('order');
      const chars = text.replace(/<[^<>\n]*>|\s/gu,'').replace(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu,'xx');
      if (Array.from(chars).length * 1000 > (out-start)*20) issue('fast');
      const t = findNext(boundaries,start);
      if (t < out) issue('cut',t);
      if (track && tracks[0].cues.length === cues.length) {
        const ref = tracks[0].cues[i];
        if (ref.start !== start || ref.end !== out) issue('offset');
      }
    }
  });
  return result.sort((a,b) => a.time-b.time || a.track-b.track);
}

// The grammar is anchored deliberately. Unknown trailing text or contradictory
// qualifiers must never result in a partial or unexpectedly broad edit.
const aliases = new Map(Object.entries({
  前往:'goto',定位:'goto',跳转:'goto',跳轉:'goto',帧:'frame',幀:'frame',步进:'step',步進:'step',
  选择:'select',選擇:'select',選取:'select',轨道:'track',軌道:'track',锁定:'lock',鎖定:'lock',解锁:'unlock',解鎖:'unlock',
  平移:'shift',入点:'in',入點:'in',出点:'out',出點:'out',文本:'text',文字:'text',新增:'add',删除:'delete',刪除:'delete',
  拆分:'split',分割:'split',合并:'merge',合併:'merge',标记:'mark',標記:'mark',删除标记:'unmark',刪除標記:'unmark',
  校准:'calibrate',校準:'calibrate',同步:'sync',撤销:'undo',撤銷:'undo',復原:'undo',重做:'redo',取消復原:'redo',
  还原:'reset',還原:'reset',恢复原稿:'reset',還原原稿:'reset',体检:'audit',體檢:'audit',全面检查:'audit',全面檢查:'audit',
  预览:'preview',預覽:'preview',对比:'compare',對比:'compare',导出:'export',匯出:'export',輸出:'export',
  check:'audit',drift:'calibrate',seek:'goto',go:'goto',marker:'mark'
}));
function hanNumber(s) {
  const str = s.replace(/[两兩]/g, '二').replace(/[零〇一二三四五六七八九]/g, c => String('零一二三四五六七八九'.indexOf(c === '〇'?'零':c)));
  if (/^\d+$/.test(str)) return str;
  const m = /^(?:([1-9])百)?(?:([1-9]?)十)?0?(\d?)$/.exec(str);
  return m ? String(+(m[1]||0)*100 + (m[2] === undefined ? 0 : +(m[2]||1)*10) + +m[3]) : s;
}
function natural(input, last) {
  let words = input.normalize('NFKC').toLowerCase().trim().replace(/[。.！!]$/,'');
  const en = words.replace(/^(?:please )?(?:move |shift )?/, '').replace(/\bsubtitle(s?)\b/g,'cue$1')
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g, s=>String(' one two three four five six seven eight nine ten'.split(' ').indexOf(s)))
    .replace(/half a second/g,'0.5s').replace(/milliseconds?/g,'ms').replace(/seconds?/g,'s').replace(/frames?/g,'f')
    .replace(/(\d) (?:to|through) (\d)/g,'$1-$2').replace(/\b(in|out)[ -]point\b/g,'$1')
    .replace(/([+-])(\d+)\s*(ms|s|f)$/, (_,sign,n,u)=>n+u+(sign==='+'?' later':' earlier'))
    .replace(/^(?:delay|advance) (.+?) by (\d+(?:\.\d+)?\s*(?:ms|s|f))$/, (all,label,amount) =>
      label+' '+amount+(all.startsWith('delay')?' later':' earlier'))
    .replace(/^(?:make )?((?:line|cue) \d+) (appear|disappear) /, (_,scope,v)=>scope+(v==='appear'?' start ':' end '));
  let m = /^(?:(?:the )?(start|end|in|out)(?: of)?\s+)?(?:(all(?: cues| subtitles| lines)?|(?:lines?|cues?)\s*\d+(?:\s*[-–]\s*\d+)?)\s+)?(?:(start|end|in|out)\s+)?(?:by )?(?:(another) )?(\d+(?:\.\d+)?)\s*(ms|s|f) (earlier|later)( again)?$/.exec(en);
  if (m) {
    if (m[1] && m[3]) fail('invalid');
    const target = m[2]?.startsWith('all') ? 'all' : m[2]?.replace(/^(?:lines?|cues?)\s*/, '');
    const edge = m[1] || m[3];
    return {op:edge ? (['in','start'].includes(edge) ? 'in' : 'out') : (m[4] || m[8]) && !target ? last : 'shift',
      spec:target, arg:(m[7] === 'earlier' ? '-' : '+') + m[5]+m[6]};
  }
  words = words.replace(/\s/g,'').replace(/[零〇一二三四五六七八九十百两兩]+/g,hanNumber)
    .replace(/半秒/g,'0.5秒').replace(/幀|帧|影?格/g,'f').replace(/毫秒/g,'ms').replace(/秒/g,'s')
    .replace(/(\d)(?:条|條|句)?([到至])第/g,'$1$2')
    .replace(/^(?:请|請)?(?:把|將|将)?/,'').replace('這一句','這句').replace('这一句','这句');
  const noEnglish = /,英(?:文|语|語)(?:暂时|暫時|先)?(?:不要动|不要動|不动|不動|不變|不变)$/.exec(words);
  if (noEnglish) words = words.slice(0,noEnglish.index);
  const fixed = /,(结束|結束|开始|開始|入点|出点|入點|出點)(?:时间|時間)?(?:不变|不變|不动|不動)$/.exec(words);
  if (fixed) words = words.slice(0,fixed.index);
  m = /^(?:(全部|整段|全片|所有)(?:的?字幕)?|第?(\d+(?:[到至\-–~]\d+)?)(?:句|条|條)(?:字幕)?|这句|這句|选中|選中|字幕)?(?:的)?(入点|入點|出点|出點|开始|開始|结束|結束)?(?:时间|時間)?(再)?(提前|推迟|推遲|延迟|延後|延后|延遲|后移|後移|前移|早|晚|遲|慢|快)(出现|出現|显示|顯示|消失|结束|結束|了)?(\d+(?:\.\d+)?)(ms|s|f)$/.exec(words);
  if (!m) fail('invalid');
  const [,all,scope,edge,again,direction,verb,amount,unit] = m;
  const edges = [edge && (/^(入|开|開)/.test(edge)?'in':'out'),
    verb && verb !== '了' && (/^(消失|结束|結束)$/.test(verb)?'out':'in'),
    fixed && (/^(结束|結束|出)/.test(fixed[1])?'in':'out')].filter(Boolean);
  if (new Set(edges).size > 1) fail('invalid');
  const early = ['提前','前移','早','快'].includes(direction);
  const describesLag = (verb === '了' && ['早','晚','遲'].includes(direction)) || ['慢','快'].includes(direction);
  return {op:edges[0] || (again && !scope && !all ? last : 'shift'),
    spec:all?'all':scope, noEnglish:!!noEnglish,
    arg:(early !== describesLag ? '-' : '+') + amount + unit};
}
function parse(input, last) {
  if (typeof input !== 'string' || !input.trim()) fail('invalid');
  const raw = input.trim();
  const [,head,tail=''] = /^\/?([^\s]+)(?:\s+([\s\S]+))?$/.exec(raw);
  const name = head.toLowerCase();
  if (raw[0] !== '/' && !aliases.has(name) && !/^(undo|redo|reset|export|preview|audit|compare)$/i.test(name))
    return natural(raw, last);
  return {op:aliases.get(name) || name, arg:tail};
}

const VERSION = 'cueshift.project/2';
function restore(data) {
  const project = data?.format != null;
  if (!data || typeof data !== 'object' || Array.isArray(data) || (project && data.format !== VERSION)) fail('format');
  const {tracks:list=[],markers=[],active=0,duration=0,position=0,fps=0,selection=[1,1],lastEdit='shift'} = data;
  if (!Array.isArray(list) || list.length>128 || !Array.isArray(selection) || selection.length!==2 ||
      !['shift','in','out'].includes(lastEdit)) fail('format');
  if (project && (!Array.isArray(data.original) || data.original.length !== list.length ||
      !['tracks','markers','active','duration','position','fps','selection'].every(k=>Object.hasOwn(data,k)))) fail('format');
  if (fps !== 0) rate(fps);
  validMs(duration);
  if (validMs(position) > (duration || MAX)) fail('bounds');
  const tracks = list.map(checkTrack);
  const original = project ? data.original.map(checkTrack) : tracks;
  if (project) tracks.forEach((t,i)=>{
    if (list[i].restructured || t.cues.length !== original[i].cues.length) t.restructured = true;
  });
  // Integer SRT timestamps alone cannot retain the remainder of a frame.
  // Store it separately so that one nudge, reload, one nudge equals two nudges.
  if (project && data.precision !== undefined) {
    if (!Array.isArray(data.precision)) fail('format');
    for (const row of data.precision) {
      if (!Array.isArray(row) || row.length !== 4) fail('format');
      const [i,n,start,end] = row;
      if (![i,n].every(Number.isInteger) || ![start,end].every(Number.isFinite)) fail('format');
      const target = tracks[i]?.cues[n];
      if (!target || round(start)!==target.start || round(end)!==target.end || carry.has(target)) fail('format');
      carry.set(target,{start,end});
    }
  }
  if (!Number.isInteger(active) || active < 0 || active >= (tracks.length || 1)) fail('track');
  return {
    tracks, original,
    markers:checkMarkers(markers,duration), active, duration, position, fps, lastEdit,
    selection:checkRange(selection,tracks[active]?.cues.length || 1)
  };
}
function state(s) {
  const {tracks,original,markers,active,selection,position,lastEdit} = s;
  return {tracks,original,markers,active,selection:[...selection],position,lastEdit};
}
function answer(action,changed=false,count=0) { return {action,changed,count}; }

export function createSession(data = {}) {
  let cuts = [];
  const history = [], future = [];
  const s = {
    ...restore(data),
    get canUndo() { return history.length > 0; },
    get canRedo() { return future.length > 0; },
    snapshot() {
      const precision = [];
      s.tracks.forEach((t,i)=>t.cues.forEach((c,n)=>{
        const exact = carry.get(c);
        if (exact) precision.push([i,n,exact.start,exact.end]);
      }));
      return structuredClone({format:VERSION,...state(s),fps:s.fps,duration:s.duration,precision});
    },
    setCuts(times) {
      if (!Array.isArray(times)) fail('format');
      cuts = times.map(bounded).sort((a,b)=>a-b);
    },
    audit() { return inspect(s,cuts); },
    editCue({start,end,text} = {}) {
      const track = s.tracks[s.active];
      if (track?.locked) fail('locked');
      const [a,b] = checkRange(s.selection,track?.cues.length);
      if (a!==b) fail('range');
      const old = track.cues[a-1], raw = carry.get(old) || old;
      const item = cue(start===old.start ? raw.start : validMs(start),end===old.end ? raw.end : validMs(end),text,old.settings);
      if (s.duration && item.end>s.duration && item.end>old.end) fail('bounds');
      const tracks = s.tracks.slice(), cues = track.cues.slice();
      cues[a-1] = item;
      tracks[s.active] = {...track,cues};
      return commit('text',{tracks},1);
    },
    addTrack(track) {
      if (s.tracks.length >= 128) fail('track');
      const t = checkTrack(track,s.tracks.length);
      const n = atCue(t.cues,s.position);
      commit('add',{tracks:[...s.tracks,t],original:[...s.original,t],active:s.tracks.length,selection:[n,n]});
      return s.active;
    },
    run
  };
  function bounded(t) {
    if (validMs(t) > (s.duration || MAX)) fail('bounds');
    return t;
  }
  function clock(x) {
    if (/^(here|此处|此處|当前|當前)$/i.test(x)) return s.position;
    if (/^#\d+$/.test(x)) return timeAtFrame(Number(x.slice(1)),s.fps);
    const ref = /^@(\d+)([+-].+)?$/.exec(x);
    if (!ref) return parseClock(x);
    if (!s.markers[+ref[1]-1]) fail('range');
    return validMs(round(s.markers[+ref[1]-1].time + (ref[2]?delta(ref[2],s.fps):0)));
  }
  function commit(action, next, count=0) {
    history.push(state(s));
    if (history.length>100) history.shift();
    future.length=0;
    Object.assign(s, {lastEdit:'shift'}, next);
    return answer(action,true,count);
  }
  function run(command) {
    const {op,arg,spec,noEnglish} = parse(command,s.lastEdit);
    let m;
    const {active,tracks,position,markers,selection,duration,fps} = s;
    const track = tracks[active], cues = track?.cues || [];
    const max = duration || MAX;
    if (arg && ['undo','redo','reset','compare','audit','delete'].includes(op)) fail('invalid');
    if (op === 'undo' || op === 'redo') {
      const [from,to] = op === 'undo' ? [history,future] : [future,history];
      if (!from.length) fail(op);
      to.push(state(s));
      Object.assign(s,from.pop());
      return answer(op,true);
    }
    if (['goto','frame','step'].includes(op)) {
      let t;
      if (op === 'goto') t = clock(arg);
      if (op === 'frame') {
        if (!/^\d+$/.test(arg)) fail('invalid');
        t = timeAtFrame(+arg,fps);
        if (duration && t>=duration) fail('bounds');
      }
      if (op === 'step') {
        m = /^([+-]?\d+)f?$/i.exec(arg);
        if (m) {
          t = timeAtFrame(frameAtTime(position,fps)+Number(m[1]),fps);
          if (duration && t>=duration) fail('bounds');
        } else t = round(position + delta(arg,fps));
      }
      const n = atCue(cues,t);
      Object.assign(s,{position:bounded(t),selection:[n,n],lastEdit:'shift'});
      return answer('goto');
    }
    if (op === 'select' || op === 'track') {
      const match = /^(S\d+)(?:\s+(.*))?$/i.exec(arg);
      const i = op === 'track' ? trackId(arg,tracks) : match ? trackId(match[1],tracks) : active;
      const data = tracks[i]?.cues || [];
      const scope = op === 'track' ? '' : match ? match[2] : arg;
      if (!scope && op === 'select' && !match) fail('range');
      const n = atCue(data,position);
      const chosen = scope ? range(scope,data.length) : [n,n];
      Object.assign(s,{active:i,selection:chosen,lastEdit:'shift',
        position:scope ? Math.min(max,data[chosen[0]-1].start) : position});
      return answer('select');
    }
    if (op === 'lock' || op === 'unlock') {
      const id = trackId(arg || String(active+1),tracks), locked = op === 'lock';
      if (tracks[id].locked === locked) return answer(op);
      const next = tracks.slice();
      next[id] = {...next[id],locked};
      return commit(op,{tracks:next});
    }
    if (op === 'mark') {
      m = /^(#\d+|here|\d+(?::\d+){0,2}(?:[.,]\d+)?s?)(?:\s+([\s\S]+))?$/i.exec(arg);
      const mark = {time:m?bounded(clock(m[1])):position,label:m?m[2]||'':arg};
      return commit(op,{markers:[...markers,mark].sort((a,b)=>a.time-b.time)});
    }
    if (op === 'unmark') {
      if (!/^\d+$/.test(arg) || !markers[+arg-1]) fail('range');
      return commit(op,{markers:markers.filter((_,i)=>i!==+arg-1)});
    }
    if (op === 'preview') {
      const [before,after,...rest] = arg ? arg.split(/\s+/) : ['-3s','+5s'];
      if (!before?.startsWith('-') || !after?.startsWith('+') || rest.length) fail('invalid');
      const start = Math.max(0,round(position+delta(before,fps)));
      const end = Math.min(max,round(position+delta(after,fps)));
      return {...answer(op),start,end};
    }
    if (op === 'audit') return {...answer(op),issues:s.audit()};
    if (op === 'compare') return answer(op);
    if (op === 'export') {
      if (!cues.length) fail('empty');
      const format = arg.toLowerCase();
      if (!['srt','vtt'].includes(format)) fail('invalid');
      return {...answer(op),format,content:format==='srt'?exportSrt(cues):exportVtt(cues)};
    }
    if (!['shift','in','out','split','merge','add','delete','text','sync','reset','calibrate'].includes(op)) fail('invalid');
    const i = op==='sync' ? trackId(arg,tracks) : active;
    const target = tracks[i];
    if (target?.locked || (noEnglish && /(?:^|\W)en(?:g|glish)?(?:\W|$)|英[文語语]/i.test(target?.lang+' '+target?.name))) fail('locked');
    if (!cues.length && op!=='add' && op!=='reset') fail('empty');
    const next = tracks.slice();
    // Only copy the touched track. The old array and its cues stay immutable,
    // including on validation errors in the middle of a range.
    function save(rows, sel, count, extra={}) {
      next[i] = {...target,cues:rows};
      // A later insertion can restore the original count without restoring cue identity.
      if (rows.length !== target.cues.length) next[i].restructured = true;
      if (op === 'reset') delete next[i].restructured;
      return commit(op,{tracks:next,selection:sel,...extra},count);
    }
    if (op==='add') {
      m = /^(\S+)\s+(\S+)\s+([\s\S]+)$/.exec(arg);
      if (!m) fail('invalid');
      const item = cue(bounded(clock(m[1])),bounded(clock(m[2])),m[3]);
      const k = cues.findIndex(c=>c.start>item.start);
      const rows = cues.slice(), idx = k<0?rows.length:k;
      rows.splice(idx,0,item);
      if (!track) {
        const empty = {name:'S1',cues:[],locked:false};
        return commit(op,{tracks:[{...empty,cues:rows,restructured:true}],original:[empty],selection:[1,1],position:item.start},1);
      }
      return save(rows,[idx+1,idx+1],1,{position:item.start});
    }
    if (op==='reset') {
      if (!track) fail('empty');
      const rows = s.original[active].cues;
      const n = atCue(rows,position);
      return save(rows,[n,n],rows.length);
    }
    if (op==='calibrate') {
      const args = arg.split(/\s+/);
      if (args.length!==2) fail('anchors');
      const rows = drift(cues,clock(args[0]),clock(args[1]));
      if (rows.some(c=>c.end>max)) fail('bounds');
      return save(rows,[1,rows.length],rows.length);
    }
    const scope = spec || (op==='merge'?arg:'');
    const [a,b] = scope ? range(scope,cues.length) : checkRange(selection,cues.length);
    const first = cues[a-1], count = b-a+1, rows = target.cues.slice();
    if (op==='sync') {
      if (i===active || cues.length !== rows.length) fail('mismatch');
      for (let k=a-1;k<b;k++) {
        const t = carry.get(cues[k]) || cues[k];
        rows[k] = cue(t.start,t.end,rows[k].text,rows[k].settings);
        bounded(rows[k].end);
      }
      return save(rows,[a,b],count);
    }
    if (op==='delete') {
      rows.splice(a-1,count);
      const n = Math.max(1,Math.min(a,rows.length));
      return save(rows,[n,n],count);
    }
    if (op==='merge') {
      if (a===b) fail('range');
      let start = first.start, end = first.end;
      const parts = [];
      for (let k=a-1;k<b;k++) {
        start = Math.min(start,cues[k].start);
        end = Math.max(end,cues[k].end);
        if (parts.at(-1)!==cues[k].text) parts.push(cues[k].text);
      }
      rows.splice(a-1,count,cue(start,end,parts.join('\n'),first.settings));
      return save(rows,[a,a],count,{position:Math.min(start,max)});
    }
    if (op==='split') {
      if (a!==b) fail('range');
      const time = arg ? bounded(clock(arg)) : position;
      rows.splice(a-1,1,cue(first.start,time,first.text,first.settings),cue(time,first.end,first.text,first.settings));
      return save(rows,[a,a+1],1,{position:time});
    }
    if (op==='text') {
      if (a!==b) fail('range');
      const raw = carry.get(first) || first;
      rows[a-1] = cue(raw.start,raw.end,arg.replace(/\\n/g,'\n'),first.settings);
      return save(rows,[a,b],1);
    }
    const relative = op==='shift' || /^[+-]/.test(arg);
    const amount = relative ? delta(arg,fps) : clock(arg);
    if (!relative && count!==1) fail('range');
    const adjust = v=>relative?v+amount:amount;
    for (let k=a-1;k<b;k++) {
      const c = cues[k], {start,end} = carry.get(c) || c;
      rows[k] = cue(op==='out'?start:adjust(start),op==='in'?end:adjust(end),c.text,c.settings);
      if (rows[k].end > max && rows[k].end > c.end) fail('bounds');
    }
    return save(rows,[a,b],count,{lastEdit:op,position:scope ? Math.min(rows[a-1].start,max) : position});
  }
  return s;
}
