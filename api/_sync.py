"""Check the API against a local kernel checkout. Use --write to refresh signatures.

    python3 api/_sync.py ../kaos [--write]

New functions, removed functions and parameter changes require an editorial review.
"""

import argparse
import json
import re
from pathlib import Path

HEADERS = ('fsm.h', 'modules/buffers/fsm_ring_buffer.h', 'modules/buffers/fsm_queue.h', 'udiv.h')
REFERENCE = Path(__file__).with_name('reference.js')


def functions(root):
    prototypes = {}
    for file in HEADERS:
        text = (root / file).read_text(encoding='utf-8')
        text = re.sub(r'/\*.*?\*/|//[^\n]*', '', text, flags=re.S)
        text = re.sub(r' FSM_NONNULL | FSM_WRITE_ONLY\(\d+\)', '', text)
        # File-scope declarations and inline definitions in the public headers.
        pattern = r'^((?:static inline )?\w+)\s+(\w+)\s*\(([^()]*?)\)\s*[;{]'
        for result, name, args in re.findall(pattern, text, re.M):
            args = ' '.join(args.split())
            params = [] if args == 'void' else [re.search(r'\w+$', arg.strip())[0] for arg in args.split(',')]
            if name in prototypes:
                raise SystemExit(f'Duplicate declaration for {name}')
            prototypes[name] = (f'{result} {name}({args});', params)
    return prototypes


def check(root, write):
    source = REFERENCE.read_text(encoding='utf-8')
    entries = json.loads(source.split('const reference = ', 1)[1].strip().removesuffix(';'))
    ids = {entry['id'] for entry in entries}
    if len(ids) != len(entries):
        raise SystemExit('Duplicate reference entry')

    headers = functions(root)
    problems = []
    changed = []
    for entry in entries:
        name = entry['id']
        for related in entry['see']:
            if related not in ids:
                problems.append(f'{name} links to missing {related}')
        if 'params' not in entry:
            continue
        if name not in headers:
            problems.append(f'No declaration for {name}')
            continue
        signature, params = headers.pop(name)
        if params != list(entry['params']):
            problems.append(f'Review parameters for {name} in order {params}')
        if entry['signature'] != signature:
            changed.append(name)
            old = '"signature": ' + json.dumps(entry['signature'])
            source = source.replace(old, '"signature": ' + json.dumps(signature), 1)
    problems.extend(f'Missing documentation for {name}' for name in headers)
    if problems:
        raise SystemExit('\n'.join(problems))
    if changed:
        if not write:
            raise SystemExit('Outdated signatures: ' + ', '.join(changed))
        REFERENCE.write_text(source, encoding='utf-8')
        print('Updated ' + ', '.join(changed))
    print(f'Checked {sum("params" in e for e in entries)} functions and {len(ids)} reference entries.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kernel', type=Path)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    check(args.kernel, args.write)
