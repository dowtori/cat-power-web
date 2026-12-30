# 0.7.1 공개 개발판 · 2026-12-30

- ‘고양이’ 검색, 조건에 맞는 버터냥 첫 칸 고정, 카드 전체 클릭 지원.
- 같은 버전 실행 시 바로가기 복구. 0.7.0은 기존 위치에 업데이트하고 저장 파일을 유지합니다.
- 게임 QA 18개 묶음, CampaignTests 238개 항목, 기존 저장 호환과 EXE 업데이트 및 바로가기 복구 확인.
- 다운로드 파일과 SHA-256은 content/releases.json에서 관리합니다.
- https://github.com/dowtori/cat-power-web/releases/tag/v0.7.1

# 공개 업데이트 — 2026-09-28

- 공개 버전: 0.7.0 공개 개발판 (preview).
- 범위: 정원 로비, 36종×8 도트 모션, 고정 본체 연필깎이, 큰 4열 도감 카드와 방어실 시각 개선.
- 실행: ../cat-power/START-LATEST.cmd → out/0.7.0/CatPower-v0.7.0.exe.
- GitHub: https://github.com/dowtori/cat-power-web/releases/tag/v0.7.0
- 기본 다운로드 CatPower-v0.7.0-Setup.exe (186840960 bytes, SHA256 d9debdd55593dac0419fef69081dc96c325c187c0af6c38c219d1d463474a296).
- 설치 및 재설치 313개 파일 일치, 제거 및 저장 상태 유지 확인. Windows 코드 서명 없음.
- 보관용 ZIP: 186938023 bytes, SHA256 60f77cb681a1643c6efa02907efdf28de0bdc4e275d7008db05c225003750d89.
- 공개 ZIP을 재다운로드해 원본 해시와 일치 확인. 게임 QA 18개 묶음 + 캠페인 238항목 PASS.
- 다운로드 정보는 content/releases.json이 기준. main push가 Vercel 배포를 트리거하며 공개 확인 기록은 게임 프로젝트 docs/qa/0.7.0/RELEASE-DEPLOYMENT.json에 남긴다.
- 검토용 .Preview.exe와 66명 임시 데이터를 일반 실행으로 배포하지 않는다. 저장8/Campaign2 유지.
