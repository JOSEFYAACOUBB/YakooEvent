import { BrowserRouter, Route, Routes } from "react-router";
import "../styles/index.css";
import Admin from "./Admin";

export default function AdminRoute() {
  return <BrowserRouter><Routes><Route path="/benyaacoub/*" element={<Admin />} /></Routes></BrowserRouter>;
}
