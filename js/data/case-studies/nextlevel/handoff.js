const assetDirectory = new URL('../../../../img/nextlevel/demo/', import.meta.url);
const downloads = new Map();
const ns = 'http://www.w3.org/2000/svg';
const px = value => value + 'px';
const identity = [1, 0, 0, 1, 0, 0];
const rgba = ({ r, g, b, a = 1 }, opacity = 1) =>
    `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a * opacity})`;

export function loadGroup(group, version = '') {
    if (!downloads.has(group)) {
        downloads.set(group, fetch(new URL(group + '.json' + (version ? '?v=' + encodeURIComponent(version) : ''), assetDirectory))
            .then(response => {
                if (!response.ok) throw new Error('Could not load NextLevel ' + group);
                return response.json();
            }).catch(error => {
                downloads.delete(group);
                throw error;
            }));
    }
    return downloads.get(group);
}

export function node(tag, attrs = {}, ...children) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    element.append(...children);
    return element;
}

function svg(tag, attrs) {
    const element = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    return element;
}

function gradientCSS(paint, width, height) {
    const [x, y] = paint.from;
    const [u, v] = paint.to;
    const dx = (u - x) * width;
    const dy = (v - y) * height;
    const stops = (start, span) => paint.stops.map(({ position, color }) =>
        rgba(color, paint.opacity) + ' ' + (start + position * span) + '%').join(',');
    if (paint.kind === 'radial' || paint.kind === 'diamond') {
        const [rx, ry] = paint.width || paint.to;
        const cross = Math.hypot((rx - x) * width, (ry - y) * height);
        const radius = Math.hypot(dx, dy);
        return `radial-gradient(ellipse ${Math.max(1, Math.abs(dx) || cross)}px ${Math.max(1, Math.abs(dy) || radius)}px at ${x * 100}% ${y * 100}%,${stops(0, 100)})`;
    }
    if (paint.kind === 'angular') return `conic-gradient(at ${x * 100}% ${y * 100}%,${stops(0, 100)})`;
    const length = Math.hypot(dx, dy) || 1;
    const line = (Math.abs(dx * width) + Math.abs(dy * height)) / length || 1;
    const start = 50 + 100 * ((x - .5) * width * dx + (y - .5) * height * dy) / (length * line);
    return `linear-gradient(${Math.atan2(dx, -dy) * 180 / Math.PI}deg,${stops(start, 100 * length / line)})`;
}

function backgrounds(element, paints, { w, h }) {
    if (!paints?.length) return;
    const stack = [...paints].reverse();
    const get = paint => {
        if (paint.type === 'gradient') return gradientCSS(paint, w, h);
        if (paint.type === 'image') return `url("${new URL('media/' + paint.image + '.webp', assetDirectory)}")`;
        const color = rgba(paint.color, paint.opacity);
        return `linear-gradient(${color},${color})`;
    };
    const visible = stack.filter(paint => ['solid', 'gradient', 'image'].includes(paint.type));
    element.style.backgroundImage = visible.map(get).join(',');
    element.style.backgroundRepeat = 'no-repeat';
    element.style.backgroundPosition = 'center';
    element.style.backgroundSize = visible.map(paint => paint.type !== 'image' ? '100% 100%' :
        paint.scale_mode === 'fit' ? 'contain' : 'cover').join(',');
}

function textStyle(element, style, paint) {
    if (!style) return;
    const css = element.style;
    css.fontFamily = `"${style.font_family}", ${style.font_family === 'Anek Latin' ? '"Arial Black", ' : ''}Arial, sans-serif`;
    css.fontSize = px(style.font_size);
    const weight = (style.font_style || '').toLowerCase().replace(/[^a-z]/g, '');
    css.fontWeight = ({ black: 900, heavy: 900, extrabold: 800, bold: 700, semibold: 600,
        medium: 500, regular: 400, light: 300 })[weight] || (weight.includes('bold') ? 700 : 400);
    if (weight.includes('italic')) css.fontStyle = 'italic';
    const { unit, value } = style.line_height || {};
    css.lineHeight = unit === 'percent' ? value + '%' : unit === 'pixels' ? px(value) : '1.1';
    const spacing = style.letter_spacing;
    if (spacing) css.letterSpacing = spacing.unit === 'percent' ? spacing.value / 100 + 'em' : px(spacing.value);
    if (style.case === 'upper' || style.case === 'lower') css.textTransform = style.case + 'case';
    if (style.decoration === 'underline') css.textDecoration = 'underline';
    const ink = style.fills?.find(fill => fill.visible !== false) || paint;
    if (ink?.type === 'solid') css.color = rgba(ink.color, ink.opacity);
}

