const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const orderSchema = new Schema({
    // Is field ko ensure karein ke har order ke liye UNIQUE ID generate ho rahi ho
    id: { type: String, required: true, unique: true },
    uid: { type: String, required: true },
    product: [{
        _id: false,
        productId: { type: String, required: true }, // Yahan unique: true nahi hona chahiye (Sahi hai)
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
        imageURL: { type: String, required: true },
    }],
    totalAmount: { type: Number, required: true },
    shippingAddress: { type: String, required: true },
    status: {
        type: String,
        enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
        default: "pending"
    },
    paymentStatus: {
        type: String,
        enum: ["pending", "paid", "failed"],
        default: "pending"
    },
}, {
    timestamps: true,
    autoIndex: true // Yeh line Mongoose ko purane indexes manage karne mein madad karegi
});

module.exports = mongoose.model("orders", orderSchema);