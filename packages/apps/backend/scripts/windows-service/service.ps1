[CmdletBinding()]
param(
	[Parameter(Mandatory = $true)]
	[ValidateSet("install", "configure", "start", "stop", "restart", "status", "uninstall")]
	[string]$Action,

	[ValidateSet("error", "warn", "info", "debug", "trace")]
	[string]$LogLevel = "error"
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$serviceId = "MaineBackend"
$serviceName = "Maine Backend"
$serviceDescription = "Maine backend API server"
$winswVersion = "v2.12.0"
$winswDownloadUrl = "https://github.com/winsw/winsw/releases/download/$winswVersion/WinSW-x64.exe"

$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendRoot = (Resolve-Path (Join-Path $scriptDirectory "../..")).Path
$workspaceRoot = (Resolve-Path (Join-Path $backendRoot "../../..")).Path
$requiredNodeVersion = (Get-Content (Join-Path $workspaceRoot ".node-version") -Raw).Trim()
$runtimeDirectory = Join-Path $backendRoot "service-runtime"
$serviceExecutable = Join-Path $runtimeDirectory "$serviceId.exe"
$serviceConfig = Join-Path $runtimeDirectory "$serviceId.xml"
$logDirectory = Join-Path $runtimeDirectory "logs"
$entryPoint = Join-Path $backendRoot "dist/main.js"
. (Join-Path $scriptDirectory "media-access.ps1")

function Assert-Windows {
	if ([System.Environment]::OSVersion.Platform -ne [System.PlatformID]::Win32NT) {
		throw "Windows service operations can only run on Windows."
	}
}

function Assert-Administrator {
	$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
	$principal = [Security.Principal.WindowsPrincipal]::new($identity)
	if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
		throw "Run this command from an elevated PowerShell session."
	}
}

function Escape-XmlValue([string]$Value) {
	return [Security.SecurityElement]::Escape($Value)
}

function Get-NodeVersion([string]$NodeExecutable) {
	$versionOutput = & $NodeExecutable --version
	if ($LASTEXITCODE -ne 0) {
		throw "Failed to read Node version: $NodeExecutable"
	}

	return $versionOutput.TrimStart("v")
}

function Resolve-NodeExecutable {
	$protoExecutable = (Get-Command proto.exe -ErrorAction Stop).Source
	$nodeExecutable = & $protoExecutable bin node $requiredNodeVersion --reporter text
	if ($LASTEXITCODE -ne 0 -or -not $nodeExecutable) {
		throw "Node $requiredNodeVersion is not installed in proto. Run: proto install node $requiredNodeVersion"
	}

	if (-not (Test-Path -LiteralPath $nodeExecutable -PathType Leaf)) {
		throw "Resolved Node executable does not exist: $nodeExecutable"
	}

	$actualNodeVersion = Get-NodeVersion $nodeExecutable
	if ($actualNodeVersion -ne $requiredNodeVersion) {
		throw ("Expected Node {0}, but resolved Node {1}: {2}" -f $requiredNodeVersion, $actualNodeVersion, $nodeExecutable)
	}

	return $nodeExecutable
}

function Invoke-BackendBuild([string]$NodeExecutable) {
	$previousPath = $env:Path
	Push-Location $backendRoot
	try {
		$env:Path = "$(Split-Path -Parent $NodeExecutable);$previousPath"
		& proto run pnpm -- build
		if ($LASTEXITCODE -ne 0) {
			throw "Backend build failed."
		}
	}
	finally {
		$env:Path = $previousPath
		Pop-Location
	}
}

function New-ServiceRuntime {
	New-Item -ItemType Directory -Force -Path $runtimeDirectory | Out-Null
	New-Item -ItemType Directory -Force -Path $logDirectory | Out-Null

	if (-not (Test-Path $serviceExecutable)) {
		Write-Host "Downloading WinSW $winswVersion to $serviceExecutable"
		$previousProgressPreference = $ProgressPreference
		$ProgressPreference = "SilentlyContinue"
		try {
			Invoke-WebRequest -UseBasicParsing -Uri $winswDownloadUrl -OutFile $serviceExecutable
		}
		finally {
			$ProgressPreference = $previousProgressPreference
		}
	}
}

