'use strict';
const {lessons,questions,files,chapters,days,strategy,sprint,drills,mock}=COURSE;
const main=document.querySelector('main'), modal=document.querySelector('dialog');
const modules=[['home','⌂','复习总览'],['plan','▤','复习策略'],['study','▦','复习内容'],['bank','✎','题目讲解'],['traps','△','易错速查'],['mock','◷','限时自测'],['progress','◔','学习进度'],['sources','▧','资料索引']];
const lessonMap=new Map(lessons.map(l=>[l.id,l]));
const qMap=new Map(questions.map(q=>[q.id,q]));
const storageKey='yanxun-physics-final-v1';
let saved={},storageOK=true,filterText='',bankStatus='all',currentSource=null;
const localFiles=new Map();
try {saved=JSON.parse(localStorage.getItem(storageKey)||'{}')||{};} catch {storageOK=false;}
const state={units:new Set((Array.isArray(saved.units)?saved.units:[]).filter(x=>lessonMap.has(x))),done:new Set((Array.isArray(saved.done)?saved.done:[]).filter(x=>qMap.has(x))),flags:new Set((Array.isArray(saved.flags)?saved.flags:[]).filter(x=>qMap.has(x)))};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const renderedMath=new Map();
function mathSlot(tex,block){
 return '<span class="'+(block?'math-display':'math-inline')+'" data-tex="'+esc(tex.trim())+'"></span>';
}
function rich(value){
 const text=String(value), tokens=/\$\$([\s\S]+?)\$\$|\$([^$\n]+)\$([。，、；：？！）]?)/g;
 let result='',end=0;
 for(const m of text.matchAll(tokens)){
  result+=esc(text.slice(end,m.index));
  if(m[1]!==undefined)result+=mathSlot(m[1],true);
  else if(m[3])result+='<span class="math-with-punctuation">'+mathSlot(m[2],false)+esc(m[3])+'</span>';
  else result+=mathSlot(m[2],false);
  end=m.index+m[0].length;
 }
 return result+esc(text.slice(end));
}
function typeset(scope){
 for(const el of scope.querySelectorAll('[data-tex]')){
  if(el.closest('details:not([open])'))continue;
  const tex=el.dataset.tex,block=el.classList.contains('math-display');
  const key=(block?'D':'I')+tex;
  if(!renderedMath.has(key)){
   renderedMath.set(key,katex.renderToString(tex,{displayMode:block,output:'htmlAndMathml',strict:'ignore',trust:false,throwOnError:true}));
  }
  el.innerHTML=renderedMath.get(key);
  el.removeAttribute('data-tex');
 }
}
function formulaList(l){
 return '<div class="formula-list">'+l.formulas.map(([label,tex])=>
  '<div class="formula-row"><div class="formula-label">'+esc(label)+'</div>'+mathSlot(tex,true)+'</div>'
 ).join('')+'</div>';
}
function solution(steps,check){
 return '<div class="solution"><ol>'+steps.map(step=>'<li>'+rich(step)+'</li>').join('')+
  '</ol><div class="self-check"><b>验算</b><div>'+rich(check)+'</div></div></div>';
}
main.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'&&e.target.open)typeset(e.target);},true);
const link=(url,label,cls='')=>'<a class="'+cls+'" href="'+esc(url)+'">'+esc(label)+'</a>';
const button=(label,type,id,on)=>'<button type="button" data-act="'+type+'" data-id="'+id+'" aria-pressed="'+on+'" class="'+(type==='flag'&&on?'flagged':'')+'">'+esc(label)+'</button>';
const hd=(title,desc='')=>'<header class="head"><h1>'+esc(title)+'</h1>'+(desc?'<p>'+esc(desc)+'</p>':'')+'</header>';
const h2=(title,url,label)=>'<div class="section-head"><h2>'+esc(title)+'</h2>'+(url?link(url,label):'')+'</div>';
const block=(a,b)=>'<article class="box"><h3>'+esc(a)+'</h3><p>'+rich(b)+'</p></article>';
const dl=n=>link('笔记/'+encodeURIComponent(n)+'.md','下载 Markdown · '+n.replace(/^\d+-/,''),'download').replace('<a ','<a download ');
const row=(url,a,b)=>'<a class="row" href="'+esc(url)+'"><span><b>'+esc(a)+'</b><small>'+rich(b)+'</small></span><span aria-hidden="true">↗</span></a>';
const src=(k,p)=>link('#source/'+k+'/'+(String(p).match(/\d+/)||['1'])[0],(k.startsWith('s')?'§'+k.slice(1):files[k].name.replace('.pdf',''))+' · 第 '+p+' 页');
const ids=Object.keys(chapters);
function counts(ch){
 const ls=lessons.filter(x=>!ch||x.chapter===Number(ch)),qs=questions.filter(x=>!ch||x.chapter===Number(ch));
 const lu=ls.filter(x=>state.units.has(x.id)).length,qd=qs.filter(x=>state.done.has(x.id)).length;
 return {lu,qd,n:ls.length,m:qs.length,pc:Math.round(100*(lu+qd)/(ls.length+qs.length||1))};
}
function save(){try{localStorage.setItem(storageKey,JSON.stringify({units:[...state.units],done:[...state.done],flags:[...state.flags]}));}catch{storageOK=false;}}
function updateRail(){const c=counts();document.querySelector('#rail-stat').textContent=c.pc+'%';document.querySelector('#rail-bar').value=c.pc;document.querySelector('#storage-info').textContent=storageOK?'保存在当前浏览器':'本次会话有效，浏览器存储受限';}
function chapterCards(){return '<div class="grid">'+ids.map(c=>{const st=counts(c);return '<a class="card" href="#study/'+c+'"><span class="kicker">第 '+c+' 章</span><h3>'+esc(chapters[c][0])+'</h3><p>'+esc(chapters[c][2])+'</p><span class="card-foot"><span>'+st.lu+'/'+st.n+' 节已掌握</span><b aria-hidden="true">↗</b></span></a>';}).join('')+'</div>';}
function home(){
 const c=counts(),next=lessons.find(l=>!state.units.has(l.id));
 const nextQ=questions.find(q=>!state.done.has(q.id));
 const go=next?'#unit/'+next.id:nextQ?'#q/'+nextQ.id:'#progress';
 return hd('期末复习总览','电磁学与波动光学 · 第 10–15 章')+
 '<section class="hero"><div><small>我的进度　'+c.pc+'%</small><h2>'+esc(next?'下一节 · '+next.title:nextQ?'继续练习课件题':'复习任务已完成')+'</h2><p>知识点 '+c.lu+' / '+c.n+'　 ·　习题 '+c.qd+' / '+c.m+'</p>'+link(go,next?'进入知识点 →':nextQ?'继续做题 →':'查看进度 →','button')+'</div><figure><a href="#q/10-2_1" aria-label="阅读圆环轴线电场例题"><canvas id="field-graph" role="img" aria-label="圆环轴上电场大小从中心的零升至峰值，再随距离增加而下降"></canvas></a><figcaption>圆环轴上电场 · 峰值在 x = R/√2</figcaption></figure></section>'+
 h2('按章节复习','#study','全部知识点 ↗')+chapterCards()+
 h2('本轮练习','#bank','全部题目 ↗')+'<div class="box-split"><div class="box"><h3>先写，再对答案</h3>'+row('#q/10-4_1','改选电势零点','静电场 · 参考点')+row('#q/14-2_2','电流在变，线框也在动','电磁感应 · 全导数')+'</div><div class="box"><h3>按时间安排</h3>'+row('#plan','七天复习与两天冲刺','按每天的验收标准推进')+row('#mock','45 分钟混合自测','6 题 · 40 分 · 附自评分细则')+'</div></div>';
}
function graph(){const cn=document.querySelector('#field-graph');if(!cn)return;
 const ratio=window.devicePixelRatio||1,w=cn.clientWidth,h=cn.clientHeight;if(!w||!h)return;cn.width=w*ratio;cn.height=h*ratio;const g=cn.getContext('2d');g.scale(ratio,ratio);
 const left=24,right=w-14,top=16,base=h-20,xx=t=>left+(right-left)*t/3.6,yy=v=>base-(base-top)*v/.42;
 g.strokeStyle='#486955';g.lineWidth=1;for(const t of [0,.1,.2,.3,.4]){g.beginPath();g.moveTo(left,yy(t));g.lineTo(right,yy(t));g.stroke();}
 g.strokeStyle='#85a58b';g.beginPath();g.moveTo(left,top);g.lineTo(left,base);g.lineTo(right,base);g.stroke();
 g.strokeStyle='#e5ed9c';g.lineWidth=2.6;g.beginPath();for(let j=0;j<=170;j++){const t=3.6*j/170,y=t/Math.pow(1+t*t,1.5);if(j===0)g.moveTo(xx(t),yy(y));else g.lineTo(xx(t),yy(y));}g.stroke();
 const peak=1/Math.sqrt(2);g.fillStyle='#fae285';g.beginPath();g.arc(xx(peak),yy(2/(3*Math.sqrt(3))),3.5,0,2*Math.PI);g.fill();
 g.font='11px Segoe UI, sans-serif';g.fillStyle='#c9dfc8';g.fillText('E / (kQ/R²)',left+3,12);g.fillText('0',left-9,base+12);g.fillText('x/R',right-15,base+15);
}
function plan(){return hd('复习策略','用一道闭卷题判断该先补概念，还是先练计算。')+block(...strategy[0])+h2('七天安排')+days.map(([d,t,tm,a,g,k])=>'<article class="day"><div class="date">'+esc(d)+'<small>'+esc(tm)+'</small></div><div><h3>'+link(k==='mock'||k==='traps'?'#'+k:'#unit/'+k,t)+'</h3><p>'+esc(a)+'</p><small>验收　'+esc(g)+'</small></div></article>').join('')+h2('时间紧时')+sprint.map(x=>block(...x)).join('')+h2('怎样取舍')+strategy.slice(1).map(x=>block(...x)).join('')+'<div class="meta">'+src('s14-7','32–34')+'　'+src('s10-1','31')+'</div>'+dl('01-复习策略');}
const chapterChips=(prefix,cur)=>'<div class="chips">'+link('#'+prefix,'全部',!cur?'active':'')+ids.map(c=>link('#'+prefix+'/'+c,'第 '+c+' 章',c===cur?'active':'')).join('')+'</div>';
function lesson(l,standalone=false){
 const id=l.id,completed=state.units.has(id),tag='<span class="tag '+(l.level==='重点'?'hot':'')+'">'+l.level+'</span>';
 const title=standalone?'<div class="lesson-meta">§'+id+'　'+tag+'</div>':'<div class="kicker">§'+id+'</div><h3>'+esc(l.title)+' '+tag+'</h3>';
 return '<article class="lesson" id="lesson-'+id+'">'+title+
  '<p>'+rich(l.explain)+'</p>'+formulaList(l)+'<h4>解题思路</h4>'+
  l.walk.map(t=>'<p>'+rich(t)+'</p>').join('')+
  '<div class="self-check"><b>检验</b><div>'+rich(l.check)+'</div></div>'+
  '<p class="note"><b>易错点　</b>'+rich(l.trap)+'</p><p><b>掌握标准　</b>'+rich(l.goal)+'</p>'+
  '<p class="meta">'+src('s'+id,l.pages)+'</p><div class="qbuttons">'+
  button(completed?'✓ 已掌握':'标为已掌握','unit',id,completed)+link('#bank/'+id,'练本节题 →','question-jump')+'</div></article>';
}
function study(c){if(!chapters[c])return hd('复习内容','每节列出方法、公式、易错点和闭卷验收标准。')+chapterCards()+h2('按重点进入')+lessons.filter(l=>l.level==='重点').map(l=>row('#unit/'+l.id,'§'+l.id+'　'+l.title,l.goal)).join('');
 return hd('第 '+c+' 章 · '+chapters[c][0],chapters[c][1])+chapterChips('study',c)+lessons.filter(l=>l.chapter===+c).map(lesson).join('')+dl(c+'-'+chapters[c][0]);}
