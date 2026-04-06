const mongoose = require('mongoose');
const Record = require('../models/Record');

const validTypes = ['income', 'expense'];
const validSortFields = ['date', 'amount'];
const validSortOrder = ['asc', 'desc'];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createRecord = async (req, res, next) => {
	try {
		const { amount, type, category, notes } = req.body;

		if (amount === undefined || !type || !category) {
			return res
				.status(400)
				.json({ success: false, error: 'Amount, type, and category are required' });
		}

		if (!Number.isFinite(Number(amount))) {
			return res.status(400).json({ success: false, error: 'Amount must be a valid number' });
		}

		if (!validTypes.includes(type)) {
			return res
				.status(400)
				.json({ success: false, error: 'Type must be either income or expense' });
		}

		const normalizedCategory = String(category).trim();
		if (!normalizedCategory) {
			return res.status(400).json({ success: false, error: 'Category is required' });
		}

		const record = await Record.create({
			amount: Number(amount),
			type,
			category: normalizedCategory,
			notes,
			createdBy: req.user.id,
		});

		return res.status(201).json(record);
	} catch (error) {
		return next(error);
	}
};

const getRecords = async (req, res, next) => {
	try {
		const { type, category, minAmount, maxAmount, startDate, endDate, sortBy, order, q } = req.query;
		const rawPage = parseInt(req.query.page, 10);
		const rawLimit = parseInt(req.query.limit, 10);
		const page = rawPage ? Math.max(rawPage, 1) : 1;
		const limit = rawLimit ? Math.min(Math.max(rawLimit, 1), 100) : 10;
		const skip = (page - 1) * limit;
		const sortField = sortBy || 'date';
		const sortDirection = order || 'desc';

		if (req.query.page && Number.isNaN(rawPage)) {
			return res.status(400).json({ success: false, error: 'Page must be a number' });
		}

		if (req.query.limit && Number.isNaN(rawLimit)) {
			return res.status(400).json({ success: false, error: 'Limit must be a number' });
		}

		if (sortBy && !validSortFields.includes(sortBy)) {
			return res
				.status(400)
				.json({ success: false, error: 'sortBy must be one of: date, amount' });
		}

		if (order && !validSortOrder.includes(order)) {
			return res.status(400).json({ success: false, error: 'order must be asc or desc' });
		}

		if (minAmount !== undefined && !Number.isFinite(Number(minAmount))) {
			return res.status(400).json({ success: false, error: 'minAmount must be a number' });
		}

		if (maxAmount !== undefined && !Number.isFinite(Number(maxAmount))) {
			return res.status(400).json({ success: false, error: 'maxAmount must be a number' });
		}

		if (
			minAmount !== undefined &&
			maxAmount !== undefined &&
			Number(minAmount) > Number(maxAmount)
		) {
			return res
				.status(400)
				.json({ success: false, error: 'minAmount cannot be greater than maxAmount' });
		}

		if (startDate !== undefined && Number.isNaN(new Date(startDate).getTime())) {
			return res.status(400).json({ success: false, error: 'startDate must be a valid date' });
		}

		if (endDate !== undefined && Number.isNaN(new Date(endDate).getTime())) {
			return res.status(400).json({ success: false, error: 'endDate must be a valid date' });
		}

		if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
			return res
				.status(400)
				.json({ success: false, error: 'startDate cannot be later than endDate' });
		}

		const filter = { createdBy: req.user.id };

		if (type) {
			if (!validTypes.includes(type)) {
				return res
					.status(400)
					.json({ success: false, error: 'Type must be either income or expense' });
			}
			filter.type = type;
		}
		if (category) {
			const normalizedCategory = String(category).trim();
			if (!normalizedCategory) {
				return res.status(400).json({ success: false, error: 'Category cannot be empty' });
			}
			filter.category = normalizedCategory;
		}

		if (minAmount !== undefined || maxAmount !== undefined) {
			filter.amount = {};
			if (minAmount !== undefined) {
				filter.amount.$gte = Number(minAmount);
			}
			if (maxAmount !== undefined) {
				filter.amount.$lte = Number(maxAmount);
			}
		}

		if (startDate || endDate) {
			filter.date = {};
			if (startDate) {
				filter.date.$gte = new Date(startDate);
			}
			if (endDate) {
				filter.date.$lte = new Date(endDate);
			}
		}

		if (q) {
			const safeQuery = escapeRegex(String(q).trim());
			if (safeQuery) {
				filter.$or = [
					{ category: { $regex: safeQuery, $options: 'i' } },
					{ notes: { $regex: safeQuery, $options: 'i' } },
				];
			}
		}

		const sort = { [sortField]: sortDirection === 'asc' ? 1 : -1 };

		const [records, total] = await Promise.all([
			Record.find(filter).sort(sort).skip(skip).limit(limit),
			Record.countDocuments(filter),
		]);

		const totalPages = Math.ceil(total / limit);

		return res.status(200).json({
			success: true,
			count: records.length,
			total,
			totalPages,
			currentPage: page,
			sortBy: sortField,
			order: sortDirection,
			data: records,
		});
	} catch (error) {
		return next(error);
	}
};

const updateRecord = async (req, res, next) => {
	try {
		const { id } = req.params;
		const { amount, type, category, notes } = req.body;

		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({ success: false, error: 'Invalid record ID' });
		}

		if (amount !== undefined && !Number.isFinite(Number(amount))) {
			return res.status(400).json({ success: false, error: 'Amount must be a valid number' });
		}

		if (type !== undefined && !validTypes.includes(type)) {
			return res
				.status(400)
				.json({ success: false, error: 'Type must be either income or expense' });
		}

		if (category !== undefined && !String(category).trim()) {
			return res.status(400).json({ success: false, error: 'Category cannot be empty' });
		}

		const updateData = {
			amount: amount !== undefined ? Number(amount) : undefined,
			type,
			category: category !== undefined ? String(category).trim() : undefined,
			notes,
		};

		Object.keys(updateData).forEach((key) => {
			if (updateData[key] === undefined) {
				delete updateData[key];
			}
		});

		if (Object.keys(updateData).length === 0) {
			return res
				.status(400)
				.json({ success: false, error: 'No valid fields provided for update' });
		}

		const updatedRecord = await Record.findOneAndUpdate(
			{ _id: id, createdBy: req.user.id },
			updateData,
			{ new: true, runValidators: true }
		);

		if (!updatedRecord) {
			return res.status(404).json({ success: false, error: 'Record not found' });
		}

		return res.status(200).json(updatedRecord);
	} catch (error) {
		return next(error);
	}
};

const deleteRecord = async (req, res, next) => {
	try {
		const { id } = req.params;

		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({ success: false, error: 'Invalid record ID' });
		}

		const deletedRecord = await Record.findOneAndDelete({ _id: id, createdBy: req.user.id });

		if (!deletedRecord) {
			return res.status(404).json({ success: false, error: 'Record not found' });
		}

		return res.status(200).json({ message: 'Record deleted successfully' });
	} catch (error) {
		return next(error);
	}
};

module.exports = {
	createRecord,
	getRecords,
	updateRecord,
	deleteRecord,
};
