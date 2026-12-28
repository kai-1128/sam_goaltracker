import { Bodoni_Moda, DM_Mono, Inter, La_Belle_Aurore } from "next/font/google";

const bodoni = Bodoni_Moda({ subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"], variable: "--font-bodoni" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["300", "400"], variable: "--font-dm-mono" });
const signature = La_Belle_Aurore({ subsets: ["latin"], weight: "400", variable: "--font-signature" });

export const fontVariables = [bodoni, inter, mono, signature].map((f) => f.variable).join(" ");