function unit(id){const l=lessonMap.get(id);if(!l)return study();const near=lessons[lessons.indexOf(l)+1];return link('#study/'+l.chapter,'← 第 '+l.chapter+' 章','back')+hd(l.title)+lesson(l,true)+(near?row('#unit/'+near.id,'下一节 · '+near.title,'§'+near.id):'')+dl(l.chapter+'-'+chapters[l.chapter][0]);}
function problem(q,open=false){const done=state.done.has(q.id),flag=state.flags.has(q.id);return '<article class="problem" id="problem-'+q.id+'"><div class="meta">'+esc(q.kind)+'　'+src('s'+q.section,q.pages)+'</div><h3>'+link('#q/'+q.id,q.title)+'</h3><p class="stem">'+rich(q.stem)+'</p><details'+(open?' open':'')+'><summary>查看分步解析</summary>'+solution(q.steps,q.check)+'<p class="note"><b>易踩坑　</b>'+rich(q.trap)+'</p></details><div class="qbuttons">'+button(done?'✓ 已独立做对':'标为独立做对','done',q.id,done)+button(flag?'已加入待重做':'加入待重做','flag',q.id,flag)+link('#unit/'+q.section,'对应知识点','question-jump')+'</div></article>';}
function bank(route){
 const c=String(route||'').split('-')[0],specific=route&&route.includes('-')&&lessonMap.has(route);
 return hd('题目讲解','先在纸上画图列式，再展开解析核对第一处不同。')+chapterChips('bank',c)+(specific?'<p class="quiet">当前小节　§'+esc(route)+' '+esc(lessonMap.get(route).title)+'</p>':'')+
 '<div class="toolbar"><input id="search" aria-label="搜索题目" type="search" placeholder="搜题目或概念，如 接地、光栅、转动棒" value="'+esc(filterText)+'"><select id="bank-status" aria-label="按做题状态筛选"><option value="all">全部状态</option><option value="todo">尚未做对</option><option value="flags">待重做</option><option value="done">已独立做对</option></select></div><div id="matches"></div>'+(chapters[c]?dl(c+'-课件题解析'):'');
}
function results(route){
 const list=document.querySelector('#matches');if(!list)return;
 const c=String(route||'').split('-')[0],specific=route&&route.includes('-'),term=filterText.toLowerCase().trim();
 const matches=questions.filter(q=>(!c||String(q.chapter)===c)&&(!specific||q.section===route)&&(bankStatus==='all'||(bankStatus==='flags'?state.flags.has(q.id):bankStatus==='done'?state.done.has(q.id):!state.done.has(q.id)))&&(!term||[q.title,q.stem,q.trap,...q.steps,q.check,lessonMap.get(q.section).title].join(' ').toLowerCase().includes(term)));
 list.innerHTML='<p class="summaryline" role="status">'+matches.length+' 道题</p>'+(matches.map(q=>problem(q)).join('')||'<p class="empty">当前条件下没有题目。可以更换关键词或学习状态。</p>');typeset(list);}
