const KEY = 'jt_v8';
let curriculum = null;

const stored = (() => {
  try { return JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('jt_v7') || localStorage.getItem('jt_v3') || '{}'); }
  catch { return {}; }
})();
const state = {
  screen: 'home',
  task: null,
  query: '',
  lessonStep: 0,
  lessonAnswers: {},
  lessonFeedback: {},
  theoryChapter: 0,
  theoryBlock: 0,
  notice: '',
  ...stored
};

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){ localStorage.setItem(KEY, JSON.stringify(state)); }
function allTasks(){ return curriculum.chapters.flatMap(ch => ch.blocks.flatMap(bl => bl.tasks.map(t => ({...t, chapter: ch, block: bl})))); }
function taskById(id){ return allTasks().find(t => t.id === id); }
function done(id){ return !!(state.completed || {})[id]; }
function completedCount(){ return Object.keys(state.completed || {}).length; }
function total(){ return allTasks().length; }
function xp(){ return state.xp || 0; }
function level(){ return Math.max(1, Math.floor(xp()/100)+1); }
function levelPct(){ return xp() % 100; }
function streak(){ return state.streak || 0; }
function today(){ return new Date().toISOString().slice(0,10); }
function updateStreak(){
  const last=state.lastDay;
  const now=new Date(), y=new Date(now); y.setDate(now.getDate()-1);
  const yes=y.toISOString().slice(0,10);
  if(last===today()) return;
  state.streak = last===yes ? (state.streak||0)+1 : 1;
  state.lastDay = today();
}
function addXp(n, reason){ state.xp=(state.xp||0)+n; state.lastXpReason=reason; updateStreak(); save(); }
function knowledge(){ return state.knowledge || {}; }
function tagsFor(t){
  const s=(t.title+' '+t.description+' '+t.block.title+' '+t.chapter.title).toLowerCase();
  const map=[
    ['classes',['класс','объект']],['references',['ссылк','new','null']],['arrays',['массив']],['constructors',['конструктор','this']],
    ['methods',['метод','перегруз']],['encapsulation',['инкапсул','private','getter','setter']],['inheritance',['наследован','иерарх','полиморф']],
    ['packages',['пакет']],['exceptions',['исключен','ошиб']],['generics',['обобщен','параметр']],['patterns',['шаблон']],['reflection',['рефлек']],
    ['annotations',['аннотац']],['spring',['внедрен','бин','spring']],['collections',['структур','коллекц','динамич']]
  ];
  return map.filter(([k,ws])=>ws.some(w=>s.includes(w))).map(([k])=>k);
}
function chapterProgress(ch){ const ts=ch.blocks.flatMap(b=>b.tasks); const d=ts.filter(t=>done(t.id)).length; return {done:d,total:ts.length,pct:ts.length?Math.round(d/ts.length*100):0}; }
function firstPending(){ return allTasks().find(t=>!done(t.id)) || allTasks()[0]; }
function dailyTasks(){
  const ts=allTasks(), k=knowledge(), weak=ts.filter(t=>tagsFor(t).some(tag=>(k[tag]||0)<70)), base=ts.filter(t=>!done(t.id));
  return [...weak,...base].filter((t,i,a)=>a.findIndex(x=>x.id===t.id)===i).slice(0,3);
}

