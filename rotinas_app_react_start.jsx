import React, { useEffect, useState } from 'react';

// Simple, single-file React starter for a "Rotinas & Tasks" app
// - Mobile-first responsive layout
// - Uses Tailwind CSS classes (assumes Tailwind is installed)
// - Persists to localStorage
// - Supports tasks + habits, repetition by weekdays, streak counting, simple stats
// - No external chart libs; small SVG progress visuals included

// USAGE
// - Drop this component into a Next.js page (pages/index.jsx) or into CRA App.js
// - Ensure Tailwind is configured, or convert classes to your CSS

const WEEK_DAYS = [
  'Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'
];

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function todayISO() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

// Helpers for localStorage
const STORAGE_KEY = 'minhas-rotinas-v1';
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.error('Erro ao carregar state', e);
    return null;
  }
}
function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Erro ao salvar state', e);
  }
}

// Default starter data
const DEFAULT = {
  tasks: [
    {
      id: uid(),
      title: 'Acordar e beber água',
      type: 'habit',
      weekdays: [1,2,3,4,5,6,0], // all days
      completed: {}, // dateISO: true
      createdAt: new Date().toISOString(),
    },
    {
      id: uid(),
      title: 'Revisar leads - 30min',
      type: 'task',
      weekdays: [1,2,3,4,5], // weekdays
      completed: {},
      createdAt: new Date().toISOString(),
    }
  ],
  settings: {
    showCompleted: true,
  }
};

export default function RotinasApp() {
  const [state, setState] = useState(() => loadState() || DEFAULT);
  const [filter, setFilter] = useState('all'); // all, today, habits, tasks
  const [q, setQ] = useState('');
  const [today, setToday] = useState(todayISO());

  // persist
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Update 'today' at midnight (keeps interface accurate)
  useEffect(() => {
    const now = new Date();
    const msUntilMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1).getTime() - now.getTime();
    const t = setTimeout(() => setToday(todayISO()), msUntilMidnight + 1000);
    return () => clearTimeout(t);
  }, [today]);

  const addTask = (task) => {
    setState(prev => ({...prev, tasks: [{...task, id: uid(), completed: {}, createdAt: new Date().toISOString()}, ...prev.tasks]}));
  };

  const updateTask = (id, changes) => {
    setState(prev => ({...prev, tasks: prev.tasks.map(t => t.id===id ? {...t, ...changes} : t)}));
  };

  const toggleComplete = (id, dateISO=today) => {
    setState(prev => {
      const tasks = prev.tasks.map(t => {
        if (t.id !== id) return t;
        const completed = {...t.completed};
        if (completed[dateISO]) {
          delete completed[dateISO];
        } else {
          completed[dateISO] = true;
        }
        return {...t, completed};
      });
      return {...prev, tasks};
    });
  };

  const removeTask = (id) => {
    setState(prev => ({...prev, tasks: prev.tasks.filter(t => t.id !== id)}));
  };

  // computed
  const filterTasks = () => {
    const qLower = q.trim().toLowerCase();
    const dayIdx = (new Date(today)).getDay();
    return state.tasks.filter(t => {
      if (!state.settings.showCompleted) {
        if (t.completed && t.completed[today]) return false;
      }
      if (filter === 'today') {
        if (!t.weekdays || !t.weekdays.includes(dayIdx)) return false;
      }
      if (filter === 'habits' && t.type !== 'habit') return false;
      if (filter === 'tasks' && t.type !== 'task') return false;
      if (qLower && !t.title.toLowerCase().includes(qLower)) return false;
      return true;
    });
  };

  // stats
  const stats = () => {
    const tasks = state.tasks;
    const totalToday = tasks.filter(t => t.weekdays && t.weekdays.includes((new Date(today)).getDay())).length;
    const doneToday = tasks.filter(t => t.completed && t.completed[today]).length;
    const percent = totalToday === 0 ? 0 : Math.round((doneToday / totalToday) * 100);
    return { totalToday, doneToday, percent };
  };

  // small streak calculation (consecutive days completed for habits)
  const calcStreak = (task) => {
    // count consecutive previous days including today
    let count = 0;
    const d = new Date(today);
    for (let i = 0; i < 365; i++) {
      const check = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i).toISOString().slice(0,10);
      if (task.weekdays && !task.weekdays.includes((new Date(check)).getDay())) {
        // not scheduled that weekday -> break streak
        break;
      }
      if (task.completed && task.completed[check]) count++; else break;
    }
    return count;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <Header stats={stats()} today={today} setToday={setToday} />

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <Controls
              q={q}
              setQ={setQ}
              filter={filter}
              setFilter={setFilter}
              addTask={addTask}
              settings={state.settings}
              setSettings={(s)=>setState(prev=>({...prev, settings:{...prev.settings, ...s}}))}
            />

            <div className="mt-4">
              <TaskList
                tasks={filterTasks()}
                today={today}
                toggleComplete={toggleComplete}
                removeTask={removeTask}
                updateTask={updateTask}
                calcStreak={calcStreak}
              />
            </div>
          </div>

          <div className="md:col-span-1">
            <PanelRight stats={stats()} tasks={state.tasks} today={today} />
          </div>
        </div>

        <footer className="mt-8 text-sm text-slate-500 text-center">Feito com ❤️ — starter app para suas rotinas. Salvo no seu navegador.</footer>
      </div>
    </div>
  );
}

