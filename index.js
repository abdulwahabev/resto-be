const express = require("express")    // use for create server
const dotenv = require("dotenv")   // use for environment variables like as .env file only install in server    
const { connectDB } = require("./config/db")
const cors = require("cors")   // use for connect server to client
const auth = require("./routes/auth")
const products = require("./routes/products")
const orders = require("./routes/orders")


const app = express()
dotenv.config()
connectDB()

app.use(cors())     // oper import kia ab yaha per use kia
app.use(express.json())    // json use for client to server data transfer
app.use(express.urlencoded({ extended: true }))    // urlencoded use for client to server data transfer

app.get("/", (req, res) => {
    res.send("Mystore Server is running")
})

const { PORT = 8000 } = process.env

app.use("/api/auth", auth)   // api/auth per jo bhi request aegi wo auth per jaegi
app.use("/api/products", products)   // api/products per jo bhi request aegi wo products per jaegi
app.use("/api/orders", orders)   // api/orders per jo bhi request aegi wo orders per jaegi


app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`)
})