const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

const validRoles = ['Viewer', 'Analyst', 'Admin'];
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const register = async (req, res, next) => {
	try {
		const { email, password, role, username } = req.body;

		if (!email || !password) {
			return res.status(400).json({ success: false, error: 'Email and password are required' });
		}

		if (!emailRegex.test(String(email).trim())) {
			return res.status(400).json({ success: false, error: 'Please provide a valid email address' });
		}

		if (String(password).length < 6) {
			return res
				.status(400)
				.json({ success: false, error: 'Password must be at least 6 characters long' });
		}

		if (role && !validRoles.includes(role)) {
			return res.status(400).json({ success: false, error: 'Invalid role' });
		}

		const normalizedEmail = String(email).trim().toLowerCase();
		const existingUser = await User.findOne({ email: normalizedEmail });
		if (existingUser) {
			return res.status(409).json({ success: false, error: 'User already exists' });
		}

		const hashedPassword = await bcrypt.hash(password, 10);

		const user = await User.create({
			username: String(username || normalizedEmail.split('@')[0]).trim(),
			email: normalizedEmail,
			password: hashedPassword,
			role,
		});

		return res.status(201).json({
			message: 'User registered successfully',
			user: {
				_id: user._id,
				username: user.username,
				email: user.email,
				role: user.role,
			},
		});
	} catch (error) {
		return next(error);
	}
};

const login = async (req, res, next) => {
	try {
		const { email, password } = req.body;

		if (!email || !password) {
			return res.status(400).json({ success: false, error: 'Email and password are required' });
		}

		if (!emailRegex.test(String(email).trim())) {
			return res.status(400).json({ success: false, error: 'Please provide a valid email address' });
		}

		const normalizedEmail = String(email).trim().toLowerCase();
		const user = await User.findOne({ email: normalizedEmail });
		if (!user) {
			return res.status(401).json({ success: false, error: 'Invalid email or password' });
		}

		const isMatch = await bcrypt.compare(password, user.password);
		if (!isMatch) {
			return res.status(401).json({ success: false, error: 'Invalid email or password' });
		}

		const token = jwt.sign(
			{
				id: user._id,
				email: user.email,
				role: user.role,
			},
			process.env.JWT_SECRET,
			{ expiresIn: '1d' }
		);

		return res.status(200).json({
			message: 'Login successful',
			token,
			user: {
				_id: user._id,
				username: user.username,
				email: user.email,
				role: user.role,
			},
		});
	} catch (error) {
		return next(error);
	}
};

const getAllUsers = async (req, res, next) => {
	try {
		const users = await User.find().select('-password');
		return res.status(200).json({
			success: true,
			count: users.length,
			data: users,
		});
	} catch (error) {
		return next(error);
	}
};

const updateUserRole = async (req, res, next) => {
	try {
		const userId = req.params.id || req.params.userId;
		const { role } = req.body;

		if (!mongoose.Types.ObjectId.isValid(userId)) {
			return res.status(400).json({ success: false, error: 'Invalid user ID' });
		}

		if (!role) {
			return res.status(400).json({ success: false, error: 'Role is required' });
		}

		if (!validRoles.includes(role)) {
			return res.status(400).json({ success: false, error: 'Invalid role' });
		}

		const updatedUser = await User.findByIdAndUpdate(
			userId,
			{ role },
			{ new: true, runValidators: true }
		).select('-password');

		if (!updatedUser) {
			return res.status(404).json({ success: false, error: 'User not found' });
		}

		return res.status(200).json({
			message: 'User role updated successfully',
			user: updatedUser,
		});
	} catch (error) {
		return next(error);
	}
};

module.exports = {
	register,
	login,
	getAllUsers,
	updateUserRole,
};
