import {
	Injectable,
	type OnApplicationShutdown,
	type OnModuleInit,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { isAbsolute, resolve, sep } from "node:path";

@Injectable()
export class PrismaService
	extends PrismaClient
	implements OnModuleInit, OnApplicationShutdown
{
	async onModuleInit() {
		await this.$connect();
	}

	async onApplicationShutdown() {
		await this.$disconnect();
	}
}

function databaseUrl(url: string | undefined): string | undefined {
	if (!url?.startsWith("file:")) return url;
	const filename = url.slice(5).split(/[?#]/, 1)[0];
	if (!filename || filename === ":memory:" || isAbsolute(filename)) return url;
	const absolute = resolve(process.cwd(), "prisma", filename)
		.split(sep)
		.join("/");
	return `file:${absolute}${url.slice(5 + filename.length)}`;
}

export const prisma = new PrismaService({
	datasourceUrl: databaseUrl(process.env.DATABASE_URL),
});
