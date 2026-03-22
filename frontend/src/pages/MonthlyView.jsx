import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Users } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function MonthlyView() {
  const [monthlyData, setMonthlyData] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchMonthlyData();
  }, [selectedMonth]);

  const fetchMonthlyData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/entries/monthly-summary`, {
        params: { month: selectedMonth }
      });
      setMonthlyData(response.data);
    } catch (error) {
      console.error("Failed to fetch monthly data:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-4">
          <Button
            data-testid="back-btn"
            onClick={() => navigate("/")}
            variant="outline"
            size="lg"
            className="h-14 px-6 rounded-full border-2"
          >
            <ArrowLeft className="mr-2 h-5 w-5" />
            Back
          </Button>
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground" style={{ fontFamily: 'Manrope' }}>
              Monthly Summary
            </h1>
            {monthlyData && (
              <p className="text-lg text-muted-foreground mt-2">
                Total: {monthlyData.total} entries
              </p>
            )}
          </div>
        </div>
        <Button
          data-testid="view-daily-btn"
          onClick={() => navigate("/daily")}
          variant="outline"
          size="lg"
          className="h-14 px-6 rounded-full border-2"
        >
          <Users className="mr-2 h-5 w-5" />
          Daily View
        </Button>
      </div>

      {/* Month Picker */}
      <div className="mb-8">
        <label className="block text-sm font-semibold text-foreground mb-3 uppercase tracking-widest">
          Select Month
        </label>
        <input
          data-testid="month-picker"
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          max={new Date().toISOString().slice(0, 7)}
          className="h-14 px-6 text-lg rounded-xl border-2 border-border bg-card text-foreground focus:border-primary focus:outline-none"
        />
      </div>

      {/* Monthly Summary */}
      {loading ? (
        <div className="text-center py-20">
          <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading summary...</p>
        </div>
      ) : !monthlyData || monthlyData.daily_counts.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-xl text-muted-foreground">No entries for this month</p>
        </Card>
      ) : (
        <div className="space-y-8">
          {/* Total Card */}
          <Card className="p-8 bg-primary text-primary-foreground">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm uppercase tracking-widest opacity-90 mb-2">Total Entries</p>
                <p className="text-6xl font-bold" data-testid="monthly-total">{monthlyData.total}</p>
              </div>
              <Users className="w-20 h-20 opacity-50" />
            </div>
          </Card>

          {/* Daily Breakdown */}
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-6" style={{ fontFamily: 'Manrope' }}>
              Daily Breakdown
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {monthlyData.daily_counts.map((day) => (
                <Card
                  key={day.date}
                  data-testid={`day-card-${day.date}`}
                  className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => {
                    navigate(`/daily`);
                    setTimeout(() => {
                      const dateInput = document.querySelector('[data-testid="date-picker"]');
                      if (dateInput) dateInput.value = day.date;
                    }, 100);
                  }}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm text-muted-foreground uppercase tracking-wider mb-1">Date</p>
                      <p className="text-lg font-semibold text-foreground">
                        {new Date(day.date + 'T00:00:00').toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground uppercase tracking-wider mb-1">Count</p>
                      <p className="text-3xl font-bold text-primary">{day.count}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}