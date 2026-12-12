import { useState, useEffect, useCallback } from "react";
import { today } from "./anthro.js";
const BL = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const dt = (d) => new Date(d + "T00:00");
// Backend belum punya endpoint profil posyandu, jadi profil ditulis di sini.
export const POS = { name: "Posyandu Melati", location: "Balai RW 05" } // sama dengan seed backend;
export const isIbu = (u) => u?.peran === "ibu";
export const home = (u) => (isIbu(u) ? "#/dashboard" : "#/kader/catat");
export const short = (d) => `${dt(d).getDate()} ${BL[dt(d).getMonth()]} ${dt(d).getFullYear()}`;
export const mon = (d) => BL[dt(d).getMonth()];
export const long = (d) => dt(d).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const dayDiff = (d) => Math.round((dt(d) - dt(today())) / 864e5);
export const upcoming = (l) => l.filter((x) => x.date >= today()).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
export const wa = (phone, text) => `https://wa.me/${phone.replace(/^0/, "62")}?text=${encodeURIComponent(text)}`;
export function useLoad(fn, deps = []) {
  const [d, setD] = useState(null), [e, setE] = useState("");
  const load = useCallback(() => fn().then((x) => { setD(x); setE(""); }).catch((x) => setE(x.message)), deps);
  useEffect(() => { load(); }, [load]);
  return [d, load, e];
}
