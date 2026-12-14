// Deterministic cuts, walk cycles and notebook close-ups, keyed to the voice track.
const el = id => document.getElementById(id);
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let tl;
async function ready() {
  await Promise.all(Object.values(tl.art).map(src => {
    const im = new Image();
    im.src = src;
    return im.decode();
  }));
  await document.fonts.ready;
}
function sprite(name, pose, x, base, scale, flip = false) {
  const dog = name === 'null';
  const w = (dog ? 80 : 64) * scale, h = (dog ? 48 : 128) * scale;
  return `<div class="${dog?'dog':'person'}" style="left:${x}px;top:${base-h}px;width:${w}px;height:${h}px;background-image:url('${tl.art[name]}');background-position-x:${-pose*w}px;transform:scaleX(${flip?-1:1})"></div>`;
}
window.setupThumb = async cfg => {
  tl = cfg;
  const {thumb,episode} = cfg.video;
  el('bg').src = cfg.art.room;
  el('scene').className='cover';
  el('scene').innerHTML=sprite('suspect',3,1390,1240,9,true)+sprite('lt',3,925,1195,8)+sprite('null',0,1240,1090,5)+
    `<div class="slate"><div class="label">JUST ONE MORE JOIN &nbsp; / &nbsp; CASE 0${episode}</div>
     <h1 style="font-size:${Math.min(148,Math.floor(1510/Math.max(thumb[0].length,thumb[1].length)))}px">${thumb[0]}<br><em>${thumb[1]}</em></h1>
     <strong>${thumb[2]}</strong></div>`;
  await ready();
};
window.setup = async cfg => { tl=cfg; render(0); await ready(); };

