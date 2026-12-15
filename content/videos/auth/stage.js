// Shared deterministic stage for The Glass Sea. The renderer supplies the timeline.
const el = id => document.getElementById(id);
const esc = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let timeline;
async function loadArt(cfg) {
  await Promise.all(Object.values(cfg.art).map(src => {
    const image = new Image();
    image.src = src;
    return image.decode();
  }));
  await document.fonts.ready;
}
window.setupThumb = async cfg => {
  const {video,art} = cfg;
  const [top,bottom,tag] = video.thumb;
  el('scene').innerHTML = `<div class="thumb">
    <div class="label">AUTH &amp; SSO COURSE &nbsp; / &nbsp; EPISODE ${video.episode}</div>
    <h1>${esc(top)}<br><em>${esc(bottom)}</em></h1>
    <strong>${esc(tag)}</strong><footer>DUNDER QUEST</footer></div>`;
  el('bg').src = art.start;
  await loadArt(cfg);
};
window.setup = async tl => {
  timeline = tl;
  render(0);
  await loadArt(tl);
};
function highlight(line) {
  const parts = line.split(/("[^"]*"|'[^']*'|`[^`]*`|\b(?:GET|POST|HTTP\/1\.1|const|function|async|await|return|if|throw|new|type|null|true|false|Bearer|Negotiate|Basic)\b|\b\d{3}\b)/g);
  return parts.map((part,i) => i%2 ? `<span class="${/^["'`]/.test(part)?'string':/^\d/.test(part)?'number':'keyword'}">${esc(part)}</span>` : esc(part)).join('');
}
// Largest font (38px down to 17px) at which the card fits the inspector, wrapping long
// lines. A snippet marked "nowrap" (terminal tables like klist's, whose columns break
// when wrapped) first tries to fit unwrapped, down to 22px.
function fit(code, height, nowrap) {
  const longest = Math.max(...code.map(line => line.length));
  if (nowrap) for (let size = 38; size >= 22; size--) {
    if (longest <= Math.floor(1040 / (size * .6)) && code.length * size * 1.26 <= height) return size;
  }
  for (let size = 38; size > 17; size--) {
    const per = Math.floor(1040 / (size * .6));
    const rows = code.reduce((n, line) => n + Math.max(1, Math.ceil(line.length / per)), 0);
    if (rows * size * 1.26 <= height) return size;
  }
  return 17;
}
window.render = t => {
  const {video,art,beats,actions,chapters,cast} = timeline;
  const state = actions.findLast(a => a.t <= t) || actions[0];
  const chapter = chapters.findLastIndex(c => c.seconds <= t);
  const {heading,detail,kind,columns} = state;
  const pic = art[state.art];
  if (el('bg').src !== pic) el('bg').src = pic;
  el('hud').innerHTML = `<b>THE GLASS SEA &nbsp; / &nbsp; AUTH ${video.episode}</b>
    <span>${esc(chapters[chapter].title)}</span><div class="meter">${chapters.map((_,i)=>`<i class="${i<=chapter?'lit':''}"></i>`).join('')}</div>`;
  let html;
  if(kind==='split') {
    const {code,out,lang,title,nowrap} = video.snippets[state.snippet];
    const size = fit(code, out ? 560 : 660, nowrap);
    html = `<div class="split">
      <div><div class="frame"><img src="${pic}"></div>
      <h2>${esc(heading)}</h2><p>${esc(detail)}</p></div>
      <section><header>${esc(lang)} &nbsp; / &nbsp; ${esc(title)}</header>
      <pre style="font-size:${size}px">${code.map((line,i)=>`<div class="${[].concat(state.focus).includes(i+1)?'current':''}">${highlight(line)||' '}</div>`).join('')}</pre>
      ${out ? `<aside><b>SO</b><pre>${esc(out)}</pre></aside>` : ''}</section></div>`;
  } else if (kind==='diagram') {
    html = `<div class="diagram"><h2>${esc(heading)}</h2><p>${esc(detail)}</p>
    ${state.example ? '<pre class="example">'+esc(state.example.join('\n'))+'</pre>' : ''}
    <div class="columns">${columns.map(([key,value,note])=>`<section><b>${esc(key)}</b><h2>${esc(value)}</h2><p>${esc(note)}</p></section>`).join('')}</div></div>`;
  } else {
    html = `<div class="hero"><b>${kind==='outro'?'CONTINUE THE QUEST':'THE GLASS SEA &nbsp; / &nbsp; EPISODE '+video.episode}</b>
      <h2>${esc(heading)}</h2><p>${esc(detail)}</p>
      ${kind==='outro'?`<strong>${video.url}</strong><div class="label">LIKE &amp; SUBSCRIBE</div>`:''}</div>`;
  }
  el('scene').className = kind;
  if (el('scene').innerHTML !== html) el('scene').innerHTML = html;
  const beat = beats.find(b => t>=b.start-.03 && t<=b.end+.14);
  if(!beat) {el('caption').innerHTML='';return}
  const words = (beat.sentences.findLast(s=>s.start<=t)||beat.sentences[0]).words;
  const active = Math.max(0,words.findLastIndex(w=>w.start<=t));
  // Break long sentences into short, stable groups before highlighting the spoken word.
  let start=0, end=0;
  while(end<=active) {
    start=end;
    let n=0;
    while(end<words.length && n+words[end].text.length<51) n+=words[end++].text.length+1;
    if(start===end) end++;
  }
  el('caption').className=beat.who;
  el('caption').innerHTML=`<b>${esc(cast[beat.who].name)}</b><span>${words.slice(start,end).map((w,i)=>i+start===active?`<em>${esc(w.text)}</em>`:esc(w.text)).join(' ')}</span>`;
};