function trapPage(c){const ls=lessons.filter(l=>!chapters[c]||l.chapter===Number(c));return hd('易错速查','考前逐项问自己：我用的公式需要什么条件？')+chapterChips('traps',c)+ls.map(l=>'<article class="box"><h3>'+link('#unit/'+l.id,'§'+l.id+' '+l.title)+'</h3><p class="note">'+rich(l.trap)+'</p><details><summary>核对公式与条件</summary>'+formulaList(l)+'</details><p>'+link('#bank/'+l.id,'用题目验证 →','question-jump')+'</p></article>').join('')+'<div class="links">'+dl('03-易错点')+dl('02-公式速查')+'</div>';}
function exam(){
 return hd('45 分钟限时自测','原创混合训练 · 6 道题 · 40 分。先闭卷做完，再展开答案评分。')+
 mock.map(([s,t,stem,steps,r,k,check],i)=>'<article class="problem"><div class="meta">第 '+(i+1)+' 题　'+esc(s)+'</div><h3>'+esc(t)+'</h3><p class="stem">'+rich(stem)+'</p><details><summary>答案与得分点</summary>'+solution(steps,check)+'<p><b>自评分　</b>'+esc(r)+'</p>'+link('#unit/'+k,'回看知识点')+'</details></article>').join('')+dl('04-限时自测');
}
function exportProgress(){const lines=['# yanxun的大物复习 · 学习进度','',new Date().toLocaleDateString('zh-CN')+' · 总进度 '+counts().pc+'%',''];for(const c of ids){lines.push('## 第 '+c+' 章 · '+chapters[c][0],'');for(const l of lessons.filter(x=>x.chapter===+c))lines.push('- ['+(state.units.has(l.id)?'x':' ')+'] 掌握 §'+l.id+' '+l.title);for(const q of questions.filter(x=>x.chapter===+c))lines.push('- ['+(state.done.has(q.id)?'x':' ')+'] 独立做对 '+q.title+(state.flags.has(q.id)?'（待重做）':''));lines.push('');}const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='大物复习-我的进度.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function progress(){const st=counts();const flags=questions.filter(q=>state.flags.has(q.id));return hd('学习进度',storageOK?'进度保存在当前浏览器。只在能闭卷完成时勾选。':'浏览器未允许保存，当前进度仅在本次会话有效。')+'<button class="smallbtn" data-export>导出当前进度为 Markdown</button>'+
 '<div class="box"><h2>总进度 '+st.pc+'%</h2><progress max="100" value="'+st.pc+'"></progress><p>已掌握 '+st.lu+' / '+st.n+' 节 · 已独立做对 '+st.qd+' / '+st.m+' 题</p><small>每节和每道题各计一项。加入待重做会撤销该题的做对标记。</small></div>'+
 '<div class="box"><table class="list-table"><thead><tr><th>章节</th><th>掌握小节</th><th>独立做对</th><th>进度</th></tr></thead><tbody>'+ids.map(c=>{const v=counts(c);return '<tr><td>'+link('#study/'+c,'第 '+c+' 章')+'</td><td>'+v.lu+' / '+v.n+'</td><td>'+v.qd+' / '+v.m+'</td><td>'+v.pc+'%</td></tr>';}).join('')+'</tbody></table></div>'+h2('待重做 · '+flags.length+' 题')+(flags.map(q=>problem(q)).join('')||'<p class="empty">题目下点“加入待重做”，就能在这里集中复习。</p>')+dl('00-复习目录');}
