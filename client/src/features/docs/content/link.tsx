import type { ReactNode } from "react";
import { Link } from "react-router-dom";

// Link to another docs page by its slug.
export const D = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={`/docs/${to}`}>{children}</Link>
);
