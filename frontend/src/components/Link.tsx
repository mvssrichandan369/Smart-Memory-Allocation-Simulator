/**
 * A very small hash router (no extra dependency).
 * Pages live at URLs like  #/simulator . usePath() returns "/simulator".
 */
import { forwardRef, useEffect, useState, type AnchorHTMLAttributes } from "react";

const currentPath = () => window.location.hash.replace(/^#/, "") || "/";

export function usePath() {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onChange = () => { setPath(currentPath()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return path;
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string };

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(({ to, ...rest }, ref) => <a ref={ref} href={`#${to}`} {...rest} />);
Link.displayName = "Link";
