"""Export the visible layers needed by the NextLevel case study from its FigCraft ZIP.

Run with Python and Pillow. The input is opened read-only. The site consumes only
the small frame groups and individual image assets produced here.
"""
import io
import json
import sys
from functools import cache
from pathlib import Path
from zipfile import ZipFile

from PIL import Image

ROOT = Path(__file__).resolve().parents[4]
OUTPUT = ROOT / 'img/nextlevel/demo'
ARCHIVE = next(OUTPUT.parent.glob('*App Kudos Handoff.figcraft'))
GROUPS = {
    'send': [113520, 108368, 88490, 109328, 93916],
    'receive': [134210, 134777, 134660, 134524, 141463, 136156, 193785],
    'profile': [21010, 36937, 63959, 40504],
    'context': [120613, 210247],
    'onboarding': [7825, 7589],
}
# Render these original product frames independently at 2x for demo/hero/{id}.webp.
# The animated hero uses one surface per screen to keep the text stable.
HERO_FRAMES = [7825, 6809, 5525, 113520, 74637, 134657, 142799, 155433, 8655, 10134]
# Use the native browser input and keyboard in the connections scene.
OMIT = {109494, 94458, 88575, 36939}
IDENTITY = [1, 0, 0, 1, 0, 0]


def point(x, y):
    return f'{x:.3f} {y:.3f}'


def geometry(network):
    vertices, segments = network['vertices'], network['segments']

    def get_segment(index):
        return segments[index if index >= 0 else -index - 1]

    def trace(indices, close=False):
        end = None
        commands = []
        for offset, index in enumerate(indices):
            segment = get_segment(index)
            a, b = segment['a'], segment['b']
            ta, tb = segment['ta'], segment['tb']
            reverse = end == b
            if end not in (a, b):
                reverse = index < 0
                if offset + 1 < len(indices):
                    following = get_segment(indices[offset + 1])
                    ends = (following['a'], following['b'])
                    if (a in ends) != (b in ends):
                        reverse = a in ends
            if reverse:
                a, b, ta, tb = b, a, tb, ta
            start, finish = vertices[a], vertices[b]
            x, y, xx, yy = start['x'], start['y'], finish['x'], finish['y']
            if end != a:
                commands.append('M' + point(x, y))
            if any(ta) or any(tb):
                commands.append('C' + ' '.join((point(x + ta[0], y + ta[1]),
                                               point(xx + tb[0], yy + tb[1]), point(xx, yy))))
            else:
                commands.append('L' + point(xx, yy))
            end = b
        return ''.join(commands) + ('Z' if close else '')

    regions = network['regions']
    runs = [[trace(loop, True) for loop in region['loops']] for region in regions]
    return [''.join(path for region in runs for path in region),
            trace(range(len(segments))),
            'evenodd' if any(r.get('winding') == 'evenOdd' for r in regions) else 'nonzero']


def multiply(p, q):
    a, b, c, d, x, y = p
    e, f, g, h, u, v = q
    return [a*e+c*f, b*e+d*f, a*g+c*h, b*g+d*h, a*u+c*v+x, b*u+d*v+y]


def out_of_frame(matrix, width, height, viewport):
    a, b, c, d, x, y = matrix
    xs = [x, x+a*width, x+c*height, x+a*width+c*height]
    ys = [y, y+b*width, y+d*height, y+b*width+d*height]
    return max(xs) < -48 or max(ys) < -48 or min(xs) > viewport[0]+48 or min(ys) > viewport[1]+48