const topicNames={classes:'классы и объекты',references:'ссылки',arrays:'массивы',constructors:'конструкторы',methods:'методы',encapsulation:'инкапсуляция',inheritance:'наследование',exceptions:'исключения',generics:'generics',reflection:'рефлексия',annotations:'аннотации',spring:'Spring',collections:'коллекции',patterns:'шаблоны',packages:'пакеты'};
function topicName(t){ const k=tagsFor(t)[0]||'classes'; return topicNames[k]||'тема задачи'; }
function blockTheory(b){
  const t=b.title.toLowerCase();
  if(t.includes('класс')) return 'Класс описывает сущность: состояние задаётся полями, а поведение — методами. Перед реализацией выдели сущности, их состояние и действия.';
  if(t.includes('наслед')) return 'Наследование связывает базовый класс и потомка. Следи за extends, super, переопределением методов и за тем, что должно оставаться неизменяемым.';
  if(t.includes('интерфейс')) return 'Интерфейс задаёт контракт поведения. Класс может реализовать несколько интерфейсов, а полиморфизм позволяет работать с объектами через общий тип.';
  if(t.includes('коллек')) return 'Коллекции хранят наборы объектов и позволяют выбирать структуру под задачу: порядок, уникальность, ключи, поиск и изменение размера.';
  if(t.includes('массив')) return 'Массив содержит элементы одного типа и имеет фиксированную длину. Индексы начинаются с нуля; ссылка на массив и копия массива — не одно и то же.';
  if(t.includes('исключ')) return 'Исключение сообщает о некорректной ситуации. Определи место возникновения ошибки, подходящий тип исключения и границу, где оно обрабатывается.';
  if(t.includes('обобщ')||t.includes('generic')) return 'Generics позволяют параметризовать типы и методы. Это помогает проверять совместимость типов на этапе компиляции и уменьшает необходимость ручных приведений.';
  if(t.includes('рефлек')) return 'Рефлексия позволяет исследовать типы во время выполнения: классы, поля, методы и конструкторы. Это основа многих инструментов автоматизации.';
  if(t.includes('аннота')) return 'Аннотации добавляют метаданные к коду. Их можно объявлять самостоятельно, настраивать область применения и читать через рефлексию.';
  if(t.includes('spring')) return 'Spring управляет объектами через контекст и бины. Важно понимать, что создаёт контейнер, какие зависимости передаются и где объявлен бин.';
  if(t.includes('пакет')) return 'Пакеты организуют классы и влияют на доступность. Имя package должно соответствовать структуре исходников, а импорты — используемым типам.';
  return 'Разбери тему по трём вопросам: какие сущности участвуют, какое у них состояние и какое поведение требуется получить.';
}
function theoryTakeaway(b){
  const t=b.title.toLowerCase();
  if(t.includes('класс')) return 'Состояние — поля, поведение — методы, объект — экземпляр класса.';
  if(t.includes('наслед')) return 'Потомок расширяет или изменяет поведение базового класса.';
  if(t.includes('интерфейс')) return 'Интерфейс описывает контракт, а класс предоставляет реализацию.';
  if(t.includes('массив')) return 'Индекс начинается с 0, длина массива фиксирована.';
  if(t.includes('исключ')) return 'Проверяй тип исключения и место, где оно должно возникнуть.';
  if(t.includes('обобщ')) return 'Параметр типа описывает, с какими типами должен работать код.';
  if(t.includes('рефлек')) return 'Reflection работает с метаданными типов во время выполнения.';
  if(t.includes('аннота')) return 'Аннотация — метаданные, которые можно читать программно.';
  return 'Перед кодом сформулируй сущности, связи и ожидаемый результат.';
}
function taskHint(t){
  const s=(t.title+' '+t.description+' '+t.block.title).toLowerCase();
  if(s.includes('наслед')) return 'Сначала выпиши базовый класс и то, что должен добавлять или изменять потомок. Проверь extends и переопределение методов.';
  if(s.includes('исключ')) return 'Определи некорректные входные данные и место, где по условию должно возникать исключение.';
  if(s.includes('массив')) return 'Отдельно продумай, нужна ли независимая копия массива или достаточно передать ссылку.';
  if(s.includes('коллек')) return 'Выбери структуру данных после того, как определишь требования к порядку, уникальности и поиску.';
  if(s.includes('generic')||s.includes('обобщ')) return 'Сначала реши, какой тип должен быть параметром. Затем проверь сигнатуры методов и границы параметризации.';
  if(s.includes('аннота')) return 'Сначала создай собственную аннотацию и только потом реализуй код, который её читает.';
  if(s.includes('рефлек')) return 'Выпиши, какую информацию о поле, методе или конструкторе нужно получить через Reflection API.';
  if(s.includes('spring')) return 'Начни с роли каждого бина: что создаёт контейнер, что зависит от чего и какой объект должен получить готовую зависимость.';
  if(s.includes('пакет')) return 'Нарисуй структуру пакетов и сразу проверь, где должен находиться main-класс и какие импорты нужны.';
  return 'Разбей решение на сущность, состояние, конструктор/методы и отдельные сценарии проверки. Сначала сделай минимальную рабочую версию.';
}

