import { Module } from '@nestjs/common'
import { PgService } from './db'
import { BootstrapController, DepotsController, MetaController, RoutesController, StopsController } from './api'
import { OutstationController } from './outstation'
import { RealtimeController, RealtimeService } from './realtime'
@Module({ controllers: [BootstrapController, MetaController, RoutesController, StopsController, DepotsController, RealtimeController, OutstationController], providers: [PgService, { provide: RealtimeService, useFactory: () => new RealtimeService() }] })
export class AppModule {}