function Write-ServiceConfig([string]$NodeExecutable, [string]$FFmpegExecutable, [string]$FFprobeExecutable) {
	if (-not (Test-Path $entryPoint)) {
		throw "Service entry point does not exist: $entryPoint"
	}

	$escapedServiceId = Escape-XmlValue $serviceId
	$escapedServiceName = Escape-XmlValue $serviceName
	$escapedServiceDescription = Escape-XmlValue $serviceDescription
	$escapedNodeExecutable = Escape-XmlValue $NodeExecutable
	$escapedFFmpeg = Escape-XmlValue $FFmpegExecutable
	$escapedFFprobe = Escape-XmlValue $FFprobeExecutable
	$escapedEntryPoint = Escape-XmlValue $entryPoint
	$escapedBackendRoot = Escape-XmlValue $backendRoot
	$escapedLogDirectory = Escape-XmlValue $logDirectory
	$escapedLogLevel = Escape-XmlValue $LogLevel

	$config = @"
<service>
  <id>$escapedServiceId</id>
  <name>$escapedServiceName</name>
  <description>$escapedServiceDescription</description>
  <executable>$escapedNodeExecutable</executable>
  <arguments>--enable-source-maps &quot;$escapedEntryPoint&quot;</arguments>
  <workingdirectory>$escapedBackendRoot</workingdirectory>
  <env name="NODE_ENV" value="production" />
  <env name="MAINE_BACKEND_LOG_LEVEL" value="$escapedLogLevel" />
  <env name="FFMPEG_PATH" value="$escapedFFmpeg" />
  <env name="FFPROBE_PATH" value="$escapedFFprobe" />
  <serviceaccount>
    <domain>NT AUTHORITY</domain>
    <user>LocalService</user>
  </serviceaccount>
  <logpath>$escapedLogDirectory</logpath>
  <log mode="roll-by-size">
    <sizeThreshold>10240</sizeThreshold>
    <keepFiles>4</keepFiles>
  </log>
  <startmode>Automatic</startmode>
  <delayedAutoStart>true</delayedAutoStart>
  <onfailure action="restart" delay="10 sec" />
  <onfailure action="restart" delay="1 min" />
  <resetfailure>1 hour</resetfailure>
  <stoptimeout>30 sec</stoptimeout>
</service>
"@

	Set-Content -Path $serviceConfig -Value $config -Encoding UTF8
}

function Invoke-ServiceControl([string[]]$Arguments) {
	$output = & sc.exe @Arguments
	if ($LASTEXITCODE -ne 0) {
		throw ($output -join [Environment]::NewLine)
	}
	return $output
}

function Get-MaineServiceSid {
	$sid = [regex]::Match(
		(Invoke-ServiceControl @("showsid", $serviceId) -join " "),
		"S-1-5-80(?:-\d+){5}"
	)
	if (-not $sid.Success) {
		throw "Could not resolve the SID for $serviceId"
	}
	return "*" + $sid.Value
}

function Grant-ServiceAccess([string]$Path, [string]$Rights) {
	$null = & icacls.exe $Path /grant:r "${serviceSid}:$Rights"
	if ($LASTEXITCODE -ne 0) {
		throw "Failed to grant service access to $Path"
	}
}

function Grant-ServiceTraversal([string[]]$Paths) {
	$visited = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
	foreach ($path in $Paths) {
		$directory = [IO.DirectoryInfo]::new((Split-Path -Parent $path))
		while ($directory.Parent -and $directory.FullName -ne $env:USERPROFILE -and $visited.Add($directory.FullName)) {
			Grant-ServiceAccess $directory.FullName "(X,RA)"
			$directory = $directory.Parent
		}
	}
}

function Invoke-WinSw([string]$Command) {
	if (-not (Test-Path $serviceExecutable)) {
		throw "WinSW executable does not exist. Run service:install first."
	}

	& $serviceExecutable $Command
	if ($LASTEXITCODE -ne 0) {
		throw "WinSW command failed: $Command"
	}
}

