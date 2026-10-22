let express = require('express');
let router = express.Router();
let bcrypt = require('bcrypt');
let pool = require('../pool.js');
let jwt = require('jsonwebtoken');
require('dotenv').config({quiet: true});

router.post('/register', async function(req, res, next) {
  try {
    const name = req.body.name;
    const password = req.body.password;

    if (!password) {
      return res.status(400).json({ success: false, message: "Please enter a password" });
    }

    if (typeof name !== 'string') {
      return res.status(400).json({ success: false, message: "Name should be a string" });
    }

    let hashedPass = await bcrypt.hash(password, 10);

    const result = await pool.query(
      "INSERT INTO users(name, password) VALUES ($1, $2) RETURNING id",
      [name, hashedPass]
    );

    return res.status(200).json({
      success: true,
      message: "User registered successfully",
      userId: result.rows[0].id
    });

  } catch (err) {
    next(err);
  }
});

router.post('/login/:id', async function(req, res, next) {
  try {
    if (req.cookies.token) {
      return res.status(400).json({ success: false, message: "Already logged in! Log out to Login Again" });
    }

    const id = parseInt(req.params.id);
    const pass = req.body.password;

    if (!id) {
      return res.status(400).json({ success: false, message: "Please provide a valid User ID to login" });
    }

    if (!pass) {
      return res.status(400).json({ success: false, message: "Please enter the password to login" });
    }

    const result = await pool.query("SELECT * FROM users WHERE id = $1", [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `User with id ${id} not found! Please enter a valid ID!` });
    }

    const userInfo = result.rows[0];

    if (await bcrypt.compare(pass, userInfo.password) === false) {
      return res.status(403).json({ success: false, message: "Invalid Password! Please Try Again" });
    }

    const payload = {
      username: userInfo.name,
      user_id: userInfo.id
    };

    const token = jwt.sign(payload, process.env.SECRET_KEY);

    res.cookie("token", token, {
      httpOnly: true,
      secure: false
    });

    return res.status(200).json({
      success: true,
      message: `User with the id ${id} logged in successfully`
    });

  } catch (err) {
    next(err);
  }
});

router.post('/login', async function(req, res, next) {
  try {
    if (req.cookies.token) {
      return res.status(400).json({ success: false, message: "Already logged in! Log out to Login Again" });
    }

    const username = String(req.body.username)
    const pass = req.body.password;

    if (!username) {
      return res.status(400).json({ success: false, message: "Please provide a valid User Name to login" });
    }

    if (!pass) {
      return res.status(400).json({ success: false, message: "Please enter the password to login" });
    }

    const result = await pool.query("SELECT * FROM users WHERE name = $1", [username]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `User with the username ${username} not found! Please enter a valid ID!` });
    }

    const userInfo = result.rows[0];

    if (await bcrypt.compare(pass, userInfo.password) === false) {
      return res.status(403).json({ success: false, message: "Invalid Password! Please Try Again" });
    }

    const payload = {
      username: userInfo.name,
      user_id: userInfo.id
    };

    const token = jwt.sign(payload, process.env.SECRET_KEY);

    res.cookie("token", token, {
      httpOnly: true,
      secure: true
    });

    return res.status(200).json({
      success: true,
      message: `User with the username ${username} logged in successfully`
    });

  } catch (err) {
    next(err);
  }
});

router.delete('/logout', async function(req, res, next) {
  try {
    if (!req.cookies.token) {
      return res.status(404).json({ success: false, message: "Cookie not found! Please Login to Logout!" });
    }

    res.clearCookie("token");
    return res.status(200).json({ success: true, message: "Logged out successfully" });

  } catch (err) {
    next(err);
  }
});

module.exports = router;