import { act, fireEvent, render, screen } from '@testing-library/react';
import App from './App';

afterEach(() => {
  window.location.hash = '';
  window.history.replaceState(null, '', '/');
});


test('edits a todo on double-click: Enter saves, Escape cancels', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'buy mlk' } });
  fireEvent.submit(input.closest('form'));

  fireEvent.doubleClick(screen.getByText('buy mlk'));
  const editInput = screen.getByRole('textbox', { name: /edit task/i });
  fireEvent.change(editInput, { target: { value: 'buy milk' } });
  fireEvent.keyDown(editInput, { key: 'Enter' });
  expect(screen.getByText('buy milk')).toBeInTheDocument();

  fireEvent.doubleClick(screen.getByText('buy milk'));
  const cancelInput = screen.getByRole('textbox', { name: /edit task/i });
  fireEvent.change(cancelInput, { target: { value: 'discard me' } });
  fireEvent.keyDown(cancelInput, { key: 'Escape' });
  expect(screen.getByText('buy milk')).toBeInTheDocument();
  expect(screen.queryByText('discard me')).not.toBeInTheDocument();
});

test('saves an edited todo when the edit box loses focus', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'buy mlk' } });
  fireEvent.submit(input.closest('form'));

  fireEvent.doubleClick(screen.getByText('buy mlk'));
  const editInput = screen.getByRole('textbox', { name: /edit task/i });
  fireEvent.change(editInput, { target: { value: 'buy milk' } });
  fireEvent.blur(editInput);
  expect(screen.getByText('buy milk')).toBeInTheDocument();
});

test('does not save on blur after Escape cancels editing', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'buy milk' } });
  fireEvent.submit(input.closest('form'));

  fireEvent.doubleClick(screen.getByText('buy milk'));
  const editInput = screen.getByRole('textbox', { name: /edit task/i });
  fireEvent.change(editInput, { target: { value: 'discard me' } });
  fireEvent.keyDown(editInput, { key: 'Escape' });
  fireEvent.blur(editInput);
  expect(screen.getByText('buy milk')).toBeInTheDocument();
  expect(screen.queryByText('discard me')).not.toBeInTheDocument();
});

test('selects the todo text when entering edit mode', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'select me' } });
  fireEvent.submit(input.closest('form'));

  fireEvent.doubleClick(screen.getByText('select me'));
  const editInput = screen.getByRole('textbox', { name: /edit task/i });
  expect(editInput).toHaveFocus();
  expect(editInput.selectionStart).toBe(0);
  expect(editInput.selectionEnd).toBe('select me'.length);
});

test('trims whitespace around a new todo', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: '  buy milk  ' } });
  fireEvent.submit(input.closest('form'));
  expect(screen.getByText('buy milk')).toBeInTheDocument();
});

test('labels the delete button with the todo text', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'walk the dog' } });
  fireEvent.submit(input.closest('form'));
  expect(screen.getByRole('button', { name: /delete walk the dog/i })).toBeInTheDocument();
});

test('removes a todo when its delete button is clicked', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'renew the passport' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.click(screen.getByRole('button', { name: /delete renew the passport/i }));
  expect(screen.queryByText('renew the passport')).not.toBeInTheDocument();
  expect(screen.getByText(/No tasks yet/i)).toBeInTheDocument();
});

test('keeps focus in the input after adding a todo', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'call the plumber' } });
  fireEvent.submit(input.closest('form'));
  expect(input).toHaveFocus();
});

test('disables the add button until there is a task to add', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  expect(screen.getByRole('button', { name: /^add$/i })).toBeDisabled();
  fireEvent.change(input, { target: { value: 'read a book' } });
  expect(screen.getByRole('button', { name: /^add$/i })).toBeEnabled();
  fireEvent.change(input, { target: { value: '   ' } });
  expect(screen.getByRole('button', { name: /^add$/i })).toBeDisabled();
});

test('renders todo app title', () => {
  render(<App />);
  const titleElement = screen.getByText(/Todo App/i);
  expect(titleElement).toBeInTheDocument();
});


