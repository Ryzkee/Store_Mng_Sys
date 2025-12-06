import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { DollarSign, Package, Users, TrendingUp, PhilippinePeso} from 'lucide-react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import {DailyReports, AllDailyReports} from '../services/income'
import { addProduct, AllProduct, UpdateProduct } from '../services/product'
import {GetAllSales, AddSales, UpdateQtyProduct, ClearAllSalesData} from '../services/sales'

const Dashboard = () => {
  const [allDailyReports, setAllDailyReports] = useState([])
  const [getAllProduct, setGetAllProduct] = useState([]);
  const [allSales, setAllSales] = useState([]);
  const [stats, setStats] = useState({
    totalSales: 0,
    totalProducts: 0,
    totalUsers: 0,
    growth: 0,
  })

  const getManilaTimeISO = () => {
    const now = new Date();
    // Manila is UTC+8
    const manilaOffset = 8 * 60 * 60 * 1000; // 8 hours in milliseconds
    const utcTime = now.getTime() + (now.getTimezoneOffset() * 60 * 1000);
    const manilaTime = new Date(utcTime + manilaOffset);
    return manilaTime.toISOString();
  };
  
  const getManilaTimeOnly = () => {
    const now = new Date();
    // Get Manila time and format as HH:MM:SS
    const manilaTimeString = now.toLocaleTimeString('en-US', { 
      timeZone: 'Asia/Manila', 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    return manilaTimeString;
  };
  
  const now = getManilaTimeISO();
  const currentTime = getManilaTimeOnly(); // Returns "23:13:58" format

  useEffect(() => {
    AllDailyReports(setAllDailyReports);
    GetAllSales(setAllSales);
    AllProduct(setGetAllProduct);
  },[])

  // Calculate daily sales for current week (or last 7 days if no current week data)
  // Using allDailyReports from income database instead of allSales
  const salesData = useMemo(() => {
    if (!allDailyReports || allDailyReports.length === 0) {
      // Return empty week data if no daily reports
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return dayNames.map(name => ({ name, sales: 0 }));
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    
    // Get Monday of current week
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    monday.setHours(0, 0, 0, 0);
    
    // Get Sunday of current week
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);
    
    // Helper function to get date only (without time)
    const getDateOnly = (date) => {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    };
    
    // Filter daily reports for current week (using 'date' field from income database)
    const weekReports = allDailyReports.filter(report => {
      if (!report.date) return false;
      try {
        const reportDate = new Date(report.date);
        if (isNaN(reportDate.getTime())) return false;
        
        const reportDateOnly = getDateOnly(reportDate);
        const mondayOnly = getDateOnly(monday);
        const sundayOnly = getDateOnly(sunday);
        
        return reportDateOnly >= mondayOnly && reportDateOnly <= sundayOnly;
      } catch (error) {
        console.error('Error parsing report date:', report.date, error);
        return false;
      }
    });
    
    // If no reports in current week, use last 7 days instead
    let startDate = monday;
    let reportsToUse = weekReports;
    
    if (weekReports.length === 0) {
      // Use last 7 days
      startDate = new Date(today);
      startDate.setDate(today.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
      
      const endDate = new Date(today);
      endDate.setHours(23, 59, 59, 999);
      
      reportsToUse = allDailyReports.filter(report => {
        if (!report.date) return false;
        try {
          const reportDate = new Date(report.date);
          if (isNaN(reportDate.getTime())) return false;
          const reportDateOnly = getDateOnly(reportDate);
          const startOnly = getDateOnly(startDate);
          const endOnly = getDateOnly(endDate);
          return reportDateOnly >= startOnly && reportDateOnly <= endOnly;
        } catch (error) {
          return false;
        }
      });
    }
    
    // Group by day
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weekData = [];
    
    for (let i = 0; i < 7; i++) {
      const currentDay = new Date(startDate);
      currentDay.setDate(startDate.getDate() + i);
      currentDay.setHours(0, 0, 0, 0);
      
      const daySales = reportsToUse
        .filter(report => {
          if (!report.date) return false;
          try {
            const reportDate = new Date(report.date);
            if (isNaN(reportDate.getTime())) return false;
            const reportDateOnly = getDateOnly(reportDate);
            const currentDayOnly = getDateOnly(currentDay);
            return reportDateOnly.getTime() === currentDayOnly.getTime();
          } catch (error) {
            return false;
          }
        })
        .reduce((sum, report) => sum + (parseFloat(report.totalAmount) || 0), 0);
      
      // Format date for display
      const dateStr = currentDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fullDateStr = currentDay.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      
      weekData.push({
        name: dayNames[currentDay.getDay()],
        date: dateStr, // Short date format (e.g., "Jan 15")
        fullDate: fullDateStr, // Full date format for tooltip (e.g., "January 15, 2024")
        sales: Math.round(daySales * 100) / 100 // Round to 2 decimal places
      });
    }
    
    return weekData;
  }, [allDailyReports]);

  // Calculate monthly sales from income database
  const monthlyData = useMemo(() => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyTotals = {};
    
    // Initialize all months with 0
    monthNames.forEach(month => {
      monthlyTotals[month] = 0;
    });
    
    // Group income by month
    allDailyReports.forEach(report => {
      if (report.date) {
        try {
          const date = new Date(report.date);
          if (!isNaN(date.getTime())) {
            const monthIndex = date.getMonth();
            const monthName = monthNames[monthIndex];
            
            if (monthlyTotals.hasOwnProperty(monthName)) {
              monthlyTotals[monthName] += (parseFloat(report.totalAmount) || 0);
            }
          }
        } catch (error) {
          console.error('Error parsing date:', report.date, error);
        }
      }
    });
    
    // Convert to array format
    return monthNames.map(month => ({
      name: month,
      sales: Math.round(monthlyTotals[month] * 100) / 100 // Round to 2 decimal places
    }));
  }, [allDailyReports]);

  // Calculate growth rate based on current month vs last month
  const growthRate = useMemo(() => {
    if (!allDailyReports || allDailyReports.length === 0) {
      return { percentage: 0, change: 0 };
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Calculate last month
    const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
    const lastMonth = lastMonthDate.getMonth();
    const lastMonthYear = lastMonthDate.getFullYear();

    // Calculate current month total sales
    let currentMonthTotal = 0;
    allDailyReports.forEach(report => {
      if (report.date) {
        try {
          const date = new Date(report.date);
          if (!isNaN(date.getTime())) {
            if (date.getMonth() === currentMonth && date.getFullYear() === currentYear) {
              currentMonthTotal += (parseFloat(report.totalAmount) || 0);
            }
          }
        } catch (error) {
          console.error('Error parsing date:', report.date, error);
        }
      }
    });

    // Calculate last month total sales
    let lastMonthTotal = 0;
    allDailyReports.forEach(report => {
      if (report.date) {
        try {
          const date = new Date(report.date);
          if (!isNaN(date.getTime())) {
            if (date.getMonth() === lastMonth && date.getFullYear() === lastMonthYear) {
              lastMonthTotal += (parseFloat(report.totalAmount) || 0);
            }
          }
        } catch (error) {
          console.error('Error parsing date:', report.date, error);
        }
      }
    });

    // Calculate growth percentage
    let growthPercentage = 0;
    let change = 0;
    
    if (lastMonthTotal > 0) {
      change = currentMonthTotal - lastMonthTotal;
      growthPercentage = ((change / lastMonthTotal) * 100);
    } else if (currentMonthTotal > 0) {
      // If last month had no sales but current month has sales, it's 100% growth
      growthPercentage = 100;
      change = currentMonthTotal;
    }

    return {
      percentage: Math.round(growthPercentage * 100) / 100, // Round to 2 decimal places
      change: Math.round(change * 100) / 100
    };
  }, [allDailyReports]);

  // Calculate total sales growth based on previous month
  const totalSalesGrowth = useMemo(() => {
    if (!allDailyReports || allDailyReports.length === 0) {
      return { percentage: 0, change: 0 };
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Calculate previous month
    const previousMonthDate = new Date(currentYear, currentMonth - 1, 1);
    const previousMonth = previousMonthDate.getMonth();
    const previousMonthYear = previousMonthDate.getFullYear();

    // Calculate current month total sales
    let currentMonthTotal = 0;
    allDailyReports.forEach(report => {
      if (report.date) {
        try {
          const date = new Date(report.date);
          if (!isNaN(date.getTime())) {
            if (date.getMonth() === currentMonth && date.getFullYear() === currentYear) {
              currentMonthTotal += (parseFloat(report.totalAmount) || 0);
            }
          }
        } catch (error) {
          console.error('Error parsing date:', report.date, error);
        }
      }
    });

    // Calculate previous month total sales
    let previousMonthTotal = 0;
    allDailyReports.forEach(report => {
      if (report.date) {
        try {
          const date = new Date(report.date);
          if (!isNaN(date.getTime())) {
            if (date.getMonth() === previousMonth && date.getFullYear() === previousMonthYear) {
              previousMonthTotal += (parseFloat(report.totalAmount) || 0);
            }
          }
        } catch (error) {
          console.error('Error parsing date:', report.date, error);
        }
      }
    });

    // Calculate growth percentage
    let growthPercentage = 0;
    
    if (previousMonthTotal > 0) {
      growthPercentage = ((currentMonthTotal - previousMonthTotal) / previousMonthTotal) * 100;
    } else if (currentMonthTotal > 0) {
      growthPercentage = 100;
    }

    return {
      percentage: Math.round(growthPercentage * 100) / 100
    };
  }, [allDailyReports]);

  // Calculate product growth based on products added this month vs last month
  const productGrowth = useMemo(() => {
    if (!getAllProduct || getAllProduct.length === 0) {
      return { percentage: 0, added: 0 };
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Calculate last month
    const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
    const lastMonth = lastMonthDate.getMonth();
    const lastMonthYear = lastMonthDate.getFullYear();

    // Count products added this month
    let currentMonthProducts = 0;
    getAllProduct.forEach(product => {
      if (product.createdDate) {
        try {
          const date = new Date(product.createdDate);
          if (!isNaN(date.getTime())) {
            if (date.getMonth() === currentMonth && date.getFullYear() === currentYear) {
              currentMonthProducts++;
            }
          }
        } catch (error) {
          console.error('Error parsing product date:', product.createdDate, error);
        }
      }
    });

    // Count products added last month
    let lastMonthProducts = 0;
    getAllProduct.forEach(product => {
      if (product.createdDate) {
        try {
          const date = new Date(product.createdDate);
          if (!isNaN(date.getTime())) {
            if (date.getMonth() === lastMonth && date.getFullYear() === lastMonthYear) {
              lastMonthProducts++;
            }
          }
        } catch (error) {
          console.error('Error parsing product date:', product.createdDate, error);
        }
      }
    });

    // Calculate growth percentage
    let growthPercentage = 0;
    
    if (lastMonthProducts > 0) {
      growthPercentage = ((currentMonthProducts - lastMonthProducts) / lastMonthProducts) * 100;
    } else if (currentMonthProducts > 0) {
      growthPercentage = 100;
    }

    return {
      percentage: Math.round(growthPercentage * 100) / 100,
      added: currentMonthProducts
    };
  }, [getAllProduct]);

  // Calculate today's sales vs yesterday's sales
  const todaySalesGrowth = useMemo(() => {
    if (!allSales || allSales.length === 0) {
      return { percentage: 0, change: 0 };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    // Helper function to get date only (without time)
    const getDateOnly = (date) => {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    };

    const todayOnly = getDateOnly(today);
    const yesterdayOnly = getDateOnly(yesterday);

    // Calculate today's sales
    let todayTotal = 0;
    allSales.forEach(sale => {
      if (sale.createdDate) {
        try {
          const saleDate = new Date(sale.createdDate);
          if (!isNaN(saleDate.getTime())) {
            const saleDateOnly = getDateOnly(saleDate);
            if (saleDateOnly.getTime() === todayOnly.getTime()) {
              todayTotal += (parseFloat(sale.totalAmount) || 0);
            }
          }
        } catch (error) {
          console.error('Error parsing sale date:', sale.createdDate, error);
        }
      }
    });

    // Calculate yesterday's sales
    let yesterdayTotal = 0;
    allSales.forEach(sale => {
      if (sale.createdDate) {
        try {
          const saleDate = new Date(sale.createdDate);
          if (!isNaN(saleDate.getTime())) {
            const saleDateOnly = getDateOnly(saleDate);
            if (saleDateOnly.getTime() === yesterdayOnly.getTime()) {
              yesterdayTotal += (parseFloat(sale.totalAmount) || 0);
            }
          }
        } catch (error) {
          console.error('Error parsing sale date:', sale.createdDate, error);
        }
      }
    });

    // Calculate growth percentage
    let growthPercentage = 0;
    let change = 0;
    
    if (yesterdayTotal > 0) {
      change = todayTotal - yesterdayTotal;
      growthPercentage = ((change / yesterdayTotal) * 100);
    } else if (todayTotal > 0) {
      growthPercentage = 100;
      change = todayTotal;
    }

    return {
      percentage: Math.round(growthPercentage * 100) / 100,
      change: Math.round(change * 100) / 100
    };
  }, [allSales]);

  useEffect(() => {
    // Update stats with real data
    setStats({
      totalSales: allDailyReports.reduce((total, count) => total + count.totalAmount, 0),
      totalProducts: getAllProduct.length,
      totalUsers: 89, // Keep this if you have user data elsewhere
      growth: growthRate.percentage,
    })
  }, [allDailyReports, getAllProduct.length, growthRate.percentage])

  // Calculate today's total sales from allSales
  const todayTotalSales = useMemo(() => {
    if (!allSales || allSales.length === 0) return 0;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const getDateOnly = (date) => {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    };
    
    const todayOnly = getDateOnly(today);
    
    return allSales
      .filter(sale => {
        if (!sale.createdDate) return false;
        try {
          const saleDate = new Date(sale.createdDate);
          if (isNaN(saleDate.getTime())) return false;
          const saleDateOnly = getDateOnly(saleDate);
          return saleDateOnly.getTime() === todayOnly.getTime();
        } catch (error) {
          return false;
        }
      })
      .reduce((sum, sale) => sum + (parseFloat(sale.totalAmount) || 0), 0);
  }, [allSales]);

  const statCards = [
    {
      title: 'Total Sales',
      value: `₱ ${allDailyReports.reduce((total, count) => total + count.totalAmount, 0).toFixed(2)}`,
      icon: PhilippinePeso,
      color: 'bg-blue-500',
      change: `${totalSalesGrowth.percentage >= 0 ? '+' : ''}${totalSalesGrowth.percentage.toFixed(2)}%`,
      isGrowth: true,
      growthValue: totalSalesGrowth.percentage,
    },
    {
      title: 'Total Products',
      value: getAllProduct.length,
      icon: Package,
      color: 'bg-green-500',
      change: `${productGrowth.percentage >= 0 ? '+' : ''}${productGrowth.percentage.toFixed(2)}%`,
      isGrowth: true,
      growthValue: productGrowth.percentage,
    },
    {
      title: 'Today Sales',
      value: `₱ ${todayTotalSales.toFixed(2)}`,
      icon: Users,
      color: 'bg-purple-500',
      change: todaySalesGrowth.change >= 0 ? `+₱ ${todaySalesGrowth.change.toFixed(2)}` : `₱ ${todaySalesGrowth.change.toFixed(2)}`,
      isGrowth: true,
      growthValue: todaySalesGrowth.percentage,
    },
    {
      title: 'Growth Rate',
      value: `${growthRate.percentage >= 0 ? '+' : ''}${growthRate.percentage.toFixed(2)}%`,
      icon: TrendingUp,
      color: 'bg-orange-500',
      change: growthRate.change >= 0 ? `+₱ ${growthRate.change.toFixed(2)}` : `₱ ${growthRate.change.toFixed(2)}`,
      isGrowth: true,
      growthValue: growthRate.percentage,
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100">
            Dashboard
          </h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-2">
            Welcome back! Here's what's happening today.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
          {statCards.map((stat, index) => {
            const Icon = stat.icon
            return (
              <div
                key={index}
                className="card hover:shadow-md active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 truncate">
                      {stat.title}
                    </p>
                    <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 mt-2 sm:mt-3">
                      {stat.value}
                    </p>
                    <div className="flex items-center mt-2 sm:mt-3">
                      <span className={`text-xs sm:text-sm font-medium ${
                        stat.isGrowth && stat.growthValue !== undefined
                          ? (stat.growthValue >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400')
                          : 'text-green-600 dark:text-green-400'
                      }`}>
                        {stat.change}
                      </span>
                      <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-500 ml-1">
                        {stat.title === 'Today Sales' ? 'from yesterday' : 'from last month'}
                      </span>
                    </div>
                  </div>
                  <div className={`${stat.color} p-2.5 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0 ml-3`}>
                    <Icon className="text-white" size={20} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div className="card overflow-hidden">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 mb-4 sm:mb-6">
              Daily Sales
            </h2>
            <div className="w-full" style={{ height: '250px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesData} margin={{ top: 5, right: 10, left: -20, bottom: 50 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-700" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    stroke="#6b7280"
                    className="dark:stroke-gray-400"
                    angle={-45}
                    textAnchor="end"
                    height={70}
                    interval={0}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    stroke="#6b7280"
                    className="dark:stroke-gray-400"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                    className="dark:bg-gray-800 dark:border-gray-700"
                    formatter={(value, name) => [`₱ ${value.toFixed(2)}`, 'Sales']}
                    labelFormatter={(label, payload) => {
                      if (payload && payload[0] && payload[0].payload) {
                        const data = payload[0].payload;
                        return `${data.name}, ${data.fullDate}`;
                      }
                      return label;
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card overflow-hidden">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 mb-4 sm:mb-6">
              Monthly Sales
            </h2>
            <div className="w-full" style={{ height: '250px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-700" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12 }}
                    stroke="#6b7280"
                    className="dark:stroke-gray-400"
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    stroke="#6b7280"
                    className="dark:stroke-gray-400"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                    className="dark:bg-gray-800 dark:border-gray-700"
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="sales" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard

