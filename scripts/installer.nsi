Unicode true
RequestExecutionLevel user
SetCompressor zlib
CRCCheck force
!include "MUI2.nsh"
!include "LogicLib.nsh"
!define TITLE "몰컴은 고양이를 싣고"
!define GAME "CatPower-v@VERSION@.exe"
!define ROOT "$LOCALAPPDATA\Programs\SIRIAI Lab\CatPower"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\SIRIAI.CatPower"
Name "${TITLE} (beta)"
OutFile "CatPower-v@VERSION@-Setup.exe"
InstallDir "${ROOT}"
BrandingText "SIRIAI Lab"
VIProductVersion "@VERSION@.0"
VIAddVersionKey "ProductName" "${TITLE} (beta)"
VIAddVersionKey "CompanyName" "SIRIAI Lab"
VIAddVersionKey "FileDescription" "${TITLE} (beta) 설치"
VIAddVersionKey "FileVersion" "@VERSION@"
VIAddVersionKey "ProductVersion" "@VERSION@"
VIAddVersionKey "LegalCopyright" "© SIRIAI Lab"

!define MUI_ICON "payload\assets\cat.ico"
!define MUI_UNICON "payload\assets\cat.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "${TITLE} (beta)"
!define MUI_WELCOMEPAGE_TEXT "v@VERSION@을 설치합니다. 이전 버전이 있으면 같은 위치에 업데이트합니다.$\r$\n$\r$\n게임이 실행 중이라면 먼저 트레이에서 종료해 주세요. 기존 저장 기록은 그대로 유지됩니다.$\r$\n$\r$\n설치하면 시작 메뉴와 바탕화면에 바로가기가 생깁니다."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "고양이가 도착했어요."
!define MUI_FINISHPAGE_TEXT "시작 메뉴 또는 바탕화면에서 게임을 열 수 있어요. 오늘도 무사히 정시 퇴근하시길!"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${GAME}"
!define MUI_FINISHPAGE_RUN_TEXT "지금 게임 시작하기"
!define MUI_FINISHPAGE_RUN_NOTCHECKED
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Korean"

!include "WordFunc.nsh"
Var OldVersion

Function Shortcuts
  SetOutPath "$INSTDIR"
  CreateShortcut "$SMPROGRAMS\${TITLE}.lnk" "$INSTDIR\${GAME}" "" "$INSTDIR\assets\cat.ico"
  CreateShortcut "$DESKTOP\${TITLE}.lnk" "$INSTDIR\${GAME}" "" "$INSTDIR\assets\cat.ico"
FunctionEnd

Function .onInit
  SetShellVarContext current
  StrCpy $INSTDIR "${ROOT}"
  ReadRegStr $OldVersion HKCU "${KEY}" "DisplayVersion"
  ${If} $OldVersion != ""
    ${VersionCompare} "$OldVersion" "@VERSION@" $0
    ${If} $0 == 1
      MessageBox MB_ICONINFORMATION|MB_OK "이미 더 최신 버전이 설치되어 있어요." /SD IDOK
      Quit
    ${EndIf}
  ${EndIf}
  IfFileExists "$INSTDIR\*.*" 0 checkRunning
  IfFileExists "$INSTDIR\Uninstall.exe" known
  MessageBox MB_ICONSTOP|MB_OK "설치 폴더에 다른 파일이 있어 설치를 중단합니다." /SD IDOK
  Abort
known:
  StrCmp $OldVersion "@VERSION@" 0 checkRunning
  IfFileExists "$INSTDIR\${GAME}" 0 checkRunning
  IfFileExists "$INSTDIR\assets\cat.ico" 0 checkRunning
  Call Shortcuts
  IfFileExists "$DESKTOP\${TITLE}.lnk" +3
  MessageBox MB_ICONEXCLAMATION|MB_OK "이미 설치되어 있어요. 바탕화면 바로가기를 만들 수 없어 시작 메뉴에서 실행해 주세요." /SD IDOK
  Quit
  MessageBox MB_ICONINFORMATION|MB_OK "이미 v@VERSION@이 설치되어 있어요. 바탕화면과 시작 메뉴에서 게임을 열 수 있어요." /SD IDOK
  SetErrorLevel 0
  Quit
checkRunning:
  System::Call 'kernel32::OpenMutexW(i 0x100000, i 0, w "CatPower.Companion.Development.Instance") p.r0'
  ${If} $0 != 0
    System::Call 'kernel32::CloseHandle(p r0)'
    MessageBox MB_RETRYCANCEL|MB_ICONINFORMATION "게임이 실행 중이에요. 작업 표시줄의 고양이 아이콘을 우클릭해 종료한 뒤 다시 시도해 주세요." /SD IDCANCEL IDRETRY checkRunning
    Abort
  ${EndIf}
FunctionEnd

Section "게임"
  SetOutPath "$INSTDIR"
  SetOverwrite on
  File "payload\${GAME}"
  File /r "payload\assets"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "${TITLE} (beta)"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "@VERSION@"
  WriteRegStr HKCU "${KEY}" "Publisher" "SIRIAI Lab"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\${GAME}"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${KEY}" "URLInfoAbout" "https://productlab-cat.siriai.co.kr/"
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${KEY}" "EstimatedSize" @KIB@
  Call Shortcuts
  ; Remove only the superseded executable after installing the new version.
  StrCmp $OldVersion "0.7.0" 0 +2
  Delete "$INSTDIR\CatPower-v0.7.0.exe"
SectionEnd

Function un.onInit
  SetShellVarContext current
  StrCmp $INSTDIR "${ROOT}" +2
  Abort
FunctionEnd

Section "Uninstall"
  ClearErrors
  Delete "$INSTDIR\${GAME}"
  IfFileExists "$INSTDIR\${GAME}" 0 +3
  MessageBox MB_ICONSTOP "트레이에서 게임을 종료한 뒤 다시 시도해 주세요." /SD IDOK
  Abort
  !include "remove-assets.nsh"
  Delete "$SMPROGRAMS\${TITLE}.lnk"
  Delete "$DESKTOP\${TITLE}.lnk"
  DeleteRegKey HKCU "${KEY}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