function getLesson(t){
  const name=topicName(t), desc=t.description||t.title;
  return [
    {type:'theory',title:'Разберём идею',body:`Эта задача относится к теме «${name}». Сначала выдели сущности, их состояние и требуемое поведение.`,extra:theoryTakeaway(t.block)},
    {type:'theory',title:'Читаем условие',body:desc,extra:'Отметь в условии имена классов, поля, методы, параметры, ограничения и ожидаемый результат.'},
    {type:'quiz',title:'Самопроверка 1',question:'Что лучше сделать перед написанием решения?',options:['Сразу писать весь код','Определить сущности, состояние и поведение','Удалить все поля'],correct:1},
    {type:'quiz',title:'Самопроверка 2',question:`К какой теме прежде всего относится этот блок: «${t.block.title}»?`,options:[name,'HTML/CSS','Сетевые протоколы'],correct:0},
    {type:'quiz',title:'Самопроверка 3',question:'Какой следующий шаг после понимания условия?',options:['Выделить необходимые классы/методы и проверить граничные случаи','Скопировать чужое решение','Игнорировать примеры'],correct:0},
    {type:'finish',title:'Готово к практике',body:'Теорию и самопроверку прошли. Теперь можно открыть задачу в разделе «Практика на ПК» и самостоятельно реализовать решение на компьютере.',extra:'Онлайн-компилятор отключён: сайт не отправляет твой код ни на Wandbox, ни на сервер.'}
  ];
}

