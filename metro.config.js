const { getDefaultConfig } = require('expo/metro-config')
const config = getDefaultConfig(__dirname)
config.resolver.blockList = [/[/\\]\.(demo|local)[/\\]/, /[/\\]android-bundle[/\\]/]
module.exports = config
