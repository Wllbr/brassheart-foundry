// State for The Pour (hold-and-win furnace grid). Row 0 is the top; base rows are 2-4.
export type FurnaceCellType = 'I' | 'CR' | 'HM' | 'BL';
export type FurnaceCell = { reel: number; row: number; type: FurnaceCellType; value: number };

export const stateFurnace = $state({
	show: false,
	tier: 1,
	tierName: '',
	rowsOpen: 3,
	heat: 1,
	respins: 3,
	gauge: 0,
	cells: [] as FurnaceCell[],
	highlight: [] as { reel: number; row: number }[],
	tally: 0, // running tick-up total (hundredths of the bet)
});

export const upsertCell = (cell: FurnaceCell) => {
	const i = stateFurnace.cells.findIndex((c) => c.reel === cell.reel && c.row === cell.row);
	if (i >= 0) stateFurnace.cells[i] = cell;
	else stateFurnace.cells.push(cell);
};

export const resetFurnace = () => {
	stateFurnace.show = false;
	stateFurnace.cells = [];
	stateFurnace.highlight = [];
	stateFurnace.tally = 0;
	stateFurnace.gauge = 0;
	stateFurnace.heat = 1;
};
