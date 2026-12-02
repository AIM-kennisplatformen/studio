import { PanelLeftClose } from "lucide-react";

export default function LayoutMenuHeader({
  tabs,
  currentView,
  setCurrentView,
  onClose,
}) {
  return (
    <header className="border-b border-gray-200">
      <div className="flex items-center justify-between py-2 pr-2 pl-4">
        <h2 className="text-base font-semibold text-gray-900">
          Graph settings
        </h2>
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
