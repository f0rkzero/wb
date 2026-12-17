return function(Library, Module, CloudUiPreset, side, requestPublic)
    local presetName = Module:create_input({
        name = "Preset Name",
        flag = "cloud_ui_preset_name",
        section = side,
    })
    local presetText = Module:create_input({
        name = "Preset Text",
        flag = "cloud_ui_preset_text",
        section = side,
    })
    local presetCode = Module:create_input({
        name = "Public Config Code",
        flag = "cloud_ui_preset_code",
        section = side,
    })
    local importing = false

    local function apply(settings, message)
        if not settings then
            Library:Notify({Title = "Import Failed", Content = message, Type = "Error"})
            return
        end
        Library:SetIslandVisible(settings.islandVisible)
        Library:SetScale(settings.uiScale)
        Library:Notify({Title = "Preset Applied", Content = "Your interface settings are updated", Type = "Success"})
    end

    Module:create_button({
        name = "Export UI Preset",
        section = side,
        noPin = true,
        callback = function()
            local name = presetName:GetValue():match("^%s*(.-)%s*$")
            if name == "" then name = "My Preset" end
            local raw, message = CloudUiPreset.Encode(name, game.GameId, Library.UIScale, Library.IslandEnabled)
            if not raw then
                Library:Notify({Title = "Export Failed", Content = message, Type = "Error"})
                return
            end
            presetText:SetValue(raw, true)
        end,
    })

    Module:create_button({
        name = "Apply UI Preset",
        section = side,
        noPin = true,
        callback = function()
            apply(CloudUiPreset.Decode(presetText:GetValue(), game.GameId))
        end,
    })

    Module:create_button({
        name = "Import by Code",
        section = side,
        noPin = true,
        callback = function()
            if importing then return end
            importing = true
            local settings, message = CloudUiPreset.FetchPublic(presetCode:GetValue(), game.GameId, requestPublic)
            importing = false
            apply(settings, message)
        end,
    })
end