function render(){
  const app=$('#app');
  app.innerHTML=topbar()+screen()+bottomNav();
  bind();
  if(state.notice){ const n=document.querySelector('.notice-toast'); if(n){ setTimeout(()=>{ n.remove(); state.notice=''; save(); }, 2200); } }
}
function topbar(){ return `<header class="top"><div class="topbar"><div class="brand">☕ <span>Java Trainer</span></div><div class="topstats"><span>🔥 ${streak()}</span><span>⭐ ${xp()} XP</span><span>Lv.${level()}</span></div></div><div class="levelbar"><i style="width:${levelPct()}%"></i></div></header>`; }
function bottomNav(){ return `<nav class="nav"><button class="${state.screen==='home'?'active':''}" data-screen="home">🏠<span>Главная</span></button><button class="${state.screen==='theory'?'active':''}" data-screen="theory">📚<span>Теория</span></button><button class="${state.screen==='practice'||state.screen==='task'?'active':''}" data-screen="practice">💻<span>Практика</span></button><button class="${state.screen==='review'?'active':''}" data-screen="review">🧠<span>Повтор</span></button><button class="${state.screen==='stats'?'active':''}" data-screen="stats">📈<span>Профиль</span></button></nav>`; }
function screen(){
  if(state.screen==='theory') return theory();
  if(state.screen==='practice') return practice();
  if(state.screen==='review') return review();
  if(state.screen==='task') return task();
  if(state.screen==='lesson') return lesson();
  if(state.screen==='stats') return stats();
  return home();
}
function noticeToast(){ return state.notice ? `<div class="notice-toast">${esc(state.notice)}</div>` : ''; }
function home(){
  const p=firstPending(), d=dailyTasks();
  return `${noticeToast()}<main class="wrap"><section class="hero"><div class="eyebrow">Твой курс Java ООП</div><h1>Изучай Java, проверяй себя и практикуйся на ПК</h1><p>Теория и вопросы — на телефоне. Практические задачи для собственного Java-кода — в отдельном разделе для компьютера.</p><div class="hero-grid"><div><b>${completedCount()}</b><span>уроков пройдено</span></div><div><b>${total()}</b><span>практических задач</span></div><div><b>${streak()}</b><span>дней серия</span></div></div><button class="btn primary wide" data-lesson="${p.id}">▶ Продолжить с ${esc(p.id)}</button></section><section class="grid two quick"><button class="card quick-card" data-screen="theory"><span>📚</span><b>Теория</b><small>Главы → блоки → теория → самопроверка.</small></button><button class="card quick-card" data-screen="practice"><span>💻</span><b>Практика на ПК</b><small>160 задач, подсказки и условия без онлайн-компиляции.</small></button></section><section class="card daily"><div class="section-title"><div><span class="eyebrow">Сегодня</span><h2>Учебный маршрут</h2></div><span class="pill">~10 минут</span></div><div class="daily-list">${d.map((t,i)=>`<button class="daily-row" data-lesson="${t.id}"><span class="num">${i+1}</span><div><b>${esc(t.title)}</b><small>${esc(t.block.title)}</small></div><span>›</span></button>`).join('')}</div></section><section><div class="section-title"><h2>Твой прогресс</h2><button class="textbtn" data-screen="stats">Подробнее</button></div><div class="grid">${curriculum.chapters.slice(0,4).map((c,i)=>{const p=chapterProgress(c);return `<div class="card chapter"><div class="chapter-num">${i+1}</div><div class="grow"><b>${esc(c.title.replace(/^Глава\s+\d+\.\s*/,''))}</b><small>${p.done}/${p.total} уроков</small><div class="bar"><i style="width:${p.pct}%"></i></div></div></div>`}).join('')}</div></section></main>`;
}
function theory(){
  return `<main class="wrap"><section class="section-head"><div><div class="eyebrow">Основной учебный раздел</div><h1>Теория Java</h1></div><span class="pill">${curriculum.chapters.length} глав</span></section><p class="lead">Выбирай главу, затем блок. Внутри блока сначала прочитай краткую теорию, затем перейди к самопроверке и в конце — к задаче для ПК.</p><div class="theory-list">${curriculum.chapters.map((c,ci)=>`<section class="card theory-chapter"><div class="map-node"><span>${ci+1}</span><div><b>${esc(c.title)}</b><small>${c.blocks.length} блоков</small></div></div><div class="theory-blocks">${c.blocks.map((b,bi)=>`<button class="theory-row" data-theory-open="${ci}:${bi}"><div><b>${esc(b.title)}</b><small>${b.tasks.length} задач · ${chapterBlockProgress(b)}</small></div><em>›</em></button>`).join('')}</div></section>`).join('')}</div></main>`;
}
function chapterBlockProgress(b){ const d=b.tasks.filter(t=>done(t.id)).length; return `${d}/${b.tasks.length} пройдено`; }
function theoryDetail(){ const c=curriculum.chapters[state.theoryChapter], b=c.blocks[state.theoryBlock]; return `${noticeToast()}<main class="wrap"><div class="lesson-top"><button class="textbtn" data-screen="theory">← К блокам</button><span class="pill">${state.theoryChapter+1}.${state.theoryBlock+1}</span></div><div class="section-head"><div><div class="eyebrow">${esc(c.title)}</div><h1>${esc(b.title)}</h1></div></div><section class="card theory-detail"><h2>Теория</h2><p>${esc(blockTheory(b))}</p><div class="tipbox"><b>Что важно запомнить</b><p>${esc(theoryTakeaway(b))}</p></div><div class="theory-sequence"><div><span class="seq-num">1</span><b>Прочитай</b><small>Разберись с основной идеей блока.</small></div><div><span class="seq-num">2</span><b>${b.tasks.length?'Проверь себя':'Изучи материал'}</b><small>${b.tasks.length?'Ответь на вопросы по первой задаче блока.':'Для этого блока сейчас нет практических задач.'}</small></div><div><span class="seq-num">3</span><b>${b.tasks.length?'Практика на ПК':'Следующий блок'}</b><small>${b.tasks.length?'Решай код самостоятельно с подсказкой.':'После изучения переходи к следующей теме.'}</small></div></div>${b.tasks.length?`<button class="btn primary wide" data-lesson="${b.tasks[0].id}">🧠 Начать самопроверку</button>`:`<div class="notice"><b>Теоретический блок</b><p>В этом блоке пока нет отдельной практической задачи. Изучи материал и перейди к следующему блоку.</p></div>`}</section><div class="sequence-nav"><button class="btn secondary" data-theory-prev ${state.theoryChapter===0&&state.theoryBlock===0?'disabled':''}>← Предыдущий блок</button><button class="btn primary" data-theory-next ${state.theoryChapter===curriculum.chapters.length-1&&state.theoryBlock===c.blocks.length-1?'disabled':''}>Следующий блок →</button></div></main>`; }
function theoryDetailScreen(){ return theoryDetail(); }
function practice(){
  const q=state.query.toLowerCase();
  return `${noticeToast()}<main class="wrap"><section class="section-head"><div><div class="eyebrow">Отдельный отсек</div><h1>Практика на ПК</h1></div><span class="pill">${total()} задач</span></section><div class="notice"><b>💻 Здесь нет онлайн-компилятора</b><p>Выбери задачу, прочитай условие и подсказку, затем напиши и компилируй Java-код самостоятельно на ПК в IntelliJ IDEA, VS Code, Eclipse или другом окружении.</p></div><input class="search" data-search placeholder="Найти задачу, тему или главу…" value="${esc(state.query)}"><div class="practice-list">${curriculum.chapters.map(c=>{const blocks=c.blocks.filter(b=>!q||b.title.toLowerCase().includes(q)||b.tasks.some(t=>(t.id+' '+t.title+' '+t.description).toLowerCase().includes(q)));if(!blocks.length)return '';return `<section class="map-chapter"><div class="map-node"><span>${esc(c.id.replace(/\D/g,''))}</span><div><b>${esc(c.title)}</b><small>${c.blocks.length} блоков</small></div></div>${blocks.map(b=>`<div class="block-card"><div class="block-title">${esc(b.title)}</div>${b.tasks.filter(t=>!q||(t.id+' '+t.title+' '+t.description).toLowerCase().includes(q)).map(t=>({...t,chapter:c,block:b})).map(t=>`<article class="practice-card ${done(t.id)?'done':''}"><div class="practice-meta"><span class="task-id">${esc(t.id)}</span>${done(t.id)?'<span class="pill good">✓ Изучено</span>':''}</div><h3>${esc(t.title)}</h3><p>${esc(t.description)}</p><details><summary>💡 Подсказка</summary><div class="hint-body">${esc(taskHint(t))}</div></details><div class="practice-actions"><button class="btn secondary" data-lesson="${t.id}">Самопроверка</button><button class="textbtn" data-practice-open="${t.id}">📖 Условие и практика</button><button class="textbtn" data-copy-task="${t.id}">Скопировать</button></div></article>`).join('')}</div>`).join('')}</section>`}).join('')}</div></main>`;
}
function task(){
  const t=taskById(state.task); if(!t) return home();
  return `${noticeToast()}<main class="wrap"><div class="lesson-top"><button class="textbtn" data-screen="practice">← Практика</button><span class="pill">${esc(t.id)}</span></div><section class="card task-head"><div class="eyebrow">${esc(t.chapter.title)} • ${esc(t.block.title)}</div><h1>${esc(t.title)}</h1><p>${esc(t.description)}</p>${done(t.id)?'<div class="success">✓ Задание уже изучено</div>':''}</section><section class="card"><div class="section-title"><div><b>Как работать на ПК</b><small>Сайт не компилирует твой код.</small></div></div><div class="hint-stack"><div class="hintbox"><b>1. Разложи условие</b><p>Выпиши классы, поля, конструкторы, методы и связи между сущностями.</p></div><div class="hintbox"><b>2. Реализуй минимальную версию</b><p>Сделай основу решения, затем добавляй требования по одному.</p></div><div class="hintbox"><b>3. Проверь себя</b><p>${esc(taskHint(t))}</p></div></div><button class="btn primary wide" data-copy-task="${t.id}">📋 Скопировать условие</button><button class="btn secondary wide" data-lesson="${t.id}">🧠 Пройти самопроверку ещё раз</button></section></main>`;
}
function lesson(){
  const t=taskById(state.task); if(!t) return home();
  const l=getLesson(t), s=l[state.lessonStep]||l[0], last=state.lessonStep===l.length-1, isQuiz=s.type==='quiz', answered=!!state.lessonAnswers[state.lessonStep];
  const feedback=state.lessonFeedback[state.lessonStep];
  return `${noticeToast()}<main class="wrap lesson"><div class="lesson-top"><button class="textbtn" data-screen="theory">← К теории</button><span class="pill">${state.lessonStep+1}/${l.length}</span></div><div class="dots">${l.map((_,i)=>`<i class="${i===state.lessonStep?'on':''} ${i<state.lessonStep?'past':''}"></i>`).join('')}</div><section class="card lesson-card"><div class="mentor">☕<span>Java Mentor</span></div><h1>${esc(s.title)}</h1><p>${esc(s.body)}</p>${s.extra?`<div class="tipbox"><b>Запомни</b><p>${esc(s.extra)}</p></div>`:''}${isQuiz?`<div class="question"><b>${esc(s.question)}</b><div class="options">${s.options.map((o,i)=>`<button class="option ${feedback?.index===i&&feedback.correct===false?'wrong':''}" data-answer="${i}" data-correct="${s.correct}">${esc(o)}</button>`).join('')}</div>${feedback?`<div class="${feedback.correct?'success':'hintbox'}">${feedback.correct?'✓ Верно. Теперь нажми «Далее».':'Попробуй ещё раз. Выбери другой вариант.'}</div>`:''}</div>`:''}${s.type==='finish'?`<div class="finishbox"><b>Практическая часть</b><p>Задание <strong>${esc(t.id)}</strong> находится в разделе «Практика на ПК».</p><button class="btn primary wide" data-practice-task="${t.id}">💻 Открыть задачу</button><button class="btn secondary wide" data-complete-lesson="${t.id}">✓ Завершить урок</button></div>`:''}</section><div class="lesson-nav"><button class="btn secondary" data-lesson-prev ${state.lessonStep===0?'disabled':''}>← Назад</button><div class="lesson-nav-center">${isQuiz&&!answered?'<small>Сначала ответь на вопрос</small>':'<small>Можно перейти дальше</small>'}</div><button class="btn primary" data-lesson-next ${(!(!isQuiz||answered)||last)?'disabled':''}>${last?'Готово':'Далее →'}</button></div>${state.lessonStep>0&&!last?`<button class="btn secondary wide" data-hint>💡 Подсказка по задаче</button>`:''}</main>`;
}
function review(){
  const items=reviewItems();
  if(!items.length) return `<main class="wrap"><section class="hero centered"><div class="mentor big">🧠</div><h1>Повторение готово</h1><p>Сейчас нет слабых тем. Когда появятся ошибки в самопроверке, сюда можно будет вернуться.</p><button class="btn primary" data-screen="home">На главную</button></section></main>`;
  const r=items[0], t=taskById(r.id);
  return `${noticeToast()}<main class="wrap"><section class="hero"><div class="eyebrow">Интервальное повторение</div><h1>Закрепим слабое место</h1><p>${esc(r.prompt)}</p><div class="review-topic">${esc(r.topic)} · ${r.level}% освоено</div><div class="options">${r.options.map((o,i)=>`<button class="option" data-review-answer="${i}" data-review-key="${r.correct}" data-review-topic="${r.topicKey}">${esc(o)}</button>`).join('')}</div></section><section class="card"><b>Почему это здесь?</b><p>Повторение возвращает темы, в которых во время самопроверки были ошибки.</p></section></main>`;
}
function reviewItems(){
  const k=knowledge(), t=allTasks(), out=[];
  const candidates=['references','classes','constructors','encapsulation','inheritance','exceptions','generics','patterns'];
  const variants={
    references:['Ссылка указывает на объект','Ссылка всегда копирует объект','Ссылка — это только число'], classes:['Класс — шаблон для объектов','Класс — только метод main','Класс не может иметь поля'],
    constructors:['Конструктор инициализирует объект','Конструктор создаёт HTML','Конструктор всегда возвращает int'], encapsulation:['private ограничивает доступ к члену класса','private печатает объект','private создаёт пакет'],
    inheritance:['Потомок наследует возможности родителя','Наследование доступно только массивам','Наследование выключает полиморфизм'], exceptions:['throw выбрасывает исключение','throw объявляет поле','throw создаёт цикл'],
    generics:['Generics позволяют параметризовать типы','Generics нужны только для UI','Generics запрещают коллекции'], patterns:['Шаблоны дают типовые решения проектирования','Шаблоны отключают классы','Шаблоны заменяют Java']
  };
  for(const key of candidates){ const v=k[key]??(key==='classes'?55:0); if(v<75){ const sample=t.find(x=>tagsFor(x).includes(key)); if(sample) out.push({topicKey:key,topic:topicNames[key],level:v,id:sample.id,prompt:`Что из этого верно про тему «${topicNames[key]}»?`,options:variants[key],correct:0}); } }
  return out;
}
function stats(){
  const k=knowledge(), labels={classes:'Классы и объекты',references:'Ссылки',arrays:'Массивы',constructors:'Конструкторы',methods:'Методы',encapsulation:'Инкапсуляция',inheritance:'Наследование',packages:'Пакеты',exceptions:'Исключения',generics:'Generics',patterns:'Шаблоны',reflection:'Рефлексия',annotations:'Аннотации',spring:'Spring'};
  return `${noticeToast()}<main class="wrap"><section class="hero"><div class="eyebrow">Профиль студента</div><h1>Уровень ${level()}</h1><p>${xp()} XP · ${completedCount()} уроков · серия ${streak()} дней</p><div class="bar huge"><i style="width:${levelPct()}%"></i></div></section><section class="grid two">${Object.entries(labels).map(([key,label])=>{const v=k[key]??0;return `<div class="card skill"><div class="section-title"><b>${label}</b><span>${v}%</span></div><div class="bar"><i style="width:${v}%"></i></div></div>`}).join('')}</section><button class="btn secondary wide" data-reset-progress>Сбросить локальный прогресс</button></main>`;
}
function openLesson(id){ state.task=id; state.lessonStep=0; state.lessonAnswers={}; state.lessonFeedback={}; state.screen='lesson'; state.notice=''; save(); render(); }
function completeLesson(){ const t=taskById(state.task); if(!t) return; state.completed=state.completed||{}; if(!state.completed[t.id]){ state.completed[t.id]=true; addXp(30,'Урок и самопроверка завершены'); state.knowledge=state.knowledge||{}; tagsFor(t).forEach(k=>state.knowledge[k]=Math.min(100,(state.knowledge[k]||0)+15)); } state.screen='practice'; state.lessonStep=0; state.lessonAnswers={}; state.lessonFeedback={}; save(); render(); }
function nextLesson(){ const t=taskById(state.task), l=getLesson(t), s=l[state.lessonStep]; if(s.type==='quiz'&&!state.lessonAnswers[state.lessonStep]) return; if(state.lessonStep<l.length-1){state.lessonStep++;save();render();} }
function prevLesson(){ if(state.lessonStep>0){state.lessonStep--;save();render();} }
function moveTheory(delta){
  let c=state.theoryChapter,b=state.theoryBlock;
  b+=delta;
  if(b<0){c--; if(c>=0)b=curriculum.chapters[c].blocks.length-1;}
  if(c>=0 && c<curriculum.chapters.length && b>=curriculum.chapters[c].blocks.length){c++;b=0;}
  if(c<0 || c>=curriculum.chapters.length) return;
  state.theoryChapter=c; state.theoryBlock=b; save(); render();
}
function copyTask(id){ const t=taskById(id); if(!t)return; const text=`${t.id} — ${t.title}\n\n${t.description}\n\nПодсказка: ${taskHint(t)}`; const ok=navigator.clipboard?.writeText(text); if(ok&&typeof ok.then==='function') ok.then(()=>{state.notice='Условие скопировано в буфер обмена.';save();render()}).catch(()=>fallbackCopy(text)); else fallbackCopy(text); }
function fallbackCopy(text){ try{prompt('Скопируй условие:',text);}catch{} }
function hint(){ const t=taskById(state.task); if(!t)return; state.notice='💡 '+taskHint(t); save(); render(); }
function setScreen(screen){ state.screen=screen; save(); render(); }

