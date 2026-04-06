const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

dotenv.config();

const app = express();
const requiredEnv = ['MONGO_URI', 'JWT_SECRET'];

const getDbStatus = () => {
	const state = mongoose.connection.readyState;
	if (state === 1) return 'connected';
	if (state === 2) return 'connecting';
	if (state === 3) return 'disconnecting';
	return 'disconnected';
};

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
	res.json({ message: 'Finance backend is running' });
});

app.get('/health', (req, res) => {
	res.status(200).json({
		success: true,
		status: 'ok',
		timestamp: new Date().toISOString(),
		uptimeSeconds: Math.floor(process.uptime()),
		database: getDbStatus(),
	});
});

app.use('/api', apiRoutes);

app.use((req, res) => {
	res.status(404).json({ success: false, error: 'Route not found' });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
	try {
		const missingEnv = requiredEnv.filter((name) => !process.env[name]);
		if (missingEnv.length > 0) {
			throw new Error(`Missing required environment variables: ${missingEnv.join(', ')}`);
		}

		await mongoose.connect(process.env.MONGO_URI);
		console.log('MongoDB connected');
		app.listen(PORT, () => {
			console.log(`Server running on port ${PORT}`);
		});
	} catch (error) {
		console.error('MongoDB connection error:', error.message);
		process.exit(1);
	}
};

if (require.main === module) {
	startServer();
}

module.exports = { app, startServer };
