"""Package a clean, versioned workshop tree for cPanel. Python 3.9+."""
from pathlib import Path
from html import escape
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
import argparse
import struct
import time
import subprocess

HERE = Path(__file__).resolve().parent

def git(*args):
    return subprocess.check_output(['git', *args], cwd=HERE)

def aliases():
    # Preserve inbound links from the earlier portfolio without touching .htaccess.
    yield 'about/index.html', '../about.html'
    yield 'contact/index.html', '../about.html#contact'
    yield 'works/index.html', '../projects.html'
    for slug in ('llnl','keysight','mtr-internship','themakebox','sss','lara',
                 'gyroscope-and-totem','ieee-line','aragon-robotics',
                 'aragon-robotics-2020-robot','burlingame-robotics-swerve-chassis',
                 'solar-powered-battery-pack','custom-desktop-cover',
                 'light-up-speaker','self-watering-flower-pot'):
        page='840.html' if slug=='aragon-robotics-2020-robot' else f'portfolio/{slug}.html'
        yield f'works/{slug}/index.html', '../../'+page

def redirect(target):
    href=escape(target)
    path, _, fragment=target.partition('#')
    hash_js=f'"#{fragment}"' if fragment else 'location.hash'
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Aryan Mondkar</title>
<link rel="canonical" href="{href}">
<script>location.replace("{escape(path)}"+location.search+{hash_js})</script>
<meta http-equiv="refresh" content="0;url={href}"></head>
<body><a href="{href}">Continue to the portfolio</a></body></html>
'''.encode()

def build(out):
    # Only the committed site is eligible. No untracked or working files.
    paths=git('ls-tree','-r','--name-only','-z','HEAD:site').decode().strip(chr(0)).split(chr(0))
    if git('status','--porcelain','--','site'):
        raise SystemExit('Review and commit site changes before packaging.')
    files={}
    for key in paths:
        path=HERE/'site'/key
        if path.is_symlink() or any(x.startswith('.') for x in Path(key).parts):
            raise ValueError(key)
        files[key]=path.read_bytes()
    for key, target in aliases():
        page, _, fragment=target.partition('#')
        content=files.get(page.replace('../',''))
        if not content or key in files or (fragment and f'id="{fragment}"'.encode() not in content):
            raise ValueError(target)
        files[key]=redirect(target)
    files['assets/resume.pdf']=files['portfolio/media/resume.pdf']
    # Older pages and third-party bookmark tools request the root icon.
    icon=files['aragon-assets/favicon.png']
    w,h=struct.unpack('>II',icon[16:24])
    files['favicon.ico']=struct.pack('<HHHBBBBHHII',0,1,1,w,h,0,0,1,32,len(icon),22)+icon
    timestamp=time.gmtime(int(git('log','-1','--format=%ct')))[:6]
    assert 'index.html' in files
    with ZipFile(out,'x',compression=ZIP_DEFLATED) as archive:
        for key, data in sorted(files.items()):
            info=ZipInfo(key,date_time=timestamp)
            info.external_attr=0o100644<<16
            archive.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=6)
    with ZipFile(out) as archive:
        assert archive.testzip() is None and set(archive.namelist())==set(files)
    print(f'{out} contains {len(files)} files at the web root.')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path,help='New zip file')
    build(parser.parse_args().output)
