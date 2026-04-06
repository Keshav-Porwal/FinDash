const errorHandler = (err, req, res, next) => {
	console.error(err);

	// Invalid MongoDB ObjectId (for example, /records/abc123)
	if (err.name === 'CastError') {
		return res.status(400).json({
			success: false,
			error: 'Invalid ID format',
		});
	}

	// Mongoose schema validation errors (missing/invalid fields)
	if (err.name === 'ValidationError') {
		const firstError = Object.values(err.errors)[0];
		return res.status(400).json({
			success: false,
			error: firstError ? firstError.message : 'Validation failed',
		});
	}

	// Duplicate key error (for example, duplicate email)
	if (err.name === 'MongoServerError' && err.code === 11000) {
		return res.status(409).json({
			success: false,
			error: 'Duplicate value already exists',
		});
	}

	// Fallback for any unhandled errors
	return res.status(500).json({
		success: false,
		error: 'Internal Server Error',
	});
};

module.exports = errorHandler;
