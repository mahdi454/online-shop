import Navbar from "@/components/Navbar";
import "../globals.css";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="relative flex min-h-screen flex-col">
      
      <Navbar />
      <div>{children}</div>
    </main>
  );
}
