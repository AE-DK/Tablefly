import { designCss, type DesignId } from "@/lib/designs";

// Puts a venue's design on the whole page by overriding the --ds-* variables.
// The CSS comes from our own fixed list of designs, never from user input.
export function DesignStyle({ design }: { design: DesignId }) {
  return <style>{designCss(design)}</style>;
}
