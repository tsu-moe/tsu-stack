import { type ReactNode } from "react";

import { Footer } from "./footer";
import { Navbar } from "./navbar";

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar />
      <main>
        <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">{children}</div>
      </main>
      <Footer />
    </>
  );
}
