(() => {
  // Модель задач и операции из учебного проекта tlk-web/homework/Todoist.
  const todoKeys = {
    id: "id",
    text: "text",
    is_completed: "is_completed",
  };

  const errTodoNotFound = todoId => `Todo with id ${todoId} not found`;
  const getNewTodoId = todos =>
    todos.reduce((maxId, todo) => Math.max(maxId, todo[todoKeys.id]), 0) + 1;

  const createTodo = (todos, text) => {
    const newTodo = {
      [todoKeys.id]: getNewTodoId(todos),
      [todoKeys.text]: text,
      [todoKeys.is_completed]: false,
    };
    todos.push(newTodo);
    return newTodo;
  };

  const completeTodoById = (todos, todoId) => {
    const todo = todos.find(todo => todo[todoKeys.id] === todoId);

    if (!todo) {
      console.error(errTodoNotFound(todoId));
      return null;
    }
    todo[todoKeys.is_completed] = !todo[todoKeys.is_completed];
    return todo;
  };

  const deleteTodoById = (todos, todoId) => {
    const todoIndex = todos.findIndex(todo => todo[todoKeys.id] === todoId);
    if (todoIndex === -1) {
      console.error(errTodoNotFound(todoId));
      return todos;
    }
    todos.splice(todoIndex, 1);
    return todos;
  };

  const $ = selector => document.querySelector(selector);
  const key = 'ivan.plan.v1';
  const notice = $('.notice span');
  const list = $('#tasks');
  const input = $('#new');
  const samples = ['Собрать референсы', 'Согласовать макет', 'Забрать плёнку',
    'Записаться в бассейн', 'Заказать кофе'];
  const seed = () => samples.map((text, i) => ({ id: i + 1, text, is_completed: i >= 3, sample: true }));
  let filter = 'all';
  let previous;
  let undoTimer;
  let tasks = seed();
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved) && saved.every(item => Number.isSafeInteger(item?.id) &&
        typeof item.text === 'string' && typeof item.is_completed === 'boolean')) tasks = saved;
  } catch { $('#storage').hidden = false; }

  function updateDate() {
    const date = new Date();
    const word = field => {
      const value = date.toLocaleDateString('ru-RU', { [field]: 'long' });
      return value[0].toUpperCase() + value.slice(1);
    };
    $('#today').dateTime = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map(value => String(value).padStart(2, '0')).join('-');
    $('#day').textContent = String(date.getDate()).padStart(2, '0');
    $('#month').textContent = word('month');
    $('#weekday').textContent = word('weekday');
  }

  function setUndo(message = '') {
    clearTimeout(undoTimer);
    previous = message ? tasks.slice() : null;
    notice.textContent = message;
    $('#undo').hidden = !previous;
    if (message) undoTimer = setTimeout(() => setUndo(), 9000);
  }

  function save() {
    try { localStorage.setItem(key, JSON.stringify(tasks)); }
    catch { $('#storage').hidden = false; }
    render();
  }

  function edit(row, item) {
    const form = document.createElement('form');
    const field = document.createElement('input');
    const done = document.createElement('button');
    const cancel = document.createElement('button');
    field.type = 'text';
    field.value = item.text;
    field.maxLength = 240;
    field.required = true;
    field.setAttribute('aria-label', 'Изменить задачу');
    done.textContent = 'Готово';
    cancel.type = 'button';
    cancel.textContent = 'Отмена';
    const close = () => { render(); list.querySelector('[data-id="' + item.id + '"] .edit')?.focus(); };
    cancel.onclick = close;
    form.onkeydown = event => { if (event.key === 'Escape') close(); };
    form.onsubmit = event => {
      event.preventDefault();
      if (!field.value.trim()) { field.focus(); return; }
      setUndo();
      item.text = field.value.trim();
      item.sample = false;
      save();
      list.querySelector('[data-id="' + item.id + '"] .edit')?.focus();
    };
    form.append(field, done, cancel);
    row.replaceChildren(form);
    field.select();
  }

  function render() {
    const count = tasks.filter(task => task.is_completed).length;
    $('#count').textContent = count + ' из ' + tasks.length + ' выполнено';
    $('#fill').style.width = (tasks.length ? count / tasks.length * 100 : 0) + '%';
    $('#clear').hidden = !tasks.some(task => task.sample);
    for (const button of document.querySelectorAll('[data-filter]')) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    }
    const visible = tasks.filter(item => filter === 'all' || item.is_completed === (filter === 'done'));
    list.replaceChildren();
    $('.empty').hidden = visible.length > 0;
    $('.empty').textContent = !tasks.length ? 'Какие планы на сегодня?' :
      filter === 'done' ? 'Пока нет выполненных дел' : 'Все дела сделаны';
    for (const item of visible) {
      const row = $('#row').content.firstElementChild.cloneNode(true);
      row.dataset.id = item.id;
      row.querySelector('span').textContent = item.text;
      const check = row.querySelector('input');
      check.checked = item.is_completed;
      check.onchange = () => {
        setUndo();
        completeTodoById(tasks, item.id);
        save();
        (list.querySelector('[data-id="' + item.id + '"] input') || list.querySelector('input') || input)
          .focus({ preventScroll: true });
      };
      const pencil = row.querySelector('.edit');
      pencil.setAttribute('aria-label', 'Изменить «' + item.text + '»');
      pencil.onclick = () => edit(row, item);
      const remove = row.querySelector('.remove');
      remove.setAttribute('aria-label', 'Удалить «' + item.text + '»');
      remove.onclick = () => {
        setUndo('Задача удалена');
        deleteTodoById(tasks, item.id);
        save();
      };
      list.append(row);
    }
  }

  $('#create').onsubmit = event => {
    event.preventDefault();
    if (!input.value.trim()) { input.focus(); return; }
    setUndo();
    createTodo(tasks, input.value.trim());
    tasks.unshift(tasks.pop());
    if (filter === 'done') filter = 'all';
    input.value = '';
    save();
    input.focus();
  };
  $('#clear').onclick = () => {
    setUndo('Примеры убраны');
    tasks = tasks.filter(item => !item.sample);
    filter = 'all';
    save();
  };
  $('#undo').onclick = () => {
    if (!previous) return;
    tasks = previous;
    setUndo();
    save();
  };
  $('.filters').onclick = event => {
    if (!event.target.dataset.filter) return;
    filter = event.target.dataset.filter;
    render();
  };
  updateDate();
  window.addEventListener('pageshow', updateDate);
  setInterval(updateDate, 60000);
  render();
})();
