"""Offline immutable release check. Never pushes, deploys or accesses credentials."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

root=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--sha',required=True)
args=parser.parse_args()
if not re.fullmatch(r'[0-9a-f]{40}',args.sha):raise SystemExit('Expected a complete approved commit SHA')
def git(*values):return subprocess.check_output(['git',*values],cwd=root,text=True).strip()
if git('rev-parse','HEAD')!=args.sha:raise SystemExit('HEAD differs from approved SHA')
if git('status','--porcelain'):raise SystemExit('Working tree must be clean')
manifest=json.loads((root/'docs/commercial-experience-v2/sprint-8/SHA256SUMS.json').read_text(encoding='utf-8'))
for item in manifest['files']:
    target=(root/item['path']).resolve()
    if not target.is_relative_to(root):raise SystemExit('Manifest path outside repository')
    # Manifest hashes are Git blob bytes, independent of Windows checkout line endings.
    raw=subprocess.check_output(['git','show',args.sha+':'+item['path']],cwd=root)
    if hashlib.sha256(raw).hexdigest()!=item['sha256']:raise SystemExit('Manifest mismatch: '+item['path'])
if git('diff','--name-only','d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d',args.sha,'--','backend/alembic'):
    raise SystemExit('Migration change requires a new compatibility review')
print(json.dumps({'status':'PASS','release_sha':args.sha,'files_verified':len(manifest['files']),'network_operations':0,'production_writes':0}))