function Header({stats, today, setToday}){
  return (
    <header className="bg-white p-4 rounded-2xl shadow-sm flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-semibold">Aquino · Rotinas</h1>
        <p className="text-sm text-slate-500 mt-1">Hoje: <strong className="text-slate-700">{today}</strong></p>
      </div>
      <div className="text-right">
        <div className="text-sm text-slate-500">Concluídas hoje</div>
        <div className="text-xl font-bold">{stats.doneToday} / {stats.totalToday}</div>
        <ProgressCircle percent={stats.percent} size={56} />
      </div>
    </header>
  );
}

function ProgressCircle({percent=0, size=48}){
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent/100) * circumference;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className="inline-block mt-1">
      <g transform="translate(24,24)">
        <circle r={radius} fill="#f1f5f9" />
        <circle r={radius} fill="none" stroke="#e2e8f0" strokeWidth="4" />
        <circle r={radius} fill="none" stroke="#10b981" strokeWidth="4" strokeDasharray={circumference} strokeDashoffset={offset} transform="rotate(-90)" strokeLinecap="round" />
        <text x="0" y="4" fontSize="8" textAnchor="middle" fill="#0f172a">{percent}%</text>
      </g>
    </svg>
  );
}

function Controls({q, setQ, filter, setFilter, addTask, settings, setSettings}){
  return (
    <div className="bg-white p-4 rounded-2xl shadow-sm">
      <div className="flex gap-2">
        <input value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Buscar tarefas..." className="flex-1 border rounded-xl px-3 py-2" />
        <select value={filter} onChange={(e)=>setFilter(e.target.value)} className="border rounded-xl px-3 py-2">
          <option value="all">Todas</option>
          <option value="today">Hoje</option>
          <option value="habits">Hábitos</option>
          <option value="tasks">Tarefas</option>
        </select>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <NewTaskForm onAdd={addTask} />
        <div className="p-3 border rounded-xl bg-slate-50">
          <h3 className="font-medium">Configurações rápidas</h3>
          <label className="flex items-center gap-2 mt-3 text-sm">
            <input type="checkbox" checked={settings.showCompleted} onChange={(e)=>setSettings({showCompleted: e.target.checked})} />
            Mostrar itens já concluídos hoje
          </label>
          <p className="text-xs text-slate-400 mt-2">Dica: use "Hábitos" para coisas diárias; "Tarefas" para entregas pontuais.</p>
        </div>
      </div>
    </div>
  );
}