function textLayer(element, layer) {
    element.classList.add('nl-text');
    element.style.textAlign = ({ middle: 'center', center: 'center', right: 'right', justified: 'justify' })[layer.align] || 'left';
    element.style.alignContent = ({ middle: 'center', center: 'center', bottom: 'end' })[layer.vertical] || 'start';
    textStyle(element, layer.font, layer.fill?.[0]);
    const gradient = layer.fill?.find(paint => paint.type === 'gradient');
    if (gradient) {
        element.style.backgroundImage = gradientCSS(gradient, layer.w, layer.h);
        element.style.backgroundClip = 'text';
        element.style.color = 'transparent';
    }
    if (!gradient && layer.ink?.[0]?.color && layer.stroke?.weight) {
        element.style.webkitTextStroke = px(layer.stroke.weight * (layer.stroke.align === 'outside' ? 2 : 1)) + ' ' + rgba(layer.ink[0].color);
    }
    const chars = layer.text;
    const breaks = new Set(layer.breaks?.starts || []);
    const runs = layer.runs || [];
    const positions = [...new Set([0, chars.length, ...breaks, ...runs.flatMap(run => [run.start, run.end])])]
        .filter(position => position >= 0 && position <= chars.length).sort((a, b) => a - b);
    for (let i = 1; i < positions.length; i++) {
        const start = positions[i - 1];
        if (breaks.has(start) && chars[start - 1] !== '\n' && chars[start] !== '\n') element.append(node('br'));
        const text = chars.slice(start, positions[i]);
        const run = runs.find(run => run.start <= start && run.end > start);
        if (!run) element.append(text);
        else {
            const span = node('span', {}, text);
            textStyle(span, run.style);
            element.append(span);
        }
    }
    const lineHeight = layer.font?.line_height?.unit === 'pixels'
        ? layer.font.line_height.value : (layer.font?.font_size || 14) * 1.16;
    if (breaks.size || layer.h <= lineHeight * 1.12) element.style.whiteSpace = 'pre';
}

let paintId = 0;
function vectorPaint(paint, icon) {
    if (!paint) return 'none';
    if (paint.type === 'solid') return rgba(paint.color, paint.opacity);
    if (paint.type !== 'gradient') return 'none';
    const id = 'nl-ink-' + ++paintId;
    const [x, y] = paint.from;
    const [u, v] = paint.to;
    const radial = paint.kind === 'radial';
    const gradient = svg(radial ? 'radialGradient' : 'linearGradient', radial
        ? { id, cx: x, cy: y, r: Math.hypot(u - x, v - y) }
        : { id, x1: x, y1: y, x2: u, y2: v });
    for (const stop of paint.stops) {
        gradient.append(svg('stop', { offset: stop.position, 'stop-color': rgba(stop.color, paint.opacity) }));
    }
    icon.append(gradient);
    return `url(#${id})`;
}