test('clears completed todos and restores them with Undo', () => {
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  fireEvent.change(input, { target: { value: 'water the plants' } });
  fireEvent.submit(input.closest('form'));

  fireEvent.change(input, { target: { value: 'take out the bins' } });
  fireEvent.submit(input.closest('form'));

  fireEvent.change(input, { target: { value: 'read a book' } });
  fireEvent.submit(input.closest('form'));

  fireEvent.click(screen.getByText('water the plants'));
  fireEvent.click(screen.getByText('read a book'));

  fireEvent.click(screen.getByRole('button', { name: /clear completed/i }));

  expect(screen.queryByText('water the plants')).not.toBeInTheDocument();
  expect(screen.queryByText('read a book')).not.toBeInTheDocument();

  expect(screen.getByText('take out the bins')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /undo/i }));

  const savedTodos = JSON.parse(window.localStorage.getItem('todos'));

  expect(savedTodos.map((todo) => todo.text)).toEqual([
    'water the plants',
    'take out the bins',
    'read a book',
  ]);
});

test('returns focus to the new todo input after clearing completed todos', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'water the plants' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.click(screen.getByText('water the plants'));
  fireEvent.click(screen.getByRole('button', { name: /clear completed/i }));
  expect(screen.queryByText('water the plants')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /clear completed/i })).not.toBeInTheDocument();
  expect(input).toHaveFocus();
});

test('drops the undo bar five seconds after clearing completed todos', () => {
  jest.useFakeTimers();

  try {
    render(<App />);

    const input = screen.getByPlaceholderText(/Add a new task/i);

    fireEvent.change(input, {
      target: { value: 'water the plants' },
    });
    fireEvent.submit(input.closest('form'));

    fireEvent.click(screen.getByText('water the plants'));

    fireEvent.click(
      screen.getByRole('button', { name: /clear completed/i })
    );

    expect(
      screen.getByRole('button', { name: /undo/i })
    ).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(
      screen.queryByRole('button', { name: /undo/i })
    ).not.toBeInTheDocument();
  } finally {
    jest.useRealTimers();
  }
});

