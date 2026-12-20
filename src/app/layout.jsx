import "./globals.css";
import AosInit from "@/components/AosInit";

export const metadata = {
  title: "Student Attendance Tracker — Smart Attendance Management",
  description:
    "Manage student attendance effortlessly with a simple, fast, and intelligent attendance tracking system.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try { if (localStorage.getItem("attendance-theme") === "dark") document.documentElement.classList.add("dark"); } catch {}`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&family=Space+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-background text-on-background font-body antialiased">
        <AosInit />
        {children}
      </body>
    </html>
  );
}
