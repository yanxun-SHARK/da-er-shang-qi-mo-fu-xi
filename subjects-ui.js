'use strict';

const portalTitle = 'yanxun的期末复习';
const subjectTabs = [['cet6','六级'],['probability','概率论'],['physics','大物']];
const practiceEntry = {title:'章师爱刷题',href:'practice/index.html'};
const subjectMenu = [
 ['','⌂','复习总览'],['plan','▤','复习策略'],['study','▦','复习内容'],
 ['bank','✎','题目讲解'],['traps','△','易错速查'],['progress','◔','学习进度'],['sources','▧','资料索引']
];
const moduleProgress = Object.fromEntries(Object.values(SUBJECTS).map(subject => {
 const entries = [...subject.days, ...subject.units, ...subject.quizzes, ...(subject.drills || [])];
 const key = 'yanxun-final-' + subject.slug + '-v1';
 let saved = [], writable = true;
 try {saved = JSON.parse(localStorage.getItem(key) || '[]');} catch {writable = false;}
 return [subject.slug,{entries,key,writable,done:new Set(Array.isArray(saved)?saved.filter(id=>entries.some(entry=>entry.id===id)):[])}];
}));
const textbookName = '概率论电子版.pdf';
let textbookUrl = null;
const moduleHref = (subject,page='',item='') => '#'+subject.slug+(page?'/'+page:'')+(item?'/'+item:'');