function NewTaskForm({onAdd}){
  const [title, setTitle] = useState('');
  const [type, setType] = useState('habit');
  const [weekdays, setWeekdays] = useState([1,2,3,4,5,6,0]);

  const toggleDay = (d) => {
    setWeekdays(prev => prev.includes(d) ? prev.filter(x=>x!==d) : [...prev, d]);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({title: title.trim(), type, weekdays});
    setTitle('');
  };

  return (
    <form onSubmit={submit} className="p-3 border rounded-xl bg-white">
      <div className="flex gap-2">
        <input value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="Nova tarefa / hábito" className="flex-1 px-3 py-2 border rounded-xl" />
        <button className="px-4 rounded-xl bg-slate-800 text-white">Adicionar</button>
      </div>
      <div className="mt-3 flex items-center gap-3 text-sm">
        <label className="flex items-center gap-2"><input type="radio" name="type" checked={type==='habit'} onChange={()=>setType('habit')} /> Hábito</label>
        <label className="flex items-center gap-2"><input type="radio" name="type" checked={type==='task'} onChange={()=>setType('task')} /> Tarefa</label>
      </div>
      <div className="mt-3 text-xs text-slate-600">Repetir em:</div>
      <div className="mt-2 flex gap-1 flex-wrap">
        {WEEK_DAYS.map((d, i) => (
          <button key={i} type="button" onClick={()=>toggleDay(i)} className={`px-2 py-1 rounded-lg text-xs border ${weekdays.includes(i) ? 'bg-slate-800 text-white' : 'bg-white'}`}>
            {d}
          </button>
        ))}
      </div>
    </form>
  );
}

function TaskList({tasks, today, toggleComplete, removeTask, updateTask, calcStreak}){
  if (!tasks || tasks.length === 0) return <div className="p-4 text-center text-slate-500">Nenhuma tarefa encontrada</div>;
  return (
    <div className="space-y-3">
      {tasks.map(task => (
        <div key={task.id} className="p-3 bg-white rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <button onClick={()=>toggleComplete(task.id, today)} className={`w-9 h-9 rounded-full border flex items-center justify-center ${task.completed && task.completed[today] ? 'bg-green-500 text-white' : 'bg-white'}`}>
                {task.completed && task.completed[today] ? '✔' : ''}
              </button>
              <div>
                <div className="font-medium">{task.title}</div>
                <div className="text-xs text-slate-400">{task.type === 'habit' ? 'Hábito' : 'Tarefa'} · Repetir: {task.weekdays && task.weekdays.length} dias/sem</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-sm text-slate-500 text-right">Streak<br/><span className="font-bold text-slate-700">{calcStreak(task)}</span></div>
            <div className="flex gap-2">
              <button onClick={()=>removeTask(task.id)} title="Remover" className="px-3 py-2 rounded-xl border text-xs">Remover</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function PanelRight({stats, tasks, today}){
  // show top 5 recent + weekly overview
  const recent = tasks.slice(0,5);
  return (
    <div className="bg-white p-4 rounded-2xl shadow-sm">
      <h3 className="font-medium">Visão rápida</h3>
      <div className="mt-3 text-sm text-slate-600">Concluídas hoje: <strong>{stats.doneToday}</strong></div>
      <div className="mt-4">
        <h4 className="text-xs text-slate-500">Tarefas recentes</h4>
        <ul className="mt-2 space-y-2">
          {recent.map(r => (
            <li key={r.id} className="text-sm text-slate-700">{r.title}</li>
          ))}
        </ul>
      </div>

      <div className="mt-4">
        <h4 className="text-xs text-slate-500">Semana (visão rápida)</h4>
        <WeekMini tasks={tasks} today={today} />
      </div>
    </div>
  );
}

function WeekMini({tasks, today}){
  const start = new Date(today);
  start.setDate(start.getDate() - 3); // show 7 days centered
  const days = Array.from({length:7}).map((_,i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const iso = d.toISOString().slice(0,10);
    const short = WEEK_DAYS[d.getDay()];
    const done = tasks.filter(t => t.completed && t.completed[iso]).length;
    const total = tasks.filter(t => t.weekdays && t.weekdays.includes(d.getDay())).length;
    return {iso, short, done, total};
  });

  return (
    <div className="mt-2 grid grid-cols-7 gap-1">
      {days.map(d => (
        <div key={d.iso} className="p-2 text-center text-xs">
          <div className="font-medium">{d.short}</div>
          <div className="text-slate-500">{d.done}/{d.total}</div>
          <div className="mt-1 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div style={{width: d.total===0? '0%': `${Math.round((d.done/d.total)*100)}%`}} className="h-2 bg-slate-800 rounded-full"></div>
          </div>
        </div>
      ))}
    </div>
  );
}
