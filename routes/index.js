let express = require('express');
let router = express.Router();
let verifyToken = require('../middleware/verifyToken.js');
let pool = require('../pool.js');

// Add expenses 
router.post('/add', verifyToken, async function(req, res, next) {
    try {
        if (!req.verifiedData) {
            return res.status(403).json({success: false, message: "Unauthorized access! Please provide a valid token to access this route!"});
        }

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

        if (result.rowsCount ===0) {
            return res.status(500).json({success: false, message: "Error in adding the expense! Please try again!"});
        }

        res.status(201).json({success: true, message: `Expense added successfully with the id of ${result.rows[0].id}!`});

    } catch (error) {
        next(error);
    }

});

module.exports = router;
