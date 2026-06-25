import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { configuration } from './config/configuration';

async function bootstrap(): Promise<void> {
  const config = configuration(process.env);
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule, { bufferLogs: false });

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });
  app.setGlobalPrefix(config.apiPrefix);
  app.enableShutdownHooks();

  // Swagger
  const swaggerCfg = new DocumentBuilder()
    .setTitle('SRKR Food Court API')
    .setDescription('QR food-ordering platform — by ThinkAiSolutions')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerCfg);
  SwaggerModule.setup(`${config.apiPrefix}/docs`, app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  await app.listen(config.port);
  logger.log(`🚀 API ready at http://localhost:${config.port}/${config.apiPrefix}`);
  logger.log(`📚 Swagger at http://localhost:${config.port}/${config.apiPrefix}/docs`);
}

void bootstrap();
