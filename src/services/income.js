import db from "../database/db";

// add daily reports
export const DailyReports = async (dailyReports) => {
    try {
        await db.income.add({
            date: dailyReports.date,
            totalAmount: dailyReports.totalAmount,
        })

        console.log("Daily Reports added!");

        return { success: true}
    } catch (error) {
        console.log("Daily Reports error:", error);
    }
}

// get all reports
export const AllDailyReports = async (setAllDailyReports) => {
    try {
        const allData = await db.income.toArray();
        setAllDailyReports(allData);
    } catch (error) {
        console.log("Daily Reports Error:", error);
    }
}