function moduleCounts(subject){
 const record = moduleProgress[subject.slug];
 const completed = list => list.filter(item=>record.done.has(item.id)).length;
 const total = record.entries.length;
 return {done:record.done.size,total,percent:Math.round(100*record.done.size/total),completed};
}
function headerTabs(active){
 const nav=document.querySelector('#subject-tabs');
 nav.innerHTML=subjectTabs.map(([id,title])=>
  '<a href="#'+id+'"'+(id===active?' aria-current="page"':'')+'>'+title+'</a>'
 ).join('')+link(practiceEntry.href,practiceEntry.title);
 document.querySelector('#layout').classList.toggle('portal-layout',active==='portal');
}
function portal(){
 const physics=counts();
 const cards=[
  ['cet6','六级','英语六级',SUBJECTS.cet6.lead,moduleCounts(SUBJECTS.cet6)],
  ['probability','概率论','概率论与数理统计',SUBJECTS.probability.lead,moduleCounts(SUBJECTS.probability)],
  ['physics','大物','大学物理（下）','第 10–15 章、67 道题的分步讲解、公式速查和限时自测。',{done:physics.lu+physics.qd,total:physics.n+physics.m,percent:physics.pc}]
 ];
 return hd(portalTitle,'选择一门开始复习。每门课程的进度单独记录。')+
  '<div class="portal-grid">'+cards.map(([id,label,full,lead,count])=>
   '<a href="#'+id+'" class="card portal-card"><span class="kicker">'+esc(full)+'</span><h2>'+label+'</h2><p>'+esc(lead)+'</p>'+
   '<progress max="100" value="'+count.percent+'" aria-label="'+label+'学习进度"></progress>'+
   '<span class="card-foot"><span>'+count.done+' / '+count.total+' 项已完成</span><b>'+count.percent+'%</b></span></a>'
 ).join('')+'<a class="card portal-card" href="'+practiceEntry.href+'"><h2>'+practiceEntry.title+'</h2>'+
 '<p>3 门题库 · 1,408 道题。支持背题、顺序练习与随机练习。</p><span class="card-foot">进入刷题</span></a></div>';
}
function moduleRail(subject){
 const stats=moduleCounts(subject);
 document.querySelector('#rail-stat').textContent=stats.percent+'%';
 document.querySelector('#rail-bar').value=stats.percent;
 document.querySelector('#storage-info').textContent=moduleProgress[subject.slug].writable?'只记录'+subject.name+'进度':'当前浏览器进度暂只在本次会话有效';
}
function track(subject,id,label='标为已完成'){
 const done=moduleProgress[subject.slug].done.has(id);
 return '<button class="smallbtn" type="button" data-track="'+esc(id)+'" data-label="'+esc(label)+'" aria-pressed="'+done+'">'+(done?'✓ 已完成':esc(label))+'</button>';
}
function notesLinks(subject){
 return subject.notes.map(note=>'<div class="row"><span><b>'+esc(note.name)+'</b><small>'+esc(note.desc)+'</small></span><a class="detail-link" download href="'+esc(note.url)+'">下载 Markdown</a></div>').join('');
}
function pdfLink(label,page,printed){
 const desktopLink='../'+encodeURIComponent(textbookName)+'#page='+page;
 if(location.protocol==='file:')return '<a class="smallbtn textbook-link" href="'+desktopLink+'" target="_blank" rel="noopener">'+esc(label)+'</a>';
 return '<button class="smallbtn" type="button" data-pdf="'+page+'"'+(printed?' data-printed="'+printed+'"':'')+'>'+esc(label)+'</button>';
}
function moduleHome(subject){
 const stats=moduleCounts(subject);
 const next=subject.days.find(day=>!moduleProgress[subject.slug].done.has(day.id));
 return hd(subject.name,subject.lead)+
  '<section class="module-hero"><div><small>本模块 · '+stats.percent+'%</small><h2>'+(next?'继续复习 · 第 '+next.n+' 天':'复习日程已完成')+'</h2>'+
  '<p>'+stats.completed(subject.days)+' / '+subject.days.length+' 天 · '+stats.completed(subject.quizzes)+' / '+subject.quizzes.length+' '+(subject.slug==='cet6'?'套':'道')+'练习</p>'+
  link(moduleHref(subject,next?'plan':'progress',next?String(next.n):''),next?'查看当天任务':'查看学习进度','button')+'</div></section>'+
  h2('复习内容',moduleHref(subject,'study'),'浏览全部')+
  '<div class="grid">'+subject.units.map(unit=>
   '<a class="card module-card" href="'+moduleHref(subject,'study',unit.id)+'"><h3>'+esc(unit.title)+'</h3><p>'+esc(unit.desc||'')+'</p></a>'
  ).join('')+'</div>'+h2('练习',moduleHref(subject,'bank'),'查看题库')+
  subject.quizzes.slice(0,3).map(q=>row(moduleHref(subject,'bank',q.id),q.title,q.chapter?'第 '+q.chapter+' 章':'仿真训练')).join('');
}
function modulePlan(subject,day){
 const selected=subject.days.find(item=>String(item.n)===day);
 const card=item=>'<article class="day"><div class="date">第 '+item.n+' 天</div><div>'+
  (item.range?'<h3>'+esc(item.range)+'</h3>':'')+'<div class="reading">'+item.task+'</div><div class="actions">'+track(subject,item.id,'完成当天任务')+'</div></div></article>';
 const list=selected ? link(moduleHref(subject,'plan'),'← 全部日程','back')+card(selected) :
  subject.groups.map(group=>h2(group.title)+subject.days.filter(item=>item.n>=group.from&&item.n<=group.to).map(card).join('')).join('');
 return hd('复习策略',subject.name+' · '+subject.days.length+' 天计划')+
  '<div class="box reading">'+subject.plan+'</div>'+list;
}
function moduleStudy(subject,id){
 const chosen=subject.units.find(unit=>unit.id===id);
 if(!chosen)return hd('复习内容',subject.name)+subject.units.map(unit=>row(moduleHref(subject,'study',unit.id),unit.title,unit.first?'教材第 '+unit.first+'–'+unit.last+' 页 · '+unit.desc:'')).join('');
 const pages=chosen.first?'<div class="actions">'+pdfLink('正文 · 教材第 '+chosen.first+' 页',chosen.first+9,chosen.first)+
  pdfLink('习题 · 教材第 '+chosen.exercise+' 页',chosen.exercise+9,chosen.exercise)+'</div>':'';
 const practice=subject.slug==='probability'?subject.quizzes.filter(q=>q.chapter===Number(chosen.id.split('-')[1])):
  chosen.id==='writing'?subject.drills:[];
 return link(moduleHref(subject,'study'),'← '+subject.name+'复习内容','back')+hd(chosen.title)+
  '<article class="lesson"><div class="reading">'+chosen.body+'</div>'+
  (chosen.tip?'<div class="note reading"><b>易错点</b>'+chosen.tip+'</div>':'')+
  pages+'<div class="actions">'+track(subject,chosen.id,'标为已掌握')+'</div></article>'+
  (practice.length?h2('对应练习')+practice.map(q=>row(moduleHref(subject,'bank',q.id),q.title,'')).join(''):'');
}
function moduleQuestion(subject,quiz){
 const back=link(moduleHref(subject,'bank'),'← '+subject.name+'题目讲解','back');
 const end='<div class="actions">'+track(subject,quiz.id,quiz.parts?'完成本套练习':'完成并订正')+'</div>';
 if(quiz.parts){
  return back+hd(quiz.title,'原创仿真训练')+'<article class="problem reading">'+quiz.parts.map(part=>
   '<section><h2>'+esc(part.title)+'</h2>'+part.body+(part.title.includes('Listening')?
    '<details class="reference-fold"><summary>查看听力文字稿</summary>'+quiz.transcripts.map((script,i)=>
     '<h3>Passage '+(i+1)+'</h3>'+script).join('')+'</details>':'')+'</section>'
  ).join('')+'<details class="reference-fold"><summary>查看答案与讲解</summary>'+quiz.solution+
  (quiz.notes?'<div class="note"><b>选词填空校注</b>'+quiz.notes+'</div>':'')+
  '<h3>自评与复盘</h3>'+subject.rubric+'</details>'+end+'</article>';
 }
 return back+hd(quiz.title,quiz.chapter?'第 '+quiz.chapter+' 章 · 教材题型例题':'六级 · 立意训练')+
  '<article class="problem reading">'+quiz.body+
  (quiz.solution?'<details class="reference-fold"><summary>查看分步解析</summary>'+quiz.solution+
    '<div class="self-check"><b>验算</b><div>'+quiz.check+'</div></div></details>':
    '<details class="reference-fold"><summary>查看提纲格式与评分标准</summary>'+subject.essayGuide+'</details>')+end+'</article>';
}
function moduleBank(subject,id){
 const drill=subject.drills || [];
 const quiz=[...subject.quizzes,...drill].find(item=>item.id===id);
 if(quiz)return moduleQuestion(subject,quiz);
 return hd('题目讲解',subject.name+' · '+(subject.practiceIntro?'五套仿真题与立意训练':'先做题，再展开解析。'))+
  (subject.practiceIntro?'<div class="box reading">'+subject.practiceIntro+'</div>':'')+
  h2(subject.practiceIntro?'五套仿真题':'按教材章节练习')+
  subject.quizzes.map(q=>row(moduleHref(subject,'bank',q.id),q.title,q.chapter?'第 '+q.chapter+' 章':'' )).join('')+
  (drill.length?h2('作文立意练习')+drill.map(q=>row(moduleHref(subject,'bank',q.id),q.title,'')).join(''):'');
}
function moduleTraps(subject){
 const cetTraps=[
  ['听力 · 同义替换','记录原文的转折和因果，再选与整句意思一致的选项。原词重复只能作为定位线索。'],
  ['阅读 · 选词与定位','先判断空格词性和搭配。信息匹配时，用专名、数字或同义替换确认段落。仔细阅读题写出证据句。'],
  ['写作 · 具体论证','每个主体段安排观点、理由和例证。检查例证能否支撑题目的关键词。'],
  ['翻译 · 信息完整','先抓主语与谓语，长句按逻辑拆开，再检查限定词、时态和并列项。']
 ];
 const body=subject.slug==='cet6'?cetTraps.map(([title,value])=>block(title,value)).join(''):
  subject.units.map(unit=>'<article class="box reading"><h3>'+link(moduleHref(subject,'study',unit.id),unit.desc)+'</h3>'+unit.tip+'</article>').join('');
 return hd('易错速查',subject.name)+body+(subject.review?'<div class="box reading"><h2>最后自查</h2>'+subject.review+'</div>':'');
}
function moduleProgressPage(subject){
 const stats=moduleCounts(subject);
 return hd('学习进度',subject.name+' · 此处只统计本模块任务。')+
  '<div class="box"><h2>总进度 '+stats.percent+'%</h2><progress max="100" value="'+stats.percent+'"></progress>'+
  '<p>'+stats.done+' / '+stats.total+' 项已完成</p><div class="actions"><button class="smallbtn" data-module-export>导出 Markdown</button></div></div>'+
  [['复习日程',subject.days,'plan'],['复习内容',subject.units,'study'],['练习',subject.quizzes,'bank'],['立意练习',subject.drills||[],'bank']].filter(([,items])=>items.length).map(([title,items,href])=>
   h2(title+' · '+stats.completed(items)+' / '+items.length)+items.map(item=>
    '<div class="row">'+link(moduleHref(subject,href,item.n?String(item.n):item.id),item.title||'第 '+item.n+' 天')+track(subject,item.id)+'</div>'
   ).join('')
  ).join('');
}
function moduleSources(subject){
 const pages=subject.tables?'<div class="box"><h3>'+textbookName+'</h3><p>王丽主编 · 科学出版社。教材正文及附表的 PDF 页码比印刷页码大 9。</p>'+
  '<div class="actions">'+subject.tables.map(([t,p,n])=>pdfLink(t+' · PDF '+p,p,n)).join('')+'</div></div>':'';
 return hd('资料索引',subject.name)+pages+notesLinks(subject)+(subject.sources?'<div class="box reading"><h3>原手册参考资料</h3>'+subject.sources+'</div>':'');
}
function renderModule(subject,page,id){
 let view;
 switch(page){
  case 'plan':view=modulePlan(subject,id);break;
  case 'study':view=moduleStudy(subject,id);break;
  case 'bank':view=moduleBank(subject,id);break;
  case 'traps':view=moduleTraps(subject);break;
  case 'progress':view=moduleProgressPage(subject);break;
  case 'sources':view=moduleSources(subject);break;
  default:page='';view=moduleHome(subject);
 }
 document.querySelector('#nav').innerHTML=subjectMenu.map(([key,icon,label])=>
  '<a href="'+moduleHref(subject,key)+'"'+(key===page?' aria-current="page"':'')+'><span class="nav-symbol" aria-hidden="true">'+icon+'</span>'+label+'</a>'
 ).join('');
 main.innerHTML=view;
 moduleRail(subject);
 typeset(main);
 document.title=subject.name+' · '+portalTitle;
}
function openTextbook(page,printed){
 const dialog=document.querySelector('#textbook-dialog');
 const form=dialog.querySelector('.textbook-choice');
 dialog.querySelector('#textbook-page').textContent=(printed?'教材第 '+printed+' 页 · ':'')+'PDF 第 '+page+' 页';
 const fileInput=dialog.querySelector('input');
 const open=dialog.querySelector('#textbook-open');
 const sync=()=>{
  open.hidden=!textbookUrl;
  form.hidden=Boolean(textbookUrl);
  if(textbookUrl)open.href=textbookUrl+'#page='+page;
 };
 fileInput.onchange=()=>{
  const file=fileInput.files[0];
  if(!file)return;
  if(file.name!==textbookName && !/\.pdf$/i.test(file.name)){
   dialog.querySelector('#textbook-status').textContent='请选择 PDF 文件。';
   return;
  }
  if(textbookUrl)URL.revokeObjectURL(textbookUrl);
  textbookUrl=URL.createObjectURL(file);
  dialog.querySelector('#textbook-status').textContent='';
  sync();
 };
 sync();
 if(!dialog.open)dialog.showModal();
}
function exportModule(subject){
 const record=moduleProgress[subject.slug];
 const lines=['# '+subject.name+'学习进度','',...record.entries.map(item=>
  '- ['+(record.done.has(item.id)?'x':' ')+'] '+(item.title||'第 '+item.n+' 天')
 )];
 const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'}));
 const anchor=document.createElement('a');
 anchor.href=url;
 anchor.download=subject.name+'-学习进度.md';
 anchor.click();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function onModuleClick(event,subject,page){
 const tracked=event.target.closest('[data-track]');
 if(tracked){
  const record=moduleProgress[subject.slug],id=tracked.dataset.track;
  if(!record.entries.some(item=>item.id===id))return;
  const done=!record.done.delete(id);
  if(done)record.done.add(id);
  try {localStorage.setItem(record.key,JSON.stringify([...record.done]));} catch {record.writable=false;}
  if(page==='progress'){
   renderModule(subject,page);
   main.querySelector('[data-track="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});
  }else{
   tracked.setAttribute('aria-pressed',String(done));
   tracked.textContent=done?'✓ 已完成':tracked.dataset.label;
   moduleRail(subject);
  }
  return;
 }
 const pdf=event.target.closest('[data-pdf]');
 if(pdf)openTextbook(Number(pdf.dataset.pdf),Number(pdf.dataset.printed));
 if(event.target.closest('[data-module-export]'))exportModule(subject);
}
