require('dotenv').config();

const app = require('./server/app');
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Cronos Analytics rodando em http://localhost:${PORT}`);
  console.log(`Ambiente: ${process.env.NODE_ENV || 'development'}`);
});
