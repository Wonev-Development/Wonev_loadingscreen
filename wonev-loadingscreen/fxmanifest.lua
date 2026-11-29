fx_version 'cerulean'
game 'gta5'

author 'sunucu adı'
description 'Loading screen with cinematic background and community panels'
version '1.4.0'

loadscreen 'web/index.html'
loadscreen_cursor 'yes'
loadscreen_manual_shutdown 'yes'

client_script 'client.lua'

files {
    'web/index.html',
    'web/*.css',
    'web/*.js',
    'assets/music.mp3',
    'assets/logo.png',
    'assets/music/*',
    'assets/covers/*',
    'assets/team/*'
}
