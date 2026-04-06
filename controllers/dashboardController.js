const mongoose = require('mongoose');
const Record = require('../models/Record');

const getSummary = async (req, res, next) => {
	try {
		if (!mongoose.Types.ObjectId.isValid(req.user.id)) {
			return res.status(400).json({ success: false, error: 'Invalid user ID' });
		}

		const userId = new mongoose.Types.ObjectId(req.user.id);

		const totals = await Record.aggregate([
			{ $match: { createdBy: userId } },
			{
				$group: {
					_id: '$type',
					total: { $sum: '$amount' },
				},
			},
		]);

		const totalIncome = totals.find((item) => item._id === 'income')?.total || 0;
		const totalExpenses = totals.find((item) => item._id === 'expense')?.total || 0;
		const netBalance = totalIncome - totalExpenses;

		const recentActivity = await Record.find({ createdBy: userId })
			.sort({ createdAt: -1 })
			.limit(5);

		const categoryWiseTotals = await Record.aggregate([
			{ $match: { createdBy: userId } },
			{
				$group: {
					_id: '$category',
					total: { $sum: '$amount' },
				},
			},
			{ $sort: { total: -1 } },
			{
				$project: {
					_id: 0,
					category: '$_id',
					total: 1,
				},
			},
		]);

		return res.status(200).json({
			success: true,
			data: {
				totalIncome,
				totalExpenses,
				netBalance,
				recentActivity,
				categoryWiseTotals,
			},
		});
	} catch (error) {
		return next(error);
	}
};

module.exports = {
	getSummary,
};