function vectorLayer(element, layer, paths) {
    const [id, originalWidth, originalHeight] = layer.vector;
    const [fill, stroke, rule] = paths[id];
    const icon = svg('svg', { 'aria-hidden': 'true', width: Math.max(1, layer.w), height: Math.max(1, layer.h),
        viewBox: `0 0 ${originalWidth || layer.w || 1} ${originalHeight || layer.h || 1}`,
        preserveAspectRatio: 'none' });
    const ink = vectorPaint(layer.ink?.[0], icon);
    const color = vectorPaint(layer.fill?.[0], icon);
    const thickness = layer.stroke?.weight ?? 1;
    if (layer.roundedRect) {
        icon.append(svg('rect', { width: originalWidth, height: originalHeight,
            rx: layer.roundedRect, fill: color, stroke: ink,
            'stroke-width': thickness * (layer.stroke?.align === 'outside' ? 2 : 1),
            'paint-order': 'stroke fill' }));
        element.append(icon);
        return;
    }
    if (stroke && ink !== 'none' && thickness > 0) {
        const { cap_start: cap, join, dashes, align } = layer.stroke || {};
        icon.append(svg('path', { d: align === 'outside' && fill ? fill : stroke, fill: 'none', stroke: ink,
            'stroke-linecap': ['round', 'square'].includes(cap) ? cap : 'butt',
            'stroke-linejoin': join || 'miter', 'stroke-dasharray': dashes?.join(' ') || 'none',
            'stroke-width': thickness * (align === 'outside' ? 2 : 1), 'vector-effect': 'non-scaling-stroke' }));
    }
    if ((fill || stroke) && color !== 'none') {
        icon.append(svg('path', { d: fill || stroke, fill: color, 'fill-rule': rule }));
    }
    element.append(icon);
}

function radius(layer) {
    return layer.t === 'ellipse' ? '50%' : layer.r?.radii?.map(px).join(' ') || '0';
}

function star(layer) {
    const points = Array.from({ length: layer.count * 2 }, (_, index) => {
        const angle = index * Math.PI / layer.count - Math.PI / 2;
        const size = index % 2 ? layer.ratio : 1;
        return `${50 + 50 * size * Math.cos(angle)}% ${50 + 50 * size * Math.sin(angle)}%`;
    });
    return `polygon(${points.join(',')})`;
}

