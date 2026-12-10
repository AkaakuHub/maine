$mediaAccessState = Join-Path $runtimeDirectory "media-roots.json"

function Get-MediaRootPath([string]$Path) {
	if ($Path -notmatch '^[a-z]:[\\/]') {
		throw "VIDEO_DIRECTORY must contain absolute Windows paths: $Path"
	}
	$fullPath = [IO.Path]::GetFullPath($Path).TrimEnd('\')
	if ($fullPath.Length -le 2) {
		throw "Specify a media folder instead of a drive root: $Path"
	}
	return $fullPath
}

function Assert-MediaRoot([string]$Path) {
	$directory = Get-Item -LiteralPath $Path
	if (-not $directory.PSIsContainer) {
		throw "Media path is not a directory: $Path"
	}
	while ($directory) {
		if ($directory.Attributes -band [IO.FileAttributes]::ReparsePoint) {
			throw "Specify the physical path of the media folder: $Path"
		}
		$directory = $directory.Parent
	}
}

function Get-ConfiguredMediaRoots([string]$NodeExecutable) {
	$raw = & $NodeExecutable (Join-Path $scriptDirectory "media-roots.cjs") $backendRoot
	if ($LASTEXITCODE -ne 0) {
		throw "Could not read VIDEO_DIRECTORY"
	}
	$configured = ConvertFrom-Json -InputObject $raw
	$seen = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
	$roots = @($configured | ForEach-Object { Get-MediaRootPath $_ } | Where-Object { $seen.Add($_) })
	foreach ($root in $roots) {
		Assert-MediaRoot $root
	}
	return $roots
}

function Save-MediaAccessState([string[]]$Paths) {
	$pending = "$mediaAccessState.new"
	[IO.File]::WriteAllText($pending, (ConvertTo-Json -InputObject $Paths -Compress))
	if ([IO.File]::Exists($mediaAccessState)) {
		[IO.File]::Replace($pending, $mediaAccessState, [NullString]::Value)
	} else {
		[IO.File]::Move($pending, $mediaAccessState)
	}
}

function Sync-MediaAccess([string[]]$Roots) {
	$serviceSid = Get-MaineServiceSid
	$sid = [Security.Principal.SecurityIdentifier]::new($serviceSid.TrimStart('*'))
	$rights = [Security.AccessControl.FileSystemRights]::ReadAndExecute
	$allowRights = $rights -bor [Security.AccessControl.FileSystemRights]::Synchronize
	$inheritance = [Security.AccessControl.InheritanceFlags]"ContainerInherit,ObjectInherit"
	$managed = @()
	if ([IO.File]::Exists($mediaAccessState)) {
		$saved = ConvertFrom-Json -InputObject (Get-Content -LiteralPath $mediaAccessState -Raw)
		$managed = @($saved | ForEach-Object { Get-MediaRootPath $_ })
	}

	foreach ($previous in @($managed | Where-Object { $_ -notin $Roots })) {
		if (-not (Test-Path -LiteralPath $previous)) {
			continue
		}
		Assert-MediaRoot $previous
		$null = & icacls.exe $previous /remove:g $serviceSid /L
		if ($LASTEXITCODE -ne 0) {
			throw "Failed to revoke service access to $previous"
		}
		$managed = @($managed | Where-Object { $_ -ne $previous })
		Save-MediaAccessState $managed
	}

	foreach ($root in $Roots) {
		if ($root -notin $managed) {
			$managed += $root
			Save-MediaAccessState $managed
		}
		$rules = (Get-Acl -LiteralPath $root).GetAccessRules($true, $false, [Security.Principal.SecurityIdentifier])
		$hasReadAccess = $rules | Where-Object {
			$_.IdentityReference -eq $sid -and $_.AccessControlType -eq "Allow" -and
			$_.InheritanceFlags -eq $inheritance -and $_.PropagationFlags -eq "None" -and
			$_.FileSystemRights -eq $allowRights
		}
		if (-not $hasReadAccess) {
			$null = & icacls.exe $root /grant:r "${serviceSid}:(OI)(CI)RX" /L
			if ($LASTEXITCODE -ne 0) {
				throw "Failed to grant service access to $root"
			}
		}
	}
}

function Set-MediaRootsInServiceConfig([string[]]$Roots) {
	[xml]$config = Get-Content -LiteralPath $serviceConfig -Raw
	$setting = $config.SelectSingleNode("/service/env[@name='VIDEO_DIRECTORY']")
	if (-not $setting) {
		$setting = $config.CreateElement("env")
		$setting.SetAttribute("name", "VIDEO_DIRECTORY")
		$null = $config.DocumentElement.AppendChild($setting)
	}
	$value = $Roots -join ","
	if ($setting.GetAttribute("value") -ne $value -or -not $setting.HasAttribute("value")) {
		$setting.SetAttribute("value", $value)
		$config.Save($serviceConfig)
	}
}
