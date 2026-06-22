import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import { Geist } from "next/font/google";
import "./globals.css";
import Providers from './providers';

const geist = Geist({subsets:['latin'],variable:'--font-sans'});


export default function RootLayout({
  children,
}) {
  return (
    <html lang="en" className={cn("h-full", "antialiased", "font-sans", geist.variable)}>
      <body>
        <Providers>
          {children}
          <Toaster/>
        </Providers>
      </body>
    </html>
  );
}
