import { describe, expect, it } from "vitest"
import { studyShortcut, type ShortcutEvent } from "./shortcuts"

/** A target inside the elements `matches` names, as `closest` sees them. */
function element(matches: string[] = [], isContentEditable = false) {
  return {
    isContentEditable,
    closest: (selectors: string) =>
      selectors
        .split(",")
        .map((selector) => selector.trim())
        .some((selector) => matches.includes(selector))
        ? {}
        : null,
  }
}

const body = element()
/** The `document`, where remote keys are dispatched: no `closest`. */
const documentTarget = {}

function keydown(
  key: string,
  overrides: Partial<ShortcutEvent> = {}
): ShortcutEvent {
  return {
    key,
    target: body as unknown as EventTarget,
    defaultPrevented: false,
    repeat: false,
    isComposing: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...overrides,
  }
}

describe("studyShortcut", () => {
  it.each(["h", "l", "H", "L", "Enter"])("%s toggles the card", (key) => {
    expect(studyShortcut(keydown(key), false)).toBe("toggle")
    expect(studyShortcut(keydown(key), true)).toBe("toggle")
  })

  it.each([
    { key: "j", grade: "Again" },
    { key: "J", grade: "Again" },
    { key: "Red", grade: "Again" },
    { key: "k", grade: "Good" },
    { key: "K", grade: "Good" },
    { key: "Green", grade: "Good" },
  ])("$key grades $grade when revealed", ({ key, grade }) => {
    expect(studyShortcut(keydown(key), true)).toBe(grade)
  })

  it.each(["j", "k", "Red", "Green"])("%s does nothing when hidden", (key) => {
    expect(studyShortcut(keydown(key), false)).toBeNull()
  })

  it.each(["Yellow", "Blue", "a", " ", "Escape", "constructor"])(
    "%s does nothing",
    (key) => {
      expect(studyShortcut(keydown(key), true)).toBeNull()
    }
  )

  it.each([
    { guard: "defaultPrevented" },
    { guard: "repeat" },
    { guard: "isComposing" },
    { guard: "ctrlKey" },
    { guard: "altKey" },
    { guard: "metaKey" },
  ] as const)("ignores keys with $guard", ({ guard }) => {
    expect(studyShortcut(keydown("h", { [guard]: true }), true)).toBeNull()
    expect(studyShortcut(keydown("k", { [guard]: true }), true)).toBeNull()
  })

  it("acts with Shift held", () => {
    expect(studyShortcut(keydown("H"), false)).toBe("toggle")
  })

  it.each(["input", "select", "textarea", '[role="textbox"]'])(
    "ignores keys typed in %s",
    (selector) => {
      const target = element([selector]) as unknown as EventTarget
      expect(studyShortcut(keydown("h", { target }), true)).toBeNull()
      expect(studyShortcut(keydown("Enter", { target }), true)).toBeNull()
      expect(studyShortcut(keydown("k", { target }), true)).toBeNull()
    }
  )

  it("ignores keys typed in editable content", () => {
    const target = element([], true) as unknown as EventTarget
    expect(studyShortcut(keydown("l", { target }), true)).toBeNull()
    expect(studyShortcut(keydown("j", { target }), true)).toBeNull()
  })

  it.each(["button", "a"])(
    "leaves Enter to a focused %s but not the letters",
    (selector) => {
      const target = element([selector]) as unknown as EventTarget
      expect(studyShortcut(keydown("Enter", { target }), true)).toBeNull()
      expect(studyShortcut(keydown("h", { target }), false)).toBe("toggle")
      expect(studyShortcut(keydown("j", { target }), true)).toBe("Again")
    }
  )

  it("handles keys dispatched on the document", () => {
    const target = documentTarget as unknown as EventTarget
    expect(studyShortcut(keydown("Green", { target }), true)).toBe("Good")
    expect(studyShortcut(keydown("Red", { target }), false)).toBeNull()
    expect(studyShortcut(keydown("Enter", { target }), false)).toBe("toggle")
  })

  it("handles a missing target", () => {
    expect(studyShortcut(keydown("Enter", { target: null }), false)).toBe(
      "toggle"
    )
  })
})
