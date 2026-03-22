import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Calendar } from "lucide-react";
import { format } from "date-fns";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function DailyRegistry() {
  const [entries, setEntries] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchEntries();
  }, [selectedDate]);

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/entries`, {
        params: { date: selectedDate }
      });
      setEntries(response.data);
    } catch (error) {
      console.error("Failed to fetch entries:", error);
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
              Daily Registry
            </h1>
            <p className="text-lg text-muted-foreground mt-2">{entries.length} entries</p>
          </div>
        </div>
        <Button
          data-testid="view-monthly-btn"
          onClick={() => navigate("/monthly")}
          variant="outline"
          size="lg"
          className="h-14 px-6 rounded-full border-2"
        >
          <Calendar className="mr-2 h-5 w-5" />
          Monthly View
        </Button>
      </div>

      {/* Date Picker */}
      <div className="mb-8">
        <label className="block text-sm font-semibold text-foreground mb-3 uppercase tracking-widest">
          Select Date
        </label>
        <input
          data-testid="date-picker"
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          max={new Date().toISOString().split('T')[0]}
          className="h-14 px-6 text-lg rounded-xl border-2 border-border bg-card text-foreground focus:border-primary focus:outline-none"
        />
      </div>

      {/* Entries Grid */}
      {loading ? (
        <div className="text-center py-20">
          <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading entries...</p>
        </div>
      ) : entries.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-xl text-muted-foreground">No entries for this date</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {entries.map((entry) => (
            <Card key={entry.id} data-testid={`entry-card-${entry.uid}`} className="p-6 space-y-4 hover:shadow-lg transition-shadow">
              <img
                src={entry.photo_url}
                alt={entry.uid}
                className="w-full h-48 object-cover rounded-lg border-2 border-border"
              />
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">ID</span>
                  <span className="text-lg font-bold text-primary">{entry.uid}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Time</span>
                  <span className="text-base text-foreground">{entry.time}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}