"""Fail closed on credential markers without printing matched data."""
import re, sys, mmap, hashlib
from pathlib import Path
rules = {
    'service': rb'(?<![\w-])(?:ai-|sk-(?:proj-|ant-)?|xaat-|pk_live_|sk_live_|gh[pousr]_|github_pat_|xox[baprs]-|AIza)[a-zA-Z0-9_-]{20,}',
    'key': rb'-----BEGIN (?:OPENSSH |EC |RSA |DSA |ENCRYPTED )?PRIVATE KEY-----[\r\n]+[A-Za-z0-9/+]{40,}',
    'jwt': rb'eyJ[a-zA-Z0-9_-]{15,}\.[a-zA-Z0-9_-]{18,}\.[a-zA-Z0-9_-]{20,}',
    'cloud': rb'(?<![a-zA-Z0-9])(?:AKIA|ASIA)[A-Z0-9]{16}(?![a-zA-Z0-9])',
    'local': rb'/Users/[^/\s]{2,24}/(?:\.codex|code/AIAPIModels|Library/Application Support/AIAPIModels)',
    'database': rb'(?:postgres(?:ql)?|mysql|redis|mongodb)://[^\s:/]{1,60}:[^@\s]{8,}@',
}
failed = False
for item in sys.argv[1:]:
    root = Path(item)
    for p in root.rglob('*') if root.is_dir() else [root]:
        if p.is_symlink() or not p.is_file() or not p.stat().st_size: continue
        if p.name.startswith('.env') or p.suffix in ['.p12','.p8','.key','.pem','.sqlite','.log']:
            print('Unexpected file:',p); failed=True
        with p.open('rb') as f, mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ) as data:
            for name, rule in rules.items():
                for match in re.finditer(rule,data):
                    # Exact AI SDK header names and Emacs syntax keywords from pinned dependencies.
                    if name == 'service' and hashlib.sha256(match[0]).hexdigest()[:10] in {
                        '654ae639a7','b9e618d438','d3d8e0e914','be2ec80e11','65136d586a',
                        'e3de9601a6','de017ac4be','107dc756c5','af6868bcd7','66315ad109'
                    }: continue
                    print(name,p,match.start(),match.end()-match.start());failed=True
if failed: raise SystemExit(1)
print('Credential marker checks passed')
