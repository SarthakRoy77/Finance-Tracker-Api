let express = require('express');
let router = express.Router();
let verifyToken = require('../middleware/verifyToken.js');
let pool = require('../pool.js');

//Universal dictionary for months
const monthsDict = {
            0: "January",
            1: "February",
            2: "March",
            3: "April",
            4: "May",
            5: "June",
            6: "July",
            7: "August",
            8: "September",
            9: "October",
            10: "November",
            11: "December"
        }

// Add expenses 
router.post('/add', verifyToken, async function(req, res, next) {
    try {
        if (!req.verifiedData) {
            return res.status(403).json({success: false, message: "Unauthorized access! Please provide a valid token to access this route!"});
        }

        const currentMonth = monthsDict[new Date().getMonth()];
        const user_id = req.verifiedData.user_id;
        const expenseName = req.body.expenseName;
        const expenseAmount = parseInt(req.body.expenseAmount);

        if (!currentMonth) {
            return res.status(500).json({success: false, message: "Error in getting the current month!"});
        }

        if (!user_id) {
            return res.status(400).json({success: false, message: "User ID is missing in the token! Please login again to get a valid token!"});
        }

        if (!expenseName || !expenseAmount || isNaN(expenseAmount) || expenseAmount <= 0) {
            return res.status(400).json({success: false, message: "Please provide both expense name and a valid amount!"});
        }

        const result = await pool.query(
            "INSERT INTO expenses (user_id, month, expense_name, expense_amount) VALUES ($1, $2, $3, $4) RETURNING *",
            [user_id, currentMonth, expenseName, expenseAmount]
        );

        if (result.rowCount ===0) {
            return res.status(500).json({success: false, message: "Error in adding the expense! Please try again!"});
        }

        res.status(201).json({success: true, message: `Expense added successfully with the id of ${result.rows[0].id}!`});

    } catch (error) {
        next(error);
    }

});

//Get all expenses for a user
router.get('/get-all', verifyToken, async function(req, res, next) {
    try {
        if (!req.verifiedData) {
            return res.status(403).json({success: false, message: "Unauthorized access! Please provide a valid token to access this route!"});
        }

        const user_id = req.verifiedData.user_id;

        const result = await pool.query(
            "SELECT * FROM expenses WHERE user_id = $1",
            [user_id]
        );

        if (!result.rows[0]) {
            return res.status(404).json({success: false, message: "No expenses found for this user!"}); 
        }

        res.status(200).json({success: true, expenses: result.rows});
    }
    catch (error) {
        next(error);
    }
});

router.get('/get-by-month/:month', verifyToken, async function(req, res, next) {
    try {
        if (!req.verifiedData) {
            return res.status(403).json({success: false, message: "Unauthorized access! Please provide a valid token to access this route!"});
        }

        const user_id = req.verifiedData.user_id;

        const result = await pool.query(
            "SELECT * FROM expenses WHERE user_id = $1 AND month = $2",
            [user_id, monthsDict[req.params.month]]
        );

        if (!result.rows[0]) {
            return res.status(404).json({success: false, message: `No expenses found for this user in ${monthsDict[req.params.month]}!`}); 
        }

        res.status(200).json({success: true, expenses: result.rows});
    }
    catch (error) {
        next(error);
    }
});

router.get('/get-by-limit/:limit', verifyToken, async function(req, res, next) {
    try {
        if (!req.verifiedData) {
            return res.status(403).json({success: false, message: "Unauthorized access! Please provide a valid token to access this route!"});
        }

        const limit = Number(req.params.limit);
        if (!Number.isFinite(limit) || limit <= 0) {
            return res.status(400).json({success: false, message: "Please provide a valid positive expense limit!"});
        }

        const user_id = req.verifiedData.user_id;

        const result = await pool.query(
            "SELECT * FROM expenses WHERE user_id = $1 AND expense_amount <= $2",
            [user_id, limit]
        );

        if (!result.rows[0]) {
            return res.status(404).json({success: false, message: `No expenses found for this user under or equal to ${limit} in terms of amount!`});
        }

        res.status(200).json({success: true, expenses: result.rows});
    }
    catch (error) {
        next(error);
    }
});

router.put('/update/:id', verifyToken, async function(req, res, next) {
    try {
        if (!req.verifiedData) {
            return res.status(403).json({success: false, message: "Unauthorized access! Please provide a valid token to access this route!"});
        }

        const user_id = req.verifiedData.user_id;

        const originalExpense = await pool.query(
            "SELECT * FROM expenses WHERE user_id = $1 AND id = $2",
            [user_id, req.params.id]
        );

        if (!originalExpense.rows[0]) {
            return res.status(400).json({success: false, message: `No expenses found for this user with ID ${req.params.id}!`});
        }

        if (!req.body.expenseAmount || isNaN(req.body.expenseAmount) || req.body.expenseAmount <= 0) {
            req.body.expenseAmount = originalExpense.rows[0].expense_amount;
        }

        if (!req.body.expenseName) {
            req.body.expenseName = originalExpense.rows[0].expense_name;
        }

        if (!req.body.expenseName || !req.body.expenseAmount) {
            return res.status(400).json({success: false, message: "Please provide either expense name or amount!"});     
        }
        const result = await pool.query(
            "UPDATE expenses SET expense_amount = $1, expense_name = $2 WHERE user_id = $3 AND id = $4 RETURNING *",
            [req.body.expenseAmount, req.body.expenseName, user_id, req.params.id]
        );

        if (!result.rows[0]) {
            return res.status(400).json({success: false, message: `No expenses found for this user with ID ${req.params.id}!`});
        }

        res.status(200).json({success: true, expenses: result.rows[0]});
    }
    catch (error) {
        next(error);
    }
});

router.delete('/delete/:id', verifyToken, async function(req, res, next) {
    try {
        if (!req.verifiedData) {
            return res.status(403).json({success: false, message: "Unauthorized access! Please provide a valid token to access this route!"});
        }

        const user_id = req.verifiedData.user_id;
        const result = await pool.query(
            "SELECT * FROM expenses WHERE user_id = $1 AND id = $2",
            [user_id, req.params.id]
        );

        if (!result.rows[0]) {
            return res.status(400).json({success: false, message: `No expenses found for this user with ID ${req.params.id}!`});
        }
        
        await pool.query(
            "DELETE FROM expenses WHERE user_id = $1 AND id = $2 RETURNING *",
            [user_id, req.params.id]
        );

        res.status(200).json({success: true, message: `Expense with ID ${req.params.id} deleted successfully!`});
    }
    catch (error) {
        next(error);
    }
});

module.exports = router;
