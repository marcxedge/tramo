import type { ReactNode } from "react";
import "./Step.css";

interface Props {
  number: number;
  title: string;
  children: ReactNode;
}

/** A numbered input step: number on the left, title and content on the right. */
export function Step({ number, title, children }: Props) {
  return (
    <div className="step">
      <div className="step-number">{number}</div>
      <div>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}
