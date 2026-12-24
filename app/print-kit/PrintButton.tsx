"use client";

export function PrintButton() {
  return <button className="tap" type="button" onClick={() => window.print()}>Print</button>;
}