test('counts the todos that are still open', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'water the plants' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.change(input, { target: { value: 'take out the bins' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.click(screen.getByText('water the plants'));
  expect(screen.getByText('1 of 2 remaining')).toBeInTheDocument();
});

test('shows how many todos are open and completed in the footer', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  ['Task A', 'Task B', 'Task C', 'Task D', 'Task E'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });
  expect(screen.getByText('5 open, 0 completed')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Task A'));
  fireEvent.click(screen.getByText('Task B'));
  expect(screen.getByText('3 open, 2 completed')).toBeInTheDocument();
  expect(screen.getByText('3 of 5 remaining')).toBeInTheDocument();
});

test('shows all todos when the All filter is selected', () => {
  window.localStorage.clear();
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);

  fireEvent.change(input, { target: { value: 'active task' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.change(input, { target: { value: 'completed task' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.click(screen.getByText('completed task'));

  fireEvent.click(screen.getByRole('button', { name: 'All' }));

  expect(screen.getByText('active task')).toBeInTheDocument();
  expect(screen.getByText('completed task')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
});

test('shows only active todos when the Active filter is selected', () => {
  window.localStorage.clear();
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);

  fireEvent.change(input, { target: { value: 'active task' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.change(input, { target: { value: 'completed task' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.click(screen.getByText('completed task'));

  fireEvent.click(screen.getByRole('button', { name: 'Active' }));

  expect(screen.getByText('active task')).toBeInTheDocument();
  expect(screen.queryByText('completed task')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Active' })).toHaveAttribute('aria-pressed', 'true');
});

test('shows only completed todos when the Completed filter is selected', () => {
  window.localStorage.clear();
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);

  fireEvent.change(input, { target: { value: 'active task' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.change(input, { target: { value: 'completed task' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.click(screen.getByText('completed task'));

  fireEvent.click(screen.getByRole('button', { name: 'Completed' }));

  expect(screen.queryByText('active task')).not.toBeInTheDocument();
  expect(screen.getByText('completed task')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Completed' })).toHaveAttribute('aria-pressed', 'true');
});

test('moves the first todo down', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  ['Task A', 'Task B', 'Task C'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });

  fireEvent.click(screen.getByRole('button', { name: 'Move Task A down' }));

  const items = screen.getAllByRole('listitem');
  expect(items.map(item =>
    item.querySelector('span')?.textContent
  )).toEqual(['Task B', 'Task A', 'Task C']);
});

test('moves the last todo up', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  ['Task A', 'Task B', 'Task C'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });

  fireEvent.click(screen.getByRole('button', { name: 'Move Task C up' }));

  const items = screen.getAllByRole('listitem');
  expect(items.map(item =>
    item.querySelector('span')?.textContent
  )).toEqual(['Task A', 'Task C', 'Task B']);
});

test('moves a focused todo down with j', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  ['Task A', 'Task B', 'Task C'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });

  const taskB = screen.getByText('Task B').closest('li');
  taskB.focus();
  fireEvent.keyDown(taskB, { key: 'j' });

  const items = screen.getAllByRole('listitem');
  expect(items.map(item =>
    item.querySelector('span')?.textContent
  )).toEqual(['Task A', 'Task C', 'Task B']);
});

test('updates browser title when remaining todos change', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  fireEvent.change(input, { target: { value: 'Task A' } });
  fireEvent.submit(input.closest('form'));

  fireEvent.change(input, { target: { value: 'Task B' } });
  fireEvent.submit(input.closest('form'));

  expect(document.title).toBe('(2) todo-app');

  fireEvent.click(screen.getByText('Task A'));

  expect(document.title).toBe('(1) todo-app');
});

test('moves a focused todo up with k', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  ['Task A', 'Task B', 'Task C'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });

  const taskB = screen.getByText('Task B').closest('li');
  taskB.focus();
  fireEvent.keyDown(taskB, { key: 'k' });

  const items = screen.getAllByRole('listitem');
  expect(items.map(item =>
    item.querySelector('span')?.textContent
  )).toEqual(['Task B', 'Task A', 'Task C']);
});

test('persists the reordered todos in localStorage', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  ['Task A', 'Task B', 'Task C'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });

  fireEvent.click(screen.getByRole('button', { name: 'Move Task A down' }));

  const savedTodos = JSON.parse(window.localStorage.getItem('todos'));

  expect(savedTodos.map(todo => todo.text)).toEqual([
    'Task B',
    'Task A',
    'Task C',
  ]);
});

test('imports todos from a JSON file', async () => {
  const { container } = render(<App />);
  const file = new File(
    [
      JSON.stringify([
        { id: 1, text: 'buy milk', completed: false },
        { id: 2, text: 'walk the dog', completed: true },
      ]),
    ],
    'todos.json',
    { type: 'application/json' },
  );

  fireEvent.change(container.querySelector('input[type="file"]'), {
    target: { files: [file] },
  });

  // FileReader is async, so wait for the first imported todo to show up.
  expect(await screen.findByText('buy milk')).toBeInTheDocument();
  expect(screen.getByText('walk the dog')).toBeInTheDocument();
  expect(screen.getByText('1 of 2 remaining')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

test('keeps the current list when the imported file is not a todo list', async () => {
  const { container } = render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'water the plants' } });
  fireEvent.submit(input.closest('form'));

  const file = new File(
    [JSON.stringify({ text: 'not a list', completed: false })],
    'notes.json',
    { type: 'application/json' },
  );

  fireEvent.change(container.querySelector('input[type="file"]'), {
    target: { files: [file] },
  });

  expect(
    await screen.findByText(/not a valid todo list/i),
  ).toBeInTheDocument();
  expect(screen.getByText('water the plants')).toBeInTheDocument();
  expect(screen.queryByText('not a list')).not.toBeInTheDocument();
  expect(screen.getByText('1 of 1 remaining')).toBeInTheDocument();
});


test('searches todos by text without changing the overall counts', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  ['buy milk', 'walk the dog'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });

  const searchInput = screen.getByRole('searchbox', { name: 'Search tasks' });
  fireEvent.change(searchInput, { target: { value: 'milk' } });

  // the match is wrapped in <mark>, so the todo text is no longer a single text node
  const items = screen.getAllByRole('listitem');
  expect(items).toHaveLength(1);
  expect(items[0]).toHaveTextContent('buy milk');
  expect(screen.queryByText('walk the dog')).not.toBeInTheDocument();
  expect(screen.getByText('2 of 2 remaining')).toBeInTheDocument();
  expect(document.title).toBe('(2) todo-app');
});

test('shows a search-specific empty state when no todos match', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'buy milk' } });
  fireEvent.submit(input.closest('form'));

  fireEvent.change(screen.getByRole('searchbox', { name: 'Search tasks' }), {
    target: { value: 'coffee' },
  });

  expect(screen.getByRole('status')).toHaveTextContent('No tasks match your search.');
  expect(screen.getByText('1 of 1 remaining')).toBeInTheDocument();
});

test('shows how many todos match the search', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);
  ['buy milk', 'buy eggs', 'walk the dog'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });

  const searchInput = screen.getByRole('searchbox', { name: 'Search tasks' });

  expect(screen.queryByText(/tasks match/)).not.toBeInTheDocument();

  fireEvent.change(searchInput, { target: { value: 'buy' } });

  expect(screen.getByText('2 of 3 tasks match')).toBeInTheDocument();

  fireEvent.change(searchInput, { target: { value: '' } });

  expect(screen.queryByText(/tasks match/)).not.toBeInTheDocument();
});


