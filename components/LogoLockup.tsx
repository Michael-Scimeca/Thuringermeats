import Link from "next/link";
import { logoSettings, logoStyle } from "@/lib/logo-lockup";

/**
 * The header logo lettering. The numbers come from lib/logo-settings.json; in development
 * the Logo panel (bottom right of every page) changes and saves them.
 */
export function LogoLockup() {
  return (
    <Link className="tm-logo" href="/" aria-label="Thuringer Meats, home" style={logoStyle(logoSettings)} data-orn={logoSettings.ornament}>
      <span className="tm-logo-text" aria-hidden="true">
        <span className="tm-logo-name">THURINGER</span>
        <span className="tm-logo-meats"><i />MEATS<i /></span>
        <span className="tm-logo-tag">BUTCHERS SINCE 1973</span>
      </span>
    </Link>
  );
}
