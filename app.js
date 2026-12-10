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
  const sortLabel = document.querySelector('#active-sort-label');
  const sort = document.querySelector('#active-sort');
  sort.value = 'original';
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

  function refreshOverdue() {
    const now = new Date();
    const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    for (const row of list.children) {
      const date = row.querySelector('input[type=date]');
      row.querySelector('.overdue').hidden = !(!date.disabled && date.value && date.value < today);
    }
  }

  function scheduleMidnight() {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    setTimeout(() => {
      refreshOverdue();
      scheduleMidnight();
    }, midnight - now);
  }

  function render(focusDateFor) {
    const visible = tasks.filter(task => filter === 'all' || (filter === 'active' ? !task.done : task.done));
    sortLabel.hidden = filter !== 'active';
    const sortByDate = filter === 'active' && sort.value === 'date';
    if (sortByDate) {
      visible.sort((a, b) => {
        if (!a.dueDate) return b.dueDate ? 1 : 0;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate) || a.text.localeCompare(b.text);
      });
    }
    let dateToFocus;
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
        (list.children[Math.min(position, list.children.length - 1)]?.querySelector('.remove') ?? filters.find(button => button.dataset.filter === filter)).focus();
      });
      const dateLabel = document.createElement('label');
      const date = document.createElement('input');
      date.type = 'date';
      date.max = '9999-12-31';
      date.value = task.dueDate ?? '';
      if (task === focusDateFor) dateToFocus = date;
      date.disabled = task.done;
      date.setAttribute('aria-label', `Due date for ${task.text}`);
      dateLabel.append('Due date', date);

      const clearDate = document.createElement('button');
      clearDate.type = 'button';
      clearDate.textContent = 'Clear date';
      clearDate.setAttribute('aria-label', `Clear date for ${task.text}`);
      clearDate.hidden = task.done || !date.value;
      function saveDate() {
        if (task.done || !date.reportValidity()) return;
        if (date.value) task.dueDate = date.value;
        else delete task.dueDate;
        clearDate.hidden = !date.value;
        save();
        if (sortByDate) render(task);
        else refreshOverdue();
      }
      date.addEventListener('change', saveDate);
      clearDate.addEventListener('click', () => {
        date.value = '';
        date.focus();
        saveDate();
      });
      const overdue = document.createElement('strong');
      overdue.className = 'overdue';
      overdue.textContent = 'Overdue';
      row.append(label, dateLabel, clearDate, overdue, remove);
      return row;
    }));
    refreshOverdue();
    dateToFocus?.focus();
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

  sort.addEventListener('change', () => render());
  render();
  scheduleMidnight();
})();
