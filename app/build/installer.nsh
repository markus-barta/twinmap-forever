; Before it touches the files, the installer looks whether Twinmap is running, and closes it. The
; stock check starts PowerShell three times over (is it there, may it run, the list of processes),
; seconds each time, in the installer and again in the uninstaller of the version before: twelve
; seconds of an update with nothing to show for them. The task list of Windows answers at once,
; and the stock check already knows how to use it where there is no PowerShell.
; What the stock check leans on, and leaves out when a check of ours is given.
!include "getProcessInfo.nsh"
Var pid

!macro customCheckAppRunning
  Var /GLOBAL IsPowerShellAvailable ; 0 = available, 1 = not: the stock check then asks the task list
  StrCpy $IsPowerShellAvailable 1
  !insertmacro _CHECK_APP_RUNNING
!macroend

; The installer in the app's own dress: its ground (WINDOW.background), its gold and its ivory. The pictures beside and on
; top are installerSidebar.bmp and installerHeader.bmp, taken from this folder by name.
!define GROUND "17110C"
!define GOLD "EACBA4"
!define IVORY "F3EAD9"
!define MUI_BGCOLOR ${GROUND}
!define MUI_TEXTCOLOR ${GOLD}
!define MUI_FORCECLASSICCONTROLS ; a tick box drawn by the theme of Windows keeps its text black
!ifdef BUILD_UNINSTALLER
  !define MUI_CUSTOMFUNCTION_UNGUIINIT un.dressWindow
!else
  !define MUI_CUSTOMFUNCTION_GUIINIT dressWindow
!endif