function Start-MaineService([switch]$Restart) {
	$roots = @(Get-ConfiguredMediaRoots (Resolve-NodeExecutable))
	$service = Get-Service -Name $serviceId
	if ($service.Status -ne "Stopped") {
		if (-not $Restart) {
			return
		}
		Invoke-WinSw "stop"
	}
	Sync-MediaAccess $roots
	Set-MediaRootsInServiceConfig $roots
	Invoke-WinSw "start"
}

Assert-Windows
if ($Action -ne "status") {
	Assert-Administrator
}

switch ($Action) {
	"install" {
		$nodeExecutable = Resolve-NodeExecutable
		$mediaRoots = @(Get-ConfiguredMediaRoots $nodeExecutable)
		$ffmpegExecutable = (Get-Command ffmpeg.exe -CommandType Application).Source
		$ffprobeExecutable = (Get-Command ffprobe.exe -CommandType Application).Source
		Invoke-BackendBuild $nodeExecutable
		New-ServiceRuntime
		$service = Get-Service -Name $serviceId -ErrorAction SilentlyContinue
		if ($service -and $service.Status -ne "Stopped") {
			Invoke-WinSw "stop"
		}
		if ($service -and -not $PSBoundParameters.ContainsKey("LogLevel")) {
			[xml]$config = Get-Content -LiteralPath $serviceConfig -Raw
			$LogLevel = $config.SelectSingleNode("/service/env[@name='MAINE_BACKEND_LOG_LEVEL']").value
		}
		Write-ServiceConfig $nodeExecutable $ffmpegExecutable $ffprobeExecutable
		if ($service) {
			Invoke-ServiceControl @("config", $serviceId, "obj=", "NT AUTHORITY\LocalService", "start=", "delayed-auto") | Out-Null
			Invoke-ServiceControl @("failure", $serviceId, "reset=", "3600", "actions=", "restart/10000/restart/60000") | Out-Null
		}
		else {
			Invoke-WinSw "install"
		}

		$serviceSid = Get-MaineServiceSid
		Invoke-ServiceControl @("sidtype", $serviceId, "unrestricted") | Out-Null
		$dependencyStore = Join-Path $workspaceRoot "node_modules/.pnpm"
		Grant-ServiceTraversal @($backendRoot, $dependencyStore, $nodeExecutable, $ffmpegExecutable, $ffprobeExecutable)
		Grant-ServiceAccess $backendRoot "(OI)(CI)RX"
		# Some pnpm package files have protected ACLs and do not inherit directory permissions.
		& icacls.exe $dependencyStore /grant:r "${serviceSid}:RX" /T /C /L | Select-Object -Last 1 | Write-Host
		if ($LASTEXITCODE -ne 0) {
			throw "Failed to grant service access to $dependencyStore"
		}
		foreach ($executable in @($nodeExecutable, $ffmpegExecutable, $ffprobeExecutable)) {
			Grant-ServiceAccess $executable "RX"
		}
		foreach ($directory in @($logDirectory, (Join-Path $backendRoot "data"), (Join-Path $backendRoot "prisma"))) {
			New-Item -ItemType Directory -Force -Path $directory | Out-Null
			Grant-ServiceAccess $directory "(OI)(CI)M"
		}
		Sync-MediaAccess $mediaRoots
		Set-MediaRootsInServiceConfig $mediaRoots
		Invoke-WinSw "start"
	}
	"configure" {
		[xml]$config = Get-Content -LiteralPath $serviceConfig -Raw
		$config.SelectSingleNode("/service/env[@name='MAINE_BACKEND_LOG_LEVEL']").SetAttribute("value", $LogLevel)
		$config.Save($serviceConfig)
		Start-MaineService -Restart
	}
	"start" {
		Start-MaineService
	}
	"stop" {
		Invoke-WinSw "stop"
	}
	"restart" {
		Start-MaineService -Restart
	}
	"status" {
		Get-Service -Name $serviceId
	}
	"uninstall" {
		if ((Get-Service -Name $serviceId).Status -ne "Stopped") {
			Invoke-WinSw "stop"
		}
		Sync-MediaAccess @()
		Invoke-WinSw "uninstall"
	}
}
