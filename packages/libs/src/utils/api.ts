export const createApiUrl = (path: string): string => {
	const cleanPath = path.startsWith("/") ? path.slice(1) : path;
	return `${process.env.NEXT_PUBLIC_API_URL}/api/${cleanPath}`;
};
