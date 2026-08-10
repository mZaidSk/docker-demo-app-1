const express = require('express');
const app = express();
const port = process.env.PORT || 3001;

app.get('/', (req, res) => {
  res.send('Hello World from Application 1!');
  res.send("green deployment")
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP' });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Application 1 listening on port ${port}`);
});
