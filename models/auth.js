const mongoose = require("mongoose")

const { Schema } = mongoose

const schema = new Schema({
    uid: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["superAdmin", "customer"], default: "customer" },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
},
    { timestamps: true }
)

module.exports = mongoose.model("user", schema)