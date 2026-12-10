(() => {
  const storageKey = 'task-ledger.v1';
  const form = document.querySelector('#task-form');
  const input = document.querySelector('#task-text');
  const feedback = document.querySelector('#feedback');
  const empty = document.querySelector('#empty');
  const list = document.querySelector('#tasks');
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
    empty.hidden = tasks.length > 0;
    list.replaceChildren(...tasks.map(task => {
      const row = document.createElement('li');
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      const text = document.createElement('span');
      const remove = document.createElement('button');
      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.addEventListener('change', () => {
        task.done = checkbox.checked;
        save();
      });
      text.textContent = task.text;
      label.append(checkbox, text);
      remove.type = 'button';
      remove.className = 'remove';
      remove.textContent = 'Delete';
      remove.setAttribute('aria-label', `Delete ${task.text}`);
      remove.addEventListener('click', () => {
        const index = tasks.indexOf(task);
        tasks.splice(index, 1);
        save();
        render();
        (list.children[Math.min(index, tasks.length - 1)]?.querySelector('button') ?? input).focus();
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

  render();
})();
