'use strict';

const courses = PRACTICE_BANK.courses;
const storageKey = 'yanxun-practice-' + PRACTICE_BANK.revision;
const ui = Object.fromEntries([
 'course','chapter','mode','position','kind','question','answer','options','feedback',
 'submit','previous','next','answered','right-count','wrong-count','completion','bar','number-grid','storage-label'
].map(id => [id, document.getElementById(id)]));

let progress = {};
try {
 const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
 if (saved && typeof saved === 'object' && !Array.isArray(saved)) progress = saved;
} catch {
 ui['storage-label'].textContent = '当前浏览器仅在本次会话记录进度。';
}

let index = 0;
let submitted = false;
const mode = () => ui.mode.querySelector('input:checked').value;
const memo = () => mode() === 'memo';
const course = () => courses[Number(ui.course.value)];
const chapter = () => course().chapters[Number(ui.chapter.value)];
const progressKey = () => ui.course.value + '/' + ui.chapter.value;
const rows = () => chapter().questions;
const current = () => rows()[index];
const chapterProgress = () => progress[progressKey()] || {};
const correct = () => current()[1].split('').sort().join('');

function optionList(select, items, title) {
 select.replaceChildren(...items.map((item, i) => new Option(title(item), String(i))));
}

function move(i) {
 index = i;
 render();
 ui.question.focus();
}

function randomUnanswered(exclude = index) {
 const done = chapterProgress();
 const available = rows().map((_, i) => i).filter(i => done[i] === undefined && i !== exclude);
 if (available.length) return available[Math.floor(Math.random() * available.length)];
 return done[index] === undefined ? index : -1;
}

function drawProgress() {
 const done = chapterProgress();
 const recorded = rows().map((_, i) => done[i]).filter(result => result === 'correct' || result === 'wrong');
 const right = recorded.filter(result => result === 'correct').length;
 ui.answered.textContent = recorded.length + ' / ' + rows().length;
 ui['right-count'].textContent = right;
 ui['wrong-count'].textContent = recorded.length - right;
 ui.completion.textContent = Math.round(100 * recorded.length / rows().length) + '%';
 ui.bar.max = rows().length;
 ui.bar.value = recorded.length;
 const grid = ui['number-grid'];
 const buttons = rows().map((_, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = i + 1;
  button.dataset.index = i;
  button.setAttribute('aria-current', String(i === index));
  const status = done[i] === 'correct' ? '答对' : done[i] === 'wrong' ? '答错' : '未答';
  if (status !== '未答') button.dataset.result = done[i];
  button.setAttribute('aria-label', '第 ' + (i + 1) + ' 题 · ' + status);
  return button;
 });
 grid.replaceChildren(...buttons);
}

function showFeedback(status, message = '') {
 ui.feedback.dataset.status = status;
 ui.feedback.textContent = message;
}

function answerLabel(answer) {
 return '参考答案：' + answer.split('').join('、');
}

function render() {
 const [content, answer] = current();
 const [stem, ...parts] = content.split(/\s+([A-H])[.．、]\s*/);
 submitted = false;
 ui.position.textContent = '第 ' + (index + 1) + ' / ' + rows().length + ' 题';
 ui.kind.textContent = answer.length > 1 ? '多选题' : '单选题';
 ui.question.textContent = stem.trim();
 const options = [];
 for (let i = 0; i < parts.length; i += 2) {
  const letter = parts[i];
  const label = document.createElement('label');
  const input = document.createElement('input');
  const key = document.createElement('span');
  const text = document.createElement('span');
  const result = document.createElement('span');
  label.className = 'practice-option';
  input.className = 'sr-only';
  input.type = answer.length > 1 ? 'checkbox' : 'radio';
  input.name = 'choice';
  input.value = letter;
  input.disabled = memo();
  key.className = 'option-key';
  key.textContent = letter;
  text.className = 'option-text';
  text.textContent = parts[i+1].trim();
  result.className = 'option-result';
  if (memo() && answer.includes(letter)) {
   label.dataset.result = 'correct';
   result.textContent = '正确答案';
  }
  label.append(input, key, text, result);
  options.push(label);
 }
 ui.options.replaceChildren(...options);
 showFeedback('info', memo() ? answerLabel(correct()) : '');
 ui.submit.disabled = false;
 ui.submit.hidden = memo();
 ui.previous.disabled = index === 0;
 ui.next.disabled = mode() !== 'random' && index >= rows().length - 1;
 ui.next.textContent = mode() === 'random' ? '随机下一题' : '下一题';
 drawProgress();
}

function resetChapter() {
 index = 0;
 if (mode() === 'random') {
  const next = randomUnanswered(-1);
  if (next >= 0) index = next;
 }
 render();
}

function loadChapters() {
 optionList(ui.chapter, course().chapters, item => item.title);
 resetChapter();
}

ui.course.addEventListener('change', loadChapters);
ui.chapter.addEventListener('change', resetChapter);
ui.mode.addEventListener('change', resetChapter);
ui.previous.addEventListener('click', () => move(index - 1));
ui.next.addEventListener('click', () => {
 if (mode() !== 'random') {
  move(index + 1);
  return;
 }
 const next = randomUnanswered();
 if (next >= 0 && next !== index) move(next);
 else showFeedback('info', next < 0 ? '本章已全部作答，可通过答题卡回看。' : '这是本章最后一道未答题。');
});
ui['number-grid'].addEventListener('click', event => {
 const button = event.target.closest('button[data-index]');
 if (button) move(Number(button.dataset.index));
});
ui.answer.addEventListener('submit', event => {
 event.preventDefault();
 if (memo() || submitted) return;
 const selected = [...ui.options.querySelectorAll('input:checked')].map(input => input.value).sort().join('');
 if (!selected) {
  showFeedback('info', '请先选择答案。');
  return;
 }
 submitted = true;
 const answer = correct();
 const result = selected === answer ? 'correct' : 'wrong';
 const record = chapterProgress();
 record[index] = result;
 progress[progressKey()] = record;
 try {localStorage.setItem(storageKey, JSON.stringify(progress));} catch {
  ui['storage-label'].textContent = '当前浏览器仅在本次会话记录进度。';
 }
 for (const input of ui.options.querySelectorAll('input')) {
  input.disabled = true;
  const label = input.closest('label');
  const badge = label.querySelector('.option-result');
  if (answer.includes(input.value)) {
   label.dataset.result = 'correct';
   badge.textContent = '正确答案';
  } else if (input.checked) {
   label.dataset.result = 'wrong';
   badge.textContent = '你的错选';
  }
 }
 showFeedback(result, (result === 'correct' ? '答对了。' : '答案有误。') + answerLabel(answer));
 ui.submit.disabled = true;
 drawProgress();
});

optionList(ui.course, courses, item => item.title.replace(/^2025自测题｜/, ''));
loadChapters();