test('completes all visible todos at once', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  ['Task A', 'Task B'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });

  fireEvent.click(screen.getByRole('button', { name: 'Complete all' }));

  const todos = screen.getAllByRole('listitem');
  expect(todos).toHaveLength(2);
  todos.forEach((todo) => {
    expect(todo).toHaveClass('completed');
  });

  expect(screen.getByText('All done!')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Mark all active' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: /clear completed/i }),
  ).toBeInTheDocument();
});

test('initializes the Completed filter and search text from the URL hash', () => {
  window.location.hash = '#/completed?q=milk';
  render(<App />);

  expect(screen.getByRole('button', { name: 'Completed' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(screen.getByRole('searchbox', { name: 'Search tasks' })).toHaveValue(
    'milk',
  );
  window.location.hash = '';
});


test('shows full-list counts on each filter tab and hides them when empty', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);
  ['Task A', 'Task B', 'Task C'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });

  fireEvent.click(screen.getByText('Task A'));

  const allTab = screen.getByRole('button', { name: 'All' });
  const activeTab = screen.getByRole('button', { name: 'Active' });
  const completedTab = screen.getByRole('button', { name: 'Completed' });

  expect(allTab).toHaveTextContent(/^All\s*\(3\)$/);
  expect(activeTab).toHaveTextContent(/^Active\s*\(2\)$/);
  expect(completedTab).toHaveTextContent(/^Completed\s*\(1\)$/);

  expect(allTab.querySelector('.filter-count')).toHaveAttribute('aria-hidden', 'true');
  expect(activeTab.querySelector('.filter-count')).toHaveAttribute('aria-hidden', 'true');
  expect(completedTab.querySelector('.filter-count')).toHaveAttribute('aria-hidden', 'true');

});

test('hides filter counts when the todo list is empty', () => {
  window.localStorage.clear();
  render(<App />);

  ['All', 'Active', 'Completed'].forEach((label) => {
    const tab = screen.getByRole('button', { name: label });
    expect(tab.querySelector('.filter-count')).toBeNull();
  });
});

test('focuses the search box when / is pressed', () => {
  render(<App />);

  const searchInput = screen.getByRole('searchbox', {
    name: 'Search tasks',
  });

  fireEvent.keyDown(document, { key: '/' });

  expect(searchInput).toHaveFocus();
});

test('clears search and keeps focus when Escape is pressed', () => {
  render(<App />);

  const searchInput = screen.getByRole('searchbox', {
    name: 'Search tasks',
  });

  fireEvent.change(searchInput, {
    target: { value: 'hello' },
  });

  fireEvent.keyDown(searchInput, { key: 'Escape' });

  expect(searchInput).toHaveValue('');
  expect(searchInput).toHaveFocus();
});

