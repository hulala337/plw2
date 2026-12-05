#define MyAppName "鹈鹕办公桌宠"
#ifndef MyAppVersion
#define MyAppVersion "4.0.0"
#endif
#define MyAppPublisher "TF7Z-XY"
#define MyAppExeName "PelicanLitePet.exe"
[Setup]
AppId={{D8E4A2C7-3B91-4E56-9F12-8A4C6E7B9D34}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\PelicanLitePet
DefaultGroupName={#MyAppName}
OutputDir=..\release
OutputBaseFilename=PelicanLitePet_Setup_{#MyAppVersion}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
SetupIconFile=..\web\assets\app_icon.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
UninstallDisplayName={#MyAppName} {#MyAppVersion}
CloseApplications=yes
CloseApplicationsFilter=PelicanLitePet.exe
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
DisableProgramGroupPage=yes
[Files]
Source: "..\dist\PelicanLitePet\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\desktop-pet\src-tauri\target\release\PelicanPet.exe"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist
Source: "..\desktop-pet\src-tauri\target\release\KuroCat.exe"; DestDir: "{app}"; DestName: "PelicanPet.exe"; Flags: ignoreversion skipifsourcedoesntexist
[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon
[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"; GroupDescription: "快捷方式："
Name: "startup"; Description: "登录 Windows 后自动启动到系统托盘"; GroupDescription: "启动："
[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "PelicanLitePet"; ValueData: """{app}\{#MyAppExeName}"" --tray"; Tasks: startup
[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "启动鹈鹕办公桌宠"; Flags: nowait postinstall skipifsilent
