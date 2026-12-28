import React, { useSyncExternalStore } from "react";
import { applyUpdate, waitingVersion } from "../lib/pwa";

export const UpdateNotice = () => {
  const waiting = useSyncExternalStore(waitingVersion.subscribe, waitingVersion.get);
  if (!waiting) return null;
  return (
    <div role="status" dir="rtl" className="bg-indigo-600 text-white text-sm">
      <div className="max-w-lg mx-auto px-5 py-2 flex items-center gap-3">
        <span className="flex-1">יש גרסה חדשה של האפליקציה</span>
        <button onClick={applyUpdate} className="font-bold bg-white/20 rounded-xl px-4 py-2">עדכון</button>
      </div>
    </div>
  );
};
