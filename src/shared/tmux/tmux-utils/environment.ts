export type SplitDirection = "-h" | "-v"

export function isInsideTmux(env: typeof process.env = process.env): boolean {
	return Boolean(env.TMUX)
}

export function getCurrentPaneId(): string | undefined {
	return process.env.TMUX_PANE
}