test('shows a clear button that clears search and restores focus', () => {
  render(<App />);

  const searchInput = screen.getByRole('searchbox', {
    name: 'Search tasks',
  });

  expect(
    screen.queryByRole('button', { name: 'Clear search' }),
  ).not.toBeInTheDocument();

  fireEvent.change(searchInput, {
    target: { value: 'hello' },
  });

  const clearButton = screen.getByRole('button', {
    name: 'Clear search',
  });

  expect(searchInput).toHaveValue('hello');

  fireEvent.click(clearButton);

  expect(searchInput).toHaveValue('');
  expect(searchInput).toHaveFocus();

  expect(
    screen.queryByRole('button', { name: 'Clear search' }),
  ).not.toBeInTheDocument();
});

test('highlights the first case-insensitive search match and preserves the rest of the todo', () => {
  window.localStorage.clear();
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'Buy milk today' } });
  fireEvent.submit(input.closest('form'));

  fireEvent.change(screen.getByRole('searchbox', { name: 'Search tasks' }), {
    target: { value: 'MILK' },
  });

  const match = screen.getByText('milk', { selector: 'mark.match' });
  const todoText = match.parentElement;

  expect(match).toHaveTextContent('milk');
  expect(todoText).toHaveTextContent('Buy milk today');
  expect(todoText.textContent).toBe('Buy milk today');
});

test('puts a deleted todo back in its old position with Undo', () => {
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  ['Task A', 'Task B', 'Task C'].forEach((task) => {
    fireEvent.change(input, { target: { value: task } });
    fireEvent.submit(input.closest('form'));
  });

  fireEvent.click(screen.getByRole('button', { name: 'Delete Task B' }));

  expect(screen.queryByText('Task B')).not.toBeInTheDocument();
  expect(screen.getByText('Deleted "Task B"')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

  expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();

  const savedTodos = JSON.parse(window.localStorage.getItem('todos'));

  expect(savedTodos.map(todo => todo.text)).toEqual([
    'Task A',
    'Task B',
    'Task C',
  ]);
});

test('drops the undo bar five seconds after a delete', () => {
  jest.useFakeTimers();

  try {
    render(<App />);

    const input = screen.getByPlaceholderText(/Add a new task/i);
    fireEvent.change(input, { target: { value: 'water the plants' } });
    fireEvent.submit(input.closest('form'));

    fireEvent.click(screen.getByRole('button', { name: 'Delete water the plants' }));

    act(() => {
      jest.advanceTimersByTime(4999);
    });
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
    expect(screen.queryByText('water the plants')).not.toBeInTheDocument();
  } finally {
    jest.useRealTimers();
  }
});
test('does not add the same open todo twice', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'buy milk' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.change(input, { target: { value: 'buy milk' } });
  fireEvent.submit(input.closest('form'));
  expect(screen.getAllByText('buy milk')).toHaveLength(1);
  expect(screen.getByText('Already on the list.')).toBeInTheDocument();
});

test('treats a different case as the same todo', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'buy milk' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.change(input, { target: { value: 'BUY MILK' } });
  fireEvent.submit(input.closest('form'));
  expect(screen.getAllByText('buy milk')).toHaveLength(1);
  expect(screen.getByText('Already on the list.')).toBeInTheDocument();
});

test('allows the same text again after the old todo is completed', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: 'buy milk' } });
  fireEvent.submit(input.closest('form'));
  fireEvent.click(screen.getByText('buy milk'));
  fireEvent.change(input, { target: { value: 'buy milk' } });
  fireEvent.submit(input.closest('form'));
  expect(screen.getAllByText('buy milk')).toHaveLength(2);
  expect(screen.queryByText('Already on the list.')).not.toBeInTheDocument();
});

test('pressing t toggles between light and dark themes', () => {
  window.localStorage.setItem('todo-app-theme', 'light');
  render(<App />);

  expect(document.documentElement.dataset.theme).toBe('light');

  fireEvent.keyDown(document, { key: 't' });

  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(window.localStorage.getItem('todo-app-theme')).toBe('dark');

  fireEvent.keyDown(document, { key: 't' });

  expect(document.documentElement.dataset.theme).toBe('light');
  expect(window.localStorage.getItem('todo-app-theme')).toBe('light');

  window.localStorage.removeItem('todo-app-theme');
});

