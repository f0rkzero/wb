return function(Library, Module, CloudUiPreset, side)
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
            local settings, message = CloudUiPreset.Decode(presetText:GetValue(), game.GameId)
            if not settings then
                Library:Notify({Title = "Import Failed", Content = message, Type = "Error"})
                return
            end
            Library:SetIslandVisible(settings.islandVisible)
            Library:SetScale(settings.uiScale)
            Library:Notify({Title = "Preset Applied", Type = "Success"})
        end,
    })
end
