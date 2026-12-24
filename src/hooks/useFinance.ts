import { useContext } from "react";
import { FinanceContext } from "../context/financeContext";

export const useFinance = () => {
  const store = useContext(FinanceContext);
  if (!store) throw new Error("useFinance must be used inside FinanceProvider");
  return store;
};
