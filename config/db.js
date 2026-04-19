const mongoose = require("mongoose")
const dotenv = require("dotenv")   // use for environment variables like as .env file only install in server    
dotenv.config()

const { MONGO_USERNAME, MONGO_PASSWORD, DB_NAME } = process.env

const connectDB = async () => {
    try {
        await mongoose.connect(`mongodb+srv://${MONGO_USERNAME}:${MONGO_PASSWORD}@cluster0.jrwmwmq.mongodb.net/${DB_NAME}`)
        console.log("MongoDB connected")
    }
    catch (error) {
        console.log(error)
    }
}

module.exports = { connectDB }