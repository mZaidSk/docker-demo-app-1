const express = require('express');
const app = express();
const port = process.env.PORT || 3001;

app.get('/', (req, res) => {
  res.send('Hello World from Application 1!');
});

app.listen(port, () => {
  console.log(`Application 1 listening on port ${port}`);
});
