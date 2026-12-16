import { Module } from '@nestjs/common'
import { PgService } from './db'
import { BootstrapController, DepotsController, MetaController, RoutesController, StopsController } from './api'
import { RealtimeController, RealtimeService } from './realtime'
@Module({ controllers: [BootstrapController, MetaController, RoutesController, StopsController, DepotsController, RealtimeController], providers: [PgService, { provide: RealtimeService, useFactory: () => new RealtimeService() }] })
export class AppModule {}
