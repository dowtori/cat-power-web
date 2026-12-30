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
!define MUI_WELCOMEPAGE_TEXT "v@VERSION@을 현재 Windows 계정에 설치합니다.$\r$\n$\r$\n게임이 실행 중이라면 먼저 트레이에서 종료해 주세요. 기존 저장 기록은 그대로 유지됩니다.$\r$\n$\r$\n설치하면 시작 메뉴와 바탕화면에 바로가기가 생깁니다."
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

Function .onInit
  SetShellVarContext current
  StrCpy $INSTDIR "${ROOT}"
  IfFileExists "$INSTDIR\*.*" 0 done
  IfFileExists "$INSTDIR\Uninstall.exe" done
  MessageBox MB_ICONSTOP "설치 폴더를 확인해 주세요. 다른 파일이 들어 있어 설치를 중단합니다." /SD IDOK
  Abort
done:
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
  SetOutPath "$INSTDIR"
  CreateShortcut "$SMPROGRAMS\${TITLE}.lnk" "$INSTDIR\${GAME}" "" "$INSTDIR\assets\cat.ico"
  CreateShortcut "$DESKTOP\${TITLE}.lnk" "$INSTDIR\${GAME}" "" "$INSTDIR\assets\cat.ico"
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