function sourcePage(k,page){
 if(!files[k])return sources();const f=files[k];let n=Math.trunc(Number(page));if(!Number.isFinite(n))n=1;n=Math.max(1,Math.min(f.pages,n));
 return link('#sources','← 全部资料','back')+hd(f.name,'原文件 · 共 '+f.pages+' 页')+'<div class="box"><h2>第 '+n+' 页</h2><p>'+esc(f.type==='PPT'?'打开演示文稿后，在幻灯片缩略图中定位到所标页。':'打开后按 PDF 文件页序核对题干、图形与解答。')+'</p><div class="actions"><button class="button" data-source="'+k+'" data-page="'+n+'">打开原'+(f.type==='PPT'?'课件':' PDF')+'</button></div></div>'+(k.startsWith('s')?row('#unit/'+k.slice(1),'对应知识点',lessonMap.get(k.slice(1)).title):'');}
function sources(){return hd('资料索引','按课件的实际节号和文件页序定位。遇到新旧教材题号不一致，先核对题干。')+
 '<div class="box"><h3>原件在「大雾下」文件夹</h3><p>桌面版可直接打开相邻文件夹中的原件。在线版首次打开原件时，选择本机资料文件夹；文件只在本页读取。</p></div>'+
 h2('27 份课件')+lessons.map(l=>row('#source/s'+l.id+'/'+l.pages.match(/\d+/)[0],files['s'+l.id].name,'全 '+files['s'+l.id].pages+' 页 · 重点阅读第 '+l.pages+' 页')).join('')+
 h2('课后答案与专题')+Object.entries(drills).map(([c,blocks])=>'<article class="box"><h3>'+esc(files['p'+c].name)+'</h3>'+blocks.map(([p,t])=>row('#source/p'+c+'/'+p.match(/\d+/)[0],t,'第 '+p+' 页')).join('')+'</article>').join('')+'<div class="box"><h3>接地导体表面电荷分布问题解析</h3>'+[['1–2','外电荷旁的金属球'],['3–4','平行板'],['4–6','同心球与球壳']].map(([p,t])=>row('#source/pground/'+p[0],t,'第 '+p+' 页')).join('')+'</div>'+dl('05-资料索引');}
