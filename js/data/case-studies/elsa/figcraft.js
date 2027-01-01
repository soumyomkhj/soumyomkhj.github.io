import { sourceURL, planetURL, statusIcons } from './options.js';

const svgNS = 'http://www.w3.org/2000/svg';
const downloads = new Map();
const frames = new Map();
const paths = new Map();
const identity = [1, 0, 0, 1, 0, 0];

export function loadFrames(group) {
    if (!downloads.has(group)) {
        downloads.set(group, fetch(new URL(group + '.json', sourceURL))
            .then(response => {
                if (!response.ok) throw new Error('FigCraft frame data unavailable');
                return response.json();
            })
            .then(data => {
                for (const [id, frame] of Object.entries(data.frames)) frames.set(Number(id), frame);
                for (const [id, geometry] of Object.entries(data.paths)) paths.set(Number(id), geometry);
            })
            .catch(error => {
                downloads.delete(group);
                throw error;
            }));
    }
    return downloads.get(group);
}

const px = n => (n || 0) + 'px';
const percent = n => n * 100 + '%';
const color = (c, opacity = 1) => `rgba(${c.r * 255},${c.g * 255},${c.b * 255},${(c.a ?? 1) * opacity})`;
const weight = name => {
    const value = (name || '').toLowerCase().replace(/[- ]/g, '');
    if (value.includes('semibold')) return 600;
    if (value.includes('extrabold') || value.includes('heavy')) return 800;
    if (value.includes('bold')) return 700;
    if (value.includes('medium')) return 500;
    if (value.includes('light')) return 300;
    return 400;
};

function paint(fill) {
    if (!fill) return '';
    if (fill.type === 'solid') {
        const rgba = color(fill.color, fill.opacity);
        return `linear-gradient(${rgba},${rgba})`;
    }
    if (fill.type === 'image') return `url("${new URL(fill.image + '.webp', sourceURL)}")`;
    if (fill.type !== 'gradient') return '';
    const from = fill.from || [.5, 0];
    const to = fill.to || [.5, 1];
    const degrees = Math.atan2(to[0] - from[0], from[1] - to[1]) * 180 / Math.PI;
    const stops = fill.stops.map(stop => `${color(stop.color, fill.opacity)} ${percent(stop.position)}`).join(',');
    return fill.kind === 'radial'
        ? `radial-gradient(ellipse at ${percent(from[0])} ${percent(from[1])},${stops})`
        : `linear-gradient(${degrees}deg,${stops})`;
}

function setTextStyle(element, style, fills) {
    if (!style) return;
    const { font_family, font_size, font_style, line_height, letter_spacing } = style;
    if (font_family) element.style.fontFamily = `"${font_family}", Inter, system-ui, sans-serif`;
    if (font_size) element.style.fontSize = px(font_size);
    if (font_style) element.style.fontWeight = weight(font_style);
    if (font_style?.toLowerCase().includes('italic')) element.style.fontStyle = 'italic';
    if (line_height?.unit === 'percent') element.style.lineHeight = line_height.value + '%';
    if (line_height?.unit === 'pixels') element.style.lineHeight = px(line_height.value);
    if (letter_spacing) element.style.letterSpacing = letter_spacing.unit === 'percent'
        ? letter_spacing.value / 100 + 'em' : px(letter_spacing.value);
    if (style.case === 'upper') element.style.textTransform = 'uppercase';
    if (style.case === 'lower') element.style.textTransform = 'lowercase';
    if (style.decoration === 'underline') element.style.textDecoration = 'underline';
    const ink = (style.fills || fills)?.find(fill => fill.visible !== false);
    if (ink?.type === 'solid') element.style.color = color(ink.color, ink.opacity);
    if (ink?.type === 'gradient') {
        element.style.backgroundImage = paint(ink);
        element.style.backgroundClip = 'text';
        element.style.color = 'transparent';
    }
}

