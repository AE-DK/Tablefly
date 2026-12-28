import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./logo";
import { Card } from "./card";

// The frame around every staff page: centered, narrow, and padded for phones
export function PageShell({
  title,
  children,
  wide = false,
  logoLink = true,
}: {
  title: string;
  children: ReactNode;
  // for pages with a grid, like the design picker
  wide?: boolean;
  // The logo leads to the front page. The team pages turn it off: a tap must not take a
  // guest out of the quiz.
  logoLink?: boolean;
}) {
  return (
    <main
      // With the side menu (computer, logged in) the page starts at the top, is wider, and
      // the name is in the menu instead. "group/app" is set in the staff layout.
      className={`mx-auto flex w-full flex-1 flex-col justify-center gap-6 px-4 py-10 group-has-[[data-sidebar]]/app:lg:justify-start group-has-[[data-sidebar]]/app:lg:px-10 group-has-[[data-sidebar]]/app:lg:py-12 ${wide ? "max-w-5xl" : "max-w-md group-has-[[data-sidebar]]/app:lg:max-w-3xl"}`}
    >
      <div className="flex justify-center text-lg group-has-[[data-sidebar]]/app:lg:hidden">
        {logoLink ? (
          <Link href="/" aria-label="Tablefly Quiz, forsiden">
            <Logo />
          </Link>
        ) : (
          <Logo />
        )}
      </div>
      <Card>
        <h1 className="mb-6 text-2xl font-bold tracking-tight">{title}</h1>
        {children}
      </Card>
    </main>
  );
}