!macro Dress UN
  ; The window: its frame, its ground and its buttons. Windows draws the buttons dark only for a program that says it is
  ; dark (the 135th function of uxtheme, since Windows 10 1809); where there is none of this, they stay light.
  Function ${UN}dressWindow
    System::Call 'uxtheme::#135(i 2)'
    System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 20, *i 1, i 4)' ; a dark frame; Windows 11 takes its colors too, as 0xBBGGRR
    System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 34, *i 0x3F6185, i 4)'
    System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 35, *i 0x0C1117, i 4)'
    System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 36, *i 0xA4CBEA, i 4)'
    SetCtlColors $HWNDPARENT ${IVORY} ${GROUND}
    ShowWindow $mui.Branding.Background ${SW_HIDE} ; the version once more, in relief under the other
    SetCtlColors $mui.Branding.Text "7D705C" ${GROUND}
    !insertmacro NoLine $mui.Line.Standard
    !insertmacro NoLine $mui.Line.FullWindow
    GetDlgItem $0 $HWNDPARENT 1036
    !insertmacro NoLine $0
    !insertmacro DarkButton $mui.Button.Next
    !insertmacro DarkButton $mui.Button.Cancel
    !insertmacro DarkButton $mui.Button.Back
  FunctionEnd

  ; What is on the page now, once for each page. 1020 is the frame around the name of the folder, white on this ground:
  ; left out. 1019 is the name itself, 1004 the bar.
  Function ${UN}dressPage
    Push $0
    Push $1
    Push $2
    FindWindow $0 "#32770" "" $HWNDPARENT
    ${if} $0 != $dressed
      StrCpy $dressed $0
      SetCtlColors $0 ${IVORY} ${GROUND}
      StrCpy $1 0
      ${do}
        FindWindow $1 "" "" $0 $1
        ${if} $1 = 0
          ${exitDo}
        ${endIf}
        SetCtlColors $1 ${IVORY} ${GROUND}
        System::Call 'user32::GetDlgCtrlID(p r1) i .r2'
        ${if} $2 = 1020
          ShowWindow $1 ${SW_HIDE}
        ${elseIf} $2 = 1004
          System::Call 'uxtheme::SetWindowTheme(p r1, w " ", w " ")' ; the theme's bar is green, whatever it is told
          SendMessage $1 0x0409 0 0xA4CBEA
          SendMessage $1 0x2001 0 0x161B21
        ${elseIf} $2 = 1019
          SetCtlColors $1 ${IVORY} "211B16"
          !insertmacro DarkControl $1 "DarkMode_CFD"
        ${else}
          !insertmacro DarkControl $1 "DarkMode_Explorer"
        ${endIf}
      ${loop}
      ; Painted again whole: dressed once on the screen (the uninstaller's page of the files is dressed from its section),
      ; the page keeps under its controls the light ground it had, a white box under the bar.
      System::Call 'user32::RedrawWindow(p r0, p 0, p 0, i 0x185)' ; RDW_INVALIDATE, ERASE, ALLCHILDREN, UPDATENOW
    ${endIf}
    Pop $2
    Pop $1
    Pop $0
  FunctionEnd
!macroend

; A line in relief is white on this ground, and Windows does not let it be colored: left with no size.
!macro NoLine LINE
  System::Call 'user32::SetWindowPos(p ${LINE}, p 0, i 0, i 0, i 0, i 0, i 0x16)'
!macroend

!macro DarkButton BUTTON
  SetCtlColors ${BUTTON} ${IVORY} ${GROUND} ; what shows behind its round corners
  !insertmacro DarkControl ${BUTTON} "DarkMode_Explorer"
!macroend

!macro DarkControl CONTROL THEME
  System::Call 'uxtheme::SetWindowTheme(p ${CONTROL}, w "${THEME}", p 0)'
!macroend
Var dressed

; The player picks the folder of the app; an update asks nothing and stays in it.
; The pages: the folder, the files, the end. Who may use the app is not asked: always this player alone, with no
; administrator's word.
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

; The folder every Twinmap had before the player could choose one.
!define USUAL_FOLDER "$LOCALAPPDATA\Programs\Twinmap"

; Where the map of an app in FOLDER is, by the same rule as the app itself (mapFolder in src/main/tiles.ts).
!macro MapOf FOLDER RESULT
  ${if} "${FOLDER}" == "${USUAL_FOLDER}"
    StrCpy ${RESULT} "$LOCALAPPDATA\Twinmap"
  ${else}
    StrCpy ${RESULT} "${FOLDER}-map"
  ${endIf}
!macroend

; Takes away the map the app built, and its folder only if nothing else is in it.
!macro RemoveMap MAP
  RMDir /r "${MAP}\tiles"
  RMDir "${MAP}"
!macroend

; An app put in another folder takes its map along: on the same disk it is moved, from one disk to another the app
; builds it again from the game. Never two maps.
!macro MoveMap FROM TO
  ${if} "${FROM}" != "${TO}"
  ${andIf} ${FileExists} "${FROM}\tiles\*.*"
    Rename "${FROM}" "${TO}"
    !insertmacro RemoveMap "${FROM}"
    ClearErrors
  ${endIf}
!macroend

; $PerUserInstallationFolder: where Twinmap was before this installer, as the registry had it.
!macro customInstall
  !insertmacro MapOf "$INSTDIR" $R8
  ${if} $PerUserInstallationFolder != ""
    !insertmacro MapOf "$PerUserInstallationFolder" $R9
    !insertmacro MoveMap "$R9" "$R8"
  ${endIf}
  !insertmacro MoveMap "$LOCALAPPDATA\Twinmap" "$R8"
!macroend

; What Chromium keeps in a profile only to start faster: built again at need, nothing of the player's in it.
!macro RemoveCaches PROFILE
  RMDir /r "${PROFILE}\Cache"
  RMDir /r "${PROFILE}\Code Cache"
  RMDir /r "${PROFILE}\GPUCache"
  RMDir /r "${PROFILE}\GPUPersistentCache"
  RMDir /r "${PROFILE}\GrShaderCache"
  RMDir /r "${PROFILE}\GraphiteDawnCache"
  RMDir /r "${PROFILE}\DawnGraphiteCache"
  RMDir /r "${PROFILE}\DawnWebGPUCache"
  RMDir /r "${PROFILE}\ShaderCache"
!macroend

; Taken away by the player (Settings > Apps, not an update, which uninstalls the old version too), Twinmap takes with it
; the map it built from the game (near a gigabyte, built again at the next install), the last update it downloaded and
; the caches of Chromium. The settings, the characters and the prices in %APPDATA%\Twinmap go only if the player says so:
; they are there for whoever installs it again (README, Uninstall).
!macro customUnInstall
  ${ifNot} ${Silent}
    Call un.dressPage
  ${endIf}
  ${ifNot} ${isUpdated}
    DetailPrint "$(removingMap)"
    SetDetailsPrint none ; one line, not one for each of the tens of thousands of tiles, which flickered by for minutes
    !insertmacro MapOf "$INSTDIR" $R8
    !insertmacro RemoveMap "$R8"
    RMDir /r "$LOCALAPPDATA\twinmap-updater"
    !insertmacro RemoveCaches "$APPDATA\Twinmap"
    !insertmacro RemoveCaches "$APPDATA\Twinmap\Partitions\web"
    ${if} ${FileExists} "$APPDATA\Twinmap\*.*"
      MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "$(removeSettings)" /SD IDNO IDNO +2
      RMDir /r "$APPDATA\Twinmap"
    ${endIf}
    SetDetailsPrint both
  ${endIf}
!macroend

!ifndef BUILD_UNINSTALLER
  ; A folder given on the command line (/D=) goes by the same rule.
  !macro customInit
    Call ownFolder
  !macroend

  !macro customWelcomePage
    !define MUI_DIRECTORYPAGE_TEXT_TOP "$(folderText)"

    ; An update, and an uninstall, empty the whole folder of the app: it must never be one with the player's own files in
    ; it. A folder is good when Twinmap is there already, or when it is named Twinmap and is new or empty; in any other
    ; the app gets a Twinmap folder of its own. Not in %APPDATA%\Twinmap either, new as it may be: the settings go there.
    Function ownFolder
      again:
      ${if} $INSTDIR == "$PerUserInstallationFolder"
      ${orIf} $INSTDIR == "${USUAL_FOLDER}"
        Return
      ${endIf}
      StrCpy $0 $INSTDIR 1 -1
      ${if} $0 == "\"
        StrCpy $INSTDIR $INSTDIR -1
        Goto again
      ${endIf}
      ${GetFileName} "$INSTDIR" $0
      ${if} $0 == "Twinmap"
      ${andIf} $INSTDIR != "$APPDATA\Twinmap"
        ${DirState} "$INSTDIR" $0 ; 1: there are files in it
        ${if} $0 != 1
          Return
        ${endIf}
      ${endIf}
      StrCpy $INSTDIR "$INSTDIR\Twinmap"
      Goto again
    FunctionEnd

    ; NSIS calls this as the page of the folder shows, and at each change in it. That page is the first one seen, so
    ; there is nothing to go back to, and the files come right after it (folderCheck shows only if it must).
    Function .onVerifyInstDir
      Call dressPage
      GetDlgItem $0 $HWNDPARENT 3
      EnableWindow $0 0
      GetDlgItem $0 $HWNDPARENT 1
      SendMessage $0 ${WM_SETTEXT} 0 "STR:$(^InstallBtn)"
    FunctionEnd
  !macroend

  ; After the page of the folder: the folder made Twinmap's own, then tried. This installer has no administrator's word, so
  ; Program Files and the like refuse it: the page that says so shows only then, with nothing to do but go back.
  !macro customPageAfterChangeDir
    Page custom folderCheck

    Function folderCheck
      ${if} ${isUpdated}
        Abort
      ${endIf}
      Call ownFolder
      !insertmacro MapOf "$INSTDIR" $R8
      Push "$INSTDIR"
      Call canWrite
      Pop $0
      Push "$R8"
      Call canWrite
      Pop $1
      ${if} $0 == 1
      ${andIf} $1 == 1
        Abort
      ${endIf}
      !insertmacro MUI_HEADER_TEXT "$(MUI_TEXT_DIRECTORY_TITLE)" "$(MUI_TEXT_DIRECTORY_SUBTITLE)"
      nsDialogs::Create 1018
      Pop $0
      SetCtlColors $0 ${IVORY} ${GROUND}
      ${NSD_CreateLabel} 0 0 100% 60u "$(folderRefused)"
      Pop $0
      SetCtlColors $0 ${IVORY} ${GROUND}
      GetDlgItem $0 $HWNDPARENT 1
      EnableWindow $0 0
      nsDialogs::Show
    FunctionEnd
    !define MUI_PAGE_CUSTOMFUNCTION_SHOW dressPage ; of the page of the files, the next one

    ; Whether a file can be written in this folder: 1 or 0. Leaves no trace.
    Function canWrite
      Exch $0
      Push $1
      CreateDirectory "$0"
      ClearErrors
      FileOpen $1 "$0\twinmap-try" w
      ${if} ${Errors}
        StrCpy $1 0
      ${else}
        FileClose $1
        Delete "$0\twinmap-try"
        StrCpy $1 1
      ${endIf}
      RMDir "$0" ; only if empty
      ClearErrors
      StrCpy $0 $1
      Pop $1
      Exch $0
    FunctionEnd
  !macroend

  ; The last page. After an update there is none: the new version opens by itself, as the app asked (--force-run), with
  ; the word that it was just put there (update.ts).
  !macro customFinishPage
    Function StartApp
      ${if} ${isUpdated}
        StrCpy $1 "--updated"
      ${else}
        StrCpy $1 ""
      ${endIf}
      ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
    FunctionEnd

    Function finishPre
      ${if} ${isUpdated}
        ${if} ${isForceRun}
          HideWindow
          Call StartApp
        ${endIf}
        !insertmacro quitSuccess
      ${endIf}
    FunctionEnd

    !define MUI_PAGE_CUSTOMFUNCTION_PRE finishPre
    !define MUI_FINISHPAGE_RUN
    !define MUI_FINISHPAGE_RUN_FUNCTION StartApp
    !insertmacro MUI_PAGE_FINISH
  !macroend
!endif

; The words of our pages, in the languages of the app (installerLanguages in package.json); the rest are NSIS's own.
!macro customHeader
  !ifdef BUILD_UNINSTALLER
    !insertmacro Dress "un."
    LangString removingMap ${LANG_ENGLISH} "Removing the map built from your game..."
    LangString removingMap ${LANG_FRENCH} "Suppression de la carte créée à partir de votre jeu..."
    LangString removingMap ${LANG_GERMAN} "Die aus den Spieldateien erstellte Karte wird entfernt..."
    LangString removingMap ${LANG_SPANISHINTERNATIONAL} "Eliminando el mapa creado a partir del juego..."
    LangString removingMap ${LANG_RUSSIAN} "Удаление карты, созданной из файлов игры..."
    LangString removingMap ${LANG_KOREAN} "게임 파일로 만든 지도를 삭제하는 중..."
    LangString removingMap ${LANG_SIMPCHINESE} "正在删除根据游戏文件生成的地图..."

    LangString removeSettings ${LANG_ENGLISH} "Also delete your settings, characters and saved prices?$\r$\n$\r$\nChoose No to keep them for when you install Twinmap again."
    LangString removeSettings ${LANG_FRENCH} "Supprimer aussi vos options, vos personnages et les prix enregistrés ?$\r$\n$\r$\nChoisissez Non pour les garder si vous réinstallez Twinmap."
    LangString removeSettings ${LANG_GERMAN} "Auch die Optionen, Charaktere und gespeicherten Preise löschen?$\r$\n$\r$\nMit Nein bleiben sie für eine spätere Installation von Twinmap erhalten."
    LangString removeSettings ${LANG_SPANISHINTERNATIONAL} "¿Eliminar también las opciones, los personajes y los precios guardados?$\r$\n$\r$\nCon No se conservan para cuando se vuelva a instalar Twinmap."
    LangString removeSettings ${LANG_RUSSIAN} "Удалить также параметры, персонажей и сохранённые цены?$\r$\n$\r$\nВыберите «Нет», чтобы сохранить их на случай повторной установки Twinmap."
    LangString removeSettings ${LANG_KOREAN} "설정, 캐릭터, 저장된 가격도 삭제할까요?$\r$\n$\r$\nTwinmap을 다시 설치할 때 쓰려면 아니요를 선택하세요."
    LangString removeSettings ${LANG_SIMPCHINESE} "同时删除设置、角色和已保存的价格吗？$\r$\n$\r$\n选择“否”可保留它们，以便重新安装 Twinmap 时使用。"
  !else
    !insertmacro Dress ""
    LangString folderText ${LANG_ENGLISH} "$(^NameDA) gets a folder of its own in the one you choose. The map it builds from your game, about 1 GB, goes on the same disk."
    LangString folderText ${LANG_FRENCH} "$(^NameDA) aura son propre dossier dans celui que vous choisissez. La carte qu'il crée à partir de votre jeu, environ 1 Go, ira sur le même disque."
    LangString folderText ${LANG_GERMAN} "$(^NameDA) bekommt im gewählten Ordner einen eigenen Ordner. Die Karte, die es aus den Spieldateien erstellt, etwa 1 GB, kommt auf dasselbe Laufwerk."
    LangString folderText ${LANG_SPANISHINTERNATIONAL} "$(^NameDA) tendrá su propia carpeta dentro de la elegida. El mapa que crea a partir del juego, alrededor de 1 GB, irá en el mismo disco."
    LangString folderText ${LANG_RUSSIAN} "В выбранной папке у $(^NameDA) будет своя папка. Карта, которую он создаёт из файлов игры (около 1 ГБ), займёт место на том же диске."
    LangString folderText ${LANG_KOREAN} "선택한 폴더 안에 $(^NameDA) 전용 폴더가 만들어집니다. 게임 파일로 만드는 지도(약 1GB)는 같은 디스크에 저장됩니다."
    LangString folderText ${LANG_SIMPCHINESE} "$(^NameDA) 会在所选文件夹中使用自己的文件夹。根据游戏文件生成的地图（约 1 GB）保存在同一磁盘上。"

    LangString folderRefused ${LANG_ENGLISH} "Windows does not let Twinmap write here:$\r$\n$\r$\n$INSTDIR$\r$\n$\r$\nGo back and choose another folder."
    LangString folderRefused ${LANG_FRENCH} "Windows ne laisse pas Twinmap écrire ici :$\r$\n$\r$\n$INSTDIR$\r$\n$\r$\nRevenez en arrière et choisissez un autre dossier."
    LangString folderRefused ${LANG_GERMAN} "Windows lässt Twinmap hier nicht schreiben:$\r$\n$\r$\n$INSTDIR$\r$\n$\r$\nBitte zurückgehen und einen anderen Ordner wählen."
    LangString folderRefused ${LANG_SPANISHINTERNATIONAL} "Windows no permite que Twinmap escriba aquí:$\r$\n$\r$\n$INSTDIR$\r$\n$\r$\nHay que volver atrás y elegir otra carpeta."
    LangString folderRefused ${LANG_RUSSIAN} "Windows не разрешает Twinmap записывать файлы сюда:$\r$\n$\r$\n$INSTDIR$\r$\n$\r$\nВернитесь назад и выберите другую папку."
    LangString folderRefused ${LANG_KOREAN} "Windows에서 이 폴더에 쓰기를 허용하지 않습니다:$\r$\n$\r$\n$INSTDIR$\r$\n$\r$\n뒤로 가서 다른 폴더를 선택하세요."
    LangString folderRefused ${LANG_SIMPCHINESE} "Windows 不允许 Twinmap 在此处写入文件：$\r$\n$\r$\n$INSTDIR$\r$\n$\r$\n请返回并选择其他文件夹。"
  !endif
!macroend
