import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
export async function create() { const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] }); app.enableCors({ origin: true, methods: ['GET', 'POST', 'DELETE'], allowedHeaders: ['content-type', 'authorization', 'x-admin-token'] }); return app }
if (require.main === module) create().then(a => a.listen(Number(process.env.PORT ?? 3000))).then(() => console.log('YatraSetu API on :' + (process.env.PORT ?? 3000)))
