import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { installNumberWheelGuard } from "./numberWheelGuard";

let field;
let uninstall;

function browserWheelStep(event) {
  if (event.target === document.activeElement && event.target.type === "number") event.target.stepDown();
}

function wheelOver(element) {
  const event = new Event("wheel", { bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  browserWheelStep(event);
  return event;
}

beforeEach(() => {
  document.body.innerHTML = '<input id="n" type="number" value="50000"><input id="t" type="text" value="abc"><p>row</p>';
  field = document.getElementById("n");
  field.focus();
});
afterEach(() => uninstall?.());

describe("installNumberWheelGuard", () => {
  it("without the guard, a wheel over the focused field changes the number", () => {
    wheelOver(field);
    expect(field.value).toBe("49999");
  });

  it("with the guard the number stays and the page can still scroll", () => {
    uninstall = installNumberWheelGuard();
    const event = wheelOver(field);
    expect(field.value).toBe("50000");
    expect(event.defaultPrevented).toBe(false);
  });

  it("works when a part of the page stops the event from bubbling", () => {
    uninstall = installNumberWheelGuard();
    field.addEventListener("wheel", (e) => e.stopPropagation());
    wheelOver(field);
    expect(field.value).toBe("50000");
  });

  it("keeps the focus when the wheel is over something else", () => {
    uninstall = installNumberWheelGuard();
    wheelOver(document.querySelector("p"));
    expect(document.activeElement).toBe(field);
  });

  it("leaves text fields alone", () => {
    uninstall = installNumberWheelGuard();
    const text = document.getElementById("t");
    text.focus();
    wheelOver(text);
    expect(document.activeElement).toBe(text);
  });
});