test('pressing t while typing in an input does not change the theme', () => {
  window.localStorage.setItem('todo-app-theme', 'light');
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);
  input.focus();

  fireEvent.keyDown(input, { key: 't' });

  expect(document.documentElement.dataset.theme).toBe('light');
  expect(window.localStorage.getItem('todo-app-theme')).toBe('light');

  window.localStorage.removeItem('todo-app-theme');
});

test('shows the theme toggle shortcut in the shortcuts panel', () => {
  render(<App />);

  fireEvent.keyDown(document, { key: '?' });

  expect(screen.getByText('Toggle light and dark mode')).toBeInTheDocument();
  expect(screen.getByText('t')).toBeInTheDocument();
});

test('pressing ? opens the shortcuts panel', () => {
  render(<App />);
  fireEvent.keyDown(document, { key: '?' });
  expect(screen.getByRole('dialog', { name: /keyboard shortcuts/i })).toBeInTheDocument();
});

test('Escape closes the shortcuts panel', () => {
  render(<App />);
  fireEvent.keyDown(document, { key: '?' });
  expect(screen.getByRole('dialog', { name: /keyboard shortcuts/i })).toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: /keyboard shortcuts/i })).not.toBeInTheDocument();
});

test('typing ? into the add input does not open the shortcuts panel', () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);
  input.focus();
  fireEvent.keyDown(input, { key: '?' });
  expect(screen.queryByRole('dialog', { name: /keyboard shortcuts/i })).not.toBeInTheDocument();
});

describe("Todo character limit", () => {
  test("Add input should restrict text to 200 characters", () => {
    render(<App />);

    const input = screen.getByRole("textbox", {
      name: /new task/i,
    });

    expect(input).toHaveAttribute("maxLength", "200");

    fireEvent.change(input, {
      target: { value: "a".repeat(201) },
    });

    expect(input.value).toHaveLength(200);
  });

  test("Add character counter appears at 170 characters", () => {
    render(<App />);

    const input = screen.getByRole("textbox", {
      name: /new task/i,
    });

    fireEvent.change(input, {
      target: { value: "a".repeat(169) },
    });

    expect(screen.queryByText("169/200")).not.toBeInTheDocument();

    fireEvent.change(input, {
      target: { value: "a".repeat(170) },
    });

    expect(screen.getByText("170/200")).toBeInTheDocument();
  });

  test("Edit input should restrict text to 200 characters", () => {
    render(<App />);

    const input = screen.getByRole("textbox", {
      name: /new task/i,
    });

    fireEvent.change(input, {
      target: { value: "Sample task" },
    });

    fireEvent.click(screen.getByRole("button", { name: /add/i }));

    fireEvent.doubleClick(screen.getByText("Sample task"));

    const editInput = screen.getByRole("textbox", {
      name: /edit task/i,
    });

    expect(editInput).toHaveAttribute("maxLength", "200");

    fireEvent.change(editInput, {
      target: { value: "a".repeat(201) },
    });

    expect(editInput.value).toHaveLength(200);
  });
});
test('shows how many todos Clear completed will remove', () => {
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  for (const text of ['first', 'second', 'third']) {
    fireEvent.change(input, { target: { value: text } });
    fireEvent.submit(input.closest('form'));
  }

  fireEvent.click(screen.getByText('first'));
  expect(screen.getByRole('button', { name: /clear completed/i })).toHaveTextContent('Clear completed (1)');

  fireEvent.click(screen.getByText('second'));
  expect(screen.getByRole('button', { name: /clear completed/i })).toHaveTextContent('Clear completed (2)');
});

test("collapses repeated spaces when adding a todo", () => {
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  fireEvent.change(input, {
    target: { value: "  Learn     React    JS  " },
  });

  fireEvent.submit(input.closest("form"));

  expect(screen.getByText("Learn React JS")).toBeInTheDocument();
});


