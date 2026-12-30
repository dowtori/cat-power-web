"""Wrap the existing verified beta installer with the Korean first-run guide."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_STORED
import json, sys

root = Path(__file__).resolve().parent.parent
release = json.loads((root / 'content/releases.json').read_text(encoding='utf8'))['releases'][0]
version = release['version']
installer = release.get('installer') or release['download']
filename = 'CatPower-v' + version + '-Setup.exe'
assert installer['url'].endswith('/' + filename)
binary = (Path(sys.argv[1]) / filename).read_bytes()
digest = sha256(binary).hexdigest()
if digest != installer['sha256'] or len(binary) != installer['bytes']:
    raise ValueError('Installer integrity check failed')
notice = '설치전 꼭 읽어주세요.txt'
text = f"""몰컴은 고양이를 싣고 (beta)  ·  v{version}
SIRIAI Lab

안녕하세요. 일하는 동안 옆에서 열심히 도는 고양이를 만들었어요.
처음 만나기 전에 잠깐만 읽어주세요.

■ Windows에서 경고가 뜰 수 있어요

이 베타 버전에는 아직 제작자를 확인하는 디지털 서명이 없어요.
설치할 때 ‘알 수 없는 게시자’ 또는 ‘Windows의 PC 보호’가 표시될 수 있어요.
ZIP으로 받아도 경고가 사라지는 것은 아니에요.

공식 홈페이지에서 받은 파일인지 확인해 주세요.
https://productlab-cat.siriai.co.kr/

출처가 불확실하거나 파일 확인 값이 다르면 실행하지 마세요.
보안 프로그램이 위협을 감지하면 설치를 중단하고, 회사 PC에서는 사내 정책을 따라 주세요.
경고가 걱정되시면 정식 서명 버전이 나올 때까지 기다려 주세요.

■ 설치와 업데이트

1. ZIP 파일을 ‘모두 압축 풀기’로 풀어 주세요.
2. 이미 게임을 실행 중이면 바탕화면 친구를 우클릭해 ‘종료’를 눌러 주세요.
3. 압축을 푼 폴더에서 {filename}를 열어 주세요.
4. 설치 후에는 바탕화면이나 시작 메뉴의 ‘몰컴은 고양이를 싣고’로 실행해 주세요.

같은 Windows 계정으로 업데이트하면 기존 친구와 진행 기록을 이어갈 수 있어요.
같은 버전의 설치 파일을 다시 열면 바로가기만 복구해요.

■ 고양이는 어떻게 도나요?

다른 창에서 타이핑하거나 스크롤해도 고양이가 빙글빙글 돌아요.
게임은 입력 종류와 횟수를 사용해요. 입력한 글자, 클립보드 내용, 사용한 앱 목록은 저장하지 않아요.

궁금한 점이나 불편한 점은 홈페이지의 ‘의견 보내기’에 남겨 주세요.
아직 서툰 저희 고양이, 모쪼록 잘 부탁드립니다.

SIRIAI Lab 드림

설치 EXE의 SHA-256 확인 값
{digest}
"""
target = Path(sys.argv[1]) / filename.replace('.exe', '.zip')
with ZipFile(target, 'x', compression=ZIP_STORED) as archive:
    archive.writestr(notice, text.replace('\n','\r\n').encode('utf-8-sig'))
    archive.writestr(filename, binary)
with ZipFile(target) as archive:
    assert archive.namelist() == [notice, filename] and archive.testzip() is None
    assert digest in archive.read(notice).decode('utf-8-sig')
    assert sha256(archive.read(filename)).hexdigest() == digest
print(json.dumps(dict(url=installer['url'][:-4]+'.zip', bytes=target.stat().st_size,
    sha256=sha256(target.read_bytes()).hexdigest())))
