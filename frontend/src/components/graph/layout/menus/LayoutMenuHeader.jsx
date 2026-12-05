import { PanelLeftClose, Download, Upload } from "lucide-react";
import { downloadJson } from "../ExportSettings";
import { useRef } from "react";

export default function LayoutMenuHeader({
  tabs,
  currentView,
  setCurrentView,
  onClose,
  prompt,
  constraints,
  options,
  styles,
  setPrompt,
  setConstraints,
  setOptions,
  setStyles,
  version,
}) {
  const handleExport = () => {
    const now = new Date();
    const stamp = now
      .toISOString()
      .slice(0, 19)
      .replace("T", "_")
      .replaceAll(":", "-");
    downloadJson(
      {
        version: version,
        date: now.toISOString(),
        prompt,
        options,
        styles,
        constraints,
      },
      `graph_settings_${stamp}.json`
    );
  };
  const fileInputRef = useRef(null);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleImport = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target.result);
        if (typeof importedData.prompt === "string") {
          setPrompt(importedData.prompt);
        }
        setOptions((current) => ({ ...current, ...importedData.options }));
        setStyles((current) => ({ ...current, ...importedData.styles }));
        setConstraints((current) => ({
          ...current,
          ...importedData.constraints,
        }));
      } catch (error) {
        console.error("Error parsing imported data:", error);
      }
    };
    reader.readAsText(file);
  };

  return (
    <header className="border-b border-gray-200">
      <div className="flex items-center justify-between py-2 pr-2 pl-4">
        <h2 className="text-base font-semibold text-gray-900">
          Graph settings
        </h2>
        <button
          onClick={handleExport}
          className="!rounded-md !bg-transparent !p-2 !text-gray-500 hover:!bg-gray-100 hover:!text-gray-900"
          aria-label="Export graph settings"
          title="Export graph settings">
          <Download className="size-5" />
        </button>
        <button
          onClick={openFilePicker}
          className="!rounded-md !bg-transparent !p-2 !text-gray-500 hover:!bg-gray-100 hover:!text-gray-900"
          aria-label="Import graph settings"
          title="Import graph settings">
          <Upload className="size-5" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImport}
          className="hidden"
        />
        <button
          onClick={onClose}
          className="!rounded-md !bg-transparent !p-2 !text-gray-500 hover:!bg-gray-100 hover:!text-gray-900"
          aria-label="Close graph settings"
          title="Close graph settings">
          <PanelLeftClose className="size-5" />
        </button>
      </div>
      <div role="tablist" className="flex px-2">
        {tabs.map(({ view, label, icon: Icon }) => {
          const isActive = currentView === view;
          return (
            <button
              key={view}
              role="tab"
              aria-selected={isActive}
              onClick={() => setCurrentView(view)}
              className={`relative flex flex-1 items-center justify-center gap-1.5 !rounded-none !bg-transparent !px-2 !py-3 !text-sm ${
                isActive
                  ? "!text-primary"
                  : "!text-gray-500 hover:!text-gray-900"
              }`}>
              <Icon className="size-4" />
              {label}
              {isActive && (
                <span className="bg-primary absolute inset-x-2 bottom-0 h-0.5 rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
}