test("collapses repeated spaces when editing a todo", () => {
  render(<App />);

  const input = screen.getByPlaceholderText(/Add a new task/i);

  fireEvent.change(input, {
    target: { value: "Learn React" },
  });

  fireEvent.submit(input.closest("form"));

  const todo = screen.getByText("Learn React");

  fireEvent.doubleClick(todo);

  const editInput = screen.getByLabelText("Edit task");

  fireEvent.change(editInput, {
    target: { value: "  Learn     Node     JS  " },
  });

  fireEvent.keyDown(editInput, { key: "Enter" });

  expect(screen.getByText("Learn Node JS")).toBeInTheDocument();
});

test("disables Export when there are no todos", () => {
  window.localStorage.clear();
  render(<App />);

  const exportButton = screen.getByRole("button", { name: "Export" });
  expect(exportButton).toBeDisabled();

  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: "First task" } });
  fireEvent.submit(input.closest("form"));

  expect(exportButton).toBeEnabled();
});

test("deletes the focused todo with d and restores it with Undo", () => {
  window.localStorage.clear();
  render(<App />);
  const input = screen.getByPlaceholderText(/Add a new task/i);

  ["First task", "Second task"].forEach((text) => {
    fireEvent.change(input, { target: { value: text } });
    fireEvent.submit(input.closest("form"));
  });

  const first = screen.getByText("First task").closest("li");
  const second = screen.getByText("Second task").closest("li");

  first.focus();
  fireEvent.keyDown(first, { key: "d", repeat: true });
  fireEvent.keyDown(first, { key: "d", ctrlKey: true });
  fireEvent.keyDown(screen.getByLabelText("Delete First task"), { key: "d" });
  expect(screen.getByText("First task")).toBeInTheDocument();

  fireEvent.keyDown(first, { key: "d" });
  expect(screen.queryByText("First task")).not.toBeInTheDocument();
  expect(second).toHaveFocus();

  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(
    screen.getAllByRole("listitem").map((item) => item.querySelector("span").textContent),
  ).toEqual(["First task", "Second task"]);

  fireEvent.keyDown(second, { key: "d" });
  fireEvent.keyDown(screen.getByText("First task").closest("li"), { key: "d" });
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(input).toHaveFocus();
});

test("shows how many todos Export will write in its tooltip", () => {
  window.localStorage.clear();
  render(<App />);

  const exportButton = screen.getByRole("button", { name: "Export" });
  expect(exportButton).toHaveAttribute("title", "Export 0 todos");

  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: "First task" } });
  fireEvent.submit(input.closest("form"));
  expect(exportButton).toHaveAttribute("title", "Export 1 todo");

  fireEvent.change(input, { target: { value: "Second task" } });
  fireEvent.submit(input.closest("form"));
  fireEvent.change(input, { target: { value: "Third task" } });
  fireEvent.submit(input.closest("form"));
  expect(exportButton).toHaveAttribute("title", "Export 3 todos");
});

test("shows the empty-list message only when there are no todos at all", () => {
  window.localStorage.clear();
  render(<App />);

  expect(screen.getByText("No tasks yet. Add one above.")).toBeInTheDocument();

  const input = screen.getByPlaceholderText(/Add a new task/i);
  fireEvent.change(input, { target: { value: "buy milk" } });
  fireEvent.submit(input.closest("form"));
  expect(screen.queryByText("No tasks yet. Add one above.")).not.toBeInTheDocument();

  // Hidden by search: the search message shows instead, not the empty one.
  fireEvent.change(screen.getByRole("searchbox", { name: "Search tasks" }), {
    target: { value: "coffee" },
  });
  expect(screen.queryByText("No tasks yet. Add one above.")).not.toBeInTheDocument();
  expect(screen.getByText("No tasks match your search.")).toBeInTheDocument();

  // Hidden by filter: same, the filter message shows instead.
  fireEvent.change(screen.getByRole("searchbox", { name: "Search tasks" }), {
    target: { value: "" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Completed" }));
  expect(screen.queryByText("No tasks yet. Add one above.")).not.toBeInTheDocument();
  expect(screen.getByText("No completed tasks.")).toBeInTheDocument();
});
