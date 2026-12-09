import { Google_Sans } from "next/font/google";

export const googleSans = Google_Sans({
  subsets: ["latin"],
  variable: "--font-google-sans",
  adjustFontFallback: false, // no metric overrides published for Google Sans
  display: "swap",
});