def export(document, archive, groups=GROUPS):
    nodes = document['nodes']
    vectors = document['vectors']
    fields = {
        'type': 't', 'opacity': 'o', 'blend': 'b', 'clip': 'clip', 'corners': 'r',
        'stroke': 'stroke', 'characters': 'text', 'align_h': 'align', 'align_v': 'vertical',
        'count': 'count', 'inner_ratio': 'ratio', 'op': 'op',
        'style': 'font', 'runs': 'runs', 'saved_breaks': 'breaks', 'is_mask': 'mask',
        'start': 'start', 'sweep': 'sweep', 'inner': 'inner',
    }
    all_images = {}

    @cache
    def resolve(id):
        node = nodes[str(id)]
        source = node.get('source') or node.get('kind', {}).get('component')
        base = resolve(source) if source and str(source) in nodes else {}
        result = {**base, **node}
        kind = node.get('kind', {})
        if kind.get('type') == 'text':
            result.update(kind)
        # A resized instance can reference its own path instead of the component's embedded network.
        if 'vectorRef' in node:
            result.pop('network', None)
        if 'network' in node or (kind.get('type') == 'vector' and 'network' in kind):
            result.update(type='vector', network=kind.get('network', node.get('network')),
                          vectorRef='network-' + str(id))
        if 'vectorRef' in node or result.get('vectorRef') == 'network-' + str(id) or not source:
            result['vectorSize'] = [result.get('width', 0), result.get('height', 0)]
        return result

    def paint(paints, size):
        result = []
        for ink in paints or ():
            if not ink.get('visible', True):
                continue
            ink = {k: v for k, v in ink.items() if k not in ('visible', 'blend', 'filters')}
            if ink['type'] == 'image':
                hash = ink['image']
                all_images[hash] = max(all_images.get(hash, 64), min(1440, int(max(size)*2)))
            result.append(ink)
        return result

    def compact(id, paths, parent, viewport, root=False, transform=None):
        n = resolve(id)
        if id in OMIT or not n.get('visible', True) or n.get('opacity') == 0:
            return None
        size = [n.get('width', 0), n.get('height', 0)]
        if transform is None:
            transform = IDENTITY if root else n.get('transform', IDENTITY)
        matrix = multiply(parent, transform)
        children = n.get('children', ())
        if (not children or n.get('clip')) and out_of_frame(matrix, *size, viewport):
            return None
        if n.get('layout', {}).get('reverse_z'):
            children = reversed(children)
        k = [layer for child in children if (layer := compact(child, paths, matrix, viewport))]
        result = {label: n[key] for key, label in fields.items() if key in n}
        result.update(id=id, w=size[0], h=size[1])
        if transform != IDENTITY:
            result['m'] = transform
        for key, label in [('fills', 'fill'), ('strokes', 'ink')]:
            if paints := paint(n.get(key), size):
                result[label] = paints
        if effects := [e for e in n.get('effects', ()) if e.get('visible', True)]:
            result['effects'] = effects
        if 'vectorRef' in n:
            ref = str(n['vectorRef'])
            network = n['network'] if 'network' in n else vectors[int(ref)]
            if ref not in paths:
                paths[ref] = geometry(network)
            result['vector'] = [ref, *n.get('vectorSize', size)]
            corners = n.get('corners', {}).get('radii', ())
            vertices = network['vertices']
            if (corners and len(set(corners)) == 1 and corners[0] > 0
                    and len(vertices) == len(network['segments']) == 4
                    and len({round(v['x'], 3) for v in vertices}) == 2
                    and len({round(v['y'], 3) for v in vertices}) == 2
                    and not any(any(s['ta'] + s['tb']) for s in network['segments'])):
                result['roundedRect'] = corners[0]
        if k:
            result['k'] = k
        return result

    def original_profile(paths):
        """Assemble the earlier About/Work order with the archived profile components."""
        viewport = (360, 720)
        parts = [
            (21012, 0, 0), (37240, 0, 0), (37294, 120, 96),
            (37306, 16, 240), (37323, 16, 306), (37691, 0, 332),
            (37753, 0, 501), (38672, 0, 664),
        ]
        layers = []
        for id, x, y in parts:
            layer = compact(id, paths, [1, 0, 0, 1, x, y], viewport, root=True)
            layer['m'] = [1, 0, 0, 1, x, y]
            layers.append(layer)
        layers[0]['h'] = 164
        layers[0]['fill'].insert(0, {'type': 'solid', 'color': {'r': .12, 'g': .27, 'b': .46, 'a': 1}})
        return {'id': 'before', 'w': 360, 'h': 720, 'k': layers}

    def hero_profile(paths):
        """Restore the original public profile to the top of its scroll area."""
        viewport = (360, 720)
        # Status and portrait, public profile details, Kudos, and bottom navigation.
        parts = [(21012, 0, 0), (74941, 0, 0), (74969, 16.5, 212),
                 (75019, 0, 548), (76122, 0, 664)]
        layers = [compact(id, paths, IDENTITY, viewport, transform=[1, 0, 0, 1, x, y])
                  for id, x, y in parts]
        layers[0]['fill'].insert(0, {'type': 'solid', 'color': {'r': .886, 'g': .176, 'b': .518}})
        return {'id': 74637, 'w': 360, 'h': 720, 'clip': True, 'k': layers,
                'fill': [{'type': 'solid', 'color': {'r': 1, 'g': 1, 'b': 1}}]}

    OUTPUT.mkdir(exist_ok=True)
    image_dir = OUTPUT / 'media'
    image_dir.mkdir(exist_ok=True)
    for group, ids in groups.items():
        paths = {}
        frames = {}
        for id in ids:
            node = resolve(id)
            frames[id] = (hero_profile(paths) if group == 'portfolio-hero' and id == 74637
                          else compact(id, paths, IDENTITY, (node['width'], node['height']), root=True))
        if group == 'profile':
            frames['before'] = original_profile(paths)
        (OUTPUT / (group + '.json')).write_text(
            json.dumps({'frames': frames, 'paths': paths}, ensure_ascii=False, separators=(',', ':')),
            encoding='utf-8')
    for hash, size in all_images.items():
        with Image.open(io.BytesIO(archive.read('images/' + hash))) as source:
            source.thumbnail((size, size), Image.Resampling.LANCZOS)
            source.convert('RGBA' if 'A' in source.mode else 'RGB').save(
                image_dir / (hash + '.webp'), lossless=True, method=4)
    print(f'{sum(map(len, groups.values()))} source frames / {len(all_images)} image layers')


if __name__ == '__main__':
    hero = '--portfolio-hero' in sys.argv
    portfolio = '--portfolio' in sys.argv
    groups = {'portfolio-hero': HERO_FRAMES} if hero else {'portfolio-art': [5, 9479, 10883]}
    with ZipFile(OUTPUT.parent / 'Portfolio 2026.figcraft' if portfolio else ARCHIVE) as archive:
        export(json.load(archive.open('document.json')), archive, groups if portfolio or hero else GROUPS)

