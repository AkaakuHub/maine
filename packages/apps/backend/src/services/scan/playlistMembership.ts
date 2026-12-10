export function getPlaylistMembershipChange(
	previous: readonly string[],
	target: string | undefined,
) {
	const add = target && !previous.includes(target) ? target : undefined;
	const remove = previous.filter((id) => id !== target);
	return add || remove.length > 0 ? { add, remove } : undefined;
}