function bind(){
  document.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>setScreen(b.dataset.screen));
  document.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>openLesson(b.dataset.lesson));
  document.querySelectorAll('[data-practice-task]').forEach(b=>b.onclick=()=>{state.task=b.dataset.practiceTask;state.screen='task';save();render();});
  document.querySelectorAll('[data-practice-open]').forEach(b=>b.onclick=()=>{state.task=b.dataset.practiceOpen;state.screen='task';save();render();});
  document.querySelectorAll('[data-complete-lesson]').forEach(b=>b.onclick=completeLesson);
  document.querySelector('[data-lesson-next]')?.addEventListener('click',nextLesson);
  document.querySelector('[data-lesson-prev]')?.addEventListener('click',prevLesson);
  document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{
    const idx=Number(b.dataset.answer), correct=Number(b.dataset.correct), step=state.lessonStep, t=taskById(state.task);
    state.lessonFeedback=state.lessonFeedback||{};
    if(idx===correct){ state.lessonAnswers[step]=true; state.lessonFeedback[step]={correct:true,index:idx}; addXp(5,'Верный ответ'); state.knowledge=state.knowledge||{}; tagsFor(t).forEach(k=>state.knowledge[k]=Math.min(100,(state.knowledge[k]||0)+5)); }
    else { state.lessonAnswers[step]=false; state.lessonFeedback[step]={correct:false,index:idx}; addXp(1,'Попытка самопроверки'); state.knowledge=state.knowledge||{}; tagsFor(t).forEach(k=>state.knowledge[k]=Math.max(0,(state.knowledge[k]||50)-3)); }
    save(); render();
  });
  document.querySelectorAll('[data-review-answer]').forEach(b=>b.onclick=()=>{
    const idx=Number(b.dataset.reviewAnswer), correct=Number(b.dataset.reviewKey), key=b.dataset.reviewTopic;
    if(idx===correct){ state.knowledge=state.knowledge||{}; state.knowledge[key]=Math.min(100,(state.knowledge[key]||0)+18); state.notice='✓ Отлично. Тема стала сильнее.'; addXp(15,'Повторение'); }
    else { state.knowledge=state.knowledge||{}; state.knowledge[key]=Math.max(0,(state.knowledge[key]||0)-8); state.notice='Попробуй ещё раз.'; addXp(1,'Повторение с ошибкой'); }
    save(); render();
  });
  document.querySelectorAll('[data-hint]').forEach(b=>b.onclick=hint);
  document.querySelectorAll('[data-theory-open]').forEach(b=>b.onclick=()=>{ const [c,bl]=b.dataset.theoryOpen.split(':').map(Number); state.theoryChapter=c;state.theoryBlock=bl;state.screen='theoryDetail';save();render(); });
  document.querySelector('[data-theory-prev]')?.addEventListener('click',()=>moveTheory(-1));
  document.querySelector('[data-theory-next]')?.addEventListener('click',()=>moveTheory(1));
  document.querySelectorAll('[data-copy-task]').forEach(b=>b.onclick=()=>copyTask(b.dataset.copyTask));
  document.querySelector('[data-search]')?.addEventListener('input',e=>{state.query=e.target.value;save();render();const s=document.querySelector('[data-search]');s?.focus();s?.setSelectionRange(state.query.length,state.query.length);});
  document.querySelector('[data-reset-progress]')?.addEventListener('click',()=>{if(confirm('Сбросить весь локальный прогресс?')){localStorage.removeItem(KEY);localStorage.removeItem('jt_v7');location.reload();}});
}

// Keep the screen router explicit so theory detail is a first-class screen.
const originalScreen = screen;
screen = function(){
  if(state.screen==='theoryDetail') return theoryDetailScreen();
  return originalScreen();
};

fetch('./curriculum.json').then(r=>{if(!r.ok)throw new Error('curriculum.json '+r.status);return r.json();}).then(d=>{
  curriculum=d; state.knowledge=state.knowledge||{}; state.completed=state.completed||{}; state.lessonAnswers=state.lessonAnswers||{}; state.lessonFeedback=state.lessonFeedback||{}; save(); render();
  if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js?v=8').catch(()=>{});
}).catch(e=>{document.querySelector('#app').innerHTML=`<main class="wrap"><div class="error">Не удалось загрузить курс: ${esc(e.message)}</div></main>`;});
