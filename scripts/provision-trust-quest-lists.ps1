#requires -Version 7.2
#requires -Modules PnP.PowerShell
<#
.SYNOPSIS
Creates the Microsoft Lists required by Trust Quest in the specified SharePoint site.

.DESCRIPTION
The script is idempotent: existing lists and fields are retained. It creates eight lists,
columns, lookup relationships, indexes, and useful default views. Run it interactively with
an Entra ID application client ID that is allowed to use PnP.PowerShell.

.EXAMPLE
./provision-trust-quest-lists.ps1 -ClientId '<your-entra-app-client-id>'

.EXAMPLE
./provision-trust-quest-lists.ps1 -ClientId '<your-entra-app-client-id>' -OwnersGroup 'Trust Quest Owners' -MembersGroup 'Trust Quest Members'
#>

[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter()]
    [ValidatePattern('^https://[^/]+\.sharepoint\.com/personal/[^/]+/?$')]
    [string]$SiteUrl = 'https://improving-my.sharepoint.com/personal/shaun_mosher_improving_com',

    [Parameter(Mandatory)]
    [ValidateNotNullOrEmpty()]
    [string]$ClientId,

    [Parameter()]
    [string]$Tenant = 'improving-my.onmicrosoft.com',

    [Parameter()]
    [string]$OwnersGroup,

    [Parameter()]
    [string]$MembersGroup
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Ensure-List {
    param(
        [Parameter(Mandatory)][string]$Title,
        [Parameter(Mandatory)][string]$Description
    )

    $list = Get-PnPList -Identity $Title -ErrorAction SilentlyContinue
    if (-not $list) {
        if ($PSCmdlet.ShouldProcess($Title, 'Create Microsoft List')) {
            $list = New-PnPList -Title $Title -Template GenericList -OnQuickLaunch:$false
        }
    }

    if ($list -and $PSCmdlet.ShouldProcess($Title, 'Configure list settings')) {
        Set-PnPList -Identity $Title -Description $Description -EnableVersioning $true -EnableAttachments $false
        Set-PnPField -List $Title -Identity 'Title' -Values @{ Title = 'Name'; Required = $true }
    }

    return Get-PnPList -Identity $Title
}

function Ensure-FieldFromXml {
    param(
        [Parameter(Mandatory)][string]$ListTitle,
        [Parameter(Mandatory)][string]$InternalName,
        [Parameter(Mandatory)][string]$DisplayName,
        [Parameter(Mandatory)][string]$Type,
        [Parameter()][bool]$Required = $false,
        [Parameter()][string]$ExtraAttributes = ''
    )

    $field = Get-PnPField -List $ListTitle -Identity $InternalName -ErrorAction SilentlyContinue
    if (-not $field -and $PSCmdlet.ShouldProcess("$ListTitle/$DisplayName", 'Create field')) {
        $requiredText = if ($Required) { 'TRUE' } else { 'FALSE' }
        $xml = if ($ExtraAttributes -match '><') {
            "<Field Type='$Type' Name='$InternalName' StaticName='$InternalName' DisplayName='$DisplayName' Required='$requiredText' Group='Trust Quest' $ExtraAttributes></Field>"
        } else {
            "<Field Type='$Type' Name='$InternalName' StaticName='$InternalName' DisplayName='$DisplayName' Required='$requiredText' Group='Trust Quest' $ExtraAttributes />"
        }
        Add-PnPFieldFromXml -List $ListTitle -FieldXml $xml | Out-Null
    }
}

function Ensure-LookupField {
    param(
        [Parameter(Mandatory)][string]$ListTitle,
        [Parameter(Mandatory)][string]$InternalName,
        [Parameter(Mandatory)][string]$DisplayName,
        [Parameter(Mandatory)][string]$TargetListTitle,
        [Parameter()][bool]$Required = $true
    )

    $field = Get-PnPField -List $ListTitle -Identity $InternalName -ErrorAction SilentlyContinue
    if (-not $field -and $PSCmdlet.ShouldProcess("$ListTitle/$DisplayName", "Create lookup to $TargetListTitle")) {
        $targetList = Get-PnPList -Identity $TargetListTitle
        $requiredText = if ($Required) { 'TRUE' } else { 'FALSE' }
        $xml = "<Field Type='Lookup' Name='$InternalName' StaticName='$InternalName' DisplayName='$DisplayName' Required='$requiredText' Group='Trust Quest' List='{$($targetList.Id)}' ShowField='Title' RelationshipDeleteBehavior='Restrict' />"
        Add-PnPFieldFromXml -List $ListTitle -FieldXml $xml | Out-Null
    }
}

