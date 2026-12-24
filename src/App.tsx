import { Route, Routes } from "react-router-dom";
import AppShell from "./layouts/AppShell";
import Analytics from "./pages/Analytics";
import Budget from "./pages/Budget";
import Dashboard from "./pages/Dashboard";
import Goals from "./pages/Goals";
import NotFound from "./pages/NotFound";
import Transactions from "./pages/Transactions";

const App = () => (
  <AppShell>
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/transactions" element={<Transactions />} />
      <Route path="/budget" element={<Budget />} />
      <Route path="/goals" element={<Goals />} />
      <Route path="/analytics" element={<Analytics />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </AppShell>
);

export default App;
