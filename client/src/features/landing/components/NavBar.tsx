import { Link } from "react-router-dom";
import { Logo, ThemeToggle, button, cn } from "@/components/ui";
import { wrap } from "./styles";

// Sticky top bar; gets a bottom border once the page scrolls.
export function NavBar({
  signedIn,
  scrolled,
}: {
  signedIn: boolean | undefined;
  scrolled: boolean;
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 border-b border-b-transparent bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] [backdrop-filter:saturate(1.4)_blur(12px)]",
        scrolled && "border-b-line",
      )}
    >
      <div
        className={cn(wrap, "flex justify-between h-16 items-center gap-9 max-[960px]:gap-4")}
      >
        <Link to="/">
          <Logo />
        </Link>
        <nav className="flex flex-1 gap-[26px] text-[14px] text-ink2 max-[960px]:hidden [&_a]:hover:text-ink">
          <a href="#product">Product</a>
          <a href="#security">Security</a>
          <a href="#cli">CLI &amp; API</a>
          <a href="#hosting">Cloud &amp; self-host</a>
          <a href="#faq">FAQ</a>
          <Link to="/docs">Docs</Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {signedIn ? (
            <Link
              className={button({
                variant: "primary",
                size: "sm",
                context: "site",
              })}
              to="/dashboard"
            >
              Open dashboard
            </Link>
          ) : (
            <>
              <Link
                className={button({
                  variant: "ghost",
                  size: "sm",
                  context: "site",
                })}
                to="/login"
              >
                Sign in
              </Link>
              <Link
                className={button({
                  variant: "primary",
                  size: "sm",
                  context: "site",
                })}
                to="/register"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
