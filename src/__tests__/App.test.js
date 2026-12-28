import React, { act } from "react";
import { createRoot } from "react-dom/client";
import App from "../App";
import { v2Store } from "../testFixtures";

global.IS_REACT_ACT_ENVIRONMENT = true;
let root, box;
const render = async () => {
  box = document.body.appendChild(document.createElement("div"));
  root = createRoot(box);
  await act(async () => root.render(<App />));
};
const tab = (name) => act(async () => [...box.querySelectorAll("nav button")].find((b) => b.textContent === name).click());

beforeEach(() => {
  jest.useFakeTimers();
  window.scrollTo = () => {};
  jest.setSystemTime(new Date(2026, 11, 28, 12));
  localStorage.clear();
});
afterEach(async () => {
  await act(async () => root.unmount());
  box.remove();
  jest.useRealTimers();
});

test("home and history show the same figures as before the upgrade", async () => {
  localStorage.setItem("budget-app-v2", JSON.stringify(v2Store()));
  await render();
  expect(box.querySelector("[data-testid=available]").textContent).toBe("₪2,650");
  expect(box.textContent).toContain("יתרה בפועל ₪4,150");
  await tab("תובנות");
  for (const s of ["₪4,150", "₪4,000", "₪4,900"]) expect(box.textContent).toContain(s);
});
