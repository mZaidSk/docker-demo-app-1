const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 3001;

// Middleware to parse JSON bodies and serve static assets
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory array to store todos (no database required)
let todos = [
  {
    id: '1',
    title: 'Design a premium dashboard UI',
    description: 'Use custom CSS variables, gradients, glassmorphism, and responsive layouts.',
    completed: true,
    priority: 'high',
    dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
    category: 'Design'
  },
  {
    id: '2',
    title: 'Implement Express API endpoints',
    description: 'Add GET, POST, PUT, and DELETE endpoints for managing todos in memory.',
    completed: false,
    priority: 'high',
    dueDate: new Date().toISOString().split('T')[0], // Today
    category: 'Code'
  },
  {
    id: '3',
    title: 'Refactor Docker configuration',
    description: 'Update the Dockerfile to package the static assets folder.',
    completed: false,
    priority: 'medium',
    dueDate: new Date(Date.now() + 172800000).toISOString().split('T')[0], // Day after tomorrow
    category: 'DevOps'
  },
  {
    id: '4',
    title: 'Add interactive animations',
    description: 'Use keyframe transitions for adding and completing tasks.',
    completed: false,
    priority: 'low',
    dueDate: '',
    category: 'UX'
  }
];

// REST API Routes

// GET all todos
app.get('/api/todos', (req, res) => {
  res.json(todos);
});

// POST a new todo
app.post('/api/todos', (req, res) => {
  const { title, description, priority, dueDate, category } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }
  const newTodo = {
    id: Math.random().toString(36).substr(2, 9),
    title,
    description: description || '',
    priority: priority || 'medium',
    dueDate: dueDate || '',
    category: category || 'General',
    completed: false
  };
  todos.push(newTodo);
  res.status(201).json(newTodo);
});

// PUT (update) an existing todo
app.put('/api/todos/:id', (req, res) => {
  const { id } = req.params;
  const { title, description, priority, dueDate, category, completed } = req.body;
  
  const todoIndex = todos.findIndex(t => t.id === id);
  if (todoIndex === -1) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  const updatedTodo = {
    ...todos[todoIndex],
    ...(title !== undefined && { title }),
    ...(description !== undefined && { description }),
    ...(priority !== undefined && { priority }),
    ...(dueDate !== undefined && { dueDate }),
    ...(category !== undefined && { category }),
    ...(completed !== undefined && { completed })
  };

  todos[todoIndex] = updatedTodo;
  res.json(updatedTodo);
});

// DELETE a todo
app.delete('/api/todos/:id', (req, res) => {
  const { id } = req.params;
  const todoIndex = todos.findIndex(t => t.id === id);
  if (todoIndex === -1) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  todos.splice(todoIndex, 1);
  res.status(204).end();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP' });
});

// Fallback to serve index.html for routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Application 1 listening on port ${port}`);
});

