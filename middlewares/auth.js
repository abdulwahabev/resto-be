// verify token middleware

const jwt = require("jsonwebtoken")

const verifyToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization

        if (!authHeader) return res.status(401).json({ message: "Unauthorized", isError: true })

        const token = authHeader.startsWith("Bearer") ? authHeader.split(" ")[1] : authHeader

        jwt.verify(token, process.env.JWT_SECRET, (error, result) => {

            if (error) return res.status(401).json({ message: "Unauthorized", isError: true })

            req.uid = result.id || result.uid
            req.role = result.role

            next()
        })
    }
    catch (error) {
        console.log(error)
        res.status(500).json({ message: "Internal server error", isError: true })
    }
}

module.exports = { verifyToken }