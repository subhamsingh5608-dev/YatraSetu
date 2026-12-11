import { Module } from '@nestjs/common'
import { PgService } from './db'
import { BootstrapController, DepotsController, MetaController, RoutesController, StopsController } from './api'
@Module({ controllers: [BootstrapController, MetaController, RoutesController, StopsController, DepotsController], providers: [PgService] })
export class AppModule {}