function documentTable(data) {
  const [first,...rows] = data.split('\n');
  const [title,...cols] = first.split('|');
  const cells = (a,tag) => a.map(c=>`<${tag}><span>${esc(c)}</span></${tag}>`).join('');
  return `<div class="doc"><header>${esc(title)}</header><table><tr>${cells(cols,'th')}</tr>${rows.map(row=>{
    const mark = {'*':'mark','~':'dim','!':'red'}[row[0]];
    return `<tr class="${mark||''}">${cells(row.slice(mark?1:0).split('|'),'td')}</tr>`;
  }).join('')}</table></div>`;
}
function exhibit(shot) {
  const {files,sql} = tl.video;
  const query = shot.query && sql[shot.query][0];
  const listing = query ? esc(query).replace(/\b(SELECT|WHERE|FROM|JOIN|ON|LEFT|ORDER BY|GROUP BY|SUM|COUNT|DISTINCT|SET|UPDATE|RETURNING|BEGIN|ROLLBACK|COMMIT|EXPLAIN|INSERT|INTO|VALUES|CONFLICT|DO NOTHING|AND|AS|AVG|HAVING)\b/g,'<b>$1</b>').split('\n').map(line=>'<div>'+line+'</div>').join('') : '';
  return `<section class="paper"><h2>${esc(shot.heading)}</h2>
    <div class="docs">${files[shot.file].split('//').map(documentTable).join('')}</div>
    ${query?`<pre>${listing}</pre>`:''}</section>`;
}
// Keep a complete phrase in view. Let a silent prediction beat stay silent.
function caption(beat,t) {
  const box=el('caption');
  if (!beat) { box.innerHTML=''; return; }
  const {who,sentences}=beat;
  const line=sentences.findLast(s=>s.start<=t)||sentences[0];
  const chunks=[];
  for(const w of line.words) {
    const last=chunks.at(-1);
    if (!last || last.text.length+w.text.length>75) chunks.push({...w});
    else last.text+=' '+w.text;
  }
  const phrase=chunks.findLast(w=>w.start<=t)||chunks[0];
  box.className=who==='lt'||who==='doris'?who:'sus';
  box.innerHTML=`<b><small>${who==='lt'?'HOMICIDE':who==='doris'?'RECORDS':'WITNESS'}</small>${esc(tl.cast[who].name)}</b><span>${esc(phrase.text)}</span>`;
}
window.render = t => {
  const {actions,art,video,beats}=tl;
  const action=actions.findLast(a=>a.t<=t)||actions[0];
  const beat=beats.find(b=>t>=b.start-.03&&t<=b.end+.1);
  const {scene,heading,file}=action;
  const time=Math.max(0,t-action.t);
  const talk=beat && Math.floor(time*4)%2;
  const lab=file && scene!=='cold';
  const bg=lab?art.desk:art.room;
  if(el('bg').src!==bg) el('bg').src=bg;
  const frame=el('scene');
  frame.className=lab?'lab '+(scene==='ask'?'ask':''):scene==='end'?'cover':scene;
  el('hud').innerHTML=`<b>CASE 0${video.episode}</b> / ${esc(tl.chapters.findLast(c=>c.seconds<=t).title)}<i>Just One More JOIN</i>`;
  const speak=beat?.who;
  let html='';
  if (lab) {
    const labels={ask:'YOUR CALL',proof:'CONFIRMED',phone:'RECORDS',run:'RESULT'};
    const label=labels[scene]||'EXHIBIT';
    html=sprite('lt',speak==='lt'&&talk?1:scene==='proof'?3:2,18,839,5)+sprite('null',0,108,856,3)+exhibit(action);
    html+=`<div class="note">${label}</div>`;
    if(scene==='ask'&&!beat) {
      const remaining=actions.find(a=>a.t>t).t-t;
      html+=`<div class="answer">${'●'.repeat(Math.min(3,Math.ceil(remaining)))}</div>`;
    }
  } else if(scene==='end') {
    html=sprite('lt',3,1180,981,7)+sprite('null',0,1480,891,4)+
      `<div class="end"><span class="label">CASE 0${video.episode} &nbsp; / &nbsp; CLOSED</span><h2>${heading}</h2><div>dunderquest.com/learn/databases</div><div>Play Just One More JOIN &nbsp; • &nbsp; Subscribe</div></div>`;
  } else if(scene==='cold') {
    html=sprite('suspect',talk?1:2,1160,925,7,true)+exhibit(action);
  } else {
    const leaving=scene==='exit';
    const step=Math.min(15,Math.floor(time*7));
    const walking=leaving&&step<15;
    const confronting=scene==='caught';
    html=sprite('suspect',confronting?3:speak===video.suspect&&talk?1:2,1280,855,5,true);
    html+=sprite('lt',walking?4+step%6:confronting?3:speak==='lt'&&talk?1:0,leaving?685-step*39:458,861,5,leaving);
    html+=sprite('null',walking?1+step%4:0,leaving?1000-step*39:825,861,3,leaving);
    html+=`<div class="case"><span>${confronting?'Finding':leaving?'On the way out':'Statement'}</span>${esc(heading)}${confronting?'<br><strong>ON RECORD</strong>':''}</div>`;
  }
  frame.innerHTML=html;
  if (scene==='cold' && video.episode===1 && time>=1.75) {
    const fold=document.createElement('div');
    fold.className='fold';
    fold.innerText='BADGE    • • •';
    fold.style.width=Math.min(100,Math.floor((time-1.75)*10)*20)+'%';
    frame.querySelector('.doc').append(fold);
  }
  if(lab) {
    const sheets=frame.querySelectorAll('table');
    for(const [at,doc,row,col] of action.trace||[]) {
      if(time<at) continue;
      const target=sheets[doc].rows[row].cells[col].firstChild;
      target.className='traced';
      target.style.setProperty('--line',Math.min(100,Math.floor((time-at)*12)*25)+'%');
    }
    if(action.line) frame.querySelectorAll('pre div')[action.line-1].className='focus';
  }
  caption(beat,t);
  const sub=el('caption').querySelector('span');
  if(sub && sub.offsetHeight>160) sub.style.fontSize='46px';
  const page=frame.querySelector('.paper');
  if(page && page.scrollHeight>page.clientHeight) page.classList.add('compact');
};
