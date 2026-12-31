/**
 * A ref that listens to a number field's own `change` event, which the browser
 * fires when an entry is finished: on leaving the field, on Enter and on each
 * step. React's `onChange` fires on every keystroke instead. An empty or
 * unreadable entry is `NaN`.
 */
export function onFinishedEntry(listener: (entered: number) => void) {
  return (field: HTMLInputElement) => {
    const listen = () => listener(field.valueAsNumber)
    field.addEventListener("change", listen)
    return () => field.removeEventListener("change", listen)
  }
}
