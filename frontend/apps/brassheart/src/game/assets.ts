// Every asset here is our own: rendered in Blender or drawn in code by art/tools/*, sound synthesized
// by art/tools/make_audio.py. No sample SDK art is loaded.
export default {
	symbols: {
		type: 'sprites',
		src: new URL('../../assets/brassheart/symbols.json', import.meta.url).href,
		preload: true,
	},
	ui: {
		type: 'sprites',
		src: new URL('../../assets/brassheart/ui.json', import.meta.url).href,
		preload: true,
	},
	coins: {
		type: 'spriteSheet',
		src: new URL('../../assets/brassheart/coins.json', import.meta.url).href,
	},
	bgBaseLand: {
		type: 'sprite',
		src: new URL('../../assets/brassheart/bg_base_land.jpg', import.meta.url).href,
		preload: true,
	},
	bgBasePort: {
		type: 'sprite',
		src: new URL('../../assets/brassheart/bg_base_port.jpg', import.meta.url).href,
		preload: true,
	},
	bgPourLand: {
		type: 'sprite',
		src: new URL('../../assets/brassheart/bg_pour_land.jpg', import.meta.url).href,
	},
	bgPourPort: {
		type: 'sprite',
		src: new URL('../../assets/brassheart/bg_pour_port.jpg', import.meta.url).href,
	},
	goldFont: {
		type: 'font',
		src: new URL('../../assets/brassheart/goldFont/gold.xml', import.meta.url).href,
		preload: true,
	},
	sound: {
		type: 'audio',
		src: new URL('../../assets/audio/sounds.json', import.meta.url).href,
		preload: true,
	},
} as const;
