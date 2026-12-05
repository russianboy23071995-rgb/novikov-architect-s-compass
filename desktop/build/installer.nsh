; NOVIKOV CAD installer (docs/INSTALLER.md): a frosted glass panel with the black N. While it
; installs, the progress page shows an architecture drawing and the N next to the progress bar.
; The pictures come from scripts/installer-art.cjs; the texts from the German NSIS language file.

; Page colour: the glass tone of the pictures (GLASS in installer-art.cjs).
!define MUI_BGCOLOR "F3F5F7"
!define MUI_TEXTCOLOR "111111"

!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Willkommen bei NOVIKOV CAD"
  !define MUI_WELCOMEPAGE_TEXT "Dieser Assistent installiert NOVIKOV CAD, den BIM-Arbeitsplatz für Grundriss, 3D und Pläne.$\r$\n$\r$\nDie Installation gilt nur für Ihr Benutzerkonto, Administratorrechte sind nicht nötig. Eine vorhandene Version wird ersetzt, Ihre Projekte bleiben erhalten.$\r$\n$\r$\nKlicken Sie auf Weiter, um fortzufahren."
  !insertmacro MUI_PAGE_WELCOME
!macroend

; Inserted right before MUI_PAGE_INSTFILES, so the show function belongs to the progress page.
!macro customPageAfterChangeDir
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW novikovProgressShow

  Function novikovProgressShow
    Push $1
    Push $2
    Push $3
    InitPluginsDir
    ; Inner page (dialog) and its size in pixels.
    FindWindow $R0 "#32770" "" $HWNDPARENT
    System::Call "*(i, i, i, i) p.R1"
    System::Call "user32::GetClientRect(p R0, p R1)"
    System::Call "*$R1(i, i, i .R2, i .R3)"
    System::Free $R1
    ; Pictures for 100 %, 150 % and 200 % (the page width is 450 pixels at 100 %).
    ${If} $R2 >= 800
      File "/oname=$PLUGINSDIR\novikov-architecture.bmp" "${BUILD_RESOURCES_DIR}\installerArchitecture@2x.bmp"
      File "/oname=$PLUGINSDIR\novikov-logo.bmp" "${BUILD_RESOURCES_DIR}\installerLogo@2x.bmp"
    ${ElseIf} $R2 >= 600
      File "/oname=$PLUGINSDIR\novikov-architecture.bmp" "${BUILD_RESOURCES_DIR}\installerArchitecture@1.5x.bmp"
      File "/oname=$PLUGINSDIR\novikov-logo.bmp" "${BUILD_RESOURCES_DIR}\installerLogo@1.5x.bmp"
    ${Else}
      File "/oname=$PLUGINSDIR\novikov-architecture.bmp" "${BUILD_RESOURCES_DIR}\installerArchitecture.bmp"
      File "/oname=$PLUGINSDIR\novikov-logo.bmp" "${BUILD_RESOURCES_DIR}\installerLogo.bmp"
    ${EndIf}
    ; Layout: logo L = 36/450 of the width, gap G = 10/450; the drawing takes the rest above.
    IntOp $R4 $R2 * 36
    IntOp $R4 $R4 / 450
    IntOp $R5 $R2 * 10
    IntOp $R5 $R5 / 450
    IntOp $R6 $R3 - $R4
    IntOp $R6 $R6 - $R5
    IntOp $R6 $R6 - $R5
    ; Details list and its button are not needed.
    GetDlgItem $R7 $R0 1016
    ShowWindow $R7 ${SW_HIDE}
    GetDlgItem $R7 $R0 1027
    ShowWindow $R7 ${SW_HIDE}
    ; Drawing (STATIC with SS_BITMAP), loaded at the exact size of its box.
    System::Call "user32::CreateWindowEx(i 0, t 'STATIC', t '', i 0x5000000E, i 0, i 0, i $R2, i $R6, p $R0, p 0, p 0, p 0) p .R7"
    System::Call "user32::LoadImage(p 0, t '$PLUGINSDIR\novikov-architecture.bmp', i 0, i $R2, i $R6, i 0x10) p .R8"
    SendMessage $R7 0x172 0 $R8
    ; The N at the bottom left.
    IntOp $R9 $R3 - $R4
    System::Call "user32::CreateWindowEx(i 0, t 'STATIC', t '', i 0x5000000E, i 0, i $R9, i $R4, i $R4, p $R0, p 0, p 0, p 0) p .R7"
    System::Call "user32::LoadImage(p 0, t '$PLUGINSDIR\novikov-logo.bmp', i 0, i $R4, i $R4, i 0x10) p .R8"
    SendMessage $R7 0x172 0 $R8
    ; Status text and progress bar to the right of the N, one above the other.
    IntOp $1 $R4 + $R5
    IntOp $2 $R2 - $1
    IntOp $3 $R4 / 2
    GetDlgItem $R7 $R0 1006
    System::Call "user32::SetWindowPos(p $R7, p 0, i $1, i $R9, i $2, i $3, i 0x14)"
    IntOp $R9 $R9 + $3
    IntOp $R9 $R9 + 2
    IntOp $3 $3 - 4
    GetDlgItem $R7 $R0 1004
    System::Call "user32::SetWindowPos(p $R7, p 0, i $1, i $R9, i $2, i $3, i 0x14)"
    Pop $3
    Pop $2
    Pop $1
  FunctionEnd
!macroend