function route(){
 const [section,view,item,extra]=location.hash.slice(1).split('/');
 if(!section||section==='home'||section==='main')return {scope:'portal'};
 if(Object.hasOwn(SUBJECTS,section))return {scope:section,v:view,k:item};
 if(section==='physics')return {scope:'physics',v:view||'home',k:item,p:extra};
 return {scope:'physics',v:section,k:view,p:item};
}
function render(){const {scope,v,k,p}=route();let view,active=v;
 headerTabs(scope);
 if(scope==='portal'){main.innerHTML=portal();document.title=portalTitle;return;}
 if(scope!=='physics'){renderModule(SUBJECTS[scope],v,k);return;}
 switch(v){case 'plan':view=plan();break;case 'study':view=study(k);break;case 'unit':active='study';view=unit(k);break;case 'bank':view=bank(k);break;case 'q':active='bank';view=qMap.has(k)?link('#bank/'+qMap.get(k).chapter,'← 本章题目','back')+hd('课件题讲解')+problem(qMap.get(k)):bank();break;case 'traps':view=trapPage(k);break;case 'progress':view=progress();break;case 'mock':view=exam();break;case 'sources':view=sources();break;case 'source':active='sources';view=sourcePage(k,p);break;default:active='home';view=home();}
 document.querySelector('#nav').innerHTML=modules.map(([id,s,t])=>'<a href="#'+id+'"'+(active===id?' aria-current="page"':'')+'><span class="nav-symbol" aria-hidden="true">'+s+'</span>'+t+'</a>').join('');
 document.querySelector('#nav a[href="#home"]').setAttribute('href','#physics');
 main.innerHTML=view;updateRail();if(v==='bank'){document.querySelector('#bank-status').value=bankStatus;results(k);}typeset(main);graph();document.title=(active==='home'?'':modules.find(m=>m[0]===active)[2]+' · ')+'大物 · '+portalTitle;
}
function sourceLink(k,n){const f=files[k];const found=localFiles.get(f.name);let u;if(found){u=URL.createObjectURL(found);}else if(location.protocol==='file:'){u='../'+encodeURIComponent('大雾下')+'/'+encodeURIComponent(f.name);}else{return null;}
 const a=document.createElement('a');a.href=u+(f.type==='PDF'?'#page='+n:'');a.target='_blank';a.rel='noopener';if(found&&f.type==='PPT'){a.download=f.name;}a.textContent=f.type==='PDF'?'查看 PDF 第 '+n+' 页':'打开课件，定位第 '+n+' 页';a.className='button file-open';if(found)setTimeout(()=>URL.revokeObjectURL(u),600000);return a;}
