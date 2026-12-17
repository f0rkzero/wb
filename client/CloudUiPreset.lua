local HttpService = game:GetService("HttpService")

local CloudUiPreset = {}

local function validate(preset, universeId)
    if type(preset) ~= "table" or preset.version ~= 1 or type(preset.settings) ~= "table" then
        return false, "Invalid interface preset"
    end
    if preset.universeId ~= tostring(universeId) then
        return false, "This preset belongs to another game"
    end
    local settings = preset.settings
    for key in pairs(settings) do
        if key ~= "uiScale" and key ~= "islandVisible" then
            return false, "Invalid interface preset"
        end
    end
    if type(settings.uiScale) ~= "number" or not (settings.uiScale >= 0.6 and settings.uiScale <= 1.4)
        or type(settings.islandVisible) ~= "boolean" then
        return false, "Invalid interface preset"
    end
    return true
end

function CloudUiPreset.Encode(name, universeId, uiScale, islandVisible)
    local id = tostring(universeId)
    if type(name) ~= "string" or #name > 240 or not name:find("%S") or #id > 16 or not id:match("^[1-9]%d*$") then
        return nil, "Enter a name and a valid Universe ID"
    end
    local preset = {
        name = name,
        universeId = id,
        version = 1,
        settings = {uiScale = uiScale, islandVisible = islandVisible},
    }
    local valid, message = validate(preset, universeId)
    if not valid then return nil, message end
    return HttpService:JSONEncode(preset)
end

function CloudUiPreset.Decode(raw, universeId)
    if type(raw) ~= "string" or #raw > 4096 then
        return nil, "Invalid interface preset"
    end
    local ok, preset = pcall(function()
        return HttpService:JSONDecode(raw)
    end)
    if not ok then return nil, "Invalid interface preset" end
    local valid, message = validate(preset, universeId)
    if not valid then return nil, message end
    return preset.settings
end

return CloudUiPreset
