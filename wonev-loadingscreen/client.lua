local Config = {
    -- Oyuncu spawn olduktan sonra loading screen kapanmadan önce beklenecek süre (ms)
    CloseDelay = 1500,
    -- playerSpawned hiç tetiklenmezse (spawnmanager yoksa) zorla kapatma süresi (ms)
    FallbackTimeout = 90000,
    -- Kapanışta ekran fade-in süresi (ms)
    FadeInTime = 800,
}

local closed = false

local function CloseLoadingScreen()
    if closed then return end
    closed = true

    -- Oyuncu tamamen oyuna girene kadar bekle
    while not NetworkIsPlayerActive(PlayerId()) do
        Wait(100)
    end

    Wait(Config.CloseDelay)

    -- Loadscreen çerçevesi ayrı NUI olduğu için kapatma bu native'lerle yapılır
    ShutdownLoadingScreen()
    ShutdownLoadingScreenNui()
    SetNuiFocus(false, false)

    -- Ana NUI (varsa) bilgilendirme
    SendNUIMessage({ type = 'forceClose' })

    if IsScreenFadedOut() then
        DoScreenFadeIn(Config.FadeInTime)
    end
end

-- Normal yol: spawnmanager oyuncuyu spawn edince
AddEventHandler('playerSpawned', function()
    CloseLoadingScreen()
end)

-- Yedek yol: spawnmanager yoksa veya event kaçırıldıysa
CreateThread(function()
    Wait(Config.FallbackTimeout)
    CloseLoadingScreen()
end)

-- Kaynak yeniden başlatılırsa takılı kalmasın
AddEventHandler('onClientResourceStart', function(resource)
    if resource ~= GetCurrentResourceName() then return end
    if NetworkIsPlayerActive(PlayerId()) then
        CloseLoadingScreen()
    end
end)
