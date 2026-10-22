const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
    try {
        if (!req.cookies.token) {
            return res.status(404).send("No token found! Please Login correctly")
        }

        req.verifiedData = jwt.verify(req.cookies.token, process.env.SECRET_KEY);

        if (!req.verifiedData) {
            return res.status(403).send("We have trouble authorizing you! Please Login correctly")
        }

        next();
    } catch(err) {
        next(err);
    }
}

module.exports = verifyToken;