function unionLayer(element, layer) {
    const id = 'nl-union-' + ++paintId;
    const icon = svg('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
    const filter = svg('filter', { id, x: '-20%', y: '-20%', width: '140%', height: '140%',
        'color-interpolation-filters': 'sRGB' });
    const ink = layer.ink?.[0]?.color;
    if (ink) {
        filter.append(svg('feMorphology', { in: 'SourceAlpha', operator: 'dilate', radius: layer.stroke?.weight || 1, result: 'outline' }),
            svg('feFlood', { 'flood-color': rgba(ink), result: 'edge' }),
            svg('feComposite', { in: 'edge', in2: 'outline', operator: 'in', result: 'border' }));
    }
    const paint = layer.fill?.[0]?.color;
    if (paint) filter.append(svg('feFlood', { 'flood-color': rgba(paint), result: 'ink' }),
        svg('feComposite', { in: 'ink', in2: 'SourceAlpha', operator: 'in', result: 'painted' }));
    const merge = svg('feMerge', {});
    if (ink) merge.append(svg('feMergeNode', { in: 'border' }));
    merge.append(svg('feMergeNode', { in: paint ? 'painted' : 'SourceGraphic' }));
    filter.append(merge);
    const shadow = layer.effects?.find(effect => effect.type === 'dropShadow');
    if (shadow) filter.append(svg('feDropShadow', { dx: shadow.offset[0], dy: shadow.offset[1],
        stdDeviation: shadow.radius / 2, 'flood-color': rgba(shadow.color) }));
    icon.append(filter);
    element.append(icon);
    element.style.filter = `url(#${id})`;
}

function renderLayer(layer, paths, lookup, controls) {
    const definition = controls[layer.id];
    const element = definition ? node('button', { type: 'button', 'aria-label': definition.label }) : node('div');
    element.className = 'nl-layer' + (definition ? ' nl-control' : '');
    element.dataset.layer = layer.id;
    lookup.set(layer.id, element);
    if (definition) element.dataset.action = definition.action;
    const css = element.style;
    css.width = px(layer.w);
    css.height = px(layer.h);
    if (layer.m) css.transform = 'matrix(' + layer.m.join(',') + ')';
    if (layer.o != null) css.opacity = layer.o;
    if (layer.clip) css.overflow = 'hidden';
    if (layer.b && !['normal', 'passThrough'].includes(layer.b)) css.mixBlendMode = layer.b;
    css.borderRadius = radius(layer);
    if (layer.t === 'text' && layer.text) {
        textLayer(element, layer);
        return element;
    }
    if (layer.vector) vectorLayer(element, layer, paths);
    else if (layer.t !== 'booleanOp') backgrounds(element, layer.fill, layer);
    if (layer.t === 'star' && layer.count) css.clipPath = star(layer);
    if (layer.t === 'ellipse' && (layer.inner || layer.sweep < 2 * Math.PI - .0001)) {
        const inner = layer.inner * 100;
        const start = layer.start * 180 / Math.PI + 90;
        const sweep = layer.sweep * 180 / Math.PI;
        css.maskImage = `radial-gradient(ellipse 50% 50%, transparent ${inner}%, black ${inner + .25}%), conic-gradient(from ${start}deg, black ${sweep}deg, transparent 0deg)`;
        css.maskComposite = 'intersect';
    }
    const line = layer.ink?.[0];
    const shadows = [];
    if (!layer.vector && line?.type === 'solid' && layer.t !== 'booleanOp') {
        const align = layer.stroke?.align || 'inside';
        shadows.push(`${align === 'inside' ? 'inset ' : ''}0 0 0 ${px(layer.stroke?.weight || 1)} ${rgba(line.color, line.opacity)}`);
    }
    for (const e of layer.effects || []) {
        if (e.type === 'layerBlur') css.filter = `blur(${px(e.radius / 2)})`;
        if (e.type === 'backgroundBlur') css.backdropFilter = `blur(${px(e.radius / 2)})`;
        if (e.color && layer.t !== 'booleanOp' && ['innerShadow', 'dropShadow'].includes(e.type)) {
            shadows.push(`${e.type === 'innerShadow' ? 'inset ' : ''}${e.offset.map(px).join(' ')} ${px(e.radius)} ${px(e.spread)} ${rgba(e.color)}`);
        }
    }
    if (shadows.length) css.boxShadow = shadows.join(',');
    let target = element;
    for (const child of layer.k || []) {
        if (child.mask) {
            const mask = node('div', { class: 'nl-mask' });
            const [, , , , x, y] = child.m || identity;
            if (child.vector) {
                const [id, w, h] = child.vector;
                const path = paths[id][0] || paths[id][1];
                const data = `<svg xmlns="${ns}" width="${child.w}" height="${child.h}" viewBox="0 0 ${w} ${h}"><path d="${path}"/></svg>`;
                mask.style.mask = `url("data:image/svg+xml,${encodeURIComponent(data)}") ${x}px ${y}px no-repeat`;
            } else {
                mask.style.clipPath = `inset(${y}px ${layer.w - x - child.w}px ${layer.h - y - child.h}px ${x}px round ${radius(child)})`;
            }
            element.append(mask);
            target = mask;
            continue;
        }
        const isShape = ['rectangle', 'ellipse', 'star', 'vector'].includes(child.t);
        const childLayer = layer.t === 'booleanOp' && isShape && !child.fill?.length ? { ...child, fill: layer.fill } : child;
        target.append(renderLayer(childLayer, paths, lookup, controls));
    }
    if (layer.t === 'booleanOp' && layer.op === 'union' && (layer.fill?.length || layer.ink?.length)) unionLayer(element, layer);
    if (definition) for (const child of element.children) child.setAttribute('aria-hidden', 'true');
    return element;
}

export function frame(group, id, controls = {}) {
    const source = group.frames[id];
    const layers = new Map();
    const art = renderLayer(source, group.paths, layers, controls);
    art.classList.add('nl-art');
    return { art, layers, source };
}

export function phone(host, { w, h }, signal) {
    const viewport = node('div', { class: 'nl-viewport' });
    viewport.style.aspectRatio = `${w} / ${h}`;
    const stage = node('div', { class: 'nl-stage' });
    stage.style.width = px(w);
    stage.style.height = px(h);
    viewport.append(stage);
    host.replaceChildren(viewport);
    const resize = new ResizeObserver(([entry]) => {
        stage.style.scale = entry.contentRect.width / w;
    });
    resize.observe(viewport);
    signal.addEventListener('abort', () => resize.disconnect(), { once: true });
    return stage;
}
