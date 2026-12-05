import { useState } from "react";
import {
  MessageSquareText,
  Palette,
  PanelLeftOpen,
  Pin,
  Play,
  SlidersHorizontal,
} from "lucide-react";
import LayoutMenuHeader from "./menus/LayoutMenuHeader";
import OptionsMenu from "./menus/OptionsMenu";
import ConstraintsMenu from "./menus/ConstraintsMenu";
import PromptMenu from "./menus/PromptMenu";
import StylesMenu from "./menus/StylesMenu";

const LayoutView = Object.freeze({
  OPTIONS: "options",
  CONSTRAINTS: "constraints",
  PROMPT: "prompt",
  STYLES: "styles",
});

const TABS = [
  { view: LayoutView.OPTIONS, label: "Options", icon: SlidersHorizontal },
  { view: LayoutView.CONSTRAINTS, label: "Constraints", icon: Pin },
  { view: LayoutView.PROMPT, label: "Prompt", icon: MessageSquareText },
  { view: LayoutView.STYLES, label: "Styles", icon: Palette },
];

export default function LayoutMenu({
  prompt,
  setPrompt,
  options,
  setOptions,
  styles,
  setStyles,
  constraints,
  setConstraints,
  onApply,
  version,
}) {
  const [menuOpen, setMenuOpen] = useState(true);
  const [currentView, setCurrentView] = useState(LayoutView.OPTIONS);

  const renderView = () => {
    switch (currentView) {
      case LayoutView.OPTIONS:
        return <OptionsMenu options={options} setOptions={setOptions} />;
      case LayoutView.CONSTRAINTS:
        return (
          <ConstraintsMenu
            constraints={constraints}
            setConstraints={setConstraints}
          />
        );
      case LayoutView.PROMPT:
        return <PromptMenu prompt={prompt} setPrompt={setPrompt} />;
      case LayoutView.STYLES:
        return <StylesMenu styles={styles} setStyles={setStyles} />;
      default:
        return null;
    }
  };

  if (!menuOpen) {
    return (
      <div className="absolute top-4 left-4 z-10 flex gap-2">
        <button
          onClick={() => setMenuOpen(true)}
          className="!rounded-lg !p-2.5 shadow-md"
          aria-label="Open graph settings"
          title="Open graph settings">
          <PanelLeftOpen className="size-5" />
        </button>
        <button
          onClick={onApply}
          className="flex items-center gap-1.5 !rounded-lg !border-gray-200 !bg-white !px-3 !py-2 !text-sm !text-gray-900 shadow-md hover:!bg-gray-50"
          title="Run the layout again with the current settings">
          <Play className="size-4" />
          Apply
        </button>
      </div>
    );
  }

  return (
    <aside
      className="absolute top-4 bottom-4 left-4 z-10 flex w-[420px] max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg"
      aria-label="Graph settings">
      <LayoutMenuHeader
        tabs={TABS}
        prompt={prompt}
        options={options}
        styles={styles}
        constraints={constraints}
        setPrompt={setPrompt}
        setOptions={setOptions}
        setStyles={setStyles}
        setConstraints={setConstraints}
        version={version}
        currentView={currentView}
        setCurrentView={setCurrentView}
        onClose={() => setMenuOpen(false)}
      />
      <div role="tabpanel" className="flex-1 overflow-y-auto p-4">
        {renderView()}
      </div>
    </aside>
  );
}
