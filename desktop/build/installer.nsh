; NOVIKOV CAD installer (docs/INSTALLER.md): a welcome page with the sidebar picture before the
; choice of user and folder. The texts come from the German NSIS language file.
!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Willkommen bei NOVIKOV CAD"
  !define MUI_WELCOMEPAGE_TEXT "Dieser Assistent installiert NOVIKOV CAD, den BIM-Arbeitsplatz für Grundriss, 3D und Pläne.$\r$\n$\r$\nDie Installation gilt nur für Ihr Benutzerkonto, Administratorrechte sind nicht nötig. Eine vorhandene Version wird ersetzt, Ihre Projekte bleiben erhalten.$\r$\n$\r$\nKlicken Sie auf Weiter, um fortzufahren."
  !insertmacro MUI_PAGE_WELCOME
!macroend
