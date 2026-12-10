// Builds a one-file Windows installer (.bat). Double-click on the lab PC: installs Node if needed,
// writes bridge + config (keys inside), opens firewall ports, auto-starts at logon, starts now.
const chunk = (s: string, n: number) => s.match(new RegExp(".{1," + n + "}", "g")) || [];
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");

export function buildSetupBat(server: string, channels: any[], bridgeJs: string) {
  const cfg = JSON.stringify({ server, channels }, null, 2);
  const L: string[] = [];
  L.push("@echo off", "setlocal", "title Tshastho Lab Bridge Setup");
  L.push("net session >nul 2>&1", "if errorlevel 1 (", "  echo Administrator permission is required. Click Yes.", "  powershell -NoProfile -Command \"Start-Process -FilePath '%~f0' -Verb RunAs\"", "  exit /b", ")");
  L.push("set \"DIR=%ProgramData%\\TshasthoBridge\"", "if not exist \"%DIR%\" mkdir \"%DIR%\"", "echo Tshastho Lab Bridge setup shuru...");
  L.push("del \"%DIR%\\b.b64\" \"%DIR%\\c.b64\" >nul 2>&1");
  for (const c of chunk(b64(bridgeJs), 3000)) L.push(">>\"%DIR%\\b.b64\" echo " + c);
  for (const c of chunk(b64(cfg), 3000)) L.push(">>\"%DIR%\\c.b64\" echo " + c);
  L.push("certutil -f -decode \"%DIR%\\b.b64\" \"%DIR%\\bridge.js\" >nul", "certutil -f -decode \"%DIR%\\c.b64\" \"%DIR%\\config.json\" >nul", "del \"%DIR%\\b.b64\" \"%DIR%\\c.b64\" >nul 2>&1");
  // Node.js
  L.push("where node >nul 2>&1", "if errorlevel 1 (", "  echo Installing Node.js. Please wait.", "  winget install -e --id OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements >nul 2>&1", ")");
  L.push("set \"PATH=%PATH%;%ProgramFiles%\\nodejs\"", "where node >nul 2>&1", "if errorlevel 1 (", "  echo Node download hocche.", "  powershell -NoProfile -Command \"Invoke-WebRequest https://nodejs.org/dist/v20.18.0/node-v20.18.0-x64.msi -OutFile $env:TEMP\\node.msi\"", "  msiexec /i \"%TEMP%\\node.msi\" /qn /norestart", "  set \"PATH=%PATH%;%ProgramFiles%\\nodejs\"", ")");
  L.push("where node >nul 2>&1", "if errorlevel 1 (", "  echo Node.js install failed. Install it from nodejs.org and run again.", "  pause", "  exit /b 1", ")");
  if (channels.some((c) => c.type === "serial")) L.push("echo Serial driver install hocche.", "pushd \"%DIR%\"", "call npm install serialport --no-audit --no-fund >nul 2>&1", "popd");
  for (const c of channels) if (c.type === "tcp-server" && c.port) L.push("netsh advfirewall firewall delete rule name=\"TshasthoBridge-" + c.port + "\" >nul 2>&1", "netsh advfirewall firewall add rule name=\"TshasthoBridge-" + c.port + "\" dir=in action=allow protocol=TCP localport=" + c.port + " >nul");
  // hidden auto-start
  L.push("del \"%DIR%\\run.vbs\" >nul 2>&1", ">>\"%DIR%\\run.vbs\" echo Set s = CreateObject(\"WScript.Shell\")", ">>\"%DIR%\\run.vbs\" echo s.CurrentDirectory = \"%DIR%\"", ">>\"%DIR%\\run.vbs\" echo s.Run \"cmd /c node bridge.js\", 0, False");
  L.push("schtasks /End /TN \"TshasthoBridge\" >nul 2>&1", "taskkill /F /FI \"WINDOWTITLE eq Tshastho*\" >nul 2>&1", "schtasks /Create /TN \"TshasthoBridge\" /TR \"wscript.exe \\\"%DIR%\\run.vbs\\\"\" /SC ONLOGON /RL HIGHEST /F >nul", "schtasks /Run /TN \"TshasthoBridge\" >nul");
  L.push("echo.", "echo Setup complete. The bridge is running and will start automatically with the PC.", "echo Log: %DIR%\\bridge.log", "timeout /t 8 >nul");
  return L.join("\r\n") + "\r\n";
}
