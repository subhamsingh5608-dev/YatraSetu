import { Module } from '@nestjs/common'
import { PgService } from './db'
import { BootstrapController, DepotsController, MetaController, RoutesController, StopsController } from './api'
import { OutstationController } from './outstation'
import { AuthController, AuthService } from './accounts'
import { BookingController } from './booking'
import { MediaAdminController, MediaController } from './media'
import { RealtimeController, RealtimeService } from './realtime'
@Module({ controllers: [BootstrapController, MetaController, RoutesController, StopsController, DepotsController, RealtimeController, OutstationController, AuthController, MediaController, MediaAdminController, BookingController], providers: [PgService, AuthService, { provide: RealtimeService, useFactory: () => new RealtimeService() }] })
export class AppModule {}
