import { Module } from '@nestjs/common'
import { PgService } from './db'
import { DepotsController, MetaController, RoutesController, StopsController } from './api'
@Module({ controllers: [MetaController, RoutesController, StopsController, DepotsController], providers: [PgService] })
export class AppModule {}
