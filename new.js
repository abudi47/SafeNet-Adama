// updateSalesToTodayWithDistribution.js
const mongoose = require('mongoose');
require('dotenv').config();

const Sale = require('./models/Sale'); // Update this path

const MONGODB_URI = 'mongodb://localhost:27017/supermart_db';

async function updateAllSalesToTodayWithDistribution() {
    try {
        await mongoose.connect(MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('✅ Connected to MongoDB');

        // Get all sales
        const allSales = await Sale.find();
        console.log(`📊 Found ${allSales.length} total sales`);

        // Get today's date range
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        const timeRange = todayEnd.getTime() - todayStart.getTime();

        // Update each sale with a unique timestamp distributed throughout today
        let updatedCount = 0;

        for (let i = 0; i < allSales.length; i++) {
            const sale = allSales[i];

            // Distribute sales evenly throughout the day
            const timeOffset = (timeRange / allSales.length) * i;
            const saleTime = new Date(todayStart.getTime() + timeOffset);

            // Add some random variation (±30 minutes)
            const variation = (Math.random() - 0.5) * 30 * 60 * 1000;
            saleTime.setTime(saleTime.getTime() + variation);

            // Ensure the time stays within today
            if (saleTime < todayStart) saleTime.setTime(todayStart.getTime());
            if (saleTime > todayEnd) saleTime.setTime(todayEnd.getTime());

            await Sale.updateOne(
                { _id: sale._id },
                { $set: { timestamp: saleTime } }
            );
            updatedCount++;

            if (updatedCount % 100 === 0) {
                console.log(`⏳ Updated ${updatedCount}/${allSales.length} sales...`);
            }
        }

        console.log(`\n✅ Successfully updated ${updatedCount} sales to today's date with distributed times!`);

        // Show distribution by hour
        const updatedSales = await Sale.find();
        const hourDistribution = {};

        updatedSales.forEach(sale => {
            const hour = new Date(sale.timestamp).getHours();
            hourDistribution[hour] = (hourDistribution[hour] || 0) + 1;
        });

        console.log('\n📊 Hourly distribution of sales:');
        for (let hour = 0; hour < 24; hour++) {
            if (hourDistribution[hour]) {
                console.log(`  ${hour.toString().padStart(2, '0')}:00 - ${hourDistribution[hour]} sales`);
            }
        }

    } catch (error) {
        console.error('❌ Error updating sales:', error);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
    }
}

// Run the update
updateAllSalesToTodayWithDistribution();