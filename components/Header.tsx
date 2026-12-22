import { AccountDialog } from "./AccountDialog";
import { AccountSync } from "./AccountSync";
import { CartDrawer } from "./CartDrawer";
import { LogoLockup } from "./LogoLockup";
import { SiteNav } from "./SiteNav";

/** Midnight in both themes, so the gold logo always has a dark field behind it. */
export function Header() {
  return (
    <header className="tm-head">
      <LogoLockup />
      <SiteNav />
      <CartDrawer />
      <AccountDialog />
      <AccountSync />
    </header>
  );
}
