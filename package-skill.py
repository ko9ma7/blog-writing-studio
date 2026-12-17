"""Build the standalone skill from tracked runtime files, never local drafts."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import re
import subprocess

root = Path(__file__).resolve().parent
name = 'blog-writing-studio'
files = subprocess.check_output(['git', 'ls-files', '-z'], cwd=root).decode().split('\0')
index = (root/'index.html').read_text(encoding='utf-8')
runtime = ['index.html', *re.findall(r'(?:src|href)="([\w-]+\.(?:js|css))', index)]
runtime += [f for f in files if re.fullmatch(r'fonts/Nanum(Gothic|Myeongjo)-(Regular.ttf|OFL.txt)', f)]
target = root/'outputs'/f'{name}.zip'
target.parent.mkdir(exist_ok=True)
with ZipFile(target, 'w', ZIP_DEFLATED) as archive:
    archive.write(root/'LICENSE', name+'/LICENSE')
    for f in files:
        if re.fullmatch(name + r'/(SKILL.md|scripts/[\w-]+\.c?js|references/[\w-]+\.md)', f):
            archive.write(root/f, f)
    for f in sorted(set(runtime)):
        assert f in files, f
        archive.write(root/f, name+'/scripts/editor/'+f)
print(target)
