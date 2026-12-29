export type Style = Record<string, string | number>;

export interface VNode {
  type: string;
  props: {
    style?: Style;
    src?: string;
    width?: number;
    height?: number;
    children?: VNode | string | (VNode | string)[];
  };
}

export function el(
  type: string,
  props: Omit<VNode["props"], "children">,
  ...children: (VNode | string | null | false)[]
): VNode {
  const kids = children.filter((c): c is VNode | string => c !== null && c !== false);
  if (kids.length === 0) return { type, props };
  return { type, props: { ...props, children: kids.length === 1 ? kids[0] : kids } };
}
