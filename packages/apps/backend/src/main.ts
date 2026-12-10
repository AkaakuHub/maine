import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import { createAppLogger } from "./common/logger";
import { createCorsOptions } from "./config/cors.config";

async function bootstrap() {
	const logger = createAppLogger("Bootstrap");
	const isDevelopment = process.env.NODE_ENV !== "production";
	const app = await NestFactory.create(AppModule, {
		logger: createAppLogger("Nest"),
		forceCloseConnections: true,
		httpsOptions: isDevelopment
			? {
					key: readFileSync(join(__dirname, "..", "certs", "key.pem")),
					cert: readFileSync(join(__dirname, "..", "certs", "cert.pem")),
				}
			: undefined,
	});

	app.enableShutdownHooks();
	app.enableCors(createCorsOptions());
	app.useGlobalPipes(
		new ValidationPipe({
			transform: true,
			whitelist: true,
			forbidNonWhitelisted: true,
		}),
	);
	app.setGlobalPrefix("api");

	const config = new DocumentBuilder()
		.setTitle("Maine API")
		.setDescription("Video storage and management API")
		.setVersion("1.0")
		.addTag("videos")
		.build();
	SwaggerModule.setup("api/docs", app, () =>
		SwaggerModule.createDocument(app, config),
	);

	const port = process.env.PORT ?? 3001;
	await app.listen(port);
	const url = `${isDevelopment ? "https" : "http"}://localhost:${port}`;
	logger.info(`Backend server running on ${url}`);
	logger.info(`API Documentation: ${url}/api/docs`);
}

bootstrap().catch((error: unknown) => {
	createAppLogger("Bootstrap").error("Failed to start backend", error);
	process.exit(1);
});
