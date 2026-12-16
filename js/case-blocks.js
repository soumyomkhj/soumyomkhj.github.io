// Configs are trusted local modules. Text children are always literal text.
export const h = (tag, attrs = {}, ...children) => ({ tag, attrs, children });

export function render(block, svg = false) {
    if (typeof block !== 'object') return document.createTextNode(String(block));
    const { tag, attrs, children } = block;
    const vector = svg || tag === 'svg';
    const node = vector
        ? document.createElementNS('http://www.w3.org/2000/svg', tag)
        : document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    for (const child of children) {
        if (child != null && child !== false) node.append(render(child, vector));
    }
    return node;
}
