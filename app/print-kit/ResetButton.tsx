"use client";

import { useState } from "react";
import { progressKey } from "@/lib/browser-progress";

export function ResetButton() {
  const [status, setStatus] = useState("");

  function reset() {
    try {
      localStorage.removeItem(progressKey);
      setStatus("Progress cleared in this browser.");
    } catch {
      setStatus("This browser blocked access to local storage.");
    }
  }

  return (
    <>
      <button className="tap ghost" type="button" onClick={reset}>
        Reset progress in this browser
      </button>
      <span role="status">{status}</span>
    </>
  );
}
