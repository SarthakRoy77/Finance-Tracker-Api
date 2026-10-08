let express = require('express');
let cookieParser = require('cookie-parser')
let cors = require('cors');
let indexRouter = require('./routes/index');
let usersRouter = require('./routes/users');
let verifyToken = require('./middleware/verifyToken.js');
const port = 8000
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// app.use('/api', verifyToken, indexRouter);
app.use('/api', usersRouter);

app.listen(port, () => {
  `Listening at port ${port}`
})