import { BotMessageSquare, CircleQuestionMark } from "lucide-react";

/**
 * Toggle switch showing both options as icons on the track. The knob covers
 * the active option and displays its icon in the knob colors.
 *
 *  off: knob on the left,  showing `offContent`; `onContent` visible on the right
 *  on:  knob on the right, showing `onContent`;  `offContent` visible on the left
 */
export default function Toggle({
  checked,
  onChange,
  onContent,
  offContent,
  label,
  className = "",
}) {
  const toggle = () => onChange?.(!checked);

  return (
    <div className="flex flex-row items-center">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={toggle}
        className={`focus-visible:outline-primary relative h-8 w-15 rounded-full! bg-gray-200! p-0 focus-visible:outline-2! focus-visible:outline-offset-2! ${className}`}>
        <span className="pointer-events-none absolute inset-0 grid grid-cols-2 place-items-center text-gray-500">
          {offContent}
          {onContent}
        </span>
        <span
          className={`bg-primary pointer-events-none absolute inset-y-1 flex aspect-square items-center justify-center rounded-full p-1! text-white shadow-md transition-[left,translate] duration-300 ${
            checked ? "left-[calc(100%-0.25rem)] -translate-x-full" : "left-1"
          }`}>
          {checked ? onContent : offContent}
        </span>
      </button>
      <p className="text-primary grid max-w-25 px-2 text-xs">
        <span
          className={`col-start-1 row-start-1 ${checked ? "invisible" : ""}`}>
          AI mode
        </span>
        <span
          className={`col-start-1 row-start-1 ${checked ? "" : "invisible"}`}>
          Support mode
        </span>
      </p>
    </div>
  );
}
