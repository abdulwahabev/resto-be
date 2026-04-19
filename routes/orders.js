const express = require("express")
const router = express.Router()
const Orders = require("../models/orders")
const { verifyToken } = require("../middlewares/auth")
const Products = require("../models/products")
const { getRandomId } = require("../config/global")

// CREATE ORDER
router.post("/create", verifyToken, async (req, res) => {
    try {
        const { product, totalAmount, shippingAddress } = req.body;
        const { uid, role } = req;

        if (role === "superAdmin") {
            return res.status(403).json({ message: "Admins cannot place orders", isError: true });
        }

        // --- STEP 1: VALIDATE REQUEST DATA ---
        if (!product || !Array.isArray(product) || product.length === 0) {
            return res.status(400).json({ message: "Invalid product data", isError: true });
        }

        // --- STEP 2: STOCK CHECK & VALIDATION ---
        for (const item of product) {
            // Hum .findOne use kar rahe hain custom 'id' ke liye (jo aapke schema mein hai)
            const dbProduct = await Products.findOne({ id: item.productId });

            if (!dbProduct) {
                return res.status(404).json({ message: `Product '${item.name}' not found in our menu!`, isError: true });
            }

            const requestedQty = Number(item.quantity);

            // Check if stock is zero
            if (dbProduct.stock <= 0) {
                return res.status(400).json({ message: `Sorry, ${item.name} is Out of Stock!`, isError: true });
            }

            // Check if requested quantity is more than available stock
            if (dbProduct.stock < requestedQty) {
                return res.status(400).json({
                    message: `Not enough stock! We only have ${dbProduct.stock} quantity of ${item.name} left.`,
                    isError: true
                });
            }
        }

        // --- STEP 3: SAVE ORDER ---
        const id = getRandomId() || `ORD-${Date.now()}`;
        const order = await Orders.create({ id, uid, product, totalAmount, shippingAddress });

        // --- STEP 4: UPDATE STOCK (Only after successful order creation) ---
        for (const item of product) {
            await Products.findOneAndUpdate(
                { id: item.productId },
                { $inc: { stock: -Number(item.quantity) } }
            );
        }

        res.status(201).json({ message: "Order placed successfully!", order });

    } catch (error) {
        console.error("ORDER ERROR:", error.message);
        res.status(500).json({ message: "Internal Server Error: " + error.message, isError: true });
    }
});

// get all orders
router.get("/get-all", verifyToken, async (req, res) => {
    try {

        const { uid, role } = req

        let orders = []

        if (role === "superAdmin") {
            orders = await Orders.find()
        } else {
            orders = await Orders.find({ uid })
        }
        res.status(200).json({ message: "Orders fetched successfully", orders })
    } catch (error) {
        res.status(500).json({ message: error.message, isError: true })
    }
})

// get single order
router.get("/get-single/:id", verifyToken, async (req, res) => {
    try {
        const { id } = req.params
        const order = await Orders.findOne({ id })
        if (!order) return res.status(404).json({ message: "Order not found", isError: true })
        res.status(200).json({ message: "Order fetched successfully", order })
    } catch (error) {
        res.status(500).json({ message: error.message, isError: true })
    }
})

// update order
router.put("/update/:id", verifyToken, async (req, res) => {
    try {
        const { id } = req.params
        const order = await Orders.findOneAndUpdate({ id }, req.body, { new: true })
        if (!order) return res.status(404).json({ message: "Order not found", isError: true })
        res.status(200).json({ message: "Order updated successfully", order })
    } catch (error) {
        res.status(500).json({ message: error.message, isError: true })
    }
})

// delete order
router.delete("/delete/:id", verifyToken, async (req, res) => {
    try {
        const { id } = req.params
        const order = await Orders.findOneAndDelete({ id })
        if (!order) return res.status(404).json({ message: "Order not found", isError: true })
        res.status(200).json({ message: "Order deleted successfully", order })
    } catch (error) {
        res.status(500).json({ message: error.message, isError: true })
    }
})

module.exports = router