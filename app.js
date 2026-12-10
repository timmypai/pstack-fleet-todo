(() => {
  const storageKey = 'task-ledger.v1';
  const form = document.querySelector('#task-form');
  const input = document.querySelector('#task-text');
  const feedback = document.querySelector('#feedback');
  const empty = document.querySelector('#empty');
  const list = document.querySelector('#tasks');
  const remaining = document.querySelector('#remaining');
  const clearCompleted = document.querySelector('#clear-completed');
  const filters = [...document.querySelectorAll('[data-filter]')];
  let filter = 'all';
  let tasks = [];

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (Array.isArray(saved)) {
      tasks = saved.filter(task => task && typeof task.text === 'string' && typeof task.done === 'boolean');
    }
  } catch {
    feedback.textContent = 'Saved tasks could not be read.';
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(tasks));
    } catch {
      feedback.textContent = 'This browser could not save your changes.';
    }
  }

  function render() {
    const visible = tasks.filter(task => filter === 'all' || (filter === 'active' ? !task.done : task.done));
    const count = tasks.filter(task => !task.done).length;
    clearCompleted.disabled = count === tasks.length;
    remaining.textContent = `${count} ${count === 1 ? 'task' : 'tasks'} remaining`;
    filters.forEach(button => { button.setAttribute('aria-pressed', String(button.dataset.filter === filter)); });
    empty.hidden = visible.length > 0;
    empty.textContent = tasks.length ? `No ${filter} tasks.` : 'No tasks yet.';
    list.replaceChildren(...visible.map(task => {
      const row = document.createElement('li');
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      const text = document.createElement('span');
      const remove = document.createElement('button');
      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.addEventListener('change', () => {
        const position = visible.indexOf(task);
        task.done = checkbox.checked;
        save();
        render();
        (list.children[Math.min(position, list.children.length - 1)]?.querySelector('input') ?? filters.find(button => button.dataset.filter === filter)).focus();
      });
      text.textContent = task.text;
      label.append(checkbox, text);
      remove.type = 'button';
      remove.className = 'remove';
      remove.textContent = 'Delete';
      remove.setAttribute('aria-label', `Delete ${task.text}`);
      remove.addEventListener('click', () => {
        const position = visible.indexOf(task);
        tasks.splice(tasks.indexOf(task), 1);
        save();
        render();
        (list.children[Math.min(position, list.children.length - 1)]?.querySelector('button') ?? filters.find(button => button.dataset.filter === filter)).focus();
      });
      row.append(label, remove);
      return row;
    }));
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) {
      feedback.textContent = 'Enter a task.';
      input.focus();
      return;
    }
    feedback.textContent = '';
    tasks.push({ text, done: false });
    save();
    render();
    input.value = '';
    input.focus();
  });

  clearCompleted.addEventListener('click', () => {
    tasks = tasks.filter(task => !task.done);
    save();
    render();
    filters.find(button => button.dataset.filter === filter).focus();
  });

  filters.forEach(button => button.addEventListener('click', () => {
    filter = button.dataset.filter;
    render();
    button.focus();
  }));

  render();
})();