function appendTextWithFlag(target, text) {
    if (!text.includes('🇮🇳')) { target.append(text); return; }
    const parts = text.split('🇮🇳');
    parts.forEach((part, index) => {
        if (part) target.append(part);
        if (index < parts.length - 1) {
            const flag = document.createElement('span');
            flag.setAttribute('role', 'img');
            flag.setAttribute('aria-label', 'India');
            flag.style.cssText = 'display:inline-block;width:1.15em;height:.82em;vertical-align:-.12em;border-radius:2px;overflow:hidden;box-shadow:0 0 0 .5px rgba(0,0,0,.12)';
            flag.innerHTML = '<svg viewBox="0 0 21 15" width="100%" height="100%" style="display:block"><rect width="21" height="5" fill="#FF9933"/><rect y="5" width="21" height="5" fill="#fff"/><rect y="10" width="21" height="5" fill="#138808"/><circle cx="10.5" cy="7.5" r="1.7" fill="none" stroke="#000080" stroke-width=".6"/></svg>';
            target.append(flag);
        }
    });
}

function textLayer(node, element) {
    element.classList.add('fig-text');
    element.style.textAlign = ({ middle: 'center', center: 'center', right: 'right', justified: 'justify' })[node.ah] || 'left';
    element.style.alignContent = ({ middle: 'center', center: 'center', bottom: 'end' })[node.av] || 'start';
    setTextStyle(element, node.y, node.f);
    if (!node.u?.length) {
        appendTextWithFlag(element, node.s);
        return;
    }
    let previous = 0;
    for (const run of node.u) {
        const start = Math.max(previous, run.start);
        appendTextWithFlag(element, node.s.slice(previous, start));
        const span = document.createElement('span');
        appendTextWithFlag(span, node.s.slice(start, run.end));
        setTextStyle(span, run.style);
        element.append(span);
        previous = run.end;
    }
    appendTextWithFlag(element, node.s.slice(previous));
}

function vectorLayer(node, element) {
    const geometry = paths.get(node.v);
    if (!geometry) return;
    const [fillPath, strokePath, rule] = geometry;
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', Math.max(1, node.w));
    svg.setAttribute('height', Math.max(1, node.h));
    const solid = node.f?.find(fill => fill.type === 'solid');
    const stroke = (node.sw?.weight ?? 1) > 0 ? node.l?.find(fill => fill.type === 'solid') : null;
    for (const [pathData, isFill, ink] of [[fillPath || strokePath, true, solid], [strokePath, false, stroke]]) {
        if (!pathData || !ink) continue;
        const shape = document.createElementNS(svgNS, 'path');
        shape.setAttribute('d', pathData);
        shape.setAttribute('fill', isFill ? color(ink.color, ink.opacity) : 'none');
        if (isFill) shape.setAttribute('fill-rule', rule);
        else {
            shape.setAttribute('stroke', color(ink.color, ink.opacity));
            shape.setAttribute('stroke-width', node.sw?.weight || 1);
            shape.setAttribute('stroke-linecap', ['round', 'square'].includes(node.sw?.cap_start) ? node.sw.cap_start : 'butt');
            if (node.sw?.dashes?.length) shape.setAttribute('stroke-dasharray', node.sw.dashes.join(' '));
        }
        svg.append(shape);
    }
    element.append(svg);
}

function maskMarkup(node, width, height) {
    const walk = item => {
        const inner = [];
        if (item.v != null) {
            const geometry = paths.get(item.v);
            if (geometry) {
                const [fillPath, strokePath, rule] = geometry;
                if (item.f?.some(fill => fill.type === 'solid') && (fillPath || strokePath)) {
                    inner.push(`<path d="${fillPath || strokePath}" fill="#fff" fill-rule="${rule}"/>`);
                }
                if (item.l?.some(fill => fill.type === 'solid') && strokePath) {
                    const cap = ['round', 'square'].includes(item.sw?.cap_start) ? item.sw.cap_start : 'butt';
                    inner.push(`<path d="${strokePath}" fill="none" stroke="#fff" stroke-width="${item.sw?.weight || 1}" stroke-linecap="${cap}"/>`);
                }
            }
        }
        for (const child of item.k || []) inner.push(walk(child));
        const body = inner.join('');
        return body && item.m ? `<g transform="matrix(${item.m.join(',')})">${body}</g>` : body;
    };
    const content = walk(node);
    if (!content) return '';
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${svgNS}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`)}")`;
}

