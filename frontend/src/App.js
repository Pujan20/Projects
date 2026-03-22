import { useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import KioskEntry from "./pages/KioskEntry";
import DailyRegistry from "./pages/DailyRegistry";
import MonthlyView from "./pages/MonthlyView";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <div className="App">
      <Toaster position="top-center" richColors />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<KioskEntry />} />
          <Route path="/daily" element={<DailyRegistry />} />
          <Route path="/monthly" element={<MonthlyView />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;