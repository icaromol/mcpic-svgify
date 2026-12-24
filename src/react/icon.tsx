import type { ReactElement } from "react";

// Outline icons copied from brand/icons/, same stroke grammar as src/ui/icons.ts.
const paths = {
  openImage:
    '<rect x="3" y="6" width="14" height="14" rx="2"/><circle cx="8" cy="10.5" r="1.25"/><path d="m17 15.5-4-4-7.5 8.5"/><path d="M20 2.5v6M17 5.5h6"/>',
  download:
    '<path d="M12 3.5v11.5"/><path d="m7 10.5 5 5 5-5"/><path d="M4 15.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5"/>',
  warning:
    '<path d="M10.3 4.2 2.7 17.5a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 9.5V14"/><path d="M12 17.3h.01"/>',
  load: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
};

export function Icon({ name }: { name: keyof typeof paths }): ReactElement {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: constant markup from the table above
      dangerouslySetInnerHTML={{ __html: paths[name] }}
    />
  );
}
