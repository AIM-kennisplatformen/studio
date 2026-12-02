import { useRef } from "react";

const PROMPT_VARIABLES = [
  "active_node",
  "parent_node",
  "child_nodes",
  "question",
];

export default function PromptMenu({ prompt, setPrompt }) {
  const editorRef = useRef(null);

  const insertVariable = (name) => {
    const token = `{{${name}}}`;
    const editor = editorRef.current;
    const start = editor?.selectionStart ?? prompt.length;
    const end = editor?.selectionEnd ?? prompt.length;
    setPrompt(prompt.slice(0, start) + token + prompt.slice(end));
    requestAnimationFrame(() => {
      if (!editor) return;
      editor.focus();
      editor.setSelectionRange(start + token.length, start + token.length);
    });
  };

  return (
    <div className="flex h-full flex-col gap-3 text-gray-900">
      <div className="flex flex-col gap-1">
        <label htmlFor="prompt-editor" className="text-sm font-semibold">
          AI prompt
        </label>
        <span className="text-xs text-gray-500">
          Click a variable to insert it at the cursor.
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PROMPT_VARIABLES.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => insertVariable(name)}
            className="!text-primary !rounded-full !border-gray-200 !bg-white !px-2.5 !py-1 font-mono !text-xs hover:!bg-gray-50">
            {`{{${name}}}`}
          </button>
        ))}
      </div>
      <textarea
        id="prompt-editor"
        ref={editorRef}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        spellCheck={false}
        className="focus:border-primary min-h-96 w-full flex-1 resize-y rounded-lg border border-gray-200 bg-gray-50 p-3 font-mono text-xs leading-relaxed text-gray-900 outline-none"
      />
      <span className="text-xs text-gray-500">{prompt.length} characters</span>
    </div>
  );
}
