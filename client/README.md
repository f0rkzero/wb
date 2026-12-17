# Cloud Configs in the library

`CloudUiPreset.lua` reads and writes UI presets and looks up public codes. `CloudUiPresetExample.lua` adds the controls to an existing Settings section using the library's `create_input`, `create_button`, `SetScale`, and `SetIslandVisible` methods.

Add the two Lua files as sibling ModuleScripts in a Roblox place you control. From the Settings builder, where `Library`, `Module`, and `side` are already available, initialize the example once.

```lua
local CloudUiPreset = require(script.Parent.CloudUiPreset)
local addCloudUiPreset = require(script.Parent.CloudUiPresetExample)
addCloudUiPreset(Library, Module, CloudUiPreset, side, function(url)
    local response = httpRequest({Url = url, Method = "GET"})
    if type(response) ~= "table" or response.StatusCode ~= 200 then return nil end
    return response.Body
end)
```

1. In Settings, enter a name and click **Export UI Preset**. Copy the generated text from **Preset Text**.
2. Open `/cloud-configs.html` and sign in with Discord. Paste the exported text into **Preset Text**, click **Load into Editor**, then click **Save to Cloud**.
3. On another device, use the same Discord account, open **My Configs**, and select **Copy Preset**. Paste the result into the library's **Preset Text** field and click **Apply UI Preset**.
4. To share a preset, click **Publish** on the website. Paste the 10-digit code into **Public Config Code** in the library and choose **Import by Code**.

Each preset contains UI scale, Island visibility, and the Universe ID. The library checks that the preset belongs to the current game before applying it. The request callback uses the library's supplied HTTP function and returns the body of a successful GET. Discord account sign-in and private preset management run on the website.
