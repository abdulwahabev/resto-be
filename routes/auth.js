const express = require("express");
const router = express.Router();
const Users = require("../models/auth");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { getRandomId } = require("../config/global");
const { verifyToken } = require("../middlewares/auth");

// Register
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) return res.status(400).json({ message: "Fill all fields", isError: true });

        const exists = await Users.findOne({ email });
        if (exists) return res.status(400).json({ message: "User already exists", isError: true });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new Users({ uid: getRandomId(), name, email, password: hashedPassword, status: "active" });
        await newUser.save();

        res.status(201).json({ message: "User registered", user: newUser, isError: false });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error", isError: true });
    }
});

// Login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) return res.status(400).json({ message: "Fill all fields", isError: true });

        const user = await Users.findOne({ email });
        if (!user) return res.status(400).json({ message: "User not registered", isError: true });

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return res.status(400).json({ message: "Invalid credentials", isError: true });

        if (user.status !== "active") return res.status(400).json({ message: "Account is not activated", isError: true });

        const token = jwt.sign({ id: user.uid, role: user.role }, process.env.JWT_SECRET, { expiresIn: "1d" });

        res.status(200).json({ message: "Login successful", user, token, isError: false });
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error", isError: true });
    }
});

// Get current logged-in user
router.get("/user", verifyToken, async (req, res) => {
    try {
        const user = await Users.findOne({ uid: req.uid });
        if (!user) return res.status(404).json({ message: "User not found", isError: true });

        res.status(200).json({ message: "User fetched successfully", user });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error", isError: true });
    }
});

// Get all users (admin)
router.get("/all-users", verifyToken, async (req, res) => {
    try {
        const admin = await Users.findOne({ uid: req.uid });
        if (!admin || admin.role !== "superAdmin") return res.status(403).json({ message: "Not authorized", isError: true });

        const users = await Users.find();
        res.status(200).json({ message: "Users fetched successfully", users });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error", isError: true });
    }
});

// Admin: Update user
router.patch("/super-admin/update-user/:uid", verifyToken, async (req, res) => {
    try {
        const admin = await Users.findOne({ uid: req.uid });     // yah uid verify token sa a rahi hai
        if (!admin || admin.role !== "superAdmin") return res.status(403).json({ message: "Not authorized", isError: true });

        const targetUid = req.params.uid;    // yah uid user request body/params sa a rahi hai
        const { name, email, role, status } = req.body;    // yah name email role status user request body sa a rahi hai

        const updatedUser = await Users.findOneAndUpdate(
            { uid: targetUid },
            { name, email, role, status },
            { new: true }
        );

        if (!updatedUser) return res.status(404).json({ message: "User not found", isError: true });
        res.status(200).json({ message: "User updated successfully", updatedUser });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error", isError: true });
    }
});

// Admin: Delete user
router.delete("/super-admin/delete-user/:uid", verifyToken, async (req, res) => {
    try {
        const admin = await Users.findOne({ uid: req.uid });     // yah uid verify token sa a rahi hai
        if (!admin || admin.role !== "superAdmin") return res.status(403).json({ message: "Not authorized", isError: true });

        const deletedUser = await Users.findOneAndDelete({ uid: req.params.uid });    // yah uid user request body sa a rahi hai
        if (!deletedUser) return res.status(404).json({ message: "User not found", isError: true });

        res.status(200).json({ message: "User deleted successfully", deletedUser });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "Server error", isError: true });
    }
});

module.exports = router;