function showSource(k,n){currentSource=[k,n];const el=document.querySelector('#source-message');el.innerHTML='<h2>'+esc(files[k].name)+'</h2><p>第 '+n+' 页 · '+esc(files[k].type==='PPT'?'PPT 打开后按页码定位。':'PDF 支持按文件页码定位。')+'</p>';const a=sourceLink(k,n);if(a)el.append(a);else el.insertAdjacentHTML('beforeend','<p>请选择桌面「大雾下」文件夹。网页仅匹配这 32 份课程文件，刷新后需要重新选择。</p>');document.querySelector('#file-status').textContent='';if(!modal.open)modal.showModal();}
document.querySelector('#pick-files').addEventListener('change',e=>{const names=new Set(Object.values(files).map(f=>f.name));localFiles.clear();for(const f of e.target.files)if(names.has(f.name))localFiles.set(f.name,f);if(currentSource){showSource(...currentSource);document.querySelector('#file-status').textContent='已匹配 '+localFiles.size+' / 32 份资料。'+(!localFiles.has(files[currentSource[0]].name)?'所选文件夹缺少本题原件。':'');}e.target.value='';});
main.addEventListener('input',e=>{if(e.target.id==='search'){filterText=e.target.value;results(route().k);}});
main.addEventListener('change',e=>{if(e.target.id==='bank-status'){bankStatus=e.target.value;results(route().k);}});
main.addEventListener('click',e=>{const {scope,v}=route();if(Object.hasOwn(SUBJECTS,scope)){onModuleClick(e,SUBJECTS[scope],v);return;}if(e.target.closest('[data-export]')){exportProgress();return;}const source=e.target.closest('[data-source]');if(source){showSource(source.dataset.source,+source.dataset.page);return;}const b=e.target.closest('[data-act]');if(!b)return;
 const {act,id}=b.dataset,set=state[{unit:'units',flag:'flags',done:'done'}[act]],on=!set.has(id);if(on)set.add(id);else set.delete(id);
 if(act==='flag'&&on)state.done.delete(id);if(act==='done'&&on)state.flags.delete(id);save();updateRail();
 const par=b.closest('.problem');if(par){const wasOpen=par.querySelector('details').open;const r=route();if((r.v==='progress'&&!state.flags.has(id))||(r.v==='bank'&&bankStatus!=='all')){render();return;}par.outerHTML=problem(qMap.get(id),wasOpen);typeset(document.getElementById('problem-'+id));document.querySelector('#problem-'+CSS.escape(id)+' [data-act="'+act+'"]')?.focus({preventScroll:true});}else if(act==='unit'){b.textContent=on?'✓ 已掌握':'标为已掌握';b.setAttribute('aria-pressed',String(on));}
});
document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();main.focus();main.scrollIntoView();});
window.addEventListener('hashchange',()=>{filterText='';bankStatus='all';render();window.scrollTo(0,0);main.focus({preventScroll:true});});window.addEventListener('resize',graph);render();