function Ensure-IndexedField {
    param([Parameter(Mandatory)][string]$ListTitle, [Parameter(Mandatory)][string]$InternalName)
    if ($PSCmdlet.ShouldProcess("$ListTitle/$InternalName", 'Enable index')) {
        Set-PnPField -List $ListTitle -Identity $InternalName -Values @{ Indexed = $true }
    }
}

function Set-DefaultViewFields {
    param([Parameter(Mandatory)][string]$ListTitle, [Parameter(Mandatory)][string[]]$Fields)
    if ($PSCmdlet.ShouldProcess($ListTitle, 'Configure default view')) {
        $view = Get-PnPView -List $ListTitle | Where-Object { $_.DefaultView } | Select-Object -First 1
        if ($view) {
            Set-PnPView -List $ListTitle -Identity $view.Id -Fields $Fields | Out-Null
        }
    }
}

Write-Host "Connecting to $SiteUrl ..." -ForegroundColor Cyan
Connect-PnPOnline -Url $SiteUrl -Interactive -ClientId $ClientId -Tenant $Tenant

try {
    $lists = @(
        @{ Title = 'Trust Quest Participants'; Description = 'Participant enrollments for Trust Quest programs.' },
        @{ Title = 'Trust Quest Bingo Squares'; Description = 'Reusable trust-building actions shown on participant maps.' },
        @{ Title = 'Trust Quest Weekly Challenges'; Description = 'The thirteen weekly trust-building challenges.' },
        @{ Title = 'Trust Quest Badges'; Description = 'Badge definitions and earning rules.' },
        @{ Title = 'Trust Quest Participant Quests'; Description = 'Date-bounded program journeys for participants.' },
        @{ Title = 'Trust Quest Bingo Completions'; Description = 'Participant map-square completion records.' },
        @{ Title = 'Trust Quest Challenge Completions'; Description = 'Participant weekly challenge completions and reflections.' },
        @{ Title = 'Trust Quest Badge Awards'; Description = 'Badges awarded to participants during a quest.' }
    )

    foreach ($definition in $lists) {
        Ensure-List -Title $definition.Title -Description $definition.Description | Out-Null
    }

    # Participants
    $list = 'Trust Quest Participants'
    Ensure-FieldFromXml $list 'ParticipantEmail' 'Email' 'Text' $true "MaxLength='100'"
    Ensure-FieldFromXml $list 'StartDate' 'Start Date' 'DateTime' $true "Format='DateOnly'"
    Ensure-FieldFromXml $list 'EndDate' 'End Date' 'DateTime' $true "Format='DateOnly'"
    Ensure-FieldFromXml $list 'SeedInput' 'Seed Input' 'Text' $true "MaxLength='255'"
    Ensure-FieldFromXml $list 'CurrentLevel' 'Current Level' 'Choice' $true "Format='Dropdown'><CHOICES><CHOICE>Explorer</CHOICE><CHOICE>Credibility</CHOICE><CHOICE>Courage</CHOICE><CHOICE>ActiveListener</CHOICE><CHOICE>TransparentCommunicator</CHOICE><CHOICE>TrustBuilder</CHOICE><CHOICE>TrustMultiplier</CHOICE><CHOICE>SummitLeader</CHOICE></CHOICES><Default>Explorer</Default"
    Ensure-FieldFromXml $list 'QuestStatus' 'Status' 'Choice' $true "Format='Dropdown'><CHOICES><CHOICE>NotStarted</CHOICE><CHOICE>Active</CHOICE><CHOICE>Completed</CHOICE><CHOICE>Withdrawn</CHOICE></CHOICES><Default>Active</Default"
    Ensure-FieldFromXml $list 'DataverseId' 'Dataverse ID' 'Text' $false "MaxLength='36' EnforceUniqueValues='TRUE' Indexed='TRUE'"

    # Bingo Squares
    $list = 'Trust Quest Bingo Squares'
    Ensure-FieldFromXml $list 'Description' 'Description' 'Note' $true "NumLines='6' RichText='FALSE'"
    Ensure-FieldFromXml $list 'Category' 'Category' 'Choice' $true "Format='Dropdown'><CHOICES><CHOICE>Credibility</CHOICE><CHOICE>Reliability</CHOICE><CHOICE>Candor</CHOICE><CHOICE>Listening</CHOICE><CHOICE>Empathy</CHOICE><CHOICE>Accountability</CHOICE><CHOICE>Collaboration</CHOICE></CHOICES><Default>Credibility</Default"
    Ensure-FieldFromXml $list 'Difficulty' 'Difficulty' 'Choice' $true "Format='Dropdown'><CHOICES><CHOICE>Easy</CHOICE><CHOICE>Moderate</CHOICE><CHOICE>Stretch</CHOICE></CHOICES><Default>Easy</Default"
    Ensure-FieldFromXml $list 'DataverseId' 'Dataverse ID' 'Text' $false "MaxLength='36' EnforceUniqueValues='TRUE' Indexed='TRUE'"

    # Weekly Challenges
    $list = 'Trust Quest Weekly Challenges'
    Ensure-FieldFromXml $list 'Description' 'Description' 'Note' $true "NumLines='6' RichText='FALSE'"
    Ensure-FieldFromXml $list 'WeekNumber' 'Week Number' 'Number' $true "Decimals='0' Min='1' Max='13'"
    Ensure-FieldFromXml $list 'DataverseId' 'Dataverse ID' 'Text' $false "MaxLength='36' EnforceUniqueValues='TRUE' Indexed='TRUE'"

    # Badges
    $list = 'Trust Quest Badges'
    Ensure-FieldFromXml $list 'Description' 'Description' 'Note' $true "NumLines='6' RichText='FALSE'"
    Ensure-FieldFromXml $list 'RuleType' 'Rule Type' 'Choice' $true "Format='Dropdown'><CHOICES><CHOICE>BingoCount</CHOICE><CHOICE>ChallengeCount</CHOICE><CHOICE>BingoPattern</CHOICE><CHOICE>OverallProgress</CHOICE></CHOICES><Default>BingoCount</Default"
    Ensure-FieldFromXml $list 'Threshold' 'Threshold' 'Number' $false "Decimals='0' Min='0'"
    Ensure-FieldFromXml $list 'Pattern' 'Pattern' 'Choice' $false "Format='Dropdown'><CHOICES><CHOICE>SingleLine</CHOICE><CHOICE>FourCorners</CHOICE><CHOICE>XPattern</CHOICE><CHOICE>FullCard</CHOICE></CHOICES"
    Ensure-FieldFromXml $list 'DataverseId' 'Dataverse ID' 'Text' $false "MaxLength='36' EnforceUniqueValues='TRUE' Indexed='TRUE'"

    # Participant Quests
    $list = 'Trust Quest Participant Quests'
    Ensure-LookupField $list 'Participant' 'Participant' 'Trust Quest Participants'
    Ensure-FieldFromXml $list 'StartDate' 'Start Date' 'DateTime' $true "Format='DateOnly'"
    Ensure-FieldFromXml $list 'EndDate' 'End Date' 'DateTime' $true "Format='DateOnly'"
    Ensure-FieldFromXml $list 'SeedInput' 'Seed Input' 'Text' $true "MaxLength='255'"
    Ensure-FieldFromXml $list 'QuestStatus' 'Status' 'Choice' $false "Format='Dropdown'><CHOICES><CHOICE>Active</CHOICE><CHOICE>Completed</CHOICE><CHOICE>Withdrawn</CHOICE></CHOICES><Default>Active</Default"
    Ensure-FieldFromXml $list 'DataverseId' 'Dataverse ID' 'Text' $false "MaxLength='36' EnforceUniqueValues='TRUE' Indexed='TRUE'"

    # Bingo Completions
    $list = 'Trust Quest Bingo Completions'
    Ensure-LookupField $list 'BingoSquare' 'Bingo Square' 'Trust Quest Bingo Squares'
    Ensure-LookupField $list 'Participant' 'Participant' 'Trust Quest Participants'
    Ensure-LookupField $list 'ParticipantQuest' 'Participant Quest' 'Trust Quest Participant Quests'
    Ensure-FieldFromXml $list 'CompletionDate' 'Completion Date' 'DateTime' $true "Format='DateOnly'"
    Ensure-FieldFromXml $list 'DataverseId' 'Dataverse ID' 'Text' $false "MaxLength='36' EnforceUniqueValues='TRUE' Indexed='TRUE'"

    # Challenge Completions
    $list = 'Trust Quest Challenge Completions'
    Ensure-LookupField $list 'WeeklyChallenge' 'Weekly Challenge' 'Trust Quest Weekly Challenges'
    Ensure-LookupField $list 'Participant' 'Participant' 'Trust Quest Participants'
    Ensure-LookupField $list 'ParticipantQuest' 'Participant Quest' 'Trust Quest Participant Quests'
    Ensure-FieldFromXml $list 'CompletionDate' 'Completion Date' 'DateTime' $true "Format='DateOnly'"
    Ensure-FieldFromXml $list 'Notes' 'Notes' 'Note' $false "NumLines='10' RichText='FALSE'"
    Ensure-FieldFromXml $list 'DataverseId' 'Dataverse ID' 'Text' $false "MaxLength='36' EnforceUniqueValues='TRUE' Indexed='TRUE'"

    # Badge Awards
    $list = 'Trust Quest Badge Awards'
    Ensure-LookupField $list 'Badge' 'Badge' 'Trust Quest Badges'
    Ensure-LookupField $list 'Participant' 'Participant' 'Trust Quest Participants'
    Ensure-LookupField $list 'ParticipantQuest' 'Participant Quest' 'Trust Quest Participant Quests'
    Ensure-FieldFromXml $list 'AwardDate' 'Award Date' 'DateTime' $true "Format='DateOnly'"
    Ensure-FieldFromXml $list 'DataverseId' 'Dataverse ID' 'Text' $false "MaxLength='36' EnforceUniqueValues='TRUE' Indexed='TRUE'"

    foreach ($index in @(
        @('Trust Quest Participants', 'ParticipantEmail'),
        @('Trust Quest Participants', 'SeedInput'),
        @('Trust Quest Weekly Challenges', 'WeekNumber'),
        @('Trust Quest Participant Quests', 'Participant'),
        @('Trust Quest Participant Quests', 'StartDate'),
        @('Trust Quest Participant Quests', 'EndDate'),
        @('Trust Quest Bingo Completions', 'ParticipantQuest'),
        @('Trust Quest Challenge Completions', 'ParticipantQuest'),
        @('Trust Quest Badge Awards', 'ParticipantQuest')
    )) {
        Ensure-IndexedField -ListTitle $index[0] -InternalName $index[1]
    }

    Set-DefaultViewFields 'Trust Quest Participants' @('LinkTitle', 'ParticipantEmail', 'StartDate', 'EndDate', 'CurrentLevel', 'QuestStatus')
    Set-DefaultViewFields 'Trust Quest Bingo Squares' @('LinkTitle', 'Category', 'Difficulty', 'Description')
    Set-DefaultViewFields 'Trust Quest Weekly Challenges' @('WeekNumber', 'LinkTitle', 'Description')
    Set-DefaultViewFields 'Trust Quest Badges' @('LinkTitle', 'RuleType', 'Threshold', 'Pattern', 'Description')
    Set-DefaultViewFields 'Trust Quest Participant Quests' @('LinkTitle', 'Participant', 'StartDate', 'EndDate', 'QuestStatus')
    Set-DefaultViewFields 'Trust Quest Bingo Completions' @('LinkTitle', 'Participant', 'ParticipantQuest', 'BingoSquare', 'CompletionDate')
    Set-DefaultViewFields 'Trust Quest Challenge Completions' @('LinkTitle', 'Participant', 'ParticipantQuest', 'WeeklyChallenge', 'CompletionDate')
    Set-DefaultViewFields 'Trust Quest Badge Awards' @('LinkTitle', 'Participant', 'ParticipantQuest', 'Badge', 'AwardDate')

    if ($OwnersGroup) {
        foreach ($listDefinition in $lists) {
            if ($PSCmdlet.ShouldProcess($listDefinition.Title, "Grant Full Control to $OwnersGroup")) {
                Set-PnPListPermission -Identity $listDefinition.Title -Group $OwnersGroup -AddRole 'Full Control'
            }
        }
    }

    if ($MembersGroup) {
        foreach ($listDefinition in $lists) {
            if ($PSCmdlet.ShouldProcess($listDefinition.Title, "Grant Contribute to $MembersGroup")) {
                Set-PnPListPermission -Identity $listDefinition.Title -Group $MembersGroup -AddRole 'Contribute'
            }
        }
    }

    Write-Host 'Trust Quest Microsoft Lists were provisioned successfully.' -ForegroundColor Green
    Write-Host 'Next: add these eight SharePoint lists as data sources in the app editor, regenerate the data layer, test, and only then remove the Dataverse references.' -ForegroundColor Yellow
}
finally {
    Disconnect-PnPOnline
}