function renderLayer(node, targets, motion, trail = '', root = false, occurrence = 0, parent) {
    const { i, n, m = identity, w, h, f, l, o, c, t, e } = node;
    const element = document.createElement('div');
    const motionKey = trail + '/' + (n || t || 'layer') + ':' + occurrence;
    element.className = 'fig-layer';
    if (n === 'Mic states') element.dataset.mic = 'true';
    element.style.width = px(w);
    element.style.height = px(h);
    element.style.transform = 'matrix(' + m.join(',') + ')';
    if (i === 46037) element.style.transform = 'matrix(1,0,0,1,0,515)';
    if (o !== undefined) element.style.opacity = o;
    if (c) element.style.overflow = 'hidden';
    if (node.b && node.b !== 'normal' && node.b !== 'passThrough') element.style.mixBlendMode = node.b;
    const radii = node.corners?.radii;
    if (radii) element.style.borderRadius = radii.map(px).join(' ');
    if (t === 'ellipse') element.style.borderRadius = '50%';
    if (parent?.n === 'iOS Toolbar' && n !== 'Time') {
        const iconSpec = n === 'Cellular Connection' ? [statusIcons.cellular, 294, 17.667, 17, 11]
            : (n === 'Wifi' && w > 12) ? [statusIcons.wifi, 316, 17.331, 16, 11]
            : (n === 'Vector' && w > 22) ? [statusIcons.battery, 336.333, 17, 25, 12]
            : null;
        if (!iconSpec) return element;
        const [src, ix, iy, iw, ih] = iconSpec;
        element.style.width = px(iw);
        element.style.height = px(ih);
        element.style.opacity = '1';
        element.style.transform = `matrix(1,0,0,1,${ix},${iy})`;
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        img.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain';
        element.append(img);
        return element;
    }
    if (t === 'text' && node.s) {
        textLayer(node, element);
        // Center actual glyphs independently of the exported font's measured width.
        if ((parent?.n === 'button' && parent.h === 44 && parent.k.length === 1) ||
            /^select one$/i.test(node.s?.trim()) && parent) {
            Object.assign(element.style, {
                width: px(parent.w), marginLeft: px(-m[4]),
                textAlign: 'center', whiteSpace: 'nowrap'
            });
        }
        if (parent?.n === 'Frame 1171278291') element.style.whiteSpace = 'nowrap';
        if (parent?.n === 'Frame 50128550' && m[4] < 16) {
            element.style.width = px(parent.w - 52);
            element.style.transform = 'matrix(' + [...m.slice(0, 4), 16, m[5]].join(',') + ')';
        }
        if (parent?.n === 'Chat-bubble' && h === 36 && /practice sentence transformations/i.test(node.s)) {
            element.style.height = px(parent.h - 14);
            element.style.lineHeight = '16px';
            element.style.transform = 'matrix(' + [...m.slice(0, 5), 7].join(',') + ')';
        }
    }
    else if (/^Star \d+$/.test(n || '') && parent) {
        if (n === 'Star 6') {
            element.dataset.sparkleLottie = '1';
            element.style.width = px(Math.max(140, (parent.w || 80) * 1.5));
            element.style.height = px(Math.max(70, (parent.w || 80) * 0.75));
            const sx = ((parent.w || 80) - Math.max(140, (parent.w || 80) * 1.5)) / 2;
            const sy = ((parent.h || 44) - Math.max(70, (parent.w || 80) * 0.75)) / 2;
            element.style.transform = `matrix(1,0,0,1,${sx},${sy})`;
        }
        return element;
    }
    else if (node.v != null) vectorLayer(node, element);
    else if (f?.some(fill => fill.type === 'image' && fill.image === '3c2544723b28ac403264d97ad2c3aed5d497367b4e577367cdb9fa5e605bb6bb')) {
        element.dataset.sparkleLottie = '1';
    }
    else if (f?.some(fill => fill.type === 'image' && fill.image === '78916bfe380ffb0b0d6b7e64e63e10518e52faf6ec42c3d64bad3eb90aac7d31')) {
        element.dataset.confettiLottie = '1';
    }
    else if (f?.length) {
        const fills = f.map(paint).filter(Boolean).reverse();
        element.style.backgroundImage = fills.join(',');
        element.style.backgroundSize = [...f].reverse().map(fill => fill.scale_mode === 'fit' ? 'contain' : 'cover').join(',');
    }
    const border = l?.find(fill => fill.type === 'solid');
    if (border && node.v == null) {
        element.style.boxShadow = `inset 0 0 0 ${node.sw?.weight || 1}px ${color(border.color, border.opacity)}`;
    }
    const blur = e?.find(effect => effect.type === 'backgroundBlur');
    if (blur) element.style.backdropFilter = `blur(${px(blur.radius)})`;
    if (n === 'Mic states') {
        element.style.zIndex = '3';
        element.style.background = 'linear-gradient(to bottom, rgba(28, 23, 62, 0) 0%, rgba(28, 23, 62, .94) 22%, #1c173e 100%)';
    }
    if (n === 'Sunburst') {
        const fade = 'radial-gradient(circle at 50% 38%, rgba(0, 0, 0, 1) 10%, rgba(0, 0, 0, 0) 70%)';
        element.style.maskImage = fade;
        element.style.webkitMaskImage = fade;
    }
    const layerBlur = e?.find(effect => effect.type === 'layerBlur');
    if (layerBlur) element.style.filter = `blur(${px(layerBlur.radius * 0.5)})`;
    const shadows = e?.filter(effect => ['dropShadow', 'innerShadow'].includes(effect.type) && effect.color) || [];
    if (shadows.length) {
        const css = shadows.map(shadow => `${shadow.type === 'innerShadow' ? 'inset ' : ''}${px(shadow.offset?.[0])} ${px(shadow.offset?.[1])} ${px(shadow.radius)} ${px(shadow.spread)} ${color(shadow.color)}`);
        if (element.style.boxShadow) css.unshift(element.style.boxShadow);
        element.style.boxShadow = css.join(',');
    }
    if (node.a?.length) targets.push({ id: i, events: node.a, element, node });
    if (!root && (node.s || f?.length || node.v != null) && !motion.has(motionKey)) motion.set(motionKey, element);
    if (n?.toLowerCase() === 'planet' && w && h) {
        element.classList.add('fig-planet');
        const image = document.createElement('img');
        image.src = planetURL.href;
        image.alt = '';
        image.width = 384;
        image.height = 384;
        element.append(image);
        return element;
    }
    let container = element;
    const counts = new Map();
    for (const child of node.k || []) {
        if (child.is_mask) {
            const mask = document.createElement('div');
            const left = child.m?.[4] || 0;
            const top = child.m?.[5] || 0;
            mask.className = 'fig-mask';
            const vectorMask = (child.k?.length || child.v != null) ? maskMarkup(child, w, h) : '';
            if (vectorMask) {
                mask.style.maskImage = vectorMask;
                mask.style.webkitMaskImage = vectorMask;
                mask.style.maskRepeat = 'no-repeat';
                mask.style.webkitMaskRepeat = 'no-repeat';
            } else {
                mask.style.clipPath = child.t === 'ellipse'
                    ? `ellipse(${px(child.w / 2)} ${px(child.h / 2)} at ${px(left + child.w / 2)} ${px(top + child.h / 2)})`
                    : `inset(${px(top)} ${px(w - left - child.w)} ${px(h - top - child.h)} ${px(left)} round ${child.corners?.radii?.map(px).join(' ') || '0px'})`;
            }
            element.append(mask);
            container = mask;
            continue;
        }
        const name = child.n || child.t || 'layer';
        const index = counts.get(name) || 0;
        counts.set(name, index + 1);
        container.append(renderLayer(child, targets, motion, motionKey, false, index, node));
    }
    return element;
}

export function frameMarkup(id) {
    const node = frames.get(id);
    if (!node) throw new Error(`Missing FigCraft frame ${id}`);
    const targets = [];
    const motion = new Map();
    const art = renderLayer(node, targets, motion, '', true);
    art.classList.add('fig-art');
    art.setAttribute('aria-hidden', 'true');
    return { art, targets, motion, node };
}
