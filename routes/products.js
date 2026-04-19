const express = require("express");
const router = express.Router();
const Products = require("../models/products");
const cloudinary = require("../config/cloudinary");
const { verifyToken } = require("../middlewares/auth");
const { getRandomId } = require("../config/global");
const multer = require("multer");

const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// CREATE PRODUCT
router.post("/create", verifyToken, upload.single("image"), async (req, res) => {
    try {
        if (req.role !== "superAdmin") {
            return res.status(403).json({ message: "Only Admins can create products", isError: true });
        }

        const { name, price, stock, category, description } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: "Image is required", isError: true });
        }

        // Upload to Cloudinary via stream
        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                { folder: "restaurant/products/images" },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );
            stream.end(req.file.buffer);
        });

        const product = new Products({
            uid: req.uid,
            id: getRandomId(),
            name,
            price: Number(price),
            stock: Number(stock),
            category,
            description,
            imagePublicId: result.public_id,
            imageURL: result.secure_url
        });

        await product.save();
        res.status(201).json({ message: "Product created successfully", product });

    } catch (error) {
        console.error("Create Error:", error);
        res.status(500).json({ message: "Internal server error", isError: true });
    }
});

// GET ALL (Admin view)
router.get("/all", verifyToken, async (req, res) => {
    try {
        if (req.role !== "superAdmin") {
            return res.status(401).json({ message: "Unauthorized", isError: true });
        }
        const products = await Products.find().sort({ createdAt: -1 });
        res.status(200).json({ products });
    } catch (error) {
        res.status(500).json({ message: "Error fetching data", isError: true });
    }
});

// GET ACTIVE (Public view)
router.get("/", async (req, res) => {
    try {
        const products = await Products.find({ status: "active" }).sort({ createdAt: -1 });
        res.status(200).json({ products });
    } catch (error) {
        res.status(500).json({ message: "Internal server error", isError: true });
    }
});

// DELETE PRODUCT
router.delete("/delete/:id", verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        if (req.role !== "superAdmin") return res.status(401).json({ message: "Unauthorized", isError: true });

        // Step 1: Find product to get the imagePublicId before deleting from DB
        const product = await Products.findOne({ id });
        if (!product) return res.status(404).json({ message: "Product not found", isError: true });

        // Step 2: Delete from Cloudinary
        if (product.imagePublicId) {
            await cloudinary.uploader.destroy(product.imagePublicId);
        }

        // Step 3: Delete from Database
        await Products.findOneAndDelete({ id });

        res.status(200).json({ message: "Product deleted successfully" });
    } catch (error) {
        console.error("Delete Error:", error);
        res.status(500).json({ message: "Internal server error", isError: true });
    }
});

// UPDATE PRODUCT (PATCH)
router.patch("/update/:id", verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        if (req.role !== "superAdmin") return res.status(401).json({ message: "Unauthorized", isError: true });

        const updateData = { ...req.body };

        // Prevent accidental ID or Image field updates via simple text body
        delete updateData.id;
        delete updateData.imagePublicId;

        if (updateData.price) updateData.price = Number(updateData.price);
        if (updateData.stock) updateData.stock = Number(updateData.stock);

        const updatedProduct = await Products.findOneAndUpdate(
            { id: id },
            { $set: updateData },
            { new: true, runValidators: true } // Fixed the syntax error here
        );

        if (!updatedProduct) return res.status(404).json({ message: "Product not found", isError: true });

        res.status(200).json({ message: "Product updated successfully", updatedProduct });
    } catch (error) {
        console.error("Update Error:", error);
        res.status(500).json({ message: "Internal server error", isError: true });
    }
});

module.exports